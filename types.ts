export type Role = 
  | 'SUPER_ADMIN' 
  | 'HOD' 
  | 'IN_CHARGE' 
  | 'MODEL_MANAGER' 
  | 'ENGINEER' 
  | 'OFFICER' 
  | 'TECHNICIAN';

export type Urgency = 'REGULAR' | 'URGENT' | 'MOST_URGENT';
export type TaskStatus = 'PENDING' | 'RUNNING' | 'COMPLETED' | 'DELAYED';

export interface User {
  id: string;
  employeeId: string;
  name: string;
  role: Role;
  department?: string;
  avatar?: string;
  supervisorId?: string;
}

export interface Task {
  id: string;
  taskId: string;
  title: string;
  model: string;
  details: string;
  urgency: Urgency;
  createdBy: string;
  assignedBy: string;
  assignedTo: string; // Officer or Technician
  status: TaskStatus;
  progress: number;
  deadline: string;
  remarks?: string;
  createdAt: string;
  completedAt?: string;
}

export interface Attendance {
  id: string;
  technicianId: string;
  status: 'PRESENT' | 'ABSENT' | 'LEAVE' | 'SHORT_LEAVE';
  date: string;
}
