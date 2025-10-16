// src/types/user.types.ts

export enum UserRole {
  ADMIN = 'ADMIN',
  TECHNICIAN = 'TECHNICIAN',
  CLIENT = 'CLIENT'
}

export interface User {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  phone?: string;
  created_at: Date;
  updated_at: Date;
}

export interface UserResponse {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  created_at: Date;
  updated_at: Date;
}

export interface TechnicianSchedule {
  id: string;
  technician_id: string;
  day_of_week: number; // 0=Sunday, 6=Saturday
  start_time: string; // HH:mm format
  end_time: string; // HH:mm format
  created_at: Date;
  updated_at: Date;
}

export interface AvailableSlot {
  start_time: string;
  end_time: string;
  duration_minutes: number;
}