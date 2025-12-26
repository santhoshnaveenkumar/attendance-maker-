import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Sidebar from '../components/Sidebar';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { toast } from 'sonner';
import { PlusCircle, BookOpen } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function CurriculumActivities({ user, onLogout }) {
  const [showDialog, setShowDialog] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activityData, setActivityData] = useState({
    student_id: '',
    activity_type: 'assignment',
    title: '',
    score: '',
    max_score: '',
    remarks: ''
  });

  const activityTypes = [
    { value: 'assignment', label: 'Assignment' },
    { value: 'quiz', label: 'Quiz' },
    { value: 'lab', label: 'Laboratory Work' },
    { value: 'seminar', label: 'Seminar' },
    { value: 'project', label: 'Project' }
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const payload = {
        ...activityData,
        score: activityData.score ? parseFloat(activityData.score) : null,
        max_score: parseFloat(activityData.max_score)
      };

      const response = await axios.post(`${API}/activities`, payload);

      if (response.data.success) {
        toast.success('Activity recorded successfully!');
        setShowDialog(false);
        setActivityData({
          student_id: '',
          activity_type: 'assignment',
          title: '',
          score: '',
          max_score: '',
          remarks: ''
        });
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to record activity');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar user={user} onLogout={onLogout} role="faculty" />

      <main className="flex-1 p-8">
        <div className="max-w-6xl mx-auto">
          <div className="mb-8 flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold text-slate-900" style={{ fontFamily: 'Manrope' }}>
                Curriculum Activities
              </h1>
              <p className="text-slate-600 mt-2">
                Track assignments, quizzes, labs, seminars, and projects
              </p>
            </div>
            <Button
              data-testid="add-activity-btn"
              onClick={() => setShowDialog(true)}
              className="h-11 px-6 bg-blue-600 hover:bg-blue-700 text-white"
            >
              <PlusCircle className="mr-2 h-4 w-4" />
              Add Activity
            </Button>
          </div>

          <Card className="border-slate-200 bg-white shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <BookOpen className="w-5 h-5" />
                Activity Types
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {activityTypes.map((type) => (
                  <Card key={type.value} className="hover-lift border-slate-200">
                    <CardContent className="pt-6">
                      <h3 className="font-semibold text-slate-900 text-lg mb-2">{type.label}</h3>
                      <p className="text-sm text-slate-600">
                        Track {type.label.toLowerCase()} performance and scores
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Add Activity Dialog */}
          <Dialog open={showDialog} onOpenChange={setShowDialog}>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Add New Activity</DialogTitle>
              </DialogHeader>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-slate-700 mb-1 block">
                    Student ID *
                  </label>
                  <Input
                    data-testid="activity-student-id"
                    type="text"
                    placeholder="STU001"
                    value={activityData.student_id}
                    onChange={(e) =>
                      setActivityData({ ...activityData, student_id: e.target.value })
                    }
                    required
                    className="h-11"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium text-slate-700 mb-1 block">
                    Activity Type *
                  </label>
                  <select
                    data-testid="activity-type"
                    value={activityData.activity_type}
                    onChange={(e) =>
                      setActivityData({ ...activityData, activity_type: e.target.value })
                    }
                    className="w-full h-11 px-3 rounded-md border border-slate-300 bg-white"
                    required
                  >
                    {activityTypes.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-sm font-medium text-slate-700 mb-1 block">
                    Title *
                  </label>
                  <Input
                    data-testid="activity-title"
                    type="text"
                    placeholder="e.g., Data Structures Assignment"
                    value={activityData.title}
                    onChange={(e) => setActivityData({ ...activityData, title: e.target.value })}
                    required
                    className="h-11"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-slate-700 mb-1 block">
                      Score Obtained
                    </label>
                    <Input
                      data-testid="activity-score"
                      type="number"
                      step="0.01"
                      placeholder="85"
                      value={activityData.score}
                      onChange={(e) => setActivityData({ ...activityData, score: e.target.value })}
                      className="h-11"
                    />
                  </div>

                  <div>
                    <label className="text-sm font-medium text-slate-700 mb-1 block">
                      Maximum Score *
                    </label>
                    <Input
                      data-testid="activity-max-score"
                      type="number"
                      step="0.01"
                      placeholder="100"
                      value={activityData.max_score}
                      onChange={(e) =>
                        setActivityData({ ...activityData, max_score: e.target.value })
                      }
                      required
                      className="h-11"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium text-slate-700 mb-1 block">Remarks</label>
                  <textarea
                    data-testid="activity-remarks"
                    placeholder="Optional remarks"
                    value={activityData.remarks}
                    onChange={(e) => setActivityData({ ...activityData, remarks: e.target.value })}
                    className="w-full h-20 px-3 py-2 rounded-md border border-slate-300"
                  />
                </div>

                <Button
                  data-testid="submit-activity-btn"
                  type="submit"
                  disabled={loading}
                  className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white"
                >
                  {loading ? <div className="loading-spinner" /> : 'Record Activity'}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </main>
    </div>
  );
}
