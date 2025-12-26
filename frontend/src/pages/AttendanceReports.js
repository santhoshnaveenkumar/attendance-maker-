import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Sidebar from '../components/Sidebar';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { toast } from 'sonner';
import { FileText, Download, Filter } from 'lucide-react';
import { format } from 'date-fns';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function AttendanceReports({ user, onLogout }) {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    student_id: '',
    class_name: '',
    date_from: '',
    date_to: ''
  });

  useEffect(() => {
    fetchRecords();
  }, []);

  const fetchRecords = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.student_id) params.append('student_id', filters.student_id);
      if (filters.class_name) params.append('class_name', filters.class_name);
      if (filters.date_from) params.append('date_from', new Date(filters.date_from).toISOString());
      if (filters.date_to) params.append('date_to', new Date(filters.date_to).toISOString());

      const response = await axios.get(`${API}/attendance?${params.toString()}`);
      setRecords(response.data.records || []);
    } catch (error) {
      toast.error('Failed to fetch attendance records');
    } finally {
      setLoading(false);
    }
  };

  const exportToCSV = () => {
    if (records.length === 0) {
      toast.error('No records to export');
      return;
    }

    const headers = ['Student ID', 'Student Name', 'Class', 'Date', 'Time', 'Confidence'];
    const rows = records.map(r => [
      r.student_id,
      r.student_name,
      r.class_name,
      format(new Date(r.timestamp), 'yyyy-MM-dd'),
      format(new Date(r.timestamp), 'HH:mm:ss'),
      `${(r.confidence * 100).toFixed(1)}%`
    ]);

    const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance-report-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    a.click();
    toast.success('Report exported successfully');
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar user={user} onLogout={onLogout} role="faculty" />

      <main className="flex-1 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="mb-8 flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold text-slate-900" style={{ fontFamily: 'Manrope' }}>
                Attendance Reports
              </h1>
              <p className="text-slate-600 mt-2">View and export attendance records</p>
            </div>
            <Button
              data-testid="export-csv-btn"
              onClick={exportToCSV}
              className="h-11 px-6 bg-green-600 hover:bg-green-700 text-white"
            >
              <Download className="mr-2 h-4 w-4" />
              Export CSV
            </Button>
          </div>

          {/* Filters */}
          <Card className="mb-6 border-slate-200 bg-white shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <Filter className="w-5 h-5" />
                Filter Records
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Input
                  data-testid="filter-student-id"
                  type="text"
                  placeholder="Student ID"
                  value={filters.student_id}
                  onChange={(e) => setFilters({ ...filters, student_id: e.target.value })}
                  className="h-11"
                />
                <Input
                  data-testid="filter-class-name"
                  type="text"
                  placeholder="Class Name"
                  value={filters.class_name}
                  onChange={(e) => setFilters({ ...filters, class_name: e.target.value })}
                  className="h-11"
                />
                <Input
                  data-testid="filter-date-from"
                  type="date"
                  value={filters.date_from}
                  onChange={(e) => setFilters({ ...filters, date_from: e.target.value })}
                  className="h-11"
                />
                <Input
                  data-testid="filter-date-to"
                  type="date"
                  value={filters.date_to}
                  onChange={(e) => setFilters({ ...filters, date_to: e.target.value })}
                  className="h-11"
                />
              </div>
              <Button
                data-testid="apply-filters-btn"
                onClick={fetchRecords}
                disabled={loading}
                className="mt-4 h-11 px-8 bg-blue-600 hover:bg-blue-700 text-white"
              >
                {loading ? <div className="loading-spinner" /> : 'Apply Filters'}
              </Button>
            </CardContent>
          </Card>

          {/* Records Table */}
          <Card className="border-slate-200 bg-white shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <FileText className="w-5 h-5" />
                Attendance Records ({records.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex justify-center items-center h-64">
                  <div className="loading-spinner" />
                </div>
              ) : records.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-slate-500">No attendance records found</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Student ID</TableHead>
                        <TableHead>Student Name</TableHead>
                        <TableHead>Class</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Time</TableHead>
                        <TableHead>Confidence</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {records.map((record, idx) => (
                        <TableRow key={idx} data-testid="attendance-record-row">
                          <TableCell className="font-medium">{record.student_id}</TableCell>
                          <TableCell>{record.student_name}</TableCell>
                          <TableCell>{record.class_name}</TableCell>
                          <TableCell>
                            {format(new Date(record.timestamp), 'MMM dd, yyyy')}
                          </TableCell>
                          <TableCell>
                            {format(new Date(record.timestamp), 'HH:mm:ss')}
                          </TableCell>
                          <TableCell>
                            <span className="px-2 py-1 bg-green-100 text-green-700 rounded text-sm">
                              {(record.confidence * 100).toFixed(1)}%
                            </span>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
