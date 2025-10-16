// src/dto/service.dto.ts
import { z } from 'zod';

// Service Category Schemas
export const CreateServiceCategorySchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(255),
  description: z.string().max(1000).optional(),
  icon: z.string().max(100).optional(),
  color: z.string().regex(/^#[0-9A-F]{6}$/i, 'Color must be a valid hex color').optional(),
});

export const UpdateServiceCategorySchema = z.object({
  name: z.string().min(2).max(255).optional(),
  description: z.string().max(1000).optional(),
  icon: z.string().max(100).optional(),
  color: z.string().regex(/^#[0-9A-F]{6}$/i).optional(),
});

// Service Schemas
export const CreateServiceSchema = z.object({
  category_id: z.string().uuid('Invalid category ID'),
  name: z.string().min(2, 'Name must be at least 2 characters').max(255),
  description: z.string().max(1000).optional(),
  price: z.number().min(0, 'Price must be positive'),
  duration_minutes: z.number().int().min(5, 'Minimum duration is 5 minutes').max(480, 'Maximum duration is 8 hours'),
  is_active: z.boolean().optional().default(true),
  requires_consultation: z.boolean().optional().default(false),
});

export const UpdateServiceSchema = z.object({
  category_id: z.string().uuid().optional(),
  name: z.string().min(2).max(255).optional(),
  description: z.string().max(1000).optional(),
  price: z.number().min(0).optional(),
  duration_minutes: z.number().int().min(5).max(480).optional(),
  is_active: z.boolean().optional(),
  requires_consultation: z.boolean().optional(),
});

// Technician Service Assignment Schema
export const AssignServiceToTechnicianSchema = z.object({
  technician_id: z.string().uuid('Invalid technician ID'),
  service_id: z.string().uuid('Invalid service ID'),
});

export const AssignMultipleServicesSchema = z.object({
  technician_id: z.string().uuid('Invalid technician ID'),
  service_ids: z.array(z.string().uuid()).min(1, 'At least one service is required'),
});

// Type inference
export type CreateServiceCategoryDto = z.infer<typeof CreateServiceCategorySchema>;
export type UpdateServiceCategoryDto = z.infer<typeof UpdateServiceCategorySchema>;
export type CreateServiceDto = z.infer<typeof CreateServiceSchema>;
export type UpdateServiceDto = z.infer<typeof UpdateServiceSchema>;
export type AssignServiceToTechnicianDto = z.infer<typeof AssignServiceToTechnicianSchema>;
export type AssignMultipleServicesDto = z.infer<typeof AssignMultipleServicesSchema>;
