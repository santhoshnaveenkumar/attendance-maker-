import React, { useState, useRef } from 'react';
import axios from 'axios';
import Webcam from 'react-webcam';
import Sidebar from '../components/Sidebar';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Dialog, DialogContent } from '../components/ui/dialog';
import { toast } from 'sonner';
import { Camera, CheckCircle, XCircle, Scan } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function MarkAttendance({ user, onLogout }) {
  const [showCamera, setShowCamera] = useState(false);
  const [capturedImage, setCapturedImage] = useState(null);
  const [recognitionResult, setRecognitionResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [sessionId] = useState(Math.random().toString(36).substring(7));
  const webcamRef = useRef(null);

  const captureAndRecognize = async () => {
    const imageSrc = webcamRef.current.getScreenshot();
    setCapturedImage(imageSrc);
    setLoading(true);

    try {
      const base64Image = imageSrc.split(',')[1];
      
      const response = await axios.post(`${API}/face/recognize`, {
        image: base64Image,
        session_id: sessionId
      });

      setRecognitionResult(response.data);

      if (response.data.recognized) {
        toast.success(`Welcome ${response.data.student_name}!`);
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      toast.error('Recognition failed');
      setRecognitionResult({ recognized: false, message: 'Error during recognition' });
    } finally {
      setLoading(false);
    }
  };

  const resetCamera = () => {
    setCapturedImage(null);
    setRecognitionResult(null);
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar user={user} onLogout={onLogout} role="faculty" />

      <main className="flex-1 p-8">
        <div className="max-w-4xl mx-auto">
          <div className="mb-8">
            <h1 className="text-4xl font-bold text-slate-900" style={{ fontFamily: 'Manrope' }}>
              Mark Attendance
            </h1>
            <p className="text-slate-600 mt-2">Scan student faces to automatically mark attendance</p>
          </div>

          <Card className="border-slate-200 bg-white shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-slate-900">
                Face Recognition Scanner
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {!showCamera ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <div className="w-24 h-24 bg-blue-100 rounded-full flex items-center justify-center mb-6">
                    <Scan className="w-12 h-12 text-blue-600" />
                  </div>
                  <h3 className="text-xl font-semibold text-slate-900 mb-2">
                    Ready to Scan
                  </h3>
                  <p className="text-slate-600 mb-6 text-center max-w-md">
                    Click the button below to open the camera and start marking attendance
                  </p>
                  <Button
                    data-testid="open-camera-btn"
                    onClick={() => setShowCamera(true)}
                    className="h-12 px-8 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-md"
                  >
                    <Camera className="mr-2 h-5 w-5" />
                    Open Camera
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="relative bg-black rounded-lg overflow-hidden">
                    {!capturedImage ? (
                      <>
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
                        
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                          <div className="w-64 h-72 border-2 border-green-500 rounded-lg opacity-50" />
                        </div>

                        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 text-white text-sm bg-black/50 px-4 py-2 rounded">
                          Position face within the guide and click Scan
                        </div>
                      </>
                    ) : (
                      <img src={capturedImage} alt="Captured" className="w-full" />
                    )}
                  </div>

                  {recognitionResult && (
                    <Card
                      data-testid="recognition-result"
                      className={recognitionResult.recognized ? 'border-green-500 bg-green-50' : 'border-red-500 bg-red-50'}
                    >
                      <CardContent className="pt-4">
                        <div className="flex items-start gap-3">
                          {recognitionResult.recognized ? (
                            <CheckCircle className="h-6 w-6 text-green-600 flex-shrink-0" />
                          ) : (
                            <XCircle className="h-6 w-6 text-red-600 flex-shrink-0" />
                          )}
                          <div className="flex-1">
                            <h4 className="font-semibold text-slate-900 mb-1">
                              {recognitionResult.recognized ? 'Attendance Marked' : 'Recognition Failed'}
                            </h4>
                            {recognitionResult.student_name && (
                              <p className="text-sm font-medium text-slate-700">
                                {recognitionResult.student_name} ({recognitionResult.student_id})
                              </p>
                            )}
                            {recognitionResult.class_name && (
                              <p className="text-sm text-slate-600">
                                Class: {recognitionResult.class_name}
                              </p>
                            )}
                            <p className="text-sm text-slate-600 mt-1">
                              {recognitionResult.message}
                            </p>
                            {recognitionResult.confidence > 0 && (
                              <p className="text-xs text-slate-500 mt-2">
                                Confidence: {(recognitionResult.confidence * 100).toFixed(1)}%
                              </p>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  <div className="flex gap-3">
                    {!capturedImage ? (
                      <>
                        <Button
                          data-testid="scan-face-btn"
                          onClick={captureAndRecognize}
                          disabled={loading}
                          className="flex-1 h-11 bg-blue-600 hover:bg-blue-700 text-white"
                        >
                          {loading ? (
                            <div className="loading-spinner" />
                          ) : (
                            <>
                              <Scan className="mr-2 h-4 w-4" />
                              Scan Face
                            </>
                          )}
                        </Button>
                        <Button
                          data-testid="close-camera-btn"
                          onClick={() => setShowCamera(false)}
                          variant="outline"
                          className="h-11 px-6"
                        >
                          Close
                        </Button>
                      </>
                    ) : (
                      <Button
                        data-testid="scan-next-btn"
                        onClick={resetCamera}
                        className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white"
                      >
                        Scan Next Student
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
