// src/routes/appointment.routes.ts
import { Router } from 'express';
import { AppointmentController } from '../controllers/appointment.controller';
import { authenticate, isAdmin, isAdminOrTechnician, authorize } from '../middleware/auth';
import { validateRequest } from '../middleware/validation';
import {
  CreateAppointmentSchema,
  UpdateAppointmentSchema,
  CancelAppointmentSchema,
  CreateReminderSchema
} from '../dto/appointment.dto';
import { asyncHandler } from '../middleware/errorHandler';
import { UserRole } from '../types/user.types';

const router = Router();
const appointmentController = new AppointmentController();

// Create appointment (admin and technician only)
router.post(
  '/',
  authenticate,
  isAdminOrTechnician,
  validateRequest(CreateAppointmentSchema),
  asyncHandler(appointmentController.createAppointment)
);

// Get all appointments (admin and technician can filter their own)
router.get('/', authenticate, isAdminOrTechnician, asyncHandler(appointmentController.getAllAppointments));

// Get client's own appointments
router.get(
  '/my-appointments',
  authenticate,
  authorize(UserRole.CLIENT),
  asyncHandler(appointmentController.getClientAppointments)
);

// Get technician's own appointments
router.get(
  '/technician-appointments',
  authenticate,
  authorize(UserRole.TECHNICIAN, UserRole.ADMIN),
  asyncHandler(appointmentController.getTechnicianAppointments)
);

// Get available time slots for a technician (public endpoint - no auth required)
router.get(
  '/available-slots/:technicianId',
  asyncHandler(appointmentController.getAvailableSlots)
);

// Get technician's daily summary
router.get(
  '/technician/:technicianId/summary',
  authenticate,
  isAdminOrTechnician,
  asyncHandler(appointmentController.getTechnicianDailySummary)
);

// Get appointment by ID
router.get('/:id', authenticate, asyncHandler(appointmentController.getAppointmentById));

// Update appointment
router.put(
  '/:id',
  authenticate,
  isAdminOrTechnician,
  validateRequest(UpdateAppointmentSchema),
  asyncHandler(appointmentController.updateAppointment)
);

// Cancel appointment
router.patch(
  '/:id/cancel',
  authenticate,
  validateRequest(CancelAppointmentSchema),
  asyncHandler(appointmentController.cancelAppointment)
);

// Complete appointment
router.patch(
  '/:id/complete',
  authenticate,
  isAdminOrTechnician,
  asyncHandler(appointmentController.completeAppointment)
);

// Reminder routes
router.post(
  '/reminders',
  authenticate,
  isAdminOrTechnician,
  validateRequest(CreateReminderSchema),
  asyncHandler(appointmentController.createReminder)
);

router.get(
  '/reminders/my-reminders',
  authenticate,
  authorize(UserRole.CLIENT),
  asyncHandler(appointmentController.getClientReminders)
);

router.get(
  '/:id/reminders',
  authenticate,
  asyncHandler(appointmentController.getAppointmentReminders)
);

// Send WhatsApp reminder
router.post(
  '/:id/send-whatsapp',
  authenticate,
  isAdminOrTechnician,
  asyncHandler(appointmentController.sendWhatsAppReminder)
);

// Trigger automatic reminders manually (admin only, for testing)
router.post(
  '/reminders/trigger-automatic',
  authenticate,
  isAdmin,
  asyncHandler(appointmentController.triggerAutomaticReminders)
);

// Get note for specific appointment
router.get(
  '/:appointmentId/note',
  authenticate,
  asyncHandler(appointmentController.getNoteByAppointment)
);

// Get statistics by period for a specific technician
router.get(
  '/statistics/:technicianId',
  authenticate,
  isAdminOrTechnician,
  asyncHandler(appointmentController.getStatisticsByPeriod)
);

// Get statistics for all technicians (Admin only)
router.get(
  '/statistics-all/technicians',
  authenticate,
  isAdmin,
  asyncHandler(appointmentController.getAllTechniciansStatistics)
);

export default router;