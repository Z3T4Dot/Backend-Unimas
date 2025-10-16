// src/repositories/appointment.repository.ts
import { supabase } from '../config/supabase';
import { Appointment, AppointmentStatus, AppointmentWithDetails, Reminder } from '../types/appointment.types';
import { NotFoundError } from '../utils/errors';

export class AppointmentRepository {
  /**
   * Create a new appointment
   */
  async create(appointmentData: Omit<Appointment, 'id' | 'created_at' | 'updated_at' | 'cancelled_at' | 'cancelled_by' | 'cancellation_reason'>): Promise<Appointment> {
    const { data, error } = await supabase
      .from('appointments')
      .insert([appointmentData])
      .select()
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return data;
  }

  /**
   * Find appointment by ID
   */
  async findById(id: string): Promise<Appointment | null> {
    const { data, error } = await supabase
      .from('appointments')
      .select('*')
      .eq('id', id)
      .single();

    if (error && error.code !== 'PGRST116') {
      throw new Error(error.message);
    }

    return data;
  }

  /**
   * Find appointment with full details (joins with users)
   */
  async findByIdWithDetails(id: string): Promise<AppointmentWithDetails | null> {
    const { data, error } = await supabase
      .from('appointments')
      .select(`
        *,
        client:users!appointments_client_id_fkey(name, email),
        technician:users!appointments_technician_id_fkey(name, email)
      `)
      .eq('id', id)
      .single();

    if (error && error.code !== 'PGRST116') {
      throw new Error(error.message);
    }

    if (!data) return null;

    return {
      ...data,
      client_name: data.client.name,
      client_email: data.client.email,
      technician_name: data.technician.name,
      technician_email: data.technician.email,
    };
  }

  /**
   * Find all appointments for a client
   */
  async findByClientId(clientId: string): Promise<AppointmentWithDetails[]> {
    const { data, error } = await supabase
      .from('appointments')
      .select(`
        *,
        client:users!appointments_client_id_fkey(name, email),
        technician:users!appointments_technician_id_fkey(name, email)
      `)
      .eq('client_id', clientId)
      .order('date', { ascending: false })
      .order('start_time', { ascending: false });

    if (error) {
      throw new Error(error.message);
    }

    return await this.mapToAppointmentsWithDetails(data || []);
  }

  /**
   * Find all appointments for a technician
   */
  async findByTechnicianId(technicianId: string): Promise<AppointmentWithDetails[]> {
    const { data, error } = await supabase
      .from('appointments')
      .select(`
        *,
        client:users!appointments_client_id_fkey(name, email),
        technician:users!appointments_technician_id_fkey(name, email)
      `)
      .eq('technician_id', technicianId)
      .order('date', { ascending: false })
      .order('start_time', { ascending: false });

    if (error) {
      throw new Error(error.message);
    }

    return await this.mapToAppointmentsWithDetails(data || []);
  }

  /**
   * Find appointments by technician and date
   */
  async findByTechnicianAndDate(technicianId: string, date: string): Promise<Appointment[]> {
    const { data, error } = await supabase
      .from('appointments')
      .select('*')
      .eq('technician_id', technicianId)
      .eq('date', date)
      .neq('status', AppointmentStatus.CANCELLED)
      .order('start_time', { ascending: true });

    if (error) {
      throw new Error(error.message);
    }

    return data || [];
  }

  /**
   * Find all appointments (admin view)
   */
  async findAll(filters?: {
    status?: AppointmentStatus;
    date?: string;
    technicianId?: string;
    clientId?: string;
  }): Promise<AppointmentWithDetails[]> {
    let query = supabase
      .from('appointments')
      .select(`
        *,
        client:users!appointments_client_id_fkey(name, email),
        technician:users!appointments_technician_id_fkey(name, email)
      `);

    if (filters?.status) {
      query = query.eq('status', filters.status);
    }
    if (filters?.date) {
      query = query.eq('date', filters.date);
    }
    if (filters?.technicianId) {
      query = query.eq('technician_id', filters.technicianId);
    }
    if (filters?.clientId) {
      query = query.eq('client_id', filters.clientId);
    }

    const { data, error } = await query
      .order('date', { ascending: false })
      .order('start_time', { ascending: false });

    if (error) {
      throw new Error(error.message);
    }

    return await this.mapToAppointmentsWithDetails(data || []);
  }

