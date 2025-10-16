// src/services/appointmentNote.service.ts
import { AppointmentNoteRepository } from '../repositories/appointmentNote.repository';
import { AppointmentRepository } from '../repositories/appointment.repository';
import {
  AppointmentNote,
  AppointmentNoteWithDetails,
  ClientRecord,
  CreateAppointmentNoteDTO,
  UpdateAppointmentNoteDTO
} from '../types/appointmentNote.types';
import { AppointmentStatus } from '../types/appointment.types';
import { UserRole } from '../types/user.types';

export class AppointmentNoteService {
  private appointmentNoteRepository: AppointmentNoteRepository;
  private appointmentRepository: AppointmentRepository;

  constructor() {
    this.appointmentNoteRepository = new AppointmentNoteRepository();
    this.appointmentRepository = new AppointmentRepository();
  }

  /**
   * Create a new appointment note
   * Only allowed for COMPLETED appointments
   */
  async createNote(
    data: CreateAppointmentNoteDTO,
    userId: string,
    userRole: UserRole
  ): Promise<AppointmentNote> {
    // Get appointment details
    const appointment = await this.appointmentRepository.findByIdWithDetails(data.appointment_id);
    if (!appointment) {
      throw new Error('Appointment not found');
    }

    // Check if appointment is completed
    if (appointment.status !== AppointmentStatus.COMPLETED) {
      throw new Error('Can only add notes to completed appointments');
    }

    // Check if note already exists
    const existingNote = await this.appointmentNoteRepository.existsForAppointment(data.appointment_id);
    if (existingNote) {
      throw new Error('Note already exists for this appointment');
    }

    // Technicians can only add notes to their own appointments
    if (userRole === UserRole.TECHNICIAN && appointment.technician_id !== userId) {
      throw new Error('You can only add notes to your own appointments');
    }

    // Create the note
    return this.appointmentNoteRepository.create(
      data,
      appointment.client_id,
      appointment.technician_id,
      userId
    );
  }

  /**
   * Get note by appointment ID
   */
  async getNoteByAppointmentId(
    appointmentId: string,
    userId: string,
    userRole: UserRole
  ): Promise<AppointmentNote | null> {
    const note = await this.appointmentNoteRepository.findByAppointmentId(appointmentId);

    if (!note) return null;

    // Technicians can only view notes from their appointments
    if (userRole === UserRole.TECHNICIAN && note.technician_id !== userId) {
      throw new Error('Access denied');
    }

    return note;
  }

  /**
   * Get note by ID with details
   */
  async getNoteById(
    noteId: string,
    userId: string,
    userRole: UserRole
  ): Promise<AppointmentNoteWithDetails | null> {
    const note = await this.appointmentNoteRepository.findByIdWithDetails(noteId);

    if (!note) return null;

    // Technicians can only view their own notes
    if (userRole === UserRole.TECHNICIAN && note.technician_id !== userId) {
      throw new Error('Access denied');
    }

    // Clients can only view their own notes
    if (userRole === UserRole.CLIENT && note.client_id !== userId) {
      throw new Error('Access denied');
    }

    return note;
  }

  /**
   * Get all notes for a client
   */
  async getClientNotes(
    clientId: string,
    userId: string,
    userRole: UserRole
  ): Promise<AppointmentNoteWithDetails[]> {
    // Clients can only view their own notes
    if (userRole === UserRole.CLIENT && clientId !== userId) {
      throw new Error('Access denied');
    }

    return this.appointmentNoteRepository.findByClientId(clientId);
  }

  /**
   * Get all client records (Admin only)
   */
  async getAllClientRecords(userRole: UserRole): Promise<ClientRecord[]> {
    if (userRole !== UserRole.ADMIN) {
      throw new Error('Access denied. Admin only.');
    }

    return this.appointmentNoteRepository.getAllClientRecords();
  }

  /**
   * Update an appointment note
   */
  async updateNote(
    noteId: string,
    updates: UpdateAppointmentNoteDTO,
    userId: string,
    userRole: UserRole
  ): Promise<AppointmentNote> {
    const note = await this.appointmentNoteRepository.findByAppointmentId(noteId);

    if (!note) {
      throw new Error('Note not found');
    }

    // Only the creator or admin can update
    if (userRole !== UserRole.ADMIN && note.created_by !== userId) {
      throw new Error('You can only update your own notes');
    }

    return this.appointmentNoteRepository.update(noteId, updates);
  }

  /**
   * Delete an appointment note (Admin only)
   */
  async deleteNote(noteId: string, userRole: UserRole): Promise<void> {
    if (userRole !== UserRole.ADMIN) {
      throw new Error('Access denied. Admin only.');
    }

    await this.appointmentNoteRepository.delete(noteId);
  }
}
