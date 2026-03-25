# Daily Work Update - Hierarchical Task Management System

A robust, full-stack task management application designed for structured organizational workflows, featuring a hierarchical role system and real-time tracking.

**Developed by: Jaid Hasan AC R&I (38250)**

---

## 🚀 Key Features

### 1. Hierarchical Role System
- **Super Admin**: Full system control, staff management, and system maintenance (Backup/Restore).
- **HOD (Head of Department)**: Oversight of all departmental activities and staff management.
- **Officer**: Manages a specific team of technicians, monitors their status, and assigns tasks across the organization.
- **Technician**: Executes assigned tasks, updates progress, and provides status reports.

### 2. Advanced Task Management
- **Task Lifecycle**: Track tasks from `PENDING` to `RUNNING` and finally `COMPLETED`.
- **Cross-Team Assignment**: Officers can delegate tasks to any technician in the system, with a clear distinction for their own team members.
- **Real-time Progress**: Visual progress bars (0-100%) for every active task.
- **Officer Remarks**: Dedicated feedback loop for officers to provide instructions or critiques on specific tasks.
- **Detailed Tracking**: Automated Task IDs, creation timestamps, and completion tracking.

### 3. Staff & Team Oversight
- **Team Hierarchy**: Technicians are assigned to specific Officers for direct supervision.
- **Live Status Monitoring**: Real-time indicators showing if a technician is **FREE** or **WORKING** based on their current load.
- **Staff Profiles**: Comprehensive staff directory with role-based visibility.

### 4. Dashboard & Analytics
- **Performance Overview**: Key metrics including Total Tasks, Active Tasks, Completed Tasks, and overall Efficiency.
- **Visual Analytics**: Data-driven charts for task distribution and staff performance comparison.
- **Task Filtering**: Quick filters for status, priority, and search functionality.

### 5. System Maintenance
- **Full Backup**: Export the entire system state (Users, Tasks, and Passwords) to a secure JSON file.
- **System Restore**: Instantly recover the system to a previous state using a backup file.

### 6. Modern UI/UX
- **Glassmorphism Design**: Sleek, modern aesthetic with blurred backgrounds and vibrant accents.
- **Responsive Layout**: Fully optimized for desktop and mobile viewing.
- **Interactive Modals**: Detailed task views and staff management forms.

---

## 🛠️ Tech Stack
- **Frontend**: React, TypeScript, Tailwind CSS, Lucide Icons, Framer Motion.
- **Backend**: Node.js, Express.
- **Authentication**: JWT (JSON Web Tokens) with Bcrypt password hashing.
- **State Management**: React Hooks (useState, useEffect, useRef).

---

## 📝 License
This project is developed for internal organizational use.
Copyright © 2026 Daily Work Update.