  /**
   * Update appointment
   */
  async update(id: string, updates: Partial<Appointment>): Promise<Appointment> {
    const { data, error } = await supabase
      .from('appointments')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        throw new NotFoundError('Appointment not found');
      }
      throw new Error(error.message);
    }

    return data;
  }

  /**
   * Cancel appointment
   */
  async cancel(id: string, cancelledBy: string, reason: string): Promise<Appointment> {
    const { data, error } = await supabase
      .from('appointments')
      .update({
        status: AppointmentStatus.CANCELLED,
        cancelled_at: new Date().toISOString(),
        cancelled_by: cancelledBy,
        cancellation_reason: reason,
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        throw new NotFoundError('Appointment not found');
      }
      throw new Error(error.message);
    }

    return data;
  }

  /**
   * Complete appointment
   */
  async complete(id: string, totalAmount?: number): Promise<Appointment> {
    const updates: any = {
      status: AppointmentStatus.COMPLETED,
    };

    if (totalAmount !== undefined) {
      updates.total_amount = totalAmount;
    }

    return this.update(id, updates);
  }

  /**
   * Delete appointment
   */
  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from('appointments')
      .delete()
      .eq('id', id);

    if (error) {
      throw new Error(error.message);
    }
  }

  /**
   * Get technician's appointments for a specific date with details
   */
  async getTechnicianDailyAppointments(technicianId: string, date: string): Promise<AppointmentWithDetails[]> {
    const { data, error } = await supabase
      .from('appointments')
      .select(`
        *,
        client:users!appointments_client_id_fkey(name, email),
        technician:users!appointments_technician_id_fkey(name, email)
      `)
      .eq('technician_id', technicianId)
      .eq('date', date)
      .order('start_time', { ascending: true });

    if (error) {
      throw new Error(error.message);
    }

    return await this.mapToAppointmentsWithDetails(data || []);
  }

  /**
   * Create reminder
   */
  async createReminder(reminderData: Omit<Reminder, 'id' | 'created_at' | 'sent' | 'sent_at'>): Promise<Reminder> {
    const { data, error } = await supabase
      .from('reminders')
      .insert([{ ...reminderData, sent: false }])
      .select()
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return data;
  }

  /**
   * Get reminders for an appointment
   */
  async getRemindersByAppointmentId(appointmentId: string): Promise<Reminder[]> {
    const { data, error } = await supabase
      .from('reminders')
      .select('*')
      .eq('appointment_id', appointmentId)
      .order('reminder_date', { ascending: true });

    if (error) {
      throw new Error(error.message);
    }

    return data || [];
  }

  /**
   * Get reminders for a client
   */
  async getRemindersByClientId(clientId: string): Promise<Reminder[]> {
    const { data, error } = await supabase
      .from('reminders')
      .select('*')
      .eq('client_id', clientId)
      .order('reminder_date', { ascending: true });

    if (error) {
      throw new Error(error.message);
    }

    return data || [];
  }

  /**
   * Get pending reminders (not sent yet and reminder_date has passed)
   */
  async getPendingReminders(): Promise<Reminder[]> {
    const { data, error } = await supabase
      .from('reminders')
      .select('*')
      .eq('sent', false)
      .lte('reminder_date', new Date().toISOString())
      .order('reminder_date', { ascending: true });

    if (error) {
      throw new Error(error.message);
    }

    return data || [];
  }

  /**
   * Mark reminder as sent
   */
  async markReminderAsSent(reminderId: string): Promise<Reminder> {
    const { data, error } = await supabase
      .from('reminders')
      .update({
        sent: true,
        sent_at: new Date().toISOString(),
      })
      .eq('id', reminderId)
      .select()
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return data;
  }

  /**
   * Helper to map appointments with user details and services
   */
  private async mapToAppointmentsWithDetails(data: any[]): Promise<AppointmentWithDetails[]> {
    const appointments: AppointmentWithDetails[] = [];

    for (const item of data) {
      // Get services for this appointment
      const { data: servicesData, error: servicesError } = await supabase
        .from('appointment_services')
        .select(`
          service_id,
          price_at_booking,
          duration_at_booking,
          services:services(id, name)
        `)
        .eq('appointment_id', item.id);

      let services: any[] = [];
      let total_amount = item.total_amount || 0;
      let total_duration = 0;

      if (!servicesError && servicesData) {
        services = servicesData.map(s => {
          const service = Array.isArray(s.services) ? s.services[0] : s.services;
          return {
            id: service?.id || s.service_id,
            name: service?.name || 'Unknown Service',
            price_at_booking: s.price_at_booking,
            duration_at_booking: s.duration_at_booking,
          };
        });

        // Calculate totals from services if not already set
        if (!item.total_amount) {
          total_amount = servicesData.reduce((sum, s) => sum + (s.price_at_booking || 0), 0);
        }
        total_duration = servicesData.reduce((sum, s) => sum + (s.duration_at_booking || 0), 0);
      }

      appointments.push({
        ...item,
        client_name: item.client?.name || 'Unknown',
        client_email: item.client?.email || '',
        technician_name: item.technician?.name || 'Unknown',
        technician_email: item.technician?.email || '',
        services,
        total_amount,
        total_duration,
      });
    }

    return appointments;
  }
}
