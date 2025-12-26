import React, { useState, useRef } from 'react';
import axios from 'axios';
import Webcam from 'react-webcam';
import Sidebar from '../components/Sidebar';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { toast } from 'sonner';
import { Camera, RotateCw, Check, Upload } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function EnrollStudent({ user, onLogout }) {
  const [studentData, setStudentData] = useState({
    name: '',
    student_id: '',
    email: '',
    class_name: '',
    department: ''
  });
  const [showCamera, setShowCamera] = useState(false);
  const [capturedImage, setCapturedImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [currentStudentId, setCurrentStudentId] = useState('');
  const webcamRef = useRef(null);

  const handleCreateStudent = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await axios.post(`${API}/students`, studentData);
      
      if (response.data.success) {
        toast.success('Student created successfully!');
        setCurrentStudentId(studentData.student_id);
        setShowCamera(true);
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create student');
    } finally {
      setLoading(false);
    }
  };

  const captureImage = () => {
    const imageSrc = webcamRef.current.getScreenshot();
    setCapturedImage(imageSrc);
  };

  const retakeImage = () => {
    setCapturedImage(null);
  };

  const handleEnrollFace = async () => {
    if (!capturedImage) return;

    setLoading(true);

    try {
      const base64Image = capturedImage.split(',')[1];
      
      const response = await axios.post(`${API}/face/enroll`, {
        student_id: currentStudentId,
        image: base64Image
      });

      if (response.data.success) {
        toast.success('Face enrolled successfully!');
        setShowCamera(false);
        setCapturedImage(null);
        setStudentData({
          name: '',
          student_id: '',
          email: '',
          class_name: '',
          department: ''
        });
        setCurrentStudentId('');
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Face enrollment failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar user={user} onLogout={onLogout} role="faculty" />

      <main className="flex-1 p-8">
        <div className="max-w-4xl mx-auto">
          <div className="mb-8">
            <h1 className="text-4xl font-bold text-slate-900" style={{ fontFamily: 'Manrope' }}>
              Enroll New Student
            </h1>
            <p className="text-slate-600 mt-2">Add student details and register their face</p>
          </div>

          <Card className="border-slate-200 bg-white shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-slate-900">
                Student Information
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateStudent} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-slate-700 mb-1 block">
                      Full Name *
                    </label>
                    <Input
                      data-testid="student-name-input"
                      type="text"
                      placeholder="John Doe"
                      value={studentData.name}
                      onChange={(e) =>
                        setStudentData({ ...studentData, name: e.target.value })
                      }
                      required
                      className="h-11"
                    />
                  </div>

                  <div>
                    <label className="text-sm font-medium text-slate-700 mb-1 block">
                      Student ID *
                    </label>
                    <Input
                      data-testid="student-id-input"
                      type="text"
                      placeholder="STU001"
                      value={studentData.student_id}
                      onChange={(e) =>
                        setStudentData({ ...studentData, student_id: e.target.value })
                      }
                      required
                      className="h-11"
                    />
                  </div>

                  <div>
                    <label className="text-sm font-medium text-slate-700 mb-1 block">
                      Email Address *
                    </label>
                    <Input
                      data-testid="student-email-input"
                      type="email"
                      placeholder="student@example.com"
                      value={studentData.email}
                      onChange={(e) =>
                        setStudentData({ ...studentData, email: e.target.value })
                      }
                      required
                      className="h-11"
                    />
                  </div>

                  <div>
                    <label className="text-sm font-medium text-slate-700 mb-1 block">
                      Class/Section *
                    </label>
                    <Input
                      data-testid="class-name-input"
                      type="text"
                      placeholder="CS-A"
                      value={studentData.class_name}
                      onChange={(e) =>
                        setStudentData({ ...studentData, class_name: e.target.value })
                      }
                      required
                      className="h-11"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="text-sm font-medium text-slate-700 mb-1 block">
                      Department *
                    </label>
                    <Input
                      data-testid="department-input"
                      type="text"
                      placeholder="Computer Science"
                      value={studentData.department}
                      onChange={(e) =>
                        setStudentData({ ...studentData, department: e.target.value })
                      }
                      required
                      className="h-11"
                    />
                  </div>
                </div>

                <Button
                  data-testid="create-student-btn"
                  type="submit"
                  disabled={loading}
                  className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-md"
                >
                  {loading ? (
                    <div className="loading-spinner" />
                  ) : (
                    <>
                      <Upload className="mr-2 h-4 w-4" />
                      Create Student & Continue to Face Registration
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Camera Dialog */}
          <Dialog open={showCamera} onOpenChange={setShowCamera}>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Register Face for {currentStudentId}</DialogTitle>
              </DialogHeader>
              
              <div className="space-y-4">
                {!capturedImage ? (
                  <div className="relative bg-black rounded-lg overflow-hidden">
                    <Webcam
                      ref={webcamRef}
                      audio={false}
                      screenshotFormat="image/jpeg"
                      screenshotQuality={0.95}
                      className="w-full"
                      videoConstraints={{
                        width: 640,
                        height: 480,
                        facingMode: 'user'
                      }}
                    />
                    
                    {/* Face guide overlay */}
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <div className="w-64 h-72 border-2 border-green-500 rounded-lg opacity-50" />
                    </div>

                    <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 text-white text-sm bg-black/50 px-4 py-2 rounded">
                      Position your face within the guide
                    </div>
                  </div>
                ) : (
                  <img
                    src={capturedImage}
                    alt="Captured"
                    className="w-full rounded-lg"
                  />
                )}

                <div className="flex gap-3">
                  {!capturedImage ? (
                    <Button
                      data-testid="capture-btn"
                      onClick={captureImage}
                      className="flex-1 h-11 bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      <Camera className="mr-2 h-4 w-4" />
                      Capture Photo
                    </Button>
                  ) : (
                    <>
                      <Button
                        data-testid="retake-btn"
                        onClick={retakeImage}
                        variant="outline"
                        className="flex-1 h-11"
                      >
                        <RotateCw className="mr-2 h-4 w-4" />
                        Retake
                      </Button>
                      <Button
                        data-testid="enroll-face-btn"
                        onClick={handleEnrollFace}
                        disabled={loading}
                        className="flex-1 h-11 bg-green-600 hover:bg-green-700 text-white"
                      >
                        {loading ? (
                          <div className="loading-spinner" />
                        ) : (
                          <>
                            <Check className="mr-2 h-4 w-4" />
                            Enroll Face
                          </>
                        )}
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </main>
    </div>
  );
}
