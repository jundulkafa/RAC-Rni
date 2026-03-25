/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LayoutDashboard, 
  ClipboardList, 
  Users, 
  Settings, 
  Bell, 
  LogOut, 
  Search, 
  Plus, 
  Filter,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  Clock,
  BarChart3,
  UserCircle,
  Menu,
  X,
  Download,
  Upload,
  AirVent,
  Eye,
  EyeOff,
  CheckCircle,
  TrendingUp,
  Award
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  Legend,
  Cell,
  PieChart,
  Pie
} from 'recharts';
import { cn } from './utils';
import { Role, User, Task, Attendance } from './types';

// --- Components ---

const GlassCard = ({ children, className, delay = 0 }: { children: React.ReactNode, className?: string, delay?: number }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.5, delay }}
    className={cn(
      "bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-6 shadow-xl",
      className
    )}
  >
    {children}
  </motion.div>
);

const SidebarItem = ({ icon: Icon, label, active, onClick }: { icon: any, label: string, active?: boolean, onClick: () => void }) => (
  <button
    onClick={onClick}
    className={cn(
      "flex items-center gap-3 w-full px-4 py-3 rounded-xl transition-all duration-300",
      active 
        ? "bg-blue-600 text-white shadow-lg shadow-blue-500/30" 
        : "text-gray-400 hover:bg-white/5 hover:text-white"
    )}
  >
    <Icon size={20} />
    <span className="font-medium">{label}</span>
  </button>
);

const StatCard = ({ label, value, icon: Icon, color, trend }: { label: string, value: string | number, icon: any, color: string, trend?: string }) => (
  <GlassCard className="flex items-center justify-between">
    <div>
      <p className="text-gray-400 text-sm font-medium uppercase tracking-wider">{label}</p>
      <h3 className="text-3xl font-bold mt-1 text-white">{value}</h3>
      {trend && <p className="text-xs text-green-400 mt-2 font-medium">{trend}</p>}
    </div>
    <div className={cn("p-4 rounded-2xl", color)}>
      <Icon size={24} className="text-white" />
    </div>
  </GlassCard>
);

