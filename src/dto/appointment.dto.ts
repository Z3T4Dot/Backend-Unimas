import { z } from 'zod';
import { AppointmentStatus } from '../types/appointment.types';

// Validation schemas using Zod
export const CreateAppointmentSchema = z.object({
  client_id: z.string().uuid('Invalid client ID'),
  technician_id: z.string().uuid('Invalid technician ID'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)'),
  start_time: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid time format (HH:mm)'),
  service_ids: z.array(z.string().uuid('Invalid service ID')).min(1, 'At least one service is required'),
  notes: z.string().max(1000, 'Notes too long').optional(),
});

export const UpdateAppointmentSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  start_time: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).optional(),
  status: z.nativeEnum(AppointmentStatus).optional(),
  notes: z.string().max(1000).optional(),
});

export const CancelAppointmentSchema = z.object({
  cancellation_reason: z.string().min(3, 'Please provide a reason').max(500),
});

export const CreateReminderSchema = z.object({
  appointment_id: z.string().uuid('Invalid appointment ID'),
  reminder_date: z.string().datetime('Invalid datetime format'),
  message: z.string().min(1, 'Message is required').max(500),
});

// Type inference from schemas
export type CreateAppointmentDto = z.infer<typeof CreateAppointmentSchema>;
export type UpdateAppointmentDto = z.infer<typeof UpdateAppointmentSchema>;
export type CancelAppointmentDto = z.infer<typeof CancelAppointmentSchema>;
export type CreateReminderDto = z.infer<typeof CreateReminderSchema>;