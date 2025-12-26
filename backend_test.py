#!/usr/bin/env python3
"""
Comprehensive Backend API Testing for EduScan AI Attendance System
Tests all endpoints including authentication, student management, face recognition, and attendance
"""

import requests
import sys
import json
import base64
from datetime import datetime
from io import BytesIO
from PIL import Image
import numpy as np

class EduScanAPITester:
    def __init__(self, base_url="https://attenda-ai-1.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []
        
    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details
        })
        
    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        if headers:
            test_headers.update(headers)

        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=30)

            success = response.status_code == expected_status
            details = f"Status: {response.status_code}, Expected: {expected_status}"
            
            if not success:
                try:
                    error_detail = response.json().get('detail', 'No error detail')
                    details += f", Error: {error_detail}"
                except:
                    details += f", Response: {response.text[:200]}"
            
            self.log_test(name, success, details)
            
            if success:
                try:
                    return response.json()
                except:
                    return {"success": True}
            return {}

        except Exception as e:
            self.log_test(name, False, f"Exception: {str(e)}")
            return {}

    def create_test_image(self):
        """Create a simple test image for face enrollment/recognition"""
        # Create a simple 200x200 RGB image
        img = Image.new('RGB', (200, 200), color='white')
        
        # Add some basic face-like features (just for testing)
        pixels = img.load()
        # Draw a simple face pattern
        for x in range(80, 120):
            for y in range(80, 120):
                pixels[x, y] = (200, 180, 160)  # Skin tone
        
        # Convert to base64
        buffer = BytesIO()
        img.save(buffer, format='JPEG')
        img_str = base64.b64encode(buffer.getvalue()).decode()
        return img_str

    def test_health_check(self):
        """Test health check endpoint"""
        response = self.run_test("Health Check", "GET", "health", 200)
        return response.get("status") == "healthy"

    def test_faculty_registration(self):
        """Test faculty user registration"""
        faculty_data = {
            "email": f"faculty_{datetime.now().strftime('%H%M%S')}@test.com",
            "password": "TestPass123!",
            "name": "Test Faculty",
            "role": "faculty"
        }
        
        response = self.run_test("Faculty Registration", "POST", "auth/register", 200, faculty_data)
        
        if response.get("success"):
            self.token = response.get("token")
            self.faculty_email = faculty_data["email"]
            return True
        return False

    def test_student_registration(self):
        """Test student user registration"""
        student_data = {
            "email": f"student_{datetime.now().strftime('%H%M%S')}@test.com",
            "password": "TestPass123!",
            "name": "Test Student",
            "role": "student",
            "student_id": f"STU{datetime.now().strftime('%H%M%S')}"
        }
        
        response = self.run_test("Student Registration", "POST", "auth/register", 200, student_data)
        
        if response.get("success"):
            self.student_data = student_data
            return True
        return False

    def test_faculty_login(self):
        """Test faculty login"""
        if not hasattr(self, 'faculty_email'):
            return False
            
        login_data = {
            "email": self.faculty_email,
            "password": "TestPass123!"
        }
        
        response = self.run_test("Faculty Login", "POST", "auth/login", 200, login_data)
        
        if response.get("success"):
            self.token = response.get("token")
            return True
        return False

    def test_create_student(self):
        """Test creating a student record"""
        student_data = {
            "name": "John Doe",
            "student_id": f"STU{datetime.now().strftime('%H%M%S')}",
            "email": f"john_{datetime.now().strftime('%H%M%S')}@test.com",
            "class_name": "CS-A",
            "department": "Computer Science"
        }
        
        response = self.run_test("Create Student", "POST", "students", 200, student_data)
        
        if response.get("success"):
            self.test_student_id = student_data["student_id"]
            return True
        return False

    def test_get_students(self):
        """Test retrieving students list"""
        response = self.run_test("Get Students", "GET", "students", 200)
        return response.get("success", False)

    def test_get_student_by_id(self):
        """Test retrieving specific student"""
        if not hasattr(self, 'test_student_id'):
            return False
            
        response = self.run_test(
            "Get Student by ID", 
            "GET", 
            f"students/{self.test_student_id}", 
            200
        )
        return response.get("success", False)

    def test_face_enrollment(self):
        """Test face enrollment"""
        if not hasattr(self, 'test_student_id'):
            return False
            
        test_image = self.create_test_image()
        enrollment_data = {
            "student_id": self.test_student_id,
            "image": test_image
        }
        
        # Note: This might fail due to DeepFace requirements, but we test the endpoint
        response = self.run_test("Face Enrollment", "POST", "face/enroll", 200, enrollment_data)
        return response.get("success", False)

    def test_face_recognition(self):
        """Test face recognition"""
        test_image = self.create_test_image()
        recognition_data = {
            "image": test_image,
            "session_id": f"session_{datetime.now().strftime('%H%M%S')}"
        }
        
        # This will likely return "not recognized" but should not error
        response = self.run_test("Face Recognition", "POST", "face/recognize", 200, recognition_data)
        return "recognized" in response

    def test_get_attendance_records(self):
        """Test retrieving attendance records"""
        response = self.run_test("Get Attendance Records", "GET", "attendance", 200)
        return response.get("success", False)

    def test_get_attendance_stats(self):
        """Test attendance statistics"""
        response = self.run_test("Get Attendance Stats", "GET", "attendance/stats", 200)
        return response.get("success", False)

    def test_create_activity(self):
        """Test creating curriculum activity"""
        if not hasattr(self, 'test_student_id'):
            return False
            
        activity_data = {
            "student_id": self.test_student_id,
            "activity_type": "assignment",
            "title": "Test Assignment",
            "score": 85.5,
            "max_score": 100.0,
            "remarks": "Good work"
        }
        
        response = self.run_test("Create Activity", "POST", "activities", 200, activity_data)
        return response.get("success", False)

    def test_get_student_activities(self):
        """Test retrieving student activities"""
        if not hasattr(self, 'test_student_id'):
            return False
            
        response = self.run_test(
            "Get Student Activities", 
            "GET", 
            f"activities/{self.test_student_id}", 
            200
        )
        return response.get("success", False)

    def test_dashboard_stats(self):
        """Test dashboard statistics"""
        response = self.run_test("Dashboard Stats", "GET", "dashboard/stats", 200)
        return response.get("success", False)

    def run_all_tests(self):
        """Run all tests in sequence"""
        print("🚀 Starting EduScan AI Backend API Tests")
        print("=" * 50)
        
        # Basic connectivity
        if not self.test_health_check():
            print("❌ Health check failed - stopping tests")
            return False
        
        # Authentication tests
        if not self.test_faculty_registration():
            print("❌ Faculty registration failed - stopping tests")
            return False
            
        if not self.test_student_registration():
            print("❌ Student registration failed")
            
        if not self.test_faculty_login():
            print("❌ Faculty login failed - stopping tests")
            return False
        
        # Student management tests
        self.test_create_student()
        self.test_get_students()
        self.test_get_student_by_id()
        
        # Face recognition tests (may fail due to DeepFace requirements)
        print("\n🔍 Testing Face Recognition (may fail due to model requirements):")
        self.test_face_enrollment()
        self.test_face_recognition()
        
        # Attendance tests
        self.test_get_attendance_records()
        self.test_get_attendance_stats()
        
        # Activity tests
        self.test_create_activity()
        self.test_get_student_activities()
        
        # Dashboard tests
        self.test_dashboard_stats()
        
        return True

    def print_summary(self):
        """Print test summary"""
        print("\n" + "=" * 50)
        print("📊 TEST SUMMARY")
        print("=" * 50)
        print(f"Total Tests: {self.tests_run}")
        print(f"Passed: {self.tests_passed}")
        print(f"Failed: {self.tests_run - self.tests_passed}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%")
        
        if self.tests_run - self.tests_passed > 0:
            print("\n❌ Failed Tests:")
            for result in self.test_results:
                if not result["success"]:
                    print(f"  - {result['test']}: {result['details']}")
        
        return self.tests_passed / self.tests_run

def main():
    """Main test execution"""
    tester = EduScanAPITester()
    
    try:
        success = tester.run_all_tests()
        success_rate = tester.print_summary()
        
        # Return appropriate exit code
        if success_rate >= 0.8:  # 80% success rate threshold
            print("\n✅ Backend tests completed successfully!")
            return 0
        else:
            print("\n⚠️  Backend tests completed with issues!")
            return 1
            
    except Exception as e:
        print(f"\n💥 Test execution failed: {str(e)}")
        return 2

if __name__ == "__main__":
    sys.exit(main())