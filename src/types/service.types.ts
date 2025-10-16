// src/types/service.types.ts

export interface ServiceCategory {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  color?: string;
  created_at: Date;
  updated_at: Date;
}

export interface Service {
  id: string;
  category_id: string;
  name: string;
  description?: string;
  price: number;
  duration_minutes: number;
  is_active: boolean;
  requires_consultation: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface ServiceWithCategory extends Service {
  category_name: string;
  category_color?: string;
  category_icon?: string;
}

export interface TechnicianService {
  id: string;
  technician_id: string;
  service_id: string;
  created_at: Date;
}

export interface AppointmentService {
  id: string;
  appointment_id: string;
  service_id: string;
  price_at_booking: number;
  duration_at_booking: number;
  created_at: Date;
}

export interface AppointmentServiceWithDetails extends AppointmentService {
  service_name: string;
  category_name: string;
}
