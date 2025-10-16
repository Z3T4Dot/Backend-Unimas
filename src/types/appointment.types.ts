import { AppointmentServiceWithDetails } from './service.types';

// Simplified service info for appointments
export interface AppointmentServiceInfo {
  id: string;
  name: string;
  price_at_booking: number;
  duration_at_booking: number;
}

export interface Appointment {
  id: string;
  client_id: string;
  technician_id: string;
  date: Date;
  start_time: string; // HH:mm format
  end_time: string; // HH:mm format
  status: AppointmentStatus;
  notes?: string;
  created_by: string;
  cancelled_at?: Date;
  cancelled_by?: string;
  cancellation_reason?: string;
  created_at: Date;
  updated_at: Date;
}

export enum AppointmentStatus {
  SCHEDULED = 'SCHEDULED',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED'
}

export interface AppointmentWithDetails extends Appointment {
  client_name: string;
  client_email: string;
  client_phone?: string;
  technician_name: string;
  technician_email: string;
  services?: AppointmentServiceInfo[];
  total_amount?: number;
  total_duration?: number;
}

export interface TechnicianDailySummary {
  technician_id: string;
  technician_name: string;
  date: Date;
  total_appointments: number;
  completed_appointments: number;
  cancelled_appointments: number;
  scheduled_appointments: number;
  total_earnings: number;
  appointments: AppointmentWithDetails[];
}

export interface Reminder {
  id: string;
  appointment_id: string;
  client_id: string;
  reminder_date: Date;
  message: string;
  sent: boolean;
  sent_at?: Date;
  created_by: string;
  created_at: Date;
}