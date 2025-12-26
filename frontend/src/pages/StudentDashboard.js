import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Sidebar from '../components/Sidebar';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { toast } from 'sonner';
import { Calendar, BookOpen, TrendingUp, Award } from 'lucide-react';
import { format } from 'date-fns';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const COLORS = ['#2563eb', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

export default function StudentDashboard({ user, onLogout }) {
  const [attendance, setAttendance] = useState([]);
  const [activities, setActivities] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStudentData();
  }, []);

  const fetchStudentData = async () => {
    if (!user.student_id) {
      toast.error('Student ID not found');
      return;
    }

    try {
      const [attendanceRes, activitiesRes] = await Promise.all([
        axios.get(`${API}/attendance?student_id=${user.student_id}`),
        axios.get(`${API}/activities/${user.student_id}`)
      ]);

      setAttendance(attendanceRes.data.records || []);
      setActivities(activitiesRes.data.activities || []);
      setStats(activitiesRes.data.stats);
    } catch (error) {
      toast.error('Failed to load student data');
    } finally {
      setLoading(false);
    }
  };

  // Prepare activity type distribution data
  const activityDistribution = activities.reduce((acc, activity) => {
    const type = activity.activity_type;
    acc[type] = (acc[type] || 0) + 1;
    return acc;
  }, {});

  const chartData = Object.keys(activityDistribution).map((key) => ({
    name: key.charAt(0).toUpperCase() + key.slice(1),
    value: activityDistribution[key]
  }));

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar user={user} onLogout={onLogout} role="student" />

      <main className="flex-1 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="mb-8">
            <h1 className="text-4xl font-bold text-slate-900" style={{ fontFamily: 'Manrope' }}>
              Student Dashboard
            </h1>
            <p className="text-slate-600 mt-2">Welcome back, {user.name}!</p>
            <p className="text-sm text-slate-500">ID: {user.student_id}</p>
          </div>

          {loading ? (
            <div className="flex justify-center items-center h-64">
              <div className="loading-spinner" />
            </div>
          ) : (
            <>
              {/* Stats Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <Card data-testid="attendance-count-card" className="hover-lift border-slate-200 bg-white">
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-slate-500 uppercase tracking-wide">
                          Total Attendance
                        </p>
                        <p className="text-3xl font-bold text-slate-900 mt-2">
                          {attendance.length}
                        </p>
                      </div>
                      <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                        <Calendar className="w-6 h-6 text-blue-600" />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card data-testid="activities-count-card" className="hover-lift border-slate-200 bg-white">
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-slate-500 uppercase tracking-wide">
                          Total Activities
                        </p>
                        <p className="text-3xl font-bold text-slate-900 mt-2">
                          {stats?.total_activities || 0}
                        </p>
                      </div>
                      <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                        <BookOpen className="w-6 h-6 text-green-600" />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card data-testid="average-score-card" className="hover-lift border-slate-200 bg-white">
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-slate-500 uppercase tracking-wide">
                          Average Score
                        </p>
                        <p className="text-3xl font-bold text-slate-900 mt-2">
                          {stats?.average_percentage?.toFixed(1) || 0}%
                        </p>
                      </div>
                      <div className="w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center">
                        <Award className="w-6 h-6 text-amber-600" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Charts and Tables */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                {/* Activity Distribution Chart */}
                {chartData.length > 0 && (
                  <Card className="border-slate-200 bg-white">
                    <CardHeader>
                      <CardTitle className="text-lg font-semibold text-slate-900">
                        Activity Distribution
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ResponsiveContainer width="100%" height={250}>
                        <PieChart>
                          <Pie
                            data={chartData}
                            cx="50%"
                            cy="50%"
                            outerRadius={80}
                            fill="#8884d8"
                            dataKey="value"
                            label
                          >
                            {chartData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip />
                          <Legend />
                        </PieChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                )}

                {/* Recent Attendance */}
                <Card className="border-slate-200 bg-white">
                  <CardHeader>
                    <CardTitle className="text-lg font-semibold text-slate-900">
                      Recent Attendance
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {attendance.length === 0 ? (
                      <p className="text-slate-500 text-center py-8">No attendance records yet</p>
                    ) : (
                      <div className="space-y-3 max-h-64 overflow-y-auto">
                        {attendance.slice(0, 5).map((record, idx) => (
                          <div
                            key={idx}
                            data-testid="attendance-item"
                            className="flex items-center justify-between p-3 bg-slate-50 rounded-lg"
                          >
                            <div>
                              <p className="font-medium text-slate-900">
                                {format(new Date(record.timestamp), 'MMM dd, yyyy')}
                              </p>
                              <p className="text-sm text-slate-600">
                                {format(new Date(record.timestamp), 'HH:mm:ss')}
                              </p>
                            </div>
                            <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium">
                              Present
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Recent Activities */}
              <Card className="border-slate-200 bg-white shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                    <BookOpen className="w-5 h-5" />
                    Recent Activities
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {activities.length === 0 ? (
                    <p className="text-slate-500 text-center py-12">No activities recorded yet</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Type</TableHead>
                            <TableHead>Title</TableHead>
                            <TableHead>Score</TableHead>
                            <TableHead>Date</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {activities.slice(0, 10).map((activity, idx) => (
                            <TableRow key={idx} data-testid="activity-row">
                              <TableCell>
                                <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-sm capitalize">
                                  {activity.activity_type}
                                </span>
                              </TableCell>
                              <TableCell className="font-medium">{activity.title}</TableCell>
                              <TableCell>
                                {activity.score !== null && activity.score !== undefined
                                  ? `${activity.score}/${activity.max_score}`
                                  : `Pending (/${activity.max_score})`}
                              </TableCell>
                              <TableCell>
                                {format(new Date(activity.date), 'MMM dd, yyyy')}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