// --- Main App ---

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [loginData, setLoginData] = useState({ employeeId: '', password: '' });
  const [loginColors, setLoginColors] = useState({ id: '#3b82f6', pw: '#3b82f6' });

  const getRandomColor = () => {
    const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4'];
    return colors[Math.floor(Math.random() * colors.length)];
  };

  const handleIdChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setLoginData({ ...loginData, employeeId: e.target.value });
    setLoginColors({ ...loginColors, id: getRandomColor() });
  };

  const handlePwChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setLoginData({ ...loginData, password: e.target.value });
    setLoginColors({ ...loginColors, pw: getRandomColor() });
  };
  const [tasks, setTasks] = useState<Task[]>([]);
  const [staffList, setStaffList] = useState<User[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [aiInsights, setAiInsights] = useState<{urgency?: string, reason?: string, delayPrediction?: any} | null>(null);

  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<User | null>(null);
  const [viewingStaff, setViewingStaff] = useState<User | null>(null);
  const [staffToDelete, setStaffToDelete] = useState<string | null>(null);
  const [newStaff, setNewStaff] = useState({
    employeeId: '',
    name: '',
    role: 'TECHNICIAN' as Role,
    password: '',
    avatar: '',
    supervisorId: ''
  });

  useEffect(() => {
    const token = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');
    if (token && savedUser) {
      try {
        setUser(JSON.parse(savedUser));
        setIsLoggedIn(true);
        fetchTasks(token);
        const userObj = JSON.parse(savedUser);
        if (['SUPER_ADMIN', 'HOD', 'IN_CHARGE', 'ENGINEER', 'OFFICER'].includes(userObj.role)) {
          fetchStaff(token);
        }
      } catch (err) {
        console.error('Failed to parse saved user:', err);
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
    }
  }, []);

  const fetchStaff = async (token: string) => {
    try {
      const res = await fetch('/api/users', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({ error: 'Unknown error' }));
        console.error('Fetch staff failed:', errorData);
        return;
      }
      const data = await res.json();
      if (Array.isArray(data)) {
        setStaffList(data);
      }
    } catch (err) {
      console.error('Fetch staff error:', err);
    }
  };

  const fetchAttendance = async (token: string) => {
    try {
      const res = await fetch('/api/attendance', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setAttendance(data);
      }
    } catch (err) {
      console.error('Fetch attendance error:', err);
    }
  };

  const handleUpdateAttendance = async (technicianId: string, status: string) => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch('/api/attendance', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ technicianId, status })
      });
      if (res.ok) {
        fetchAttendance(token!);
      }
    } catch (err) {
      console.error('Update attendance error:', err);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 1024 * 1024) { // 1MB limit
        alert("File is too large. Please choose an image under 1MB.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewStaff({ ...newStaff, avatar: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleStaffSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const token = localStorage.getItem('token');
      const url = editingStaff ? `/api/users/${editingStaff.id}` : '/api/users';
      const method = editingStaff ? 'PUT' : 'POST';
      
      const res = await fetch(url, {
        method,
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(newStaff)
      });
      
      if (res.ok) {
        setIsStaffModalOpen(false);
        setEditingStaff(null);
        setNewStaff({ employeeId: '', name: '', role: 'TECHNICIAN', password: '', avatar: '', supervisorId: '' });
        fetchStaff(token!);
      } else {
        const errorData = await res.json().catch(() => ({ error: 'Failed to save staff' }));
        alert(errorData.error || 'Failed to save staff');
      }
    } catch (err) {
      console.error('Staff submit error:', err);
      alert('An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteStaff = async (id: string) => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/users/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setStaffToDelete(null);
        fetchStaff(token!);
      } else {
        const errorData = await res.json().catch(() => ({ error: 'Failed to delete staff' }));
        alert(errorData.error || 'Failed to delete staff');
      }
    } catch (err) {
      console.error('Delete staff error:', err);
      alert('An unexpected error occurred');
    }
  };

  const handleBackup = async () => {
    try {
      console.log('Initiating backup...');
      const token = localStorage.getItem('token');
      const res = await fetch('/api/system/backup', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) {
        throw new Error('Failed to fetch backup');
      }
      const data = await res.json();
      console.log('Backup data received:', data);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `daily_work_update_backup_${new Date().toISOString().slice(0,10)}.json`;
      a.click();
      console.log('Backup download triggered');
    } catch (err) {
      console.error('Backup error:', err);
      alert('Failed to download backup');
    }
  };

  const [isRestoreConfirmOpen, setIsRestoreConfirmOpen] = useState(false);
  const [pendingRestoreFile, setPendingRestoreFile] = useState<File | null>(null);

  const handleRestoreClick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPendingRestoreFile(file);
    setIsRestoreConfirmOpen(true);
  };

  const executeRestore = async () => {
    if (!pendingRestoreFile) return;
    setIsRestoreConfirmOpen(false);
    setIsLoading(true);
    try {
      const reader = new FileReader();
      reader.onload = async (event) => {
        try {
          const content = event.target?.result as string;
          const backupData = JSON.parse(content);
          
          if (!backupData.users || !Array.isArray(backupData.users)) {
            throw new Error('Invalid backup file: users array is missing or invalid');
          }

          const token = localStorage.getItem('token');
          if (!token) throw new Error('No authentication token found. Please log in again.');
          
          const res = await fetch('/api/system/restore', {
            method: 'POST',
            headers: { 
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(backupData)
          });

          if (!res.ok) {
            const error = await res.json().catch(() => ({ error: 'Unknown server error' }));
            throw new Error(error.error || 'Failed to restore system');
          }

          const result = await res.json();
          alert(`${result.message}. Restored ${result.userCount} users and ${result.taskCount} tasks. The application will now reload.`);
          window.location.reload();
        } catch (err) {
          console.error('Restore processing error:', err);
          alert('Failed to restore: ' + (err instanceof Error ? err.message : 'Invalid backup file format'));
          setIsLoading(false);
        }
      };
      reader.readAsText(pendingRestoreFile);
    } catch (err) {
      console.error('Restore setup error:', err);
      alert('An error occurred during restoration setup');
      setIsLoading(false);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
      setPendingRestoreFile(null);
    }
  };

  const fetchAiInsights = async (taskDetails: string) => {
    try {
      // This would normally be a backend call that uses the gemini service
      // For demo purposes, we'll simulate the AI response if the API key is missing
      // or call it if available.
      if (!process.env.GEMINI_API_KEY) {
        setAiInsights({
          urgency: 'URGENT',
          reason: 'High volume of similar requests in the last 24 hours.',
          delayPrediction: { isLikelyDelayed: true, probability: 0.75 }
        });
        return;
      }
      // Actual implementation would go here
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (tasks.length > 0) {
      fetchAiInsights(tasks[0].details);
    }
  }, [tasks]);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token && (activeTab === 'staff' || activeTab === 'analytics' || activeTab === 'attendance')) {
      fetchStaff(token);
      if (activeTab === 'attendance') {
        fetchAttendance(token);
      }
    }
  }, [activeTab]);

  // Login Handler
  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setIsLoggedIn(false);
    setUser(null);
    setTasks([]);
    setStaffList([]);
  };

  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      console.log('Attempting login with:', loginData.employeeId);
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loginData)
      });
      
      const contentType = res.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        const text = await res.text();
        console.error('Non-JSON response:', text);
        throw new Error('Server returned non-JSON response. Check if the API endpoint is correct.');
      }

      const data = await res.json();
      if (data.token) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        setUser(data.user);
        setIsLoggedIn(true);
        fetchTasks(data.token);
        if (['SUPER_ADMIN', 'HOD', 'IN_CHARGE', 'ENGINEER', 'OFFICER'].includes(data.user.role)) {
          fetchStaff(data.token);
        }
      } else {
        alert(data.error || 'Invalid credentials');
      }
    } catch (err) {
      console.error('Login error:', err);
      alert(err instanceof Error ? err.message : 'An unexpected error occurred during login');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchTasks = async (token: string) => {
    try {
      const res = await fetch('/api/tasks', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) {
        throw new Error('Failed to fetch tasks');
      }
      const data = await res.json();
      setTasks(data);
    } catch (err) {
      console.error('Fetch tasks error:', err);
    }
  };

  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isTaskDetailsModalOpen, setIsTaskDetailsModalOpen] = useState(false);
  const [taskRemarks, setTaskRemarks] = useState('');
  const [assignToTech, setAssignToTech] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [newTask, setNewTask] = useState({
    title: '',
    model: 'Portable',
    details: '',
    urgency: 'REGULAR',
    assignedTo: '',
    deadline: ''
  });

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (user?.role === 'TECHNICIAN') {
      alert('Technicians are not authorized to create tasks.');
      return;
    }
    setIsLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          ...newTask,
          createdBy: user?.employeeId,
          assignedBy: user?.employeeId
        })
      });
      if (res.ok) {
        setIsTaskModalOpen(false);
        fetchTasks(token!);
        setNewTask({ title: '', model: 'Portable', details: '', urgency: 'REGULAR', assignedTo: '', deadline: '' });
      } else {
        const errorData = await res.json().catch(() => ({ error: 'Failed to create task' }));
        alert(errorData.error || 'Failed to create task');
      }
    } catch (err) {
      console.error('Create task error:', err);
      alert('An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateTask = async (taskId: string, updates: Partial<Task>) => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(updates)
      });
      if (res.ok) {
        fetchTasks(token!);
        setIsTaskDetailsModalOpen(false);
      } else {
        const errorData = await res.json().catch(() => ({ error: 'Failed to update task' }));
        alert(errorData.error || 'Failed to update task');
      }
    } catch (err) {
      console.error('Update task error:', err);
      alert('An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const roles: Role[] = ['SUPER_ADMIN', 'HOD', 'IN_CHARGE', 'MODEL_MANAGER', 'ENGINEER', 'OFFICER', 'TECHNICIAN'];

  if (!isLoggedIn) {
    const titleText = "Daily Work Update";
    const subtitleText = "(RAC R&I)";

    return (
      <div className="min-h-screen flex items-center justify-center p-4 font-sans relative overflow-hidden">
        {/* Full Screen Research/Official Background */}
        <div className="absolute inset-0 z-0">
          <img 
            src="https://images.unsplash.com/photo-1581092160562-40aa08e78837?q=80&w=1920&auto=format&fit=crop" 
            alt="Research & Engineering Background" 
            className="w-full h-full object-cover brightness-[0.25] scale-105"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-blue-900/30 via-transparent to-black/80" />
          
          {/* Animated Tech Grid Overlay */}
          <div className="absolute inset-0 opacity-[0.03] pointer-events-none" 
               style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)', backgroundSize: '30px 30px' }} />
          
          {/* Floating Particles */}
          {[...Array(25)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-1 h-1 bg-blue-400/20 rounded-full"
              initial={{ 
                x: Math.random() * 1920, 
                y: Math.random() * 1080 
              }}
              animate={{ 
                y: [null, Math.random() * -150],
                opacity: [0, 0.6, 0],
                scale: [0, 1.5, 0]
              }}
              transition={{ 
                duration: Math.random() * 7 + 5, 
                repeat: Infinity, 
                ease: "easeInOut" 
              }}
            />
          ))}
        </div>

        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-md relative z-10"
        >
          <GlassCard className="p-10 border-white/10 shadow-[0_0_50px_-12px_rgba(59,130,246,0.3)] backdrop-blur-3xl bg-black/40">
            <div className="text-center mb-10">
              <motion.div 
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 260, damping: 20, delay: 0.2 }}
                whileHover={{ scale: 1.1, rotate: 10 }}
                className="w-24 h-24 bg-gradient-to-br from-blue-600/20 to-cyan-500/20 rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-[0_0_30px_-5px_rgba(59,130,246,0.5)] border border-white/10 relative group"
              >
                <div className="absolute inset-0 bg-blue-500/10 blur-2xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                <AirVent size={48} className="text-blue-400 relative z-10 drop-shadow-[0_0_10px_rgba(96,165,250,0.5)]" />
              </motion.div>
              
              <h1 className="text-3xl font-black text-white tracking-tight leading-tight mb-2">
                {titleText.split("").map((char, index) => (
                  <motion.span
                    key={index}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ 
                      delay: 0.5 + (index * 0.05),
                      duration: 0.2,
                      ease: "easeOut"
                    }}
                    className="inline-block hover:text-blue-400 transition-colors duration-300"
                  >
                    {char === " " ? "\u00A0" : char}
                  </motion.span>
                ))}
                <br/>
                <motion.span 
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.5 + (titleText.length * 0.05) + 0.3, duration: 0.5 }}
                  className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent font-bold text-2xl"
                >
                  {subtitleText}
                </motion.span>
              </h1>
              <p className="text-gray-500 mt-4 text-xs font-bold uppercase tracking-[0.3em] opacity-60">Secure Research Access</p>
            </div>

            <form onSubmit={handleLogin} className="space-y-6">
              <div className="space-y-2">
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">HRMS ID</label>
                <div className="relative group">
                  <motion.input 
                    animate={{ 
                      scale: loginData.employeeId.length > 0 ? [1, 1.01, 1] : 1,
                      borderColor: loginColors.id,
                      color: loginColors.id
                    }}
                    transition={{ duration: 0.1 }}
                    type="text" 
                    value={loginData.employeeId}
                    onChange={handleIdChange}
                    className="w-full bg-white/[0.03] border rounded-2xl px-5 py-4 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all placeholder:text-gray-700"
                    placeholder="Enter your HRMS ID"
                    required
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">Security Key</label>
                <div className="relative group">
                  <motion.input 
                    animate={{ 
                      scale: loginData.password.length > 0 ? [1, 1.01, 1] : 1,
                      borderColor: loginColors.pw,
                      color: loginColors.pw
                    }}
                    transition={{ duration: 0.1 }}
                    type={showPassword ? "text" : "password"} 
                    value={loginData.password}
                    onChange={handlePwChange}
                    className="w-full bg-white/[0.03] border rounded-2xl px-5 py-4 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all placeholder:text-gray-700 pr-12"
                    placeholder="••••••••"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-blue-400 transition-colors"
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
              </div>
              
              <motion.button 
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={isLoading}
                className="w-full bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white font-black py-4 rounded-2xl transition-all shadow-xl shadow-blue-500/20 flex items-center justify-center gap-3 mt-8"
              >
                {isLoading ? (
                  <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <span>ACCESS DASHBOARD</span>
                    <ChevronRight size={20} />
                  </>
                )}
              </motion.button>
            </form>

            <div className="mt-10 pt-8 border-t border-white/5 flex flex-col items-center justify-center gap-1 opacity-30 grayscale hover:grayscale-0 transition-all duration-500">
              <div className="text-[10px] font-bold text-gray-400 tracking-tight">Software Development by Jahid RAC R&I (38250)</div>
              <div className="text-[9px] text-gray-500 uppercase tracking-widest">Version Release : 1.1.24</div>
            </div>
          </GlassCard>
        </motion.div>
      </div>
    );
  }

  const models = ['Portable', '9K', '12K', '18K', '24K', '30K', '36K', 'General Work'];
  const urgencies = ['REGULAR', 'URGENT', 'MOST_URGENT'];

  const getAnalyticsData = () => {
    // Last 7 days trend
    const trend = Array.from({ length: 7 }).map((_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - i));
      const dateStr = date.toLocaleDateString('en-US', { weekday: 'short' });
      
      const dayTasks = tasks.filter(t => {
        const taskDate = new Date(t.completedAt || t.createdAt);
        return taskDate.toDateString() === date.toDateString();
      });

      return {
        name: dateStr,
        completed: dayTasks.filter(t => t.status === 'COMPLETED').length,
        pending: dayTasks.filter(t => t.status !== 'COMPLETED').length
      };
    });

    const performance = staffList
      .filter(s => s.role === 'TECHNICIAN' || s.role === 'OFFICER')
      .map(s => ({
        name: s.name.split(' ')[0],
        tasks: tasks.filter(t => t.assignedTo.toLowerCase() === s.name.toLowerCase() && t.status === 'COMPLETED').length
      }))
      .sort((a, b) => b.tasks - a.tasks)
      .slice(0, 5);

    const modelDistribution = models.map(m => ({
      name: m,
      value: tasks.filter(t => t.model === m).length
    })).filter(m => m.value > 0);

    return { trend, performance, modelDistribution };
  };

  const { trend, performance, modelDistribution } = getAnalyticsData();

  return (
    <div className="min-h-screen bg-[#0a0a0c] text-white font-sans flex overflow-hidden">
      {/* Confirmation Modal */}
      <AnimatePresence>
        {staffToDelete && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="w-full max-w-sm"
            >
              <GlassCard className="p-8 text-center border-red-500/30">
                <div className="w-16 h-16 bg-red-500/20 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6">
                  <AlertCircle size={32} />
                </div>
                <h3 className="text-xl font-bold mb-2">Confirm Deletion</h3>
                <p className="text-gray-400 text-sm mb-8">Are you sure you want to remove this staff member? This action cannot be undone.</p>
                <div className="flex gap-3">
                  <button 
                    onClick={() => setStaffToDelete(null)}
                    className="flex-1 py-3 bg-white/5 hover:bg-white/10 rounded-xl font-bold transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={() => handleDeleteStaff(staffToDelete)}
                    className="flex-1 py-3 bg-red-600 hover:bg-red-700 rounded-xl font-bold transition-all"
                  >
                    Delete
                  </button>
                </div>
              </GlassCard>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Profile View Modal */}
      <AnimatePresence>
        {viewingStaff && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="w-full max-w-md"
            >
              <GlassCard className="p-8">
                <div className="flex justify-end mb-4">
                  <button onClick={() => setViewingStaff(null)} className="p-2 hover:bg-white/5 rounded-lg text-gray-400">
                    <X size={24} />
                  </button>
                </div>
                <div className="flex flex-col items-center text-center">
                  <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-blue-600/30 mb-6 bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-4xl font-bold">
                    {viewingStaff.avatar ? (
                      <img src={viewingStaff.avatar} alt={viewingStaff.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      viewingStaff.name[0]
                    )}
                  </div>
                  <h2 className="text-3xl font-bold">{viewingStaff.name}</h2>
                  <p className="text-blue-400 font-mono mt-1">{viewingStaff.employeeId}</p>
                  <div className="mt-2 px-3 py-1 bg-blue-600/20 text-blue-400 text-xs font-bold rounded-full uppercase tracking-widest">
                    {viewingStaff.role.replace('_', ' ')}
                  </div>
                  
                  <div className="w-full grid grid-cols-2 gap-4 mt-10">
                    <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
                      <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Department</p>
                      <p className="font-bold">{viewingStaff.department || 'General'}</p>
                    </div>
                    <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
                      <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Status</p>
                      <p className="font-bold text-green-400">Active</p>
                    </div>
                  </div>
                  
                  <button 
                    onClick={() => setViewingStaff(null)}
                    className="w-full mt-8 py-4 bg-blue-600 hover:bg-blue-700 rounded-xl font-bold transition-all shadow-lg shadow-blue-500/30"
                  >
                    Close Profile
                  </button>
                </div>
              </GlassCard>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Staff Modal */}
      <AnimatePresence>
        {isStaffModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="w-full max-w-md"
            >
              <GlassCard className="p-8">
                <div className="flex items-center justify-between mb-8">
                  <h2 className="text-2xl font-bold">{editingStaff ? 'Edit Staff' : 'Add New Staff'}</h2>
                  <button onClick={() => { setIsStaffModalOpen(false); setEditingStaff(null); }} className="p-2 hover:bg-white/5 rounded-lg text-gray-400">
                    <X size={24} />
                  </button>
                </div>

                <form onSubmit={handleStaffSubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">Employee ID</label>
                    <input 
                      type="text" 
                      value={newStaff.employeeId}
                      onChange={(e) => setNewStaff({...newStaff, employeeId: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                      placeholder="e.g. TECH005"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">Full Name</label>
                    <input 
                      type="text" 
                      value={newStaff.name}
                      onChange={(e) => setNewStaff({...newStaff, name: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                      placeholder="e.g. John Doe"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">Profile Picture</label>
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-full overflow-hidden border border-white/10 bg-white/5 flex items-center justify-center text-xl font-bold">
                        {newStaff.avatar ? (
                          <img src={newStaff.avatar} alt="Preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        ) : (
                          <UserCircle size={32} className="text-gray-600" />
                        )}
                      </div>
                      <div className="flex-1">
                        <label className="cursor-pointer bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl px-4 py-2 text-sm font-bold transition-all inline-block">
                          Choose File
                          <input 
                            type="file" 
                            accept="image/*"
                            onChange={handleFileChange}
                            className="hidden"
                          />
                        </label>
                        <p className="text-[10px] text-gray-500 mt-1">JPG, PNG or GIF. Max 1MB.</p>
                      </div>
                      {newStaff.avatar && (
                        <button 
                          type="button"
                          onClick={() => setNewStaff({...newStaff, avatar: ''})}
                          className="text-red-500 text-xs hover:underline"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">Role</label>
                    <select 
                      value={newStaff.role}
                      onChange={(e) => setNewStaff({...newStaff, role: e.target.value as Role, supervisorId: ''})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                    >
                      {roles.map(r => <option key={r} value={r} className="bg-[#0f0f12]">{r.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                  
                  {/* Supervisor Selection */}
                  {['ENGINEER', 'OFFICER', 'TECHNICIAN'].includes(newStaff.role) && (
                    <div>
                      <label className="block text-sm font-medium text-gray-400 mb-2">
                        Supervisor ({newStaff.role === 'ENGINEER' ? 'In-Charge' : newStaff.role === 'OFFICER' ? 'Engineer' : 'Officer'})
                      </label>
                      <select 
                        value={newStaff.supervisorId}
                        onChange={(e) => setNewStaff({...newStaff, supervisorId: e.target.value})}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                        required
                      >
                        <option value="" className="bg-[#0f0f12]">Select Supervisor</option>
                        {staffList.filter(s => {
                          if (newStaff.role === 'ENGINEER') return s.role === 'IN_CHARGE';
                          if (newStaff.role === 'OFFICER') return s.role === 'ENGINEER';
                          if (newStaff.role === 'TECHNICIAN') return s.role === 'OFFICER';
                          return false;
                        }).map(s => (
                          <option key={s.id} value={s.id} className="bg-[#0f0f12]">{s.name} ({s.employeeId})</option>
                        ))}
                      </select>
                    </div>
                  )}
                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">
                      {editingStaff ? 'New Password (leave blank to keep current)' : 'Login Password'}
                    </label>
                    <input 
                      type="password" 
                      value={newStaff.password}
                      onChange={(e) => setNewStaff({...newStaff, password: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                      placeholder={editingStaff ? "••••••••" : "Set password"}
                      required={!editingStaff}
                    />
                  </div>

                  <div className="pt-4">
                    <button 
                      type="submit"
                      disabled={isLoading}
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-blue-500/30"
                    >
                      {isLoading ? "Saving..." : editingStaff ? "Update Staff" : "Add Staff"}
                    </button>
                  </div>
                </form>
              </GlassCard>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Task Modal */}
      <AnimatePresence>
        {isTaskModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="w-full max-w-2xl"
            >
              <GlassCard className="p-8">
                <div className="flex items-center justify-between mb-8">
                  <h2 className="text-2xl font-bold">Create New Task</h2>
                  <button onClick={() => setIsTaskModalOpen(false)} className="p-2 hover:bg-white/5 rounded-lg text-gray-400">
                    <X size={24} />
                  </button>
                </div>

                <form onSubmit={handleCreateTask} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-400 mb-2">Task Title</label>
                    <input 
                      type="text" 
                      value={newTask.title}
                      onChange={(e) => setNewTask({...newTask, title: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                      placeholder="e.g. Server Room AC Maintenance"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">Model</label>
                    <select 
                      value={newTask.model}
                      onChange={(e) => setNewTask({...newTask, model: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                    >
                      {models.map(m => <option key={m} value={m} className="bg-[#0f0f12]">{m}</option>)}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">Urgency</label>
                    <select 
                      value={newTask.urgency}
                      onChange={(e) => setNewTask({...newTask, urgency: e.target.value as any})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                    >
                      {urgencies.map(u => <option key={u} value={u} className="bg-[#0f0f12]">{u}</option>)}
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-400 mb-2">Task Details</label>
                    <textarea 
                      value={newTask.details}
                      onChange={(e) => setNewTask({...newTask, details: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 h-32"
                      placeholder="Describe the task requirements..."
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">Assign To</label>
                    <select 
                      value={newTask.assignedTo}
                      onChange={(e) => setNewTask({...newTask, assignedTo: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                      required
                    >
                      <option value="" className="bg-[#0f0f12]">Select Staff</option>
                      {staffList.filter(s => {
                        // Hierarchy logic:
                        // HOD can assign to anyone
                        if (user?.role === 'HOD' || user?.role === 'SUPER_ADMIN') return true;
                        // In-Charge can assign to their Engineers
                        if (user?.role === 'IN_CHARGE') return s.role === 'ENGINEER' && s.supervisorId === user.id;
                        // Engineer can assign to any Officer
                        if (user?.role === 'ENGINEER') return s.role === 'OFFICER';
                        // Officer can assign to ANY Technician (as per user request)
                        if (user?.role === 'OFFICER') return s.role === 'TECHNICIAN';
                        return false;
                      }).map(s => (
                        <option key={s.id} value={s.name} className="bg-[#0f0f12]">
                          {s.name} ({s.employeeId}) {s.supervisorId === user?.id ? '(My Team)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">Deadline</label>
                    <input 
                      type="datetime-local" 
                      value={newTask.deadline}
                      onChange={(e) => setNewTask({...newTask, deadline: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                      required
                    />
                  </div>

                  <div className="md:col-span-2 pt-4">
                    <button 
                      type="submit"
                      disabled={isLoading}
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-blue-500/30"
                    >
                      {isLoading ? "Creating Task..." : "Create Task"}
                    </button>
                  </div>
                </form>
              </GlassCard>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Sidebar */}
      <motion.aside 
        initial={false}
        animate={{ width: isSidebarOpen ? 280 : 0, opacity: isSidebarOpen ? 1 : 0 }}
        className="h-screen bg-[#0f0f12] border-r border-white/5 flex flex-col relative z-30"
      >
        <div className="p-6 flex items-center gap-3 mb-8">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/20">
            <AirVent size={20} />
          </div>
          <span className="font-bold text-xl tracking-tight uppercase">Daily Work Update</span>
        </div>

        <nav className="flex-1 px-4 space-y-2">
          <SidebarItem 
            icon={LayoutDashboard} 
            label="Dashboard" 
            active={activeTab === 'dashboard'} 
            onClick={() => setActiveTab('dashboard')} 
          />
          <SidebarItem 
            icon={ClipboardList} 
            label="Tasks" 
            active={activeTab === 'tasks'} 
            onClick={() => setActiveTab('tasks')} 
          />
          {(user?.role === 'SUPER_ADMIN' || user?.role === 'HOD') && (
            <SidebarItem 
              icon={Users} 
              label="Staff Management" 
              active={activeTab === 'staff'} 
              onClick={() => setActiveTab('staff')} 
            />
          )}
          {user?.role === 'OFFICER' && (
            <>
              <SidebarItem 
                icon={ClipboardList} 
                label="Assigned Tasks" 
                active={activeTab === 'officer_tasks'} 
                onClick={() => setActiveTab('officer_tasks')} 
              />
              <SidebarItem 
                icon={CheckCircle2} 
                label="Attendance" 
                active={activeTab === 'attendance'} 
                onClick={() => setActiveTab('attendance')} 
              />
            </>
          )}
          {user?.role === 'ENGINEER' && (
            <SidebarItem 
              icon={Settings} 
              label="Technical Review" 
              active={activeTab === 'engineering'} 
              onClick={() => setActiveTab('engineering')} 
            />
          )}
          {user?.role === 'MODEL_MANAGER' && (
            <SidebarItem 
              icon={BarChart3} 
              label="Model Distribution" 
              active={activeTab === 'models'} 
              onClick={() => setActiveTab('models')} 
            />
          )}
          {user?.role === 'IN_CHARGE' && (
            <SidebarItem 
              icon={LayoutDashboard} 
              label="Section Overview" 
              active={activeTab === 'section'} 
              onClick={() => setActiveTab('section')} 
            />
          )}
          {user?.role === 'TECHNICIAN' && (
            <SidebarItem 
              icon={ClipboardList} 
              label="My Work" 
              active={activeTab === 'mywork'} 
              onClick={() => setActiveTab('mywork')} 
            />
          )}
          <SidebarItem 
            icon={BarChart3} 
            label="Analytics" 
            active={activeTab === 'analytics'} 
            onClick={() => setActiveTab('analytics')} 
          />
        </nav>

        <div className="p-4 border-t border-white/5">
          <div className="bg-white/5 rounded-2xl p-4 flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center font-bold">
              {user?.name[0]}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold truncate">{user?.name}</p>
              <p className="text-[10px] text-gray-500 uppercase tracking-wider">{user?.role.replace('_', ' ')}</p>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-4 py-3 rounded-xl text-red-400 hover:bg-red-400/10 transition-all"
          >
            <LogOut size={20} />
            <span className="font-medium">Sign Out</span>
          </button>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main className="flex-1 h-screen overflow-y-auto relative">
        {/* Header */}
        <header className="sticky top-0 z-20 bg-[#0a0a0c]/80 backdrop-blur-xl border-bottom border-white/5 px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="p-2 hover:bg-white/5 rounded-lg text-gray-400"
            >
              {isSidebarOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <h2 className="text-xl font-bold capitalize">{activeTab}</h2>
          </div>

          <div className="flex items-center gap-6">
            <div className="relative hidden md:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
              <input 
                type="text" 
                placeholder="Search tasks, staff..." 
                className="bg-white/5 border border-white/10 rounded-full pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 w-64"
              />
            </div>
            <button className="relative p-2 hover:bg-white/5 rounded-full text-gray-400">
              <Bell size={20} />
              <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-[#0a0a0c]" />
            </button>
            <div className="w-10 h-10 rounded-full bg-white/10 border border-white/20 flex items-center justify-center cursor-pointer">
              <UserCircle size={24} className="text-gray-400" />
            </div>
          </div>
        </header>

        <div className="p-8 max-w-7xl mx-auto space-y-8">
          {activeTab === 'dashboard' && (
            <>
              {/* Welcome Section */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h1 className="text-3xl font-bold">Welcome back, {user?.name.split(' ')[0]}! 👋</h1>
                  <p className="text-gray-400 mt-1">Here's what's happening in your department today.</p>
                </div>
                {user?.role !== 'TECHNICIAN' && (
                  <button 
                    onClick={() => setIsTaskModalOpen(true)}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-bold shadow-lg shadow-blue-500/20 flex items-center gap-2 transition-all"
                  >
                    <Plus size={20} />
                    New Task
                  </button>
                )}
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard label="Total Tasks" value={tasks.length} icon={ClipboardList} color="bg-blue-500" trend="+12% from last week" />
                <StatCard label="Running" value={tasks.filter(t => t.status === 'RUNNING').length} icon={Clock} color="bg-amber-500" />
                <StatCard label="Completed" value={tasks.filter(t => t.status === 'COMPLETED').length} icon={CheckCircle2} color="bg-green-500" trend="+5% from yesterday" />
                <StatCard label="Delayed" value={tasks.filter(t => t.status === 'DELAYED').length} icon={AlertCircle} color="bg-red-500" />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Recent Tasks */}
                <GlassCard className="lg:col-span-2">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-bold">Recent Tasks</h3>
                    <button className="text-blue-400 text-sm font-medium hover:underline">View All</button>
                  </div>
                  <div className="space-y-4">
                    {tasks.filter(t => {
                      if (user?.role === 'SUPER_ADMIN' || user?.role === 'HOD') return true;
                      const subordinates = staffList.filter(s => s.supervisorId === user?.id).map(s => s.name);
                      const isAssignedToMe = t.assignedTo.toLowerCase() === user?.name.toLowerCase();
                      return isAssignedToMe || subordinates.some(s => s.toLowerCase() === t.assignedTo.toLowerCase());
                    }).length > 0 ? tasks.filter(t => {
                      if (user?.role === 'SUPER_ADMIN' || user?.role === 'HOD') return true;
                      const subordinates = staffList.filter(s => s.supervisorId === user?.id).map(s => s.name);
                      const isAssignedToMe = t.assignedTo.toLowerCase() === user?.name.toLowerCase();
                      return isAssignedToMe || subordinates.some(s => s.toLowerCase() === t.assignedTo.toLowerCase());
                    }).map((task, i) => (
                      <div key={task.id} className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-xl bg-white/5 border border-white/5 hover:border-white/10 transition-all group">
                        <div className="flex items-center gap-4 flex-1">
                          <div className={cn(
                            "w-12 h-12 rounded-xl flex items-center justify-center shrink-0",
                            task.urgency === 'MOST_URGENT' ? "bg-red-500/20 text-red-500" : "bg-blue-500/20 text-blue-500"
                          )}>
                            <ClipboardList size={20} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="font-bold text-sm truncate">{task.title}</h4>
                            <p className="text-xs text-gray-500 mt-1">{task.taskId} • {task.model}</p>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-6 justify-between sm:justify-end">
                          {user?.role === 'TECHNICIAN' && task.status !== 'COMPLETED' && (
                            <div className="flex gap-2">
                              {task.status === 'PENDING' && (
                                <button 
                                  onClick={() => handleUpdateTask(task.id, { status: 'RUNNING' })}
                                  className="px-3 py-1 bg-amber-500 hover:bg-amber-600 rounded-lg font-bold text-[10px] transition-all"
                                >
                                  Start
                                </button>
                              )}
                              {task.status === 'RUNNING' && (
                                <button 
                                  onClick={() => handleUpdateTask(task.id, { status: 'COMPLETED', progress: 100, completedAt: new Date().toISOString() })}
                                  className="px-3 py-1 bg-green-600 hover:bg-green-700 rounded-lg font-bold text-[10px] transition-all"
                                >
                                  Done
                                </button>
                              )}
                            </div>
                          )}
                          <div className="text-right shrink-0">
                            <span className={cn(
                              "text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-wider",
                              task.status === 'RUNNING' ? "bg-amber-500/20 text-amber-500" : 
                              task.status === 'COMPLETED' ? "bg-green-500/20 text-green-500" :
                              "bg-blue-500/20 text-blue-500"
                            )}>
                              {task.status}
                            </span>
                            <p className="text-xs text-gray-500 mt-2">{task.progress}% Complete</p>
                          </div>
                        </div>
                      </div>
                    )) : (
                      <div className="py-12 text-center">
                        <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4">
                          <ClipboardList size={24} className="text-gray-600" />
                        </div>
                        <p className="text-gray-500">No tasks found. Create one to get started.</p>
                      </div>
                    )}
                  </div>
                </GlassCard>

                {/* AI Insights */}
                <GlassCard className="bg-gradient-to-br from-indigo-600/20 to-purple-600/20 border-indigo-500/30">
                  <div className="flex items-center gap-2 mb-6">
                    <div className="p-2 bg-indigo-500 rounded-lg">
                      <BarChart3 size={18} />
                    </div>
                    <h3 className="text-lg font-bold">AI Smart Insights</h3>
                  </div>
                  <div className="space-y-6">
                    <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                      <p className="text-xs text-indigo-300 font-bold uppercase tracking-widest mb-2">Priority Detection</p>
                      <p className="text-sm text-gray-300">{aiInsights?.reason || "Analyzing task patterns for priority optimization..."}</p>
                    </div>
                    <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                      <p className="text-xs text-purple-300 font-bold uppercase tracking-widest mb-2">Delay Prediction</p>
                      <p className="text-sm text-gray-300">
                        {aiInsights?.delayPrediction 
                          ? `Task #${tasks[0]?.taskId} has a ${Math.round(aiInsights.delayPrediction.probability * 100)}% probability of delay.` 
                          : "Monitoring deadlines for potential bottlenecks..."}
                      </p>
                    </div>
                    <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                      <p className="text-xs text-green-300 font-bold uppercase tracking-widest mb-2">Efficiency Tip</p>
                      <p className="text-sm text-gray-300">Technician Mike is currently free and has the best completion rate for 12K models.</p>
                    </div>
                  </div>
                </GlassCard>
              </div>
            </>
          )}

          {activeTab === 'tasks' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold">Task Management</h1>
                <div className="flex gap-3">
                  {user?.role === 'SUPER_ADMIN' && (
                    <>
                      <button 
                        onClick={() => fileInputRef.current?.click()}
                        className="bg-white/5 hover:bg-white/10 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 transition-all border border-white/10"
                      >
                        <Upload size={20} />
                        Restore System
                      </button>
                      <button 
                        onClick={handleBackup}
                        className="bg-white/5 hover:bg-white/10 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 transition-all border border-white/10"
                      >
                        <Download size={20} />
                        Backup System
                      </button>
                    </>
                  )}
                  <button className="p-3 bg-white/5 border border-white/10 rounded-xl text-gray-400 hover:text-white transition-all">
                    <Filter size={20} />
                  </button>
                  {user?.role !== 'TECHNICIAN' && (
                    <button 
                      onClick={() => setIsTaskModalOpen(true)}
                      className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 transition-all"
                    >
                      <Plus size={20} />
                      Create Task
                    </button>
                  )}
                </div>
              </div>

              <GlassCard>
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-white/5 text-gray-400 text-xs uppercase tracking-widest">
                        <th className="px-4 py-4 font-medium">Task ID</th>
                        <th className="px-4 py-4 font-medium">Title</th>
                        <th className="px-4 py-4 font-medium">Model</th>
                        <th className="px-4 py-4 font-medium">Urgency</th>
                        <th className="px-4 py-4 font-medium">Status</th>
                        <th className="px-4 py-4 font-medium">Progress</th>
                        <th className="px-4 py-4 font-medium text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {tasks.filter(t => {
                        if (user?.role === 'SUPER_ADMIN' || user?.role === 'HOD') return true;
                        const subordinates = staffList.filter(s => s.supervisorId === user?.id).map(s => s.name);
                        return t.assignedTo === user?.name || subordinates.includes(t.assignedTo);
                      }).map(task => (
                        <tr key={task.id} className="hover:bg-white/5 transition-all group">
                          <td className="px-4 py-4 text-sm font-mono text-blue-400">{task.taskId}</td>
                          <td className="px-4 py-4">
                            <p className="text-sm font-bold">{task.title}</p>
                            <p className="text-[10px] text-gray-500 mt-1">Assigned to: {task.assignedTo}</p>
                          </td>
                          <td className="px-4 py-4 text-sm">{task.model}</td>
                          <td className="px-4 py-4">
                            <span className={cn(
                              "text-[10px] font-bold px-2 py-1 rounded-full",
                              task.urgency === 'MOST_URGENT' ? "bg-red-500/20 text-red-500" : 
                              task.urgency === 'URGENT' ? "bg-amber-500/20 text-amber-500" : "bg-blue-500/20 text-blue-500"
                            )}>
                              {task.urgency}
                            </span>
                          </td>
                          <td className="px-4 py-4">
                            <span className="text-xs">{task.status}</span>
                          </td>
                          <td className="px-4 py-4">
                            <div className="w-24 bg-white/10 h-1.5 rounded-full overflow-hidden">
                              <motion.div 
                                initial={{ width: 0 }}
                                animate={{ width: `${task.progress}%` }}
                                className="h-full bg-blue-500"
                              />
                            </div>
                          </td>
                          <td className="px-4 py-4 text-right">
                            <button 
                              onClick={() => {
                                setSelectedTask(task);
                                setTaskRemarks(task.remarks || '');
                                setAssignToTech('');
                                setIsTaskDetailsModalOpen(true);
                              }}
                              className="p-2 hover:bg-white/10 rounded-lg text-gray-400 transition-all flex items-center gap-2 ml-auto"
                            >
                              <span className="text-[10px] font-bold uppercase tracking-wider">View/Remarks</span>
                              <ChevronRight size={18} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </GlassCard>
            </div>
          )}

          {activeTab === 'staff' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold">Staff Management</h1>
                <div className="flex gap-3">
                  {user?.role === 'SUPER_ADMIN' && (
                    <>
                      <button 
                        onClick={() => fileInputRef.current?.click()}
                        className="bg-white/5 hover:bg-white/10 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 transition-all border border-white/10"
                      >
                        <Upload size={20} />
                        Restore System
                      </button>
                      <button 
                        onClick={handleBackup}
                        className="bg-white/5 hover:bg-white/10 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 transition-all border border-white/10"
                      >
                        <Download size={20} />
                        Backup System
                      </button>
                    </>
                  )}
                  <button 
                    onClick={() => {
                      setEditingStaff(null);
                      setNewStaff({ employeeId: '', name: '', role: 'TECHNICIAN', password: '', avatar: '', supervisorId: '' });
                      setIsStaffModalOpen(true);
                    }}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 transition-all"
                  >
                    <Plus size={20} />
                    Add Staff
                  </button>
                </div>
              </div>

              {user?.role === 'OFFICER' && (
                <div className="mb-4">
                  <h2 className="text-xl font-bold mb-4 text-blue-400">My Team Technicians</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {staffList.filter(s => s.supervisorId === user.id).map((staff, i) => {
                      const isWorking = tasks.some(t => t.assignedTo === staff.name && (t.status === 'PENDING' || t.status === 'RUNNING'));
                      return (
                        <GlassCard key={staff.id} className="flex flex-col items-center text-center relative group">
                          <div className="absolute top-4 left-4">
                            <span className={cn(
                              "text-[10px] font-bold px-2 py-1 rounded-full",
                              isWorking ? "bg-amber-500/20 text-amber-500" : "bg-green-500/20 text-green-500"
                            )}>
                              {isWorking ? 'WORKING' : 'FREE'}
                            </span>
                          </div>
                          <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-white/10 mb-4 bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-2xl font-bold">
                            {staff.avatar ? (
                              <img src={staff.avatar} alt={staff.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            ) : (
                              staff.name[0]
                            )}
                          </div>
                          <h3 className="text-lg font-bold text-white">{staff.name}</h3>
                          <p className="text-xs text-gray-400 mb-1">{staff.role}</p>
                          <p className="text-[10px] text-blue-400 font-mono">{staff.employeeId}</p>
                        </GlassCard>
                      );
                    })}
                  </div>
                  
                  <h2 className="text-xl font-bold mt-12 mb-4 text-gray-400">Other Team Technicians</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {staffList.filter(s => s.role === 'TECHNICIAN' && s.supervisorId !== user.id).map((staff, i) => {
                      const isWorking = tasks.some(t => t.assignedTo === staff.name && (t.status === 'PENDING' || t.status === 'RUNNING'));
                      return (
                        <GlassCard key={staff.id} className="flex flex-col items-center text-center relative group opacity-70 hover:opacity-100 transition-all">
                          <div className="absolute top-4 left-4">
                            <span className={cn(
                              "text-[10px] font-bold px-2 py-1 rounded-full",
                              isWorking ? "bg-amber-500/20 text-amber-500" : "bg-green-500/20 text-green-500"
                            )}>
                              {isWorking ? 'WORKING' : 'FREE'}
                            </span>
                          </div>
                          <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-white/10 mb-4 bg-gray-700 flex items-center justify-center text-2xl font-bold">
                            {staff.avatar ? (
                              <img src={staff.avatar} alt={staff.name} className="w-full h-full object-cover grayscale" referrerPolicy="no-referrer" />
                            ) : (
                              staff.name[0]
                            )}
                          </div>
                          <h3 className="text-lg font-bold text-white">{staff.name}</h3>
                          <p className="text-xs text-gray-400 mb-1">{staff.role}</p>
                          <p className="text-[10px] text-blue-400 font-mono">{staff.employeeId}</p>
                        </GlassCard>
                      );
                    })}
                  </div>
                </div>
              )}

              {user?.role !== 'OFFICER' && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {staffList.map((staff, i) => (
                    <GlassCard key={staff.id} className="flex flex-col items-center text-center relative group">
                      <div className="absolute top-4 right-4 flex gap-2">
                        <button 
                          onClick={() => {
                            setEditingStaff(staff);
                            setNewStaff({ 
                              employeeId: staff.employeeId, 
                              name: staff.name, 
                              role: staff.role,
                              password: '',
                              avatar: staff.avatar || '',
                              supervisorId: staff.supervisorId || ''
                            });
                            setIsStaffModalOpen(true);
                          }}
                          className="p-2 bg-white/10 hover:bg-blue-600 rounded-lg transition-all text-white"
                        >
                          <Settings size={14} />
                        </button>
                        <button 
                          onClick={() => setStaffToDelete(staff.id)}
                          className="p-2 bg-white/10 hover:bg-red-600 rounded-lg transition-all text-white"
                        >
                          <X size={14} />
                        </button>
                      </div>
                      <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-white/10 mb-4 bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-2xl font-bold">
                        {staff.avatar ? (
                          <img src={staff.avatar} alt={staff.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        ) : (
                          staff.name[0]
                        )}
                      </div>
                      <h3 className="text-xl font-bold">{staff.name}</h3>
                      <p className="text-[10px] text-gray-500 uppercase tracking-widest mt-1">{staff.role.replace('_', ' ')}</p>
                      <p className="text-xs text-gray-400 mt-1">{staff.employeeId}</p>
                      
                      {staff.supervisorId && (
                        <p className="text-[10px] text-blue-400 mt-2">
                          Under: {staffList.find(s => s.id === staff.supervisorId)?.name || 'Unknown'}
                        </p>
                      )}
                      
                      <div className="w-full mt-8">
                        <div className="bg-white/5 p-3 rounded-xl text-center">
                          <p className="text-xs text-gray-400">Status</p>
                          <p className="text-sm font-bold text-green-400">Active</p>
                        </div>
                      </div>

                      <button 
                        onClick={() => setViewingStaff(staff)}
                        className="w-full mt-6 py-3 border border-white/10 rounded-xl text-sm font-bold hover:bg-white/5 transition-all"
                      >
                        View Profile
                      </button>
                    </GlassCard>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'officer_tasks' && (
            <div className="space-y-6">
              <h1 className="text-3xl font-bold">My Assigned Tasks</h1>
              <div className="grid grid-cols-1 gap-6">
                {tasks.filter(t => t.assignedTo === user?.name).map(task => (
                  <GlassCard key={task.id} className="flex flex-col md:flex-row gap-6 items-center">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="text-xs font-mono text-blue-400">{task.taskId}</span>
                        <span className={cn(
                          "text-[10px] font-bold px-2 py-0.5 rounded-full uppercase",
                          task.urgency === 'MOST_URGENT' ? "bg-red-500/20 text-red-500" : "bg-blue-500/20 text-blue-500"
                        )}>
                          {task.urgency}
                        </span>
                      </div>
                      <h3 className="text-xl font-bold">{task.title}</h3>
                      <p className="text-sm text-gray-400 mt-1">{task.details}</p>
                      <div className="flex items-center gap-4 mt-4 text-xs text-gray-500">
                        <span className="flex items-center gap-1"><Clock size={12} /> Deadline: {new Date(task.deadline).toLocaleString()}</span>
                        <span className="flex items-center gap-1"><UserCircle size={12} /> From: {task.assignedBy}</span>
                      </div>
                    </div>
                    <div className="flex flex-col gap-2 min-w-[150px]">
                      <div className="text-center mb-2">
                        <p className="text-[10px] text-gray-500 uppercase mb-1">Status</p>
                        <span className="text-sm font-bold text-amber-500">{task.status}</span>
                      </div>
                      <button className="w-full py-2 bg-blue-600 rounded-xl font-bold text-sm hover:bg-blue-700 transition-all">Update Progress</button>
                    </div>
                  </GlassCard>
                ))}
                {tasks.filter(t => t.assignedTo === user?.name).length === 0 && (
                   <div className="py-20 text-center bg-white/5 rounded-3xl border border-dashed border-white/10">
                     <p className="text-gray-500">No tasks assigned to you yet.</p>
                   </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'attendance' && (
            <div className="space-y-6">
              <h1 className="text-3xl font-bold">Technician Attendance</h1>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {staffList
                  .filter(s => s.role === 'TECHNICIAN')
                  .map((tech, i) => {
                    const techAttendance = attendance.find(a => a.technicianId === tech.employeeId);
                    return (
                      <GlassCard key={tech.id} className="flex flex-col">
                        <div className="flex items-center gap-4 mb-6">
                          <div className="w-12 h-12 bg-white/10 rounded-full flex items-center justify-center font-bold">
                            {tech.name[0]}
                          </div>
                          <div>
                            <h3 className="font-bold">{tech.name}</h3>
                            <p className="text-xs text-gray-500">{tech.employeeId}</p>
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-2">
                          {[
                            { label: 'PRESENT', value: 'PRESENT' },
                            { label: 'ABSENT', value: 'ABSENT' },
                            { label: 'LEAVE', value: 'LEAVE' },
                            { label: 'SHORT-LEAVE', value: 'SHORT_LEAVE' }
                          ].map(opt => (
                            <button 
                              key={opt.value}
                              onClick={() => handleUpdateAttendance(tech.employeeId, opt.value)}
                              className={cn(
                                "py-2 rounded-lg text-[10px] font-bold transition-all",
                                techAttendance?.status === opt.value 
                                  ? "bg-blue-600 text-white" 
                                  : "bg-white/5 text-gray-500 hover:bg-white/10"
                              )}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </GlassCard>
                    );
                  })}
                {staffList.filter(s => s.role === 'TECHNICIAN').length === 0 && (
                  <div className="col-span-full py-20 text-center bg-white/5 rounded-3xl border border-dashed border-white/10">
                    <p className="text-gray-500">No technicians found in the system.</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'engineering' && (
            <div className="space-y-6">
              <h1 className="text-3xl font-bold">Technical Engineering Panel</h1>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <GlassCard>
                  <h3 className="text-lg font-bold mb-4">Pending Technical Reviews</h3>
                  <div className="space-y-3">
                    {[1, 2].map(i => (
                      <div key={i} className="p-4 bg-white/5 rounded-xl border border-white/5 flex items-center justify-between">
                        <div>
                          <p className="font-bold text-sm">Task #20240325-00{i}</p>
                          <p className="text-xs text-gray-500">Requires technical validation</p>
                        </div>
                        <button className="text-xs bg-blue-600 px-3 py-1 rounded-lg">Review</button>
                      </div>
                    ))}
                  </div>
                </GlassCard>
                <GlassCard>
                  <h3 className="text-lg font-bold mb-4">System Health</h3>
                  <div className="space-y-4">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-400">Server Load</span>
                      <span className="text-green-400">Optimal (12%)</span>
                    </div>
                    <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden">
                      <div className="bg-green-500 h-full w-[12%]" />
                    </div>
                  </div>
                </GlassCard>
              </div>
            </div>
          )}

          {activeTab === 'models' && (
            <div className="space-y-6">
              <h1 className="text-3xl font-bold">Model Distribution</h1>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {['Portable', '9K', '12K'].map(m => (
                  <GlassCard key={m}>
                    <h3 className="text-xl font-bold">{m} Series</h3>
                    <p className="text-3xl font-bold mt-4">14 <span className="text-sm text-gray-500 font-normal">Active</span></p>
                    <div className="mt-6 pt-6 border-t border-white/5">
                      <button className="w-full py-2 bg-white/5 rounded-lg text-xs font-bold">View Details</button>
                    </div>
                  </GlassCard>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'section' && (
            <div className="space-y-6">
              <h1 className="text-3xl font-bold">Section In-Charge Overview</h1>
              <GlassCard>
                <h3 className="text-lg font-bold mb-6">Section A Performance</h3>
                <div className="h-64 flex items-center justify-center border border-dashed border-white/10 rounded-2xl">
                  <p className="text-gray-500">Section KPI Visualization</p>
                </div>
              </GlassCard>
            </div>
          )}

          {activeTab === 'mywork' && (
            <div className="space-y-6">
              <h1 className="text-3xl font-bold">Technician Workspace</h1>
              <div className="grid grid-cols-1 gap-6">
                {tasks.filter(t => t.assignedTo.toLowerCase() === user?.name?.toLowerCase()).map(task => (
                  <GlassCard key={task.id} className="flex flex-col md:flex-row gap-6 items-center">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-xl font-bold">{task.title}</h3>
                        <span className={cn(
                          "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                          task.status === 'PENDING' ? "bg-gray-500/20 text-gray-400" :
                          task.status === 'RUNNING' ? "bg-amber-500/20 text-amber-500" :
                          task.status === 'COMPLETED' ? "bg-green-500/20 text-green-500" :
                          "bg-red-500/20 text-red-500"
                        )}>
                          {task.status}
                        </span>
                      </div>
                      <p className="text-sm text-gray-400 mt-1">{task.details}</p>
                      <div className="flex items-center gap-4 mt-4 text-xs text-gray-500">
                        <div className="flex items-center gap-1">
                          <Clock size={14} />
                          <span>Deadline: {new Date(task.deadline).toLocaleString()}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <AlertCircle size={14} />
                          <span className="capitalize">{task.urgency.toLowerCase()}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-4">
                      {task.status === 'PENDING' && (
                        <button 
                          onClick={() => handleUpdateTask(task.id, { status: 'RUNNING' })}
                          className="px-6 py-2 bg-amber-500 hover:bg-amber-600 rounded-xl font-bold text-sm transition-all shadow-lg shadow-amber-500/20"
                        >
                          Start Work
                        </button>
                      )}
                      {task.status === 'RUNNING' && (
                        <button 
                          onClick={() => handleUpdateTask(task.id, { status: 'COMPLETED', progress: 100, completedAt: new Date().toISOString() })}
                          className="px-6 py-2 bg-green-600 hover:bg-green-700 rounded-xl font-bold text-sm transition-all shadow-lg shadow-green-500/20"
                        >
                          Mark Done
                        </button>
                      )}
                      {task.status === 'COMPLETED' && (
                        <div className="flex items-center gap-2 text-green-500 font-bold">
                          <CheckCircle2 size={20} />
                          <span>Completed</span>
                        </div>
                      )}
                    </div>
                  </GlassCard>
                ))}
                {tasks.filter(t => t.assignedTo.toLowerCase() === user?.name?.toLowerCase()).length === 0 && (
                   <div className="py-20 text-center bg-white/5 rounded-3xl border border-dashed border-white/10">
                     <p className="text-gray-500">No tasks assigned to you yet.</p>
                   </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'analytics' && (
            <div className="space-y-8 pb-12">
              <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold">Department Analytics</h1>
                <div className="flex items-center gap-2 text-xs text-gray-400">
                  <Clock size={14} />
                  <span>Last updated: {new Date().toLocaleTimeString()}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Task Completion Trend */}
                <GlassCard className="h-[450px] flex flex-col">
                  <div className="flex items-center gap-2 mb-6">
                    <TrendingUp className="text-blue-500" size={20} />
                    <h3 className="text-lg font-bold">Weekly Task Trend</h3>
                  </div>
                  <div className="flex-1 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={trend}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                        <XAxis 
                          dataKey="name" 
                          stroke="#94a3b8" 
                          fontSize={12} 
                          tickLine={false} 
                          axisLine={false} 
                        />
                        <YAxis 
                          stroke="#94a3b8" 
                          fontSize={12} 
                          tickLine={false} 
                          axisLine={false} 
                        />
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '12px', fontSize: '12px' }}
                          itemStyle={{ color: '#fff' }}
                        />
                        <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
                        <Line 
                          type="monotone" 
                          dataKey="completed" 
                          stroke="#10b981" 
                          strokeWidth={3} 
                          dot={{ r: 4, fill: '#10b981', strokeWidth: 2, stroke: '#fff' }}
                          activeDot={{ r: 6 }}
                        />
                        <Line 
                          type="monotone" 
                          dataKey="pending" 
                          stroke="#3b82f6" 
                          strokeWidth={3} 
                          dot={{ r: 4, fill: '#3b82f6', strokeWidth: 2, stroke: '#fff' }}
                          activeDot={{ r: 6 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </GlassCard>

                {/* Staff Performance */}
                <GlassCard className="h-[450px] flex flex-col">
                  <div className="flex items-center gap-2 mb-6">
                    <Award className="text-amber-500" size={20} />
                    <h3 className="text-lg font-bold">Top Performing Staff</h3>
                  </div>
                  <div className="flex-1 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={performance} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" horizontal={false} />
                        <XAxis type="number" hide />
                        <YAxis 
                          dataKey="name" 
                          type="category" 
                          stroke="#94a3b8" 
                          fontSize={12} 
                          tickLine={false} 
                          axisLine={false} 
                          width={80}
                        />
                        <Tooltip 
                          cursor={{ fill: '#ffffff05' }}
                          contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '12px', fontSize: '12px' }}
                          itemStyle={{ color: '#fff' }}
                        />
                        <Bar dataKey="tasks" radius={[0, 8, 8, 0]}>
                          {performance.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={index === 0 ? '#3b82f6' : '#3b82f680'} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </GlassCard>

                {/* Model Distribution */}
                <GlassCard className="h-[450px] flex flex-col">
                  <div className="flex items-center gap-2 mb-6">
                    <AirVent className="text-purple-500" size={20} />
                    <h3 className="text-lg font-bold">Model Distribution</h3>
                  </div>
                  <div className="flex-1 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={modelDistribution}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={100}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {modelDistribution.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4'][index % 7]} />
                          ))}
                        </Pie>
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '12px', fontSize: '12px' }}
                          itemStyle={{ color: '#fff' }}
                        />
                        <Legend layout="vertical" align="right" verticalAlign="middle" />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </GlassCard>

                {/* Summary Stats */}
                <div className="grid grid-cols-2 gap-4">
                  <GlassCard className="p-4 flex flex-col items-center justify-center text-center">
                    <p className="text-xs text-gray-500 uppercase tracking-widest mb-2">Total Tasks</p>
                    <p className="text-4xl font-black">{tasks.length}</p>
                  </GlassCard>
                  <GlassCard className="p-4 flex flex-col items-center justify-center text-center">
                    <p className="text-xs text-gray-500 uppercase tracking-widest mb-2">Completion Rate</p>
                    <p className="text-4xl font-black text-green-500">
                      {tasks.length > 0 ? Math.round((tasks.filter(t => t.status === 'COMPLETED').length / tasks.length) * 100) : 0}%
                    </p>
                  </GlassCard>
                  <GlassCard className="p-4 flex flex-col items-center justify-center text-center">
                    <p className="text-xs text-gray-500 uppercase tracking-widest mb-2">Avg. Progress</p>
                    <p className="text-4xl font-black text-blue-500">
                      {tasks.length > 0 ? Math.round(tasks.reduce((acc, t) => acc + t.progress, 0) / tasks.length) : 0}%
                    </p>
                  </GlassCard>
                  <GlassCard className="p-4 flex flex-col items-center justify-center text-center">
                    <p className="text-xs text-gray-500 uppercase tracking-widest mb-2">Active Staff</p>
                    <p className="text-4xl font-black text-purple-500">{staffList.length}</p>
                  </GlassCard>
                </div>
              </div>
            </div>
          )}
          {/* Task Details Modal */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleRestoreClick}
            className="hidden"
            accept=".json"
          />
          <AnimatePresence>
            {isRestoreConfirmOpen && (
              <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="w-full max-w-sm"
                >
                  <GlassCard className="p-8 text-center border-amber-500/30">
                    <div className="w-16 h-16 bg-amber-500/20 text-amber-500 rounded-full flex items-center justify-center mx-auto mb-6">
                      <AlertCircle size={32} />
                    </div>
                    <h3 className="text-xl font-bold mb-2">Confirm System Restore</h3>
                    <p className="text-gray-400 text-sm mb-8">
                      Are you sure you want to restore the system from "{pendingRestoreFile?.name}"? 
                      This will replace all current users and tasks.
                    </p>
                    <div className="flex gap-3">
                      <button 
                        onClick={() => {
                          setIsRestoreConfirmOpen(false);
                          setPendingRestoreFile(null);
                          if (fileInputRef.current) fileInputRef.current.value = '';
                        }}
                        className="flex-1 py-3 bg-white/5 hover:bg-white/10 rounded-xl font-bold transition-all"
                      >
                        Cancel
                      </button>
                      <button 
                        onClick={executeRestore}
                        className="flex-1 py-3 bg-amber-600 hover:bg-amber-700 rounded-xl font-bold transition-all"
                      >
                        Restore
                      </button>
                    </div>
                  </GlassCard>
                </motion.div>
              </div>
            )}
          </AnimatePresence>
          <AnimatePresence>
            {isTaskDetailsModalOpen && selectedTask && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="w-full max-w-2xl"
                >
                  <GlassCard className="p-8">
                    <div className="flex items-center justify-between mb-8">
                      <h2 className="text-2xl font-bold">Task Details</h2>
                      <button onClick={() => setIsTaskDetailsModalOpen(false)} className="p-2 hover:bg-white/5 rounded-lg text-gray-400">
                        <X size={24} />
                      </button>
                    </div>

                    <div className="space-y-6">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-xs text-gray-400 uppercase tracking-widest">Task ID</p>
                          <p className="text-blue-400 font-mono">{selectedTask.taskId}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-400 uppercase tracking-widest">Status</p>
                          <p className="text-white">{selectedTask.status}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-400 uppercase tracking-widest">Assigned To</p>
                          <p className="text-white">{selectedTask.assignedTo}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-400 uppercase tracking-widest">Deadline</p>
                          <p className="text-white">{new Date(selectedTask.deadline).toLocaleString()}</p>
                        </div>
                      </div>

                      <div>
                        <p className="text-xs text-gray-400 uppercase tracking-widest mb-2">Title</p>
                        <p className="text-lg font-bold text-white">{selectedTask.title}</p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-400 uppercase tracking-widest mb-2">Details</p>
                        <p className="text-sm text-gray-300 bg-white/5 p-4 rounded-xl border border-white/10">{selectedTask.details}</p>
                      </div>

                      <div>
                        <label className="block text-xs text-gray-400 uppercase tracking-widest mb-2">Remarks</label>
                        <textarea 
                          value={taskRemarks}
                          onChange={(e) => setTaskRemarks(e.target.value)}
                          className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 h-24"
                          placeholder="Add your remarks here..."
                        />
                      </div>

                      {user?.role === 'OFFICER' && (
                        <div className="pt-4 border-t border-white/10">
                          <label className="block text-xs text-gray-400 uppercase tracking-widest mb-2">Assign to Technician</label>
                          <div className="flex gap-3">
                            <select 
                              value={assignToTech}
                              onChange={(e) => setAssignToTech(e.target.value)}
                              className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                            >
                              <option value="" className="bg-[#0f0f12]">Select Technician</option>
                              {staffList.filter(s => s.role === 'TECHNICIAN' && s.supervisorId === user.id).map(s => (
                                <option key={s.id} value={s.name} className="bg-[#0f0f12]">
                                  {s.name} ({s.employeeId})
                                </option>
                              ))}
                            </select>
                            <button 
                              onClick={() => {
                                if (!assignToTech) return alert('Please select a technician');
                                handleUpdateTask(selectedTask.id, { assignedTo: assignToTech });
                              }}
                              disabled={isLoading || !assignToTech}
                              className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white font-bold px-6 py-3 rounded-xl transition-all"
                            >
                              Assign
                            </button>
                          </div>
                        </div>
                      )}

                      <div className="flex gap-4 pt-4">
                        <button 
                          onClick={() => handleUpdateTask(selectedTask.id, { remarks: taskRemarks })}
                          disabled={isLoading}
                          className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl transition-all"
                        >
                          Save Remarks
                        </button>
                        {user?.role === 'TECHNICIAN' && selectedTask.status !== 'COMPLETED' && (
                          <button 
                            onClick={() => handleUpdateTask(selectedTask.id, { 
                              status: selectedTask.status === 'PENDING' ? 'RUNNING' : 'COMPLETED',
                              progress: selectedTask.status === 'PENDING' ? 50 : 100,
                              completedAt: selectedTask.status === 'RUNNING' ? new Date().toISOString() : undefined
                            })}
                            disabled={isLoading}
                            className="flex-1 bg-green-600 hover:bg-green-700 text-white font-bold py-3 rounded-xl transition-all"
                          >
                            {selectedTask.status === 'PENDING' ? 'Start Task' : 'Complete Task'}
                          </button>
                        )}
                      </div>
                    </div>
                  </GlassCard>
                </motion.div>
              </div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
