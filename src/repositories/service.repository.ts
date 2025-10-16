// src/repositories/service.repository.ts
import { supabase } from '../config/supabase';
import {
  ServiceCategory,
  Service,
  ServiceWithCategory,
  TechnicianService,
  AppointmentService,
  AppointmentServiceWithDetails
} from '../types/service.types';
import { NotFoundError, ConflictError } from '../utils/errors';

export class ServiceRepository {
  // ==================== SERVICE CATEGORIES ====================

  /**
   * Create a new service category
   */
  async createCategory(categoryData: Omit<ServiceCategory, 'id' | 'created_at' | 'updated_at'>): Promise<ServiceCategory> {
    const { data, error } = await supabase
      .from('service_categories')
      .insert([categoryData])
      .select()
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return data;
  }

  /**
   * Get all service categories
   */
  async getAllCategories(): Promise<ServiceCategory[]> {
    const { data, error } = await supabase
      .from('service_categories')
      .select('*')
      .order('name', { ascending: true });

    if (error) {
      throw new Error(error.message);
    }

    return data || [];
  }

  /**
   * Get category by ID
   */
  async getCategoryById(id: string): Promise<ServiceCategory | null> {
    const { data, error } = await supabase
      .from('service_categories')
      .select('*')
      .eq('id', id)
      .single();

    if (error && error.code !== 'PGRST116') {
      throw new Error(error.message);
    }

    return data;
  }

