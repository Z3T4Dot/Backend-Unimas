// src/controllers/appointmentNote.controller.ts
import { Response } from 'express';
import { AppointmentNoteService } from '../services/appointmentNote.service';
import { AuthRequest } from '../middleware/auth';
import { CreateAppointmentNoteDTO, UpdateAppointmentNoteDTO } from '../types/appointmentNote.types';

export class AppointmentNoteController {
  private appointmentNoteService: AppointmentNoteService;

  constructor() {
    this.appointmentNoteService = new AppointmentNoteService();
  }

  /**
   * Create a new appointment note
   * POST /api/appointments/notes
   */
  createNote = async (req: AuthRequest, res: Response) => {
    const data: CreateAppointmentNoteDTO = req.body;
    const userId = req.user!.id;
    const userRole = req.user!.role;

    const note = await this.appointmentNoteService.createNote(data, userId, userRole);

    res.status(201).json({
      success: true,
      message: 'Appointment note created successfully',
      data: note,
    });
  };

  /**
   * Get note by appointment ID
   * GET /api/appointments/:appointmentId/note
   */
  getNoteByAppointment = async (req: AuthRequest, res: Response) => {
    const { appointmentId } = req.params;
    const userId = req.user!.id;
    const userRole = req.user!.role;

    const note = await this.appointmentNoteService.getNoteByAppointmentId(
      appointmentId,
      userId,
      userRole
    );

    res.json({
      success: true,
      data: note,
    });
  };

  /**
   * Get note by ID with details
   * GET /api/appointments/notes/:noteId
   */
  getNoteById = async (req: AuthRequest, res: Response) => {
    const { noteId } = req.params;
    const userId = req.user!.id;
    const userRole = req.user!.role;

    const note = await this.appointmentNoteService.getNoteById(noteId, userId, userRole);

    if (!note) {
      return res.status(404).json({
        success: false,
        message: 'Note not found',
      });
    }

    res.json({
      success: true,
      data: note,
    });
  };

  /**
   * Get all notes for a client
   * GET /api/appointments/notes/client/:clientId
   */
  getClientNotes = async (req: AuthRequest, res: Response) => {
    const { clientId } = req.params;
    const userId = req.user!.id;
    const userRole = req.user!.role;

    const notes = await this.appointmentNoteService.getClientNotes(clientId, userId, userRole);

    res.json({
      success: true,
      data: notes,
    });
  };

  /**
   * Get all client records (Admin only)
   * GET /api/appointments/notes/records/all
   */
  getAllClientRecords = async (req: AuthRequest, res: Response) => {
    const userRole = req.user!.role;

    const records = await this.appointmentNoteService.getAllClientRecords(userRole);
    console.log(records);
    
    res.json({
      success: true,
      data: records,
    });
  };

  /**
   * Update an appointment note
   * PUT /api/appointments/notes/:noteId
   */
  updateNote = async (req: AuthRequest, res: Response) => {
    const { noteId } = req.params;
    const updates: UpdateAppointmentNoteDTO = req.body;
    const userId = req.user!.id;
    const userRole = req.user!.role;

    const note = await this.appointmentNoteService.updateNote(noteId, updates, userId, userRole);

    res.json({
      success: true,
      message: 'Note updated successfully',
      data: note,
    });
  };

  /**
   * Delete an appointment note (Admin only)
   * DELETE /api/appointments/notes/:noteId
   */
  deleteNote = async (req: AuthRequest, res: Response) => {
    const { noteId } = req.params;
    const userRole = req.user!.role;

    await this.appointmentNoteService.deleteNote(noteId, userRole);

    res.json({
      success: true,
      message: 'Note deleted successfully',
    });
  };
}
