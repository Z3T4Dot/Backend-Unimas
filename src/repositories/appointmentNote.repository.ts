// src/repositories/appointmentNote.repository.ts
import { supabase } from '../config/supabase';
import {
  AppointmentNote,
  AppointmentNoteWithDetails,
  ClientRecord,
  CreateAppointmentNoteDTO,
  UpdateAppointmentNoteDTO
} from '../types/appointmentNote.types';

export class AppointmentNoteRepository {
  /**
   * Create a new appointment note
   */
  async create(
    data: CreateAppointmentNoteDTO,
    clientId: string,
    technicianId: string,
    createdBy: string
  ): Promise<AppointmentNote> {
    const { data: note, error } = await supabase
      .from('appointment_notes')
      .insert({
        ...data,
        client_id: clientId,
        technician_id: technicianId,
        created_by: createdBy,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return note;
  }

  /**
   * Get note by appointment ID
   */
  async findByAppointmentId(appointmentId: string): Promise<AppointmentNote | null> {
    const { data, error } = await supabase
      .from('appointment_notes')
      .select('*')
      .eq('appointment_id', appointmentId)
      .single();

    if (error && error.code !== 'PGRST116') throw new Error(error.message);
    return data;
  }

  /**
   * Get note by ID with full details
   */
  async findByIdWithDetails(noteId: string): Promise<AppointmentNoteWithDetails | null> {
    const { data, error } = await supabase
      .from('appointment_notes')
      .select(`
        *,
        client:users!appointment_notes_client_id_fkey(id, name, email, phone),
        technician:users!appointment_notes_technician_id_fkey(id, name),
        appointment:appointments(
          id,
          date,
          start_time,
          total_amount
        )
      `)
      .eq('id', noteId)
      .single();

    if (error && error.code !== 'PGRST116') throw new Error(error.message);
    if (!data) return null;

    // Get services for this appointment
    const { data: servicesData } = await supabase
      .from('appointment_services')
      .select('services(name)')
      .eq('appointment_id', data.appointment_id);

    const services = servicesData?.map((s: any) => s.services?.name || 'Unknown') || [];

    return {
      ...data,
      client_name: data.client?.name || '',
      client_email: data.client?.email || '',
      client_phone: data.client?.phone,
      technician_name: data.technician?.name || '',
      appointment_date: data.appointment?.date,
      appointment_start_time: data.appointment?.start_time,
      services,
      total_amount: data.appointment?.total_amount,
    };
  }

  /**
   * Get all notes for a client
   */
  async findByClientId(clientId: string): Promise<AppointmentNoteWithDetails[]> {
    const { data, error } = await supabase
      .from('appointment_notes')
      .select(`
        *,
        client:users!appointment_notes_client_id_fkey(id, name, email, phone),
        technician:users!appointment_notes_technician_id_fkey(id, name),
        appointment:appointments(
          id,
          date,
          start_time,
          total_amount
        )
      `)
      .eq('client_id', clientId)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    if (!data || data.length === 0) return [];

    // Get services for all appointments
    const appointmentIds = data.map(note => note.appointment_id);
    const { data: servicesData } = await supabase
      .from('appointment_services')
      .select('appointment_id, services(name)')
      .in('appointment_id', appointmentIds);

    const servicesByAppointment: Record<string, string[]> = {};
    servicesData?.forEach((s: any) => {
      if (!servicesByAppointment[s.appointment_id]) {
        servicesByAppointment[s.appointment_id] = [];
      }
      servicesByAppointment[s.appointment_id].push(s.services?.name || 'Unknown');
    });

    return data.map(note => ({
      ...note,
      client_name: note.client?.name || '',
      client_email: note.client?.email || '',
      client_phone: note.client?.phone,
      technician_name: note.technician?.name || '',
      appointment_date: note.appointment?.date,
      appointment_start_time: note.appointment?.start_time,
      services: servicesByAppointment[note.appointment_id] || [],
      total_amount: note.appointment?.total_amount,
    }));
  }

  /**
   * Get all clients with their records (for admin view)
   */
  async getAllClientRecords(): Promise<ClientRecord[]> {
    // Get all clients who have appointments
    const { data: clientsData, error: clientsError } = await supabase
      .from('appointments')
      .select(`
        client_id,
        client:users!appointments_client_id_fkey(id, name, email, phone),
        date
      `)
      .order('date', { ascending: false });

    if (clientsError) throw new Error(clientsError.message);

    // Group by client
    const clientsMap = new Map<string, any>();
    clientsData?.forEach(apt => {
      if (!clientsMap.has(apt.client_id)) {
        const client = Array.isArray(apt.client) ? apt.client[0] : apt.client;
        clientsMap.set(apt.client_id, {
          client_id: apt.client_id,
          client_name: client?.name || '',
          client_email: client?.email || '',
          client_phone: client?.phone,
          dates: []
        });
      }
      clientsMap.get(apt.client_id).dates.push(new Date(apt.date));
    });

    // Get notes for each client
    const records: ClientRecord[] = [];
    for (const [clientId, clientInfo] of clientsMap) {
      const notes = await this.findByClientId(clientId);

      const dates = clientInfo.dates.sort((a: Date, b: Date) => a.getTime() - b.getTime());

      // Count total appointments for this client
      const { count: totalAppointments } = await supabase
        .from('appointments')
        .select('*', { count: 'exact', head: true })
        .eq('client_id', clientId);

      records.push({
        client_id: clientId,
        client_name: clientInfo.client_name,
        client_email: clientInfo.client_email,
        client_phone: clientInfo.client_phone,
        total_appointments: totalAppointments || 0,
        total_notes: notes.length,
        first_visit: dates[0],
        last_visit: dates[dates.length - 1],
        notes,
      });
    }

    // Sort by last visit (most recent first)
    return records.sort((a, b) => b.last_visit.getTime() - a.last_visit.getTime());
  }

  /**
   * Update an appointment note
   */
  async update(noteId: string, updates: UpdateAppointmentNoteDTO): Promise<AppointmentNote> {
    const { data, error } = await supabase
      .from('appointment_notes')
      .update(updates)
      .eq('id', noteId)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  /**
   * Delete an appointment note
   */
  async delete(noteId: string): Promise<void> {
    const { error } = await supabase
      .from('appointment_notes')
      .delete()
      .eq('id', noteId);

    if (error) throw new Error(error.message);
  }

  /**
   * Check if note exists for appointment
   */
  async existsForAppointment(appointmentId: string): Promise<boolean> {
    const { count, error } = await supabase
      .from('appointment_notes')
      .select('*', { count: 'exact', head: true })
      .eq('appointment_id', appointmentId);

    if (error) throw new Error(error.message);
    return (count || 0) > 0;
  }
}
