import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Button } from './ui/button';
import {
  LayoutDashboard,
  UserPlus,
  ScanFace,
  FileText,
  BookOpen,
  LogOut,
  User,
  Calendar
} from 'lucide-react';

export default function Sidebar({ user, onLogout, role }) {
  const location = useLocation();

  const facultyLinks = [
    { to: '/faculty/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/faculty/enroll', icon: UserPlus, label: 'Enroll Student' },
    { to: '/faculty/attendance', icon: ScanFace, label: 'Mark Attendance' },
    { to: '/faculty/reports', icon: FileText, label: 'Reports' },
    { to: '/faculty/activities', icon: BookOpen, label: 'Activities' }
  ];

  const studentLinks = [
    { to: '/student/dashboard', icon: User, label: 'Dashboard' },
    { to: '/student/attendance', icon: Calendar, label: 'My Attendance' },
    { to: '/student/activities', icon: BookOpen, label: 'My Activities' }
  ];

  const links = role === 'faculty' ? facultyLinks : studentLinks;

  return (
    <aside className="w-64 h-screen bg-slate-900 text-slate-300 flex flex-col border-r border-slate-800 sticky top-0">
      {/* Logo */}
      <div className="p-6 border-b border-slate-800">
        <h2 className="text-2xl font-bold text-white" style={{ fontFamily: 'Manrope' }}>
          EduScan AI
        </h2>
        <p className="text-sm text-slate-400 mt-1">
          {role === 'faculty' ? 'Faculty Portal' : 'Student Portal'}
        </p>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 p-4 space-y-2">
        {links.map((link) => {
          const Icon = link.icon;
          const isActive = location.pathname === link.to;

          return (
            <Link key={link.to} to={link.to}>
              <button
                data-testid={`nav-${link.label.toLowerCase().replace(' ', '-')}`}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-md transition-colors ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="font-medium">{link.label}</span>
              </button>
            </Link>
          );
        })}
      </nav>

      {/* User Info & Logout */}
      <div className="p-4 border-t border-slate-800">
        <div className="mb-3 px-2">
          <p className="text-sm font-medium text-white">{user.name}</p>
          <p className="text-xs text-slate-400">{user.email}</p>
        </div>
        <Button
          data-testid="logout-btn"
          onClick={onLogout}
          variant="outline"
          className="w-full flex items-center gap-2 text-slate-300 border-slate-700 hover:bg-slate-800 hover:text-white"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </Button>
      </div>
    </aside>
  );
}
