// src/services/appointment.service.ts
import { AppointmentRepository } from "../repositories/appointment.repository";
import { UserRepository } from "../repositories/user.repository";
import { ServiceRepository } from "../repositories/service.repository";
import {
  AppointmentStatus,
  AppointmentWithDetails,
  TechnicianDailySummary,
  Reminder,
} from "../types/appointment.types";
import {
  CreateAppointmentDto,
  UpdateAppointmentDto,
  CancelAppointmentDto,
  CreateReminderDto,
} from "../dto/appointment.dto";
import { UserRole, AvailableSlot } from "../types/user.types";
import { TimeHelpers } from "../utils/timeHelpers";
import {
  NotFoundError,
  ValidationError,
  ForbiddenError,
} from "../utils/errors";

export class AppointmentService {
  private appointmentRepository: AppointmentRepository;
  private userRepository: UserRepository;
  private serviceRepository: ServiceRepository;

  constructor() {
    this.appointmentRepository = new AppointmentRepository();
    this.userRepository = new UserRepository();
    this.serviceRepository = new ServiceRepository();
  }

  /**
   * Create a new appointment with multiple services
   */
  async createAppointment(
    dto: CreateAppointmentDto,
    createdBy: string,
    _creatorRole: UserRole
  ): Promise<AppointmentWithDetails> {
    console.log("[v0] Creating appointment with data:", dto);

    // Verify client exists
    const client = await this.userRepository.findById(dto.client_id);
    if (!client || client.role !== UserRole.CLIENT) {
      throw new ValidationError("Invalid client");
    }

    // Verify technician exists and is a technician/admin
    const technician = await this.userRepository.findById(dto.technician_id);
    if (
      !technician ||
      (technician.role !== UserRole.TECHNICIAN &&
        technician.role !== UserRole.ADMIN)
    ) {
      throw new ValidationError("Invalid technician");
    }

    // Get all services and calculate totals
    const services = await this.serviceRepository.getServicesByIds(
      dto.service_ids
    );
    console.log("[v0] Services found:", services);

    if (services.length !== dto.service_ids.length) {
      throw new ValidationError("One or more services not found");
    }

    // Verify technician can provide all services
    for (const service of services) {
      const hasService = await this.serviceRepository.technicianHasService(
        dto.technician_id,
        service.id
      );
      if (!hasService) {
        throw new ValidationError(
          `Technician cannot provide service: ${service.name}`
        );
      }
    }

    // Calculate total duration and amount
    const totalDuration = services.reduce(
      (sum, s) => sum + s.duration_minutes,
      0
    );
    const totalAmount = services.reduce((sum, s) => sum + s.price, 0);

    console.log("[v0] Total duration:", totalDuration, "minutes");
    console.log("[v0] Total amount:", totalAmount);

    // Calculate end time based on total duration
    const endTime = TimeHelpers.calculateEndTime(dto.start_time, totalDuration);
    console.log("[v0] Calculated end time:", endTime);

    // Check if appointment date is in the past
    const appointmentDate = TimeHelpers.parseDate(dto.date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (appointmentDate < today) {
      throw new ValidationError("Cannot create appointments in the past");
    }

    // Check if technician has availability for total duration
    const isAvailable = await this.checkTechnicianAvailability(
      dto.technician_id,
      dto.date,
      dto.start_time,
      endTime
    );

    console.log("[v0] Technician availability check result:", isAvailable);

    if (!isAvailable) {
      throw new ValidationError(
        "Technician is not available at this time for the selected services"
      );
    }

    // Create appointment
    const appointment = await this.appointmentRepository.create({
      client_id: dto.client_id,
      technician_id: dto.technician_id,
      date: appointmentDate,
      start_time: dto.start_time,
      end_time: endTime,
      status: AppointmentStatus.SCHEDULED,
      notes: dto.notes,
      created_by: createdBy,
      total_amount: totalAmount, // Set total_amount on creation
    });

    // Add services to appointment
    await this.serviceRepository.addServicesToAppointment(
      appointment.id,
      services.map((s) => ({
        serviceId: s.id,
        price: s.price,
        duration: s.duration_minutes,
      }))
    );

    // Get appointment with full details including services
    const appointmentWithDetails =
      await this.appointmentRepository.findByIdWithDetails(appointment.id);
    if (!appointmentWithDetails) {
      throw new Error("Failed to retrieve created appointment");
    }

    return appointmentWithDetails;
  }

  /**
   * Get appointment by ID
   */
  async getAppointmentById(
    appointmentId: string,
    userId: string,
    userRole: UserRole
  ): Promise<AppointmentWithDetails> {
    const appointment = await this.appointmentRepository.findByIdWithDetails(
      appointmentId
    );
    if (!appointment) {
      throw new NotFoundError("Appointment not found");
    }

    // Check permissions
    if (userRole === UserRole.CLIENT && appointment.client_id !== userId) {
      throw new ForbiddenError("You can only view your own appointments");
    }

    if (
      userRole === UserRole.TECHNICIAN &&
      appointment.technician_id !== userId
    ) {
      throw new ForbiddenError("You can only view your own appointments");
    }

    return appointment;
  }

  /**
   * Get all appointments (admin only with optional filters)
   */
  async getAllAppointments(filters?: {
    status?: AppointmentStatus;
    date?: string;
    technicianId?: string;
    clientId?: string;
  }): Promise<AppointmentWithDetails[]> {
    return this.appointmentRepository.findAll(filters);
  }

  /**
   * Get client's appointments
   */
  async getClientAppointments(
    clientId: string
  ): Promise<AppointmentWithDetails[]> {
    return this.appointmentRepository.findByClientId(clientId);
  }

  /**
   * Get technician's appointments
   */
  async getTechnicianAppointments(
    technicianId: string
  ): Promise<AppointmentWithDetails[]> {
    return this.appointmentRepository.findByTechnicianId(technicianId);
  }

  /**
   * Update appointment
   */
  async updateAppointment(
    appointmentId: string,
    dto: UpdateAppointmentDto,
    userId: string,
    userRole: UserRole
  ): Promise<AppointmentWithDetails> {
    const appointment = await this.appointmentRepository.findById(
      appointmentId
    );
    if (!appointment) {
      throw new NotFoundError("Appointment not found");
    }

    // Check permissions
    if (userRole === UserRole.CLIENT) {
      throw new ForbiddenError("Clients cannot update appointments");
    }

    if (
      userRole === UserRole.TECHNICIAN &&
      appointment.technician_id !== userId
    ) {
      throw new ForbiddenError("You can only update your own appointments");
    }

    // If rescheduling, check availability
    if (dto.date || dto.start_time) {
      const newDate = dto.date || TimeHelpers.formatDate(appointment.date);
      const newStartTime = dto.start_time || appointment.start_time;

      // Get total duration from appointment services
      const appointmentServices =
        await this.serviceRepository.getAppointmentServices(appointmentId);
      const totalDuration = appointmentServices.reduce(
        (sum, s) => sum + s.duration_at_booking,
        0
      );
      const newEndTime = TimeHelpers.calculateEndTime(
        newStartTime,
        totalDuration
      );

      const isAvailable = await this.checkTechnicianAvailability(
        appointment.technician_id,
        newDate,
        newStartTime,
        newEndTime,
        appointmentId // Exclude current appointment from check
      );

      if (!isAvailable) {
        throw new ValidationError(
          "Technician is not available at the new time"
        );
      }

      // Update end_time based on total duration
      (dto as any).end_time = newEndTime;
    }

    // Convert date string to Date object if provided
    const updateData: any = { ...dto };
    if (dto.date) {
      updateData.date = TimeHelpers.parseDate(dto.date);
    }

    const updatedAppointment = await this.appointmentRepository.update(
      appointmentId,
      updateData
    );
    return this.appointmentRepository.findByIdWithDetails(
      updatedAppointment.id
    ) as Promise<AppointmentWithDetails>;
  }

  /**
   * Cancel appointment
   */
  async cancelAppointment(
    appointmentId: string,
    dto: CancelAppointmentDto,
    userId: string,
    userRole: UserRole
  ): Promise<AppointmentWithDetails> {
    const appointment = await this.appointmentRepository.findById(
      appointmentId
    );
    if (!appointment) {
      throw new NotFoundError("Appointment not found");
    }

    if (appointment.status === AppointmentStatus.CANCELLED) {
      throw new ValidationError("Appointment is already cancelled");
    }

    if (appointment.status === AppointmentStatus.COMPLETED) {
      throw new ValidationError("Cannot cancel completed appointment");
    }

    // Check permissions
    if (userRole === UserRole.CLIENT && appointment.client_id !== userId) {
      throw new ForbiddenError("You can only cancel your own appointments");
    }

    if (
      userRole === UserRole.TECHNICIAN &&
      appointment.technician_id !== userId
    ) {
      throw new ForbiddenError("You can only cancel your own appointments");
    }

    const cancelledAppointment = await this.appointmentRepository.cancel(
      appointmentId,
      userId,
      dto.cancellation_reason
    );

    return this.appointmentRepository.findByIdWithDetails(
      cancelledAppointment.id
    ) as Promise<AppointmentWithDetails>;
  }

  /**
   * Complete appointment
   */
  async completeAppointment(
    appointmentId: string,
    totalAmount: number | undefined,
    userId: string,
    userRole: UserRole
  ): Promise<AppointmentWithDetails> {
    const appointment = await this.appointmentRepository.findById(
      appointmentId
    );
    if (!appointment) {
      throw new NotFoundError("Appointment not found");
    }

    // Only technicians and admins can complete appointments
    if (userRole === UserRole.CLIENT) {
      throw new ForbiddenError("Clients cannot complete appointments");
    }

    if (
      userRole === UserRole.TECHNICIAN &&
      appointment.technician_id !== userId
    ) {
      throw new ForbiddenError("You can only complete your own appointments");
    }

    if (appointment.status === AppointmentStatus.CANCELLED) {
      throw new ValidationError("Cannot complete a cancelled appointment");
    }

    const completedAppointment = await this.appointmentRepository.complete(
      appointmentId,
      totalAmount
    );
    return this.appointmentRepository.findByIdWithDetails(
      completedAppointment.id
    ) as Promise<AppointmentWithDetails>;
  }

  /**
   * Get technician's daily summary
   */
  async getTechnicianDailySummary(
    technicianId: string,
    date: string
  ): Promise<TechnicianDailySummary> {
    const technician = await this.userRepository.findById(technicianId);
    if (!technician) {
      throw new NotFoundError("Technician not found");
    }

    const appointments =
      await this.appointmentRepository.getTechnicianDailyAppointments(
        technicianId,
        date
      );

    const summary: TechnicianDailySummary = {
      technician_id: technicianId,
      technician_name: technician.name,
      date: TimeHelpers.parseDate(date),
      total_appointments: appointments.length,
      completed_appointments: appointments.filter(
        (a) => a.status === AppointmentStatus.COMPLETED
      ).length,
      cancelled_appointments: appointments.filter(
        (a) => a.status === AppointmentStatus.CANCELLED
      ).length,
      scheduled_appointments: appointments.filter(
        (a) => a.status === AppointmentStatus.SCHEDULED
      ).length,
      total_earnings: appointments
        .filter((a) => a.status === AppointmentStatus.COMPLETED)
        .reduce((sum, a) => sum + (a.total_amount || 0), 0),
      appointments,
    };

    return summary;
  }

  /**
   * Get available time slots for a technician on a specific date
   */
  async getAvailableSlots(
    technicianId: string,
    date: string,
    serviceIds?: string[]
  ): Promise<AvailableSlot[]> {
    console.log(
      "[v0] Getting available slots for technician:",
      technicianId,
      "on date:",
      date
    );

    let totalDuration = 60; // Default 60 minutes

    if (serviceIds && serviceIds.length > 0) {
      const services = await this.serviceRepository.getServicesByIds(
        serviceIds
      );
      totalDuration = services.reduce((sum, s) => sum + s.duration_minutes, 0);
      console.log(
        "[v0] Total duration from services:",
        totalDuration,
        "minutes"
      );
    }

    // Get technician's schedule for the day
    const appointmentDate = TimeHelpers.parseDate(date);

    const dayOfWeek = appointmentDate.getDay();
    console.log("[v0] Day of week:", dayOfWeek, "(0=Sunday, 6=Saturday)");

    const schedules = await this.userRepository.getSchedulesByDay(
      technicianId,
      dayOfWeek
    );
    console.log("[v0] Schedules found:", schedules);

    if (schedules.length === 0) {
      console.log("[v0] No schedules found for this day");
      return []; // Technician doesn't work on this day
    }

    // Get existing appointments for the day (excluding cancelled)
    const existingAppointments =
      await this.appointmentRepository.findByTechnicianAndDate(
        technicianId,
        date
      );
    console.log("[v0] Existing appointments:", existingAppointments.length);

    const availableSlots: AvailableSlot[] = [];

    // For each work period, generate available slots
    for (const schedule of schedules) {
      console.log(
        "[v0] Processing schedule:",
        schedule.start_time,
        "-",
        schedule.end_time
      );

      const potentialSlots = TimeHelpers.generateTimeSlots(
        schedule.start_time,
        schedule.end_time,
        totalDuration // Use total duration instead of fixed 60 minutes
      );

      console.log("[v0] Generated", potentialSlots.length, "potential slots");

      // Filter out slots that conflict with existing appointments
      for (const slot of potentialSlots) {
        const hasConflict = existingAppointments.some((apt) => {
          const overlap = TimeHelpers.timesOverlap(
            slot.start_time,
            slot.end_time,
            apt.start_time,
            apt.end_time
          );
          if (overlap) {
            console.log(
              "[v0] Slot",
              slot.start_time,
              "-",
              slot.end_time,
              "conflicts with appointment",
              apt.start_time,
              "-",
              apt.end_time
            );
          }
          return overlap;
        });

        if (!hasConflict) {
          availableSlots.push({
            start_time: slot.start_time,
            end_time: slot.end_time,
            duration_minutes: totalDuration,
          });
        }
      }
    }

    console.log("[v0] Total available slots:", availableSlots.length);
    return availableSlots;
  }

  /**
   * Check if technician is available for a time slot
   */
  private async checkTechnicianAvailability(
    technicianId: string,
    date: string,
    startTime: string,
    endTime: string,
    excludeAppointmentId?: string
  ): Promise<boolean> {
    console.log("[v0] Checking availability for:", {
      technicianId,
      date,
      startTime,
      endTime,
    });

    // Get day of week (0=Sunday, 6=Saturday)
    const appointmentDate = TimeHelpers.parseDate(date);
    const dayOfWeek = appointmentDate.getDay();

    console.log("[v0] Day of week:", dayOfWeek);

    // Get technician's schedule for this day
    const schedules = await this.userRepository.getSchedulesByDay(
      technicianId,
      dayOfWeek
    );
    console.log("[v0] Schedules found:", schedules);

    if (schedules.length === 0) {
      console.log(
        "[v0] No schedules found - technician does not work on this day"
      );
      return false; // Technician doesn't work on this day
    }

    // Check if requested time is within working hours
    const isWithinWorkingHours = schedules.some((schedule) => {
      const within = TimeHelpers.isTimeWithinRange(
        startTime,
        endTime,
        schedule.start_time,
        schedule.end_time
      );
      console.log(
        "[v0] Checking if",
        startTime,
        "-",
        endTime,
        "is within",
        schedule.start_time,
        "-",
        schedule.end_time,
        ":",
        within
      );
      return within;
    });

    if (!isWithinWorkingHours) {
      console.log("[v0] Requested time is outside working hours");
      return false;
    }

    // Check for conflicts with existing appointments
    const existingAppointments =
      await this.appointmentRepository.findByTechnicianAndDate(
        technicianId,
        date
      );
    console.log(
      "[v0] Existing appointments on this date:",
      existingAppointments.length
    );

    const hasConflict = existingAppointments.some((appointment) => {
      // Skip the appointment being updated
      if (excludeAppointmentId && appointment.id === excludeAppointmentId) {
        return false;
      }

      const overlap = TimeHelpers.timesOverlap(
        startTime,
        endTime,
        appointment.start_time,
        appointment.end_time
      );
      if (overlap) {
        console.log(
          "[v0] Conflict found with appointment:",
          appointment.id,
          appointment.start_time,
          "-",
          appointment.end_time
        );
      }
      return overlap;
    });

    console.log("[v0] Has conflict:", hasConflict);
    return !hasConflict;
  }

  /**
   * Create a reminder for an appointment
   */
  async createReminder(
    dto: CreateReminderDto,
    createdBy: string
  ): Promise<Reminder> {
    const appointment = await this.appointmentRepository.findById(
      dto.appointment_id
    );
    if (!appointment) {
      throw new NotFoundError("Appointment not found");
    }

    return this.appointmentRepository.createReminder({
      appointment_id: dto.appointment_id,
      client_id: appointment.client_id,
      reminder_date: new Date(dto.reminder_date),
      message: dto.message,
      created_by: createdBy,
    });
  }

  /**
   * Get reminders for a client
   */
  async getClientReminders(clientId: string): Promise<Reminder[]> {
    return this.appointmentRepository.getRemindersByClientId(clientId);
  }

  /**
   * Get reminders for an appointment
   */
  async getAppointmentReminders(appointmentId: string): Promise<Reminder[]> {
    return this.appointmentRepository.getRemindersByAppointmentId(
      appointmentId
    );
  }
}