  /**
   * Update service category
   */
  async updateCategory(id: string, updates: Partial<Omit<ServiceCategory, 'id' | 'created_at' | 'updated_at'>>): Promise<ServiceCategory> {
    const { data, error } = await supabase
      .from('service_categories')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        throw new NotFoundError('Category not found');
      }
      throw new Error(error.message);
    }

    return data;
  }

  /**
   * Delete service category
   */
  async deleteCategory(id: string): Promise<void> {
    const { error } = await supabase
      .from('service_categories')
      .delete()
      .eq('id', id);

    if (error) {
      throw new Error(error.message);
    }
  }

  // ==================== SERVICES ====================

  /**
   * Create a new service
   */
  async createService(serviceData: Omit<Service, 'id' | 'created_at' | 'updated_at'>): Promise<Service> {
    const { data, error } = await supabase
      .from('services')
      .insert([serviceData])
      .select()
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return data;
  }

  /**
   * Get all services
   */
  async getAllServices(activeOnly: boolean = false): Promise<ServiceWithCategory[]> {
    let query = supabase
      .from('services')
      .select(`
        *,
        category:service_categories(name, color, icon)
      `)
      .order('category_id', { ascending: true })
      .order('price', { ascending: true });

    if (activeOnly) {
      query = query.eq('is_active', true);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(error.message);
    }

    return (data || []).map(item => ({
      ...item,
      category_name: item.category?.name || 'Unknown',
      category_color: item.category?.color,
      category_icon: item.category?.icon,
    }));
  }

  /**
   * Get services by category
   */
  async getServicesByCategory(categoryId: string, activeOnly: boolean = false): Promise<Service[]> {
    let query = supabase
      .from('services')
      .select('*')
      .eq('category_id', categoryId)
      .order('price', { ascending: true });

    if (activeOnly) {
      query = query.eq('is_active', true);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(error.message);
    }

    return data || [];
  }

  /**
   * Get service by ID
   */
  async getServiceById(id: string): Promise<Service | null> {
    const { data, error } = await supabase
      .from('services')
      .select('*')
      .eq('id', id)
      .single();

    if (error && error.code !== 'PGRST116') {
      throw new Error(error.message);
    }

    return data;
  }

  /**
   * Get multiple services by IDs
   */
  async getServicesByIds(ids: string[]): Promise<Service[]> {
    const { data, error } = await supabase
      .from('services')
      .select('*')
      .in('id', ids);

    if (error) {
      throw new Error(error.message);
    }

    return data || [];
  }

  /**
   * Update service
   */
  async updateService(id: string, updates: Partial<Omit<Service, 'id' | 'created_at' | 'updated_at'>>): Promise<Service> {
    const { data, error } = await supabase
      .from('services')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        throw new NotFoundError('Service not found');
      }
      throw new Error(error.message);
    }

    return data;
  }

  /**
   * Delete service
   */
  async deleteService(id: string): Promise<void> {
    const { error } = await supabase
      .from('services')
      .delete()
      .eq('id', id);

    if (error) {
      throw new Error(error.message);
    }
  }

  // ==================== TECHNICIAN SERVICES ====================

  /**
   * Assign service to technician
   */
  async assignServiceToTechnician(technicianId: string, serviceId: string): Promise<TechnicianService> {
    const { data, error } = await supabase
      .from('technician_services')
      .insert([{ technician_id: technicianId, service_id: serviceId }])
      .select()
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new ConflictError('Service already assigned to this technician');
      }
      throw new Error(error.message);
    }

    return data;
  }

  /**
   * Assign multiple services to technician
   */
  async assignMultipleServices(technicianId: string, serviceIds: string[]): Promise<TechnicianService[]> {
    const insertData = serviceIds.map(serviceId => ({
      technician_id: technicianId,
      service_id: serviceId
    }));

    const { data, error } = await supabase
      .from('technician_services')
      .insert(insertData)
      .select();

    if (error) {
      throw new Error(error.message);
    }

    return data || [];
  }

  /**
   * Get services for a technician
   */
  async getTechnicianServices(technicianId: string): Promise<ServiceWithCategory[]> {
    const { data, error } = await supabase
      .from('technician_services')
      .select(`
        service_id,
        services:service_id (
          *,
          category:service_categories(name, color, icon)
        )
      `)
      .eq('technician_id', technicianId);

    if (error) {
      throw new Error(error.message);
    }

    return (data || []).map((item: any) => ({
      ...item.services,
      category_name: item.services.category?.name || 'Unknown',
      category_color: item.services.category?.color,
      category_icon: item.services.category?.icon,
    }));
  }

  /**
   * Remove service from technician
   */
  async removeServiceFromTechnician(technicianId: string, serviceId: string): Promise<void> {
    const { error } = await supabase
      .from('technician_services')
      .delete()
      .eq('technician_id', technicianId)
      .eq('service_id', serviceId);

    if (error) {
      throw new Error(error.message);
    }
  }

  /**
   * Check if technician has service
   */
  async technicianHasService(technicianId: string, serviceId: string): Promise<boolean> {
    const { data, error } = await supabase
      .from('technician_services')
      .select('id')
      .eq('technician_id', technicianId)
      .eq('service_id', serviceId)
      .single();

    if (error && error.code !== 'PGRST116') {
      throw new Error(error.message);
    }

    return !!data;
  }

  // ==================== APPOINTMENT SERVICES ====================

  /**
   * Add services to appointment
   */
  async addServicesToAppointment(appointmentId: string, services: { serviceId: string; price: number; duration: number }[]): Promise<AppointmentService[]> {
    const insertData = services.map(s => ({
      appointment_id: appointmentId,
      service_id: s.serviceId,
      price_at_booking: s.price,
      duration_at_booking: s.duration
    }));

    const { data, error } = await supabase
      .from('appointment_services')
      .insert(insertData)
      .select();

    if (error) {
      throw new Error(error.message);
    }

    return data || [];
  }

  /**
   * Get services for an appointment
   */
  async getAppointmentServices(appointmentId: string): Promise<AppointmentServiceWithDetails[]> {
    const { data, error } = await supabase
      .from('appointment_services')
      .select(`
        *,
        service:services(
          name,
          category:service_categories(name)
        )
      `)
      .eq('appointment_id', appointmentId);

    if (error) {
      throw new Error(error.message);
    }

    return (data || []).map((item: any) => ({
      ...item,
      service_name: item.service?.name || 'Unknown',
      category_name: item.service?.category?.name || 'Unknown',
    }));
  }

  /**
   * Delete appointment services
   */
  async deleteAppointmentServices(appointmentId: string): Promise<void> {
    const { error } = await supabase
      .from('appointment_services')
      .delete()
      .eq('appointment_id', appointmentId);

    if (error) {
      throw new Error(error.message);
    }
  }
}
