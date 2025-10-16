// src/types/appointmentNote.types.ts

export interface AppointmentNote {
  id: string;
  appointment_id: string;
  client_id: string;
  technician_id: string;
  observations: string;
  products_used?: string;
  recommendations?: string;
  before_photos?: string[];
  after_photos?: string[];
  created_by: string;
  created_at: Date;
  updated_at: Date;
}

export interface AppointmentNoteWithDetails extends AppointmentNote {
  client_name: string;
  client_email: string;
  client_phone?: string;
  technician_name: string;
  appointment_date: Date;
  appointment_start_time: string;
  services: string[]; // Array of service names
  total_amount?: number;
}

export interface ClientRecord {
  client_id: string;
  client_name: string;
  client_email: string;
  client_phone?: string;
  total_appointments: number;
  total_notes: number;
  first_visit: Date;
  last_visit: Date;
  notes: AppointmentNoteWithDetails[];
}

export interface CreateAppointmentNoteDTO {
  appointment_id: string;
  observations: string;
  products_used?: string;
  recommendations?: string;
  before_photos?: string[];
  after_photos?: string[];
}

export interface UpdateAppointmentNoteDTO {
  observations?: string;
  products_used?: string;
  recommendations?: string;
  before_photos?: string[];
  after_photos?: string[];
}
