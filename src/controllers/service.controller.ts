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

  /**
   * Get suggested icons and colors for categories
   */
  getSuggestedIconsAndColors = async (req: AuthRequest, res: Response) => {
    const suggestions = {
      icons: [
        { name: 'scissors', label: 'Tijeras', category: 'Belleza' },
        { name: 'cut', label: 'Corte', category: 'Belleza' },
        { name: 'palette', label: 'Paleta', category: 'Arte' },
        { name: 'brush', label: 'Brocha', category: 'Belleza' },
        { name: 'spa', label: 'Spa', category: 'Belleza' },
        { name: 'face', label: 'Rostro', category: 'Belleza' },
        { name: 'content-cut', label: 'Cortar', category: 'Belleza' },
        { name: 'face-woman', label: 'Mujer', category: 'Belleza' },
        { name: 'hand-heart', label: 'Mano Corazón', category: 'Cuidado' },
        { name: 'nail-polish', label: 'Esmalte', category: 'Manicure' },
        { name: 'lotion', label: 'Loción', category: 'Cuidado' },
        { name: 'spray', label: 'Spray', category: 'Belleza' },
        { name: 'account', label: 'Persona', category: 'General' },
        { name: 'star', label: 'Estrella', category: 'Premium' },
        { name: 'crown', label: 'Corona', category: 'Premium' },
        { name: 'heart', label: 'Corazón', category: 'Favorito' },
        { name: 'flash', label: 'Rápido', category: 'Express' },
        { name: 'auto-fix', label: 'Mágico', category: 'Especial' },
        { name: 'sparkles', label: 'Brillo', category: 'Especial' },
        { name: 'flower', label: 'Flor', category: 'Natural' },
      ],
      colors: [
        { hex: '#FF6B9D', name: 'Rosa Pastel', category: 'Femenino' },
        { hex: '#C44569', name: 'Rosa Intenso', category: 'Femenino' },
        { hex: '#FFA07A', name: 'Salmón', category: 'Cálido' },
        { hex: '#FF7979', name: 'Coral', category: 'Vibrante' },
        { hex: '#6C5CE7', name: 'Púrpura', category: 'Premium' },
        { hex: '#A29BFE', name: 'Lavanda', category: 'Suave' },
        { hex: '#74B9FF', name: 'Azul Cielo', category: 'Fresco' },
        { hex: '#0984E3', name: 'Azul Océano', category: 'Profesional' },
        { hex: '#00B894', name: 'Verde Menta', category: 'Natural' },
        { hex: '#55EFC4', name: 'Turquesa', category: 'Fresco' },
        { hex: '#FDCB6E', name: 'Amarillo Sol', category: 'Alegre' },
        { hex: '#F39C12', name: 'Naranja', category: 'Energético' },
        { hex: '#E17055', name: 'Terracota', category: 'Cálido' },
        { hex: '#D63031', name: 'Rojo', category: 'Vibrante' },
        { hex: '#FD79A8', name: 'Rosa Chicle', category: 'Divertido' },
        { hex: '#FFEAA7', name: 'Crema', category: 'Suave' },
        { hex: '#DFE6E9', name: 'Gris Claro', category: 'Neutro' },
        { hex: '#636E72', name: 'Gris Oscuro', category: 'Sobrio' },
        { hex: '#2D3436', name: 'Negro Carbón', category: 'Elegante' },
        { hex: '#FFD700', name: 'Dorado', category: 'Premium' },
      ],
      combinations: [
        { icon: 'scissors', color: '#FF6B9D', label: 'Corte de Cabello' },
        { icon: 'palette', color: '#6C5CE7', label: 'Coloración' },
        { icon: 'brush', color: '#FFA07A', label: 'Maquillaje' },
        { icon: 'spa', color: '#55EFC4', label: 'Tratamiento Facial' },
        { icon: 'nail-polish', color: '#FD79A8', label: 'Manicure' },
        { icon: 'crown', color: '#FFD700', label: 'Servicio Premium' },
        { icon: 'sparkles', color: '#A29BFE', label: 'Tratamiento Especial' },
        { icon: 'flower', color: '#00B894', label: 'Aromaterapia' },
      ],
    };

    return ResponseHandler.success(res, suggestions);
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
