import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import Sidebar from '../components/Sidebar';
import { Users, UserCheck, Calendar, TrendingUp } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function FacultyDashboard({ user, onLogout }) {
  const [stats, setStats] = useState(null);
  const [weekData, setWeekData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, attendanceRes] = await Promise.all([
        axios.get(`${API}/dashboard/stats`),
        axios.get(`${API}/attendance/stats`)
      ]);

      setStats(statsRes.data.stats);

      // Process week data for chart
      const weekRecords = attendanceRes.data.week_records || [];
      const dailyData = {};
      
      weekRecords.forEach(record => {
        const date = new Date(record.timestamp).toLocaleDateString('en-US', { weekday: 'short' });
        dailyData[date] = (dailyData[date] || 0) + 1;
      });

      const chartData = Object.keys(dailyData).map(day => ({
        day,
        attendance: dailyData[day]
      }));

      setWeekData(chartData);
    } catch (error) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar user={user} onLogout={onLogout} role="faculty" />

      <main className="flex-1 p-8">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-4xl font-bold text-slate-900" style={{ fontFamily: 'Manrope' }}>
              Faculty Dashboard
            </h1>
            <p className="text-slate-600 mt-2">Welcome back, {user.name}!</p>
          </div>

          {/* Stats Cards */}
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <div className="loading-spinner" />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <Card data-testid="total-students-card" className="hover-lift border-slate-200 bg-white">
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-slate-500 uppercase tracking-wide">
                          Total Students
                        </p>
                        <p className="text-3xl font-bold text-slate-900 mt-2">
                          {stats?.total_students || 0}
                        </p>
                      </div>
                      <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                        <Users className="w-6 h-6 text-blue-600" />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card data-testid="enrolled-faces-card" className="hover-lift border-slate-200 bg-white">
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-slate-500 uppercase tracking-wide">
                          Enrolled Faces
                        </p>
                        <p className="text-3xl font-bold text-slate-900 mt-2">
                          {stats?.enrolled_faces || 0}
                        </p>
                      </div>
                      <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                        <UserCheck className="w-6 h-6 text-green-600" />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card data-testid="today-attendance-card" className="hover-lift border-slate-200 bg-white">
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-slate-500 uppercase tracking-wide">
                          Today's Attendance
                        </p>
                        <p className="text-3xl font-bold text-slate-900 mt-2">
                          {stats?.today_attendance || 0}
                        </p>
                      </div>
                      <div className="w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center">
                        <Calendar className="w-6 h-6 text-amber-600" />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card data-testid="total-records-card" className="hover-lift border-slate-200 bg-white">
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-slate-500 uppercase tracking-wide">
                          Total Records
                        </p>
                        <p className="text-3xl font-bold text-slate-900 mt-2">
                          {stats?.total_attendance_records || 0}
                        </p>
                      </div>
                      <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                        <TrendingUp className="w-6 h-6 text-purple-600" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                <Card className="border-slate-200 bg-white">
                  <CardHeader>
                    <CardTitle className="text-lg font-semibold text-slate-900">
                      Weekly Attendance Trend
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={250}>
                      <LineChart data={weekData}>
                        <XAxis dataKey="day" stroke="#64748b" />
                        <YAxis stroke="#64748b" />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#ffffff',
                            border: '1px solid #e2e8f0',
                            borderRadius: '8px'
                          }}
                        />
                        <Line
                          type="monotone"
                          dataKey="attendance"
                          stroke="#2563eb"
                          strokeWidth={2}
                          dot={{ fill: '#2563eb', r: 4 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                <Card className="border-slate-200 bg-white">
                  <CardHeader>
                    <CardTitle className="text-lg font-semibold text-slate-900">
                      Attendance Distribution
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={250}>
                      <BarChart data={weekData}>
                        <XAxis dataKey="day" stroke="#64748b" />
                        <YAxis stroke="#64748b" />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#ffffff',
                            border: '1px solid #e2e8f0',
                            borderRadius: '8px'
                          }}
                        />
                        <Bar dataKey="attendance" fill="#2563eb" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </div>

              {/* Quick Actions */}
              <Card className="border-slate-200 bg-white">
                <CardHeader>
                  <CardTitle className="text-lg font-semibold text-slate-900">
                    Quick Actions
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <Link to="/faculty/enroll">
                      <Button
                        data-testid="enroll-student-btn"
                        className="w-full h-20 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg"
                      >
                        Enroll Student
                      </Button>
                    </Link>
                    <Link to="/faculty/attendance">
                      <Button
                        data-testid="mark-attendance-btn"
                        className="w-full h-20 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg"
                      >
                        Mark Attendance
                      </Button>
                    </Link>
                    <Link to="/faculty/reports">
                      <Button
                        data-testid="view-reports-btn"
                        className="w-full h-20 bg-amber-600 hover:bg-amber-700 text-white font-medium rounded-lg"
                      >
                        View Reports
                      </Button>
                    </Link>
                    <Link to="/faculty/activities">
                      <Button
                        data-testid="manage-activities-btn"
                        className="w-full h-20 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-lg"
                      >
                        Manage Activities
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
