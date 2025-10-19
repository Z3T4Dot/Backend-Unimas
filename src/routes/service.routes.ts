// src/routes/service.routes.ts
import { Router } from 'express';
import { ServiceController } from '../controllers/service.controller';
import { authenticate, isAdmin, isAdminOrTechnician } from '../middleware/auth';
import { validateRequest } from '../middleware/validation';
import {
  CreateServiceCategorySchema,
  UpdateServiceCategorySchema,
  CreateServiceSchema,
  UpdateServiceSchema,
  AssignServiceToTechnicianSchema,
  AssignMultipleServicesSchema,
} from '../dto/service.dto';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();
const serviceController = new ServiceController();

// ==================== CATEGORIES ====================

// Create category (admin only)
router.post(
  '/categories',
  authenticate,
  isAdmin,
  validateRequest(CreateServiceCategorySchema),
  asyncHandler(serviceController.createCategory)
);

// Get all categories (public for authenticated users)
router.get(
  '/categories',
  authenticate,
  asyncHandler(serviceController.getAllCategories)
);

// Get category by ID
router.get(
  '/categories/:id',
  authenticate,
  asyncHandler(serviceController.getCategoryById)
);

// Update category (admin only)
router.put(
  '/categories/:id',
  authenticate,
  isAdmin,
  validateRequest(UpdateServiceCategorySchema),
  asyncHandler(serviceController.updateCategory)
);

// Delete category (admin only)
router.delete(
  '/categories/:id',
  authenticate,
  isAdmin,
  asyncHandler(serviceController.deleteCategory)
);

// Get suggested icons and colors for categories
router.get(
  '/categories-suggestions/icons-colors',
  authenticate,
  asyncHandler(serviceController.getSuggestedIconsAndColors)
);

// ==================== SERVICES ====================

// Create service (admin only)
router.post(
  '/',
  authenticate,
  isAdmin,
  validateRequest(CreateServiceSchema),
  asyncHandler(serviceController.createService)
);

// Get all services (with optional filter by active)
router.get(
  '/',
  authenticate,
  asyncHandler(serviceController.getAllServices)
);

// Get services by category
router.get(
  '/category/:categoryId',
  authenticate,
  asyncHandler(serviceController.getServicesByCategory)
);

// Get service by ID
router.get(
  '/:id',
  authenticate,
  asyncHandler(serviceController.getServiceById)
);

// Update service (admin only)
router.put(
  '/:id',
  authenticate,
  isAdmin,
  validateRequest(UpdateServiceSchema),
  asyncHandler(serviceController.updateService)
);

// Delete service (admin only)
router.delete(
  '/:id',
  authenticate,
  isAdmin,
  asyncHandler(serviceController.deleteService)
);

// ==================== TECHNICIAN SERVICES ====================

// Assign service to technician (admin only)
router.post(
  '/assign',
  authenticate,
  isAdmin,
  validateRequest(AssignServiceToTechnicianSchema),
  asyncHandler(serviceController.assignServiceToTechnician)
);

// Assign multiple services to technician (admin only)
router.post(
  '/assign-multiple',
  authenticate,
  isAdmin,
  validateRequest(AssignMultipleServicesSchema),
  asyncHandler(serviceController.assignMultipleServices)
);

// Get services for a technician
router.get(
  '/technician/:technicianId',
  authenticate,
  asyncHandler(serviceController.getTechnicianServices)
);

// Remove service from technician (admin only)
router.delete(
  '/technician/:technicianId/service/:serviceId',
  authenticate,
  isAdmin,
  asyncHandler(serviceController.removeServiceFromTechnician)
);

export default router;
