// src/services/service.service.ts
import { ServiceRepository } from '../repositories/service.repository';
import { UserRepository } from '../repositories/user.repository';
import {
  ServiceCategory,
  Service,
  ServiceWithCategory,
} from '../types/service.types';
import { UserRole } from '../types/user.types';
import {
  CreateServiceCategoryDto,
  UpdateServiceCategoryDto,
  CreateServiceDto,
  UpdateServiceDto,
  AssignServiceToTechnicianDto,
  AssignMultipleServicesDto
} from '../dto/service.dto';
import { NotFoundError, ValidationError } from '../utils/errors';

export class ServiceService {
  private serviceRepository: ServiceRepository;
  private userRepository: UserRepository;

  constructor() {
    this.serviceRepository = new ServiceRepository();
    this.userRepository = new UserRepository();
  }

  // ==================== SERVICE CATEGORIES ====================

  /**
   * Create service category (admin only)
   */
  async createCategory(dto: CreateServiceCategoryDto): Promise<ServiceCategory> {
    return this.serviceRepository.createCategory(dto);
  }

  /**
   * Get all categories
   */
  async getAllCategories(): Promise<ServiceCategory[]> {
    return this.serviceRepository.getAllCategories();
  }

  /**
   * Get category by ID
   */
  async getCategoryById(id: string): Promise<ServiceCategory> {
    const category = await this.serviceRepository.getCategoryById(id);
    if (!category) {
      throw new NotFoundError('Category not found');
    }
    return category;
  }

  /**
   * Update category (admin only)
   */
  async updateCategory(id: string, dto: UpdateServiceCategoryDto): Promise<ServiceCategory> {
    const category = await this.serviceRepository.getCategoryById(id);
    if (!category) {
      throw new NotFoundError('Category not found');
    }
    return this.serviceRepository.updateCategory(id, dto);
  }

  /**
   * Delete category (admin only)
   */
  async deleteCategory(id: string): Promise<void> {
    const category = await this.serviceRepository.getCategoryById(id);
    if (!category) {
      throw new NotFoundError('Category not found');
    }
    await this.serviceRepository.deleteCategory(id);
  }

  // ==================== SERVICES ====================

  /**
   * Create service (admin only)
   */
  async createService(dto: CreateServiceDto): Promise<Service> {
    // Verify category exists
    const category = await this.serviceRepository.getCategoryById(dto.category_id);
    if (!category) {
      throw new NotFoundError('Category not found');
    }

    return this.serviceRepository.createService(dto);
  }

  /**
   * Get all services
   */
  async getAllServices(activeOnly: boolean = false): Promise<ServiceWithCategory[]> {
    return this.serviceRepository.getAllServices(activeOnly);
  }

  /**
   * Get services by category
   */
  async getServicesByCategory(categoryId: string, activeOnly: boolean = false): Promise<Service[]> {
    const category = await this.serviceRepository.getCategoryById(categoryId);
    if (!category) {
      throw new NotFoundError('Category not found');
    }
    return this.serviceRepository.getServicesByCategory(categoryId, activeOnly);
  }

  /**
   * Get service by ID
   */
  async getServiceById(id: string): Promise<Service> {
    const service = await this.serviceRepository.getServiceById(id);
    if (!service) {
      throw new NotFoundError('Service not found');
    }
    return service;
  }

  /**
   * Update service (admin only)
   */
  async updateService(id: string, dto: UpdateServiceDto): Promise<Service> {
    const service = await this.serviceRepository.getServiceById(id);
    if (!service) {
      throw new NotFoundError('Service not found');
    }

    // If changing category, verify new category exists
    if (dto.category_id) {
      const category = await this.serviceRepository.getCategoryById(dto.category_id);
      if (!category) {
        throw new NotFoundError('Category not found');
      }
    }

    return this.serviceRepository.updateService(id, dto);
  }

  /**
   * Delete service (admin only)
   */
  async deleteService(id: string): Promise<void> {
    const service = await this.serviceRepository.getServiceById(id);
    if (!service) {
      throw new NotFoundError('Service not found');
    }
    await this.serviceRepository.deleteService(id);
  }

  // ==================== TECHNICIAN SERVICES ====================

  /**
   * Assign service to technician
   */
  async assignServiceToTechnician(dto: AssignServiceToTechnicianDto): Promise<void> {
    // Verify technician exists and is a technician/admin
    const technician = await this.userRepository.findById(dto.technician_id);
    if (!technician) {
      throw new NotFoundError('Technician not found');
    }
    if (technician.role !== UserRole.TECHNICIAN && technician.role !== UserRole.ADMIN) {
      throw new ValidationError('User is not a technician');
    }

    // Verify service exists
    const service = await this.serviceRepository.getServiceById(dto.service_id);
    if (!service) {
      throw new NotFoundError('Service not found');
    }

    await this.serviceRepository.assignServiceToTechnician(dto.technician_id, dto.service_id);
  }

  /**
   * Assign multiple services to technician
   */
  async assignMultipleServices(dto: AssignMultipleServicesDto): Promise<void> {
    // Verify technician exists
    const technician = await this.userRepository.findById(dto.technician_id);
    if (!technician) {
      throw new NotFoundError('Technician not found');
    }
    if (technician.role !== UserRole.TECHNICIAN && technician.role !== UserRole.ADMIN) {
      throw new ValidationError('User is not a technician');
    }

    // Verify all services exist
    const services = await this.serviceRepository.getServicesByIds(dto.service_ids);
    if (services.length !== dto.service_ids.length) {
      throw new ValidationError('One or more services not found');
    }

    await this.serviceRepository.assignMultipleServices(dto.technician_id, dto.service_ids);
  }

  /**
   * Get services for a technician
   */
  async getTechnicianServices(technicianId: string): Promise<ServiceWithCategory[]> {
    const technician = await this.userRepository.findById(technicianId);
    if (!technician) {
      throw new NotFoundError('Technician not found');
    }

    return this.serviceRepository.getTechnicianServices(technicianId);
  }

  /**
   * Remove service from technician
   */
  async removeServiceFromTechnician(technicianId: string, serviceId: string): Promise<void> {
    const technician = await this.userRepository.findById(technicianId);
    if (!technician) {
      throw new NotFoundError('Technician not found');
    }

    const service = await this.serviceRepository.getServiceById(serviceId);
    if (!service) {
      throw new NotFoundError('Service not found');
    }

    await this.serviceRepository.removeServiceFromTechnician(technicianId, serviceId);
  }

  /**
   * Get technicians that offer a specific service
   */
  async getTechniciansForService(serviceId: string): Promise<any[]> {
    const service = await this.serviceRepository.getServiceById(serviceId);
    if (!service) {
      throw new NotFoundError('Service not found');
    }

    // This would require a new repository method or can be done via join
    // For now, we'll return empty array - can be implemented later if needed
    return [];
  }
}
