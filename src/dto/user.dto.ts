import { z } from 'zod';
import { UserRole } from '../types/user.types';

// Helper function to normalize phone numbers with +58 prefix and format
// Expected format: +58 XXX XXXXXXX (max 10 digits after +58)
const normalizePhone = (phone: string | undefined): string | undefined => {
  if (!phone || phone.trim() === '') return undefined;

  // Remove all spaces, dashes, and parentheses
  let cleaned = phone.replace(/[\s\-()]/g, '');

  // Remove + sign temporarily
  cleaned = cleaned.replace(/^\+/, '');

  // If it starts with 58, keep it, otherwise add it
  if (!cleaned.startsWith('58')) {
    // If it starts with 0, remove it
    if (cleaned.startsWith('0')) {
      cleaned = '58' + cleaned.substring(1);
    } else {
      cleaned = '58' + cleaned;
    }
  }

  // Extract the digits after 58 (should be exactly 10 digits)
  const digitsAfter58 = cleaned.substring(2);

  // Validate length (must be exactly 10 digits)
  if (digitsAfter58.length > 10) {
    // Truncate to 10 digits
    const truncated = digitsAfter58.substring(0, 10);
    cleaned = '58' + truncated;
  } else if (digitsAfter58.length < 10) {
    // If less than 10 digits, we still allow it but don't pad
    // This is for partial phone numbers during input
  }

  // Format: +58 XXX XXXXXXX
  const formattedDigits = cleaned.substring(2);
  if (formattedDigits.length >= 3) {
    const part1 = formattedDigits.substring(0, 3);
    const part2 = formattedDigits.substring(3);
    return `+58 ${part1} ${part2}`.trim();
  } else {
    return `+58 ${formattedDigits}`.trim();
  }
};

// Validation schemas using Zod
export const CreateUserSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(255),
  email: z.preprocess(
    (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
    z.string().email('Invalid email format').optional()
  ),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.nativeEnum(UserRole),
  phone: z.preprocess(
    (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
    z.string().optional()
  ),
}).transform((data) => ({
  ...data,
  phone: normalizePhone(data.phone),
}));

export const UpdateUserSchema = z.object({
  name: z.string().min(2).max(255).optional(),
  email: z.preprocess(
    (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
    z.string().email().optional()
  ),
  phone: z.preprocess(
    (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
    z.string().optional()
  ),
  role: z.nativeEnum(UserRole).optional(),
}).transform((data) => ({
  ...data,
  phone: normalizePhone(data.phone),
}));

export const LoginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(1, 'Password is required'),
});

export const CreateTechnicianScheduleSchema = z.object({
  technician_id: z.string().uuid(),
  day_of_week: z.number().int().min(0).max(6),
  start_time: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid time format (HH:mm)'),
  end_time: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid time format (HH:mm)'),
});

export const UpdateTechnicianScheduleSchema = z.object({
  start_time: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).optional(),
  end_time: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).optional(),
});

// Type inference from schemas
export type CreateUserDto = z.infer<typeof CreateUserSchema>;
export type UpdateUserDto = z.infer<typeof UpdateUserSchema>;
export type LoginDto = z.infer<typeof LoginSchema>;
export type CreateTechnicianScheduleDto = z.infer<typeof CreateTechnicianScheduleSchema>;
export type UpdateTechnicianScheduleDto = z.infer<typeof UpdateTechnicianScheduleSchema>;