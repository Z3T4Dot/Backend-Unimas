// src/controllers/appointment.controller.ts
import { Response } from 'express';
import { AppointmentService } from '../services/appointment.service';
import { AppointmentNoteService } from '../services/appointmentNote.service';
import { WhatsAppService } from '../services/whatsapp.service';
import { ReminderService } from '../services/reminder.service';
import { ResponseHandler } from '../utils/response';
import { AuthRequest } from '../middleware/auth';
import { AppointmentStatus } from '../types/appointment.types';

export class AppointmentController {
  private appointmentService: AppointmentService;
  private appointmentNoteService: AppointmentNoteService;
  private whatsappService: WhatsAppService;
  private reminderService: ReminderService;

  constructor() {
    this.appointmentService = new AppointmentService();
    this.appointmentNoteService = new AppointmentNoteService();
    this.whatsappService = new WhatsAppService();
    this.reminderService = new ReminderService();
  }

  /**
   * Create a new appointment
   */
  createAppointment = async (req: AuthRequest, res: Response) => {
    const appointment = await this.appointmentService.createAppointment(
      req.body,
      req.user!.id,
      req.user!.role
    );
    return ResponseHandler.created(res, appointment, 'Appointment created successfully');
  };

  /**
   * Get appointment by ID
   */
  getAppointmentById = async (req: AuthRequest, res: Response) => {
    const appointment = await this.appointmentService.getAppointmentById(
      req.params.id,
      req.user!.id,
      req.user!.role
    );
    return ResponseHandler.success(res, appointment);
  };

  /**
   * Get all appointments (admin can see all, technicians only their own)
   */
  getAllAppointments = async (req: AuthRequest, res: Response) => {
    const filters = {
      status: req.query.status as AppointmentStatus | undefined,
      date: req.query.date as string | undefined,
      technicianId: req.query.technician_id as string | undefined,
      clientId: req.query.client_id as string | undefined,
    };

    // If user is a technician (not admin), force filter to only their appointments
    if (req.user!.role === 'TECHNICIAN') {
      filters.technicianId = req.user!.id;
    }

    const appointments = await this.appointmentService.getAllAppointments(filters);
    return ResponseHandler.success(res, appointments);
  };

  /**
   * Get client's own appointments
   */
  getClientAppointments = async (req: AuthRequest, res: Response) => {
    const appointments = await this.appointmentService.getClientAppointments(req.user!.id);
    return ResponseHandler.success(res, appointments);
  };

  /**
   * Get technician's own appointments
   */
  getTechnicianAppointments = async (req: AuthRequest, res: Response) => {
    const appointments = await this.appointmentService.getTechnicianAppointments(req.user!.id);
    return ResponseHandler.success(res, appointments);
  };

  /**
   * Get available time slots for a technician
   */
  getAvailableSlots = async (req: AuthRequest, res: Response) => {
    const { technicianId } = req.params;
    const { date, duration } = req.query;

    if (!date) {
      return ResponseHandler.error(res, 'Date is required', 400);
    }

    const durationMinutes = duration ? parseInt(duration as string) : 60;
    const slots = await this.appointmentService.getAvailableSlots(
      technicianId,
      date as string,
      durationMinutes
    );

    return ResponseHandler.success(res, slots);
  };

  /**
   * Update appointment
   */
  updateAppointment = async (req: AuthRequest, res: Response) => {
    const appointment = await this.appointmentService.updateAppointment(
      req.params.id,
      req.body,
      req.user!.id,
      req.user!.role
    );
    return ResponseHandler.success(res, appointment, 'Appointment updated successfully');
  };

  /**
   * Cancel appointment
   */
  cancelAppointment = async (req: AuthRequest, res: Response) => {
    const appointment = await this.appointmentService.cancelAppointment(
      req.params.id,
      req.body,
      req.user!.id,
      req.user!.role
    );
    return ResponseHandler.success(res, appointment, 'Appointment cancelled successfully');
  };

  /**
   * Complete appointment
   */
  completeAppointment = async (req: AuthRequest, res: Response) => {
    const { total_amount } = req.body;
    const appointment = await this.appointmentService.completeAppointment(
      req.params.id,
      total_amount,
      req.user!.id,
      req.user!.role
    );
    return ResponseHandler.success(res, appointment, 'Appointment completed successfully');
  };

  /**
   * Get technician's daily summary
   */
  getTechnicianDailySummary = async (req: AuthRequest, res: Response) => {
    const { technicianId } = req.params;
    const { date } = req.query;

    if (!date) {
      return ResponseHandler.error(res, 'Date is required', 400);
    }

    const summary = await this.appointmentService.getTechnicianDailySummary(
      technicianId,
      date as string
    );

    return ResponseHandler.success(res, summary);
  };

  /**
   * Create reminder for appointment
   */
  createReminder = async (req: AuthRequest, res: Response) => {
    const reminder = await this.appointmentService.createReminder(
      req.body,
      req.user!.id
    );
    return ResponseHandler.created(res, reminder, 'Reminder created successfully');
  };

  /**
   * Get reminders for a client
   */
  getClientReminders = async (req: AuthRequest, res: Response) => {
    const reminders = await this.appointmentService.getClientReminders(req.user!.id);
    return ResponseHandler.success(res, reminders);
  };

