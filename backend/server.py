from fastapi import FastAPI, APIRouter, File, UploadFile, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, EmailStr, Field
from typing import List, Optional
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
import jwt
import os
import base64
import numpy as np
from io import BytesIO
from PIL import Image
import logging
from deepface import DeepFace
import tempfile

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Environment configuration
mongo_url = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
db_name = os.environ.get('DB_NAME', 'attendance_db')
SECRET_KEY = os.environ.get('SECRET_KEY', 'your-secret-key-change-in-production')
ALGORITHM = "HS256"

# MongoDB connection
client = AsyncIOMotorClient(mongo_url)
db = client[db_name]

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Create FastAPI app
app = FastAPI(title="EduScan AI - Attendance System")
api_router = APIRouter(prefix="/api")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Pydantic models
class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    role: str  # 'faculty' or 'student'
    student_id: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class StudentCreate(BaseModel):
    name: str
    student_id: str
    email: EmailStr
    class_name: str
    department: str

class FaceEnrollment(BaseModel):
    student_id: str
    image: str  # base64 encoded image

class AttendanceRequest(BaseModel):
    image: str  # base64 encoded image
    session_id: str
    class_name: Optional[str] = None

class CurriculumActivity(BaseModel):
    student_id: str
    activity_type: str  # 'assignment', 'quiz', 'lab', 'seminar', 'project'
    title: str
    score: Optional[float] = None
    max_score: float
    date: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    remarks: Optional[str] = None

# Utility functions
def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(hours=24)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

# Authentication routes
@api_router.post("/auth/register")
async def register(user: UserCreate):
    # Check if user exists
    existing_user = await db.users.find_one({"email": user.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    user_data = {
        "email": user.email,
        "password": hash_password(user.password),
        "name": user.name,
        "role": user.role,
        "student_id": user.student_id,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.insert_one(user_data)
    
    # Create token
    token = create_access_token({"email": user.email, "role": user.role})
    
    return {
        "success": True,
        "token": token,
        "user": {
            "email": user.email,
            "name": user.name,
            "role": user.role,
            "student_id": user.student_id
        }
    }

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email})
    
    if not user or not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_access_token({"email": user["email"], "role": user["role"]})
    
    return {
        "success": True,
        "token": token,
        "user": {
            "email": user["email"],
            "name": user["name"],
            "role": user["role"],
            "student_id": user.get("student_id")
        }
    }

# Student management routes
@api_router.post("/students")
async def create_student(student: StudentCreate):
    # Check if student exists
    existing = await db.students.find_one({"student_id": student.student_id})
    if existing:
        raise HTTPException(status_code=400, detail="Student ID already exists")
    
    student_data = {
        **student.model_dump(),
        "enrolled_at": datetime.now(timezone.utc).isoformat(),
        "face_enrolled": False
    }
    
    await db.students.insert_one(student_data)
    
    return {"success": True, "message": "Student created successfully", "student": student_data}

@api_router.get("/students")
async def get_students(class_name: Optional[str] = None):
    query = {}
    if class_name:
        query["class_name"] = class_name
    
    students = await db.students.find(query, {"_id": 0}).to_list(1000)
    return {"success": True, "students": students}

@api_router.get("/students/{student_id}")
async def get_student(student_id: str):
    student = await db.students.find_one({"student_id": student_id}, {"_id": 0})
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return {"success": True, "student": student}

# Face recognition routes
@api_router.post("/face/enroll")
async def enroll_face(enrollment: FaceEnrollment):
    try:
        # Verify student exists
        student = await db.students.find_one({"student_id": enrollment.student_id})
        if not student:
            raise HTTPException(status_code=404, detail="Student not found")
        
        # Decode base64 image
        image_data = base64.b64decode(enrollment.image)
        image = Image.open(BytesIO(image_data))
        
        # Save temporarily for DeepFace
        with tempfile.NamedTemporaryFile(suffix=".jpg", delete=False) as tmp:
            image.save(tmp.name)
            temp_path = tmp.name
        
        try:
            # Extract face embedding using DeepFace
            embedding_objs = DeepFace.represent(
                img_path=temp_path,
                model_name="Facenet",
                enforce_detection=True
            )
            
            if not embedding_objs:
                raise HTTPException(status_code=400, detail="No face detected in image")
            
            embedding = embedding_objs[0]["embedding"]
            
            # Store face encoding
            face_data = {
                "student_id": enrollment.student_id,
                "embedding": embedding,
                "enrolled_at": datetime.now(timezone.utc).isoformat()
            }
            
            # Remove old encodings for this student
            await db.face_encodings.delete_many({"student_id": enrollment.student_id})
            await db.face_encodings.insert_one(face_data)
            
            # Update student record
            await db.students.update_one(
                {"student_id": enrollment.student_id},
                {"$set": {"face_enrolled": True}}
            )
            
            return {"success": True, "message": "Face enrolled successfully"}
        
        finally:
            # Clean up temp file
            try:
                os.unlink(temp_path)
            except:
                pass
    
    except Exception as e:
        logger.error(f"Face enrollment error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Face enrollment failed: {str(e)}")

@api_router.post("/face/recognize")
async def recognize_face(request: AttendanceRequest):
    try:
        # Decode base64 image
        image_data = base64.b64decode(request.image)
        image = Image.open(BytesIO(image_data))
        
        # Save temporarily
        with tempfile.NamedTemporaryFile(suffix=".jpg", delete=False) as tmp:
            image.save(tmp.name)
            temp_path = tmp.name
        
        try:
            # Extract embedding from input image
            input_embedding_objs = DeepFace.represent(
                img_path=temp_path,
                model_name="Facenet",
                enforce_detection=True
            )
            
            if not input_embedding_objs:
                return {
                    "recognized": False,
                    "message": "No face detected in image",
                    "confidence": 0.0
                }
            
            input_embedding = np.array(input_embedding_objs[0]["embedding"])
            
            # Get all stored face encodings
            stored_faces = await db.face_encodings.find({}, {"_id": 0}).to_list(1000)
            
            if not stored_faces:
                return {
                    "recognized": False,
                    "message": "No enrolled faces in database",
                    "confidence": 0.0
                }
            
            # Find best match using cosine similarity
            best_match = None
            best_distance = float('inf')
            
            for face in stored_faces:
                stored_embedding = np.array(face["embedding"])
                distance = np.linalg.norm(input_embedding - stored_embedding)
                
                if distance < best_distance:
                    best_distance = distance
                    best_match = face["student_id"]
            
            # Threshold for recognition (tuned for Facenet)
            threshold = 10.0
            
            if best_distance < threshold and best_match:
                # Get student info
                student = await db.students.find_one({"student_id": best_match}, {"_id": 0})
                
                if not student:
                    return {"recognized": False, "message": "Student not found", "confidence": 0.0}
                
                # Check for duplicate attendance (within 1 hour)
                one_hour_ago = (datetime.now(timezone.utc) - timedelta(hours=1)).isoformat()
                existing = await db.attendance.find_one({
                    "student_id": best_match,
                    "timestamp": {"$gte": one_hour_ago}
                })
                
                if not existing:
                    # Log attendance
                    attendance_record = {
                        "student_id": best_match,
                        "student_name": student["name"],
                        "class_name": student["class_name"],
                        "timestamp": datetime.now(timezone.utc).isoformat(),
                        "confidence": float(1.0 - (best_distance / threshold)),
                        "distance": float(best_distance),
                        "session_id": request.session_id
                    }
                    
                    await db.attendance.insert_one(attendance_record)
                    message = "Attendance marked successfully"
                else:
                    message = "Attendance already marked within the last hour"
                
                return {
                    "recognized": True,
                    "student_id": best_match,
                    "student_name": student["name"],
                    "class_name": student["class_name"],
                    "confidence": float(1.0 - (best_distance / threshold)),
                    "distance": float(best_distance),
                    "message": message
                }
            else:
                return {
                    "recognized": False,
                    "message": f"Face not recognized (distance: {best_distance:.2f})",
                    "confidence": 0.0
                }
        
        finally:
            try:
                os.unlink(temp_path)
            except:
                pass
    
    except Exception as e:
        logger.error(f"Face recognition error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Recognition failed: {str(e)}")

# Attendance routes
@api_router.get("/attendance")
async def get_attendance_records(
    student_id: Optional[str] = None,
    class_name: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None
):
    query = {}
    if student_id:
        query["student_id"] = student_id
    if class_name:
        query["class_name"] = class_name
    if date_from or date_to:
        query["timestamp"] = {}
        if date_from:
            query["timestamp"]["$gte"] = date_from
        if date_to:
            query["timestamp"]["$lte"] = date_to
    
    records = await db.attendance.find(query, {"_id": 0}).sort("timestamp", -1).to_list(1000)
    return {"success": True, "records": records, "count": len(records)}

@api_router.get("/attendance/stats")
async def get_attendance_stats(class_name: Optional[str] = None):
    # Get total students
    query = {}
    if class_name:
        query["class_name"] = class_name
    
    total_students = await db.students.count_documents(query)
    
    # Get today's attendance
    today_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0).isoformat()
    today_attendance = await db.attendance.count_documents({
        "timestamp": {"$gte": today_start},
        **(query if class_name else {})
    })
    
    # Get this week's attendance
    week_start = (datetime.now(timezone.utc) - timedelta(days=7)).isoformat()
    week_records = await db.attendance.find({
        "timestamp": {"$gte": week_start},
        **(query if class_name else {})
    }, {"_id": 0}).to_list(10000)
    
    return {
        "success": True,
        "total_students": total_students,
        "today_attendance": today_attendance,
        "week_records": week_records
    }

# Curriculum activity routes
@api_router.post("/activities")
async def create_activity(activity: CurriculumActivity):
    activity_data = {
        **activity.model_dump(),
        "date": activity.date.isoformat()
    }
    await db.activities.insert_one(activity_data)
    return {"success": True, "message": "Activity recorded successfully"}

@api_router.get("/activities/{student_id}")
async def get_student_activities(student_id: str):
    activities = await db.activities.find(
        {"student_id": student_id},
        {"_id": 0}
    ).sort("date", -1).to_list(1000)
    
    # Calculate summary stats
    total_activities = len(activities)
    total_score = sum(a.get("score", 0) or 0 for a in activities)
    total_possible = sum(a["max_score"] for a in activities)
    avg_percentage = (total_score / total_possible * 100) if total_possible > 0 else 0
    
    return {
        "success": True,
        "activities": activities,
        "stats": {
            "total_activities": total_activities,
            "average_percentage": round(avg_percentage, 2)
        }
    }

# Dashboard stats
@api_router.get("/dashboard/stats")
async def get_dashboard_stats():
    total_students = await db.students.count_documents({})
    enrolled_faces = await db.students.count_documents({"face_enrolled": True})
    
    today_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0).isoformat()
    today_attendance = await db.attendance.count_documents({"timestamp": {"$gte": today_start}})
    
    total_attendance = await db.attendance.count_documents({})
    
    return {
        "success": True,
        "stats": {
            "total_students": total_students,
            "enrolled_faces": enrolled_faces,
            "today_attendance": today_attendance,
            "total_attendance_records": total_attendance
        }
    }

@api_router.get("/health")
async def health_check():
    return {"status": "healthy", "service": "EduScan AI"}

app.include_router(api_router)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
