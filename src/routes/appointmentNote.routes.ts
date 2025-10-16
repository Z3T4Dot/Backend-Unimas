// src/routes/appointmentNote.routes.ts
import { Router } from 'express';
import { AppointmentNoteController } from '../controllers/appointmentNote.controller';
import { authenticate, isAdmin, isAdminOrTechnician } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();
const appointmentNoteController = new AppointmentNoteController();

// All routes require authentication
router.use(authenticate);

// Create a note (Admin and Technician)
router.post(
  '/',
  isAdminOrTechnician,
  asyncHandler(appointmentNoteController.createNote)
);

// Get all client records (Admin only)
router.get(
  '/records/all',
  isAdmin,
  asyncHandler(appointmentNoteController.getAllClientRecords)
);

// Get all notes for a specific client
router.get(
  '/client/:clientId',
  asyncHandler(appointmentNoteController.getClientNotes)
);

// Get note by ID
router.get(
  '/:noteId',
  asyncHandler(appointmentNoteController.getNoteById)
);

// Update a note (Admin and note creator)
router.put(
  '/:noteId',
  isAdminOrTechnician,
  asyncHandler(appointmentNoteController.updateNote)
);

// Delete a note (Admin only)
router.delete(
  '/:noteId',
  isAdmin,
  asyncHandler(appointmentNoteController.deleteNote)
);

export default router;