  /**
   * Get reminders for an appointment
   */
  getAppointmentReminders = async (req: AuthRequest, res: Response) => {
    const reminders = await this.appointmentService.getAppointmentReminders(req.params.id);
    return ResponseHandler.success(res, reminders);
  };

  /**
   * Send WhatsApp reminder for an appointment
   */
  sendWhatsAppReminder = async (req: AuthRequest, res: Response) => {
    const appointmentId = req.params.id;

    // Get appointment details
    const appointment = await this.appointmentService.getAppointmentById(
      appointmentId,
      req.user!.id,
      req.user!.role
    );

    if (!appointment) {
      return ResponseHandler.error(res, 'Appointment not found', 404);
    }

    // Check if client has phone
    if (!appointment.client_phone) {
      return ResponseHandler.error(res, 'Client phone number not available', 400);
    }

    // Format date and time
    const date = new Date(appointment.date);
    const formattedDate = date.toLocaleDateString('es-ES', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    // Get service names
    const serviceNames = appointment.services?.map(s => s.name) || [];

    // Send WhatsApp message
    const sent = await this.whatsappService.sendAppointmentReminder(
      appointment.client_phone,
      appointment.client_name,
      formattedDate,
      appointment.start_time,
      appointment.technician_name,
      serviceNames
    );

    if (sent) {
      return ResponseHandler.success(res, { sent: true }, 'WhatsApp reminder sent successfully');
    } else {
      return ResponseHandler.error(res, 'Failed to send WhatsApp reminder. Check if WhatsApp is enabled.', 500);
    }
  };

  /**
   * Trigger automatic reminders manually (for testing or manual execution)
   */
  triggerAutomaticReminders = async (req: AuthRequest, res: Response) => {
    try {
      const result = await this.reminderService.sendTomorrowReminders();
      return ResponseHandler.success(res, result, 'Automatic reminders processed successfully');
    } catch (error: any) {
      return ResponseHandler.error(res, `Failed to send automatic reminders: ${error.message}`, 500);
    }
  };

  /**
   * Get note for specific appointment
   */
  getNoteByAppointment = async (req: AuthRequest, res: Response) => {
    const { appointmentId } = req.params;
    const note = await this.appointmentNoteService.getNoteByAppointmentId(
      appointmentId,
      req.user!.id,
      req.user!.role
    );
    return ResponseHandler.success(res, note);
  };

  /**
   * Get statistics by period (day, week, month, year)
   */
  getStatisticsByPeriod = async (req: AuthRequest, res: Response) => {
    const { technicianId } = req.params;
    const { period = 'week' } = req.query;

    // Calculate date range based on period
    const now = new Date();
    let startDate: Date;
    let periodLabel: string;

    switch(period) {
      case 'day':
        startDate = new Date(now.setHours(0, 0, 0, 0));
        periodLabel = 'Hoy';
        break;
      case 'week':
        startDate = new Date(now);
        startDate.setDate(now.getDate() - 7);
        periodLabel = 'Última Semana';
        break;
      case 'month':
        startDate = new Date(now);
        startDate.setMonth(now.getMonth() - 1);
        periodLabel = 'Último Mes';
        break;
      case 'year':
        startDate = new Date(now);
        startDate.setFullYear(now.getFullYear() - 1);
        periodLabel = 'Último Año';
        break;
      default:
        startDate = new Date(now);
        startDate.setDate(now.getDate() - 7);
        periodLabel = 'Última Semana';
    }

    // Get appointments in the period
    const appointments = await this.appointmentService.getAllAppointments({
      technicianId,
    });

    // Filter by date range
    const filteredAppointments = appointments.filter((apt: any) => {
      const aptDate = new Date(apt.date);
      return aptDate >= startDate && aptDate <= new Date();
    });

    // Calculate statistics
    const completedAppointments = filteredAppointments.filter((a: any) => a.status === 'COMPLETED');
    const cancelledAppointments = filteredAppointments.filter((a: any) => a.status === 'CANCELLED');
    const scheduledAppointments = filteredAppointments.filter((a: any) => a.status === 'SCHEDULED');

    const totalEarnings = completedAppointments.reduce((sum: number, a: any) => sum + (a.total_amount || 0), 0);
    const avgPerAppointment = completedAppointments.length > 0 ? totalEarnings / completedAppointments.length : 0;

    // Get most requested services
    const servicesCount: Record<string, number> = {};
    completedAppointments.forEach((apt: any) => {
      apt.services?.forEach((service: any) => {
        const name = service.name || 'Unknown';
        servicesCount[name] = (servicesCount[name] || 0) + 1;
      });
    });

    const mostRequestedService = Object.entries(servicesCount)
      .sort(([,a], [,b]) => b - a)[0]?.[0] || 'N/A';

    const stats = {
      period: period as string,
      period_label: periodLabel,
      start_date: startDate.toISOString(),
      end_date: new Date().toISOString(),
      total_appointments: filteredAppointments.length,
      completed_appointments: completedAppointments.length,
      cancelled_appointments: cancelledAppointments.length,
      scheduled_appointments: scheduledAppointments.length,
      total_earnings: totalEarnings,
      avg_per_appointment: Math.round(avgPerAppointment * 100) / 100,
      most_requested_service: mostRequestedService,
      services_breakdown: servicesCount,
    };

    return ResponseHandler.success(res, stats);
  };
}