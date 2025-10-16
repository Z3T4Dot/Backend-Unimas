// src/controllers/service.controller.ts
import { Response } from 'express';
import { ServiceService } from '../services/service.service';
import { ResponseHandler } from '../utils/response';
import { AuthRequest } from '../middleware/auth';

export class ServiceController {
  private serviceService: ServiceService;

  constructor() {
    this.serviceService = new ServiceService();
  }

  // ==================== CATEGORIES ====================

  /**
   * Create service category (admin only)
   */
  createCategory = async (req: AuthRequest, res: Response) => {
    const category = await this.serviceService.createCategory(req.body);
    return ResponseHandler.created(res, category, 'Category created successfully');
  };

  /**
   * Get all categories
   */
  getAllCategories = async (req: AuthRequest, res: Response) => {
    const categories = await this.serviceService.getAllCategories();
    return ResponseHandler.success(res, categories);
  };

  /**
   * Get category by ID
   */
  getCategoryById = async (req: AuthRequest, res: Response) => {
    const category = await this.serviceService.getCategoryById(req.params.id);
    return ResponseHandler.success(res, category);
  };

  /**
   * Update category (admin only)
   */
  updateCategory = async (req: AuthRequest, res: Response) => {
    const category = await this.serviceService.updateCategory(req.params.id, req.body);
    return ResponseHandler.success(res, category, 'Category updated successfully');
  };

  /**
   * Delete category (admin only)
   */
  deleteCategory = async (req: AuthRequest, res: Response) => {
    await this.serviceService.deleteCategory(req.params.id);
    return ResponseHandler.success(res, null, 'Category deleted successfully');
  };

  // ==================== SERVICES ====================

  /**
   * Create service (admin only)
   */
  createService = async (req: AuthRequest, res: Response) => {
    const service = await this.serviceService.createService(req.body);
    return ResponseHandler.created(res, service, 'Service created successfully');
  };

  /**
   * Get all services
   */
  getAllServices = async (req: AuthRequest, res: Response) => {
    const activeOnly = req.query.active === 'true';
    const services = await this.serviceService.getAllServices(activeOnly);
    return ResponseHandler.success(res, services);
  };

  /**
   * Get services by category
   */
  getServicesByCategory = async (req: AuthRequest, res: Response) => {
    const activeOnly = req.query.active === 'true';
    const services = await this.serviceService.getServicesByCategory(
      req.params.categoryId,
      activeOnly
    );
    return ResponseHandler.success(res, services);
  };

  /**
   * Get service by ID
   */
  getServiceById = async (req: AuthRequest, res: Response) => {
    const service = await this.serviceService.getServiceById(req.params.id);
    return ResponseHandler.success(res, service);
  };

  /**
   * Update service (admin only)
   */
  updateService = async (req: AuthRequest, res: Response) => {
    const service = await this.serviceService.updateService(req.params.id, req.body);
    return ResponseHandler.success(res, service, 'Service updated successfully');
  };

  /**
   * Delete service (admin only)
   */
  deleteService = async (req: AuthRequest, res: Response) => {
    await this.serviceService.deleteService(req.params.id);
    return ResponseHandler.success(res, null, 'Service deleted successfully');
  };

  // ==================== TECHNICIAN SERVICES ====================

  /**
   * Assign service to technician
   */
  assignServiceToTechnician = async (req: AuthRequest, res: Response) => {
    await this.serviceService.assignServiceToTechnician(req.body);
    return ResponseHandler.success(res, null, 'Service assigned successfully');
  };

  /**
   * Assign multiple services to technician
   */
  assignMultipleServices = async (req: AuthRequest, res: Response) => {
    await this.serviceService.assignMultipleServices(req.body);
    return ResponseHandler.success(res, null, 'Services assigned successfully');
  };

  /**
   * Get technician services
   */
  getTechnicianServices = async (req: AuthRequest, res: Response) => {
    const services = await this.serviceService.getTechnicianServices(req.params.technicianId);
    return ResponseHandler.success(res, services);
  };

  /**
   * Remove service from technician
   */
  removeServiceFromTechnician = async (req: AuthRequest, res: Response) => {
    const { technicianId, serviceId } = req.params;
    await this.serviceService.removeServiceFromTechnician(technicianId, serviceId);
    return ResponseHandler.success(res, null, 'Service removed successfully');
  };
}
