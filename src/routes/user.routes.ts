// src/routes/user.routes.ts
import { Router } from 'express';
import { UserController } from '../controllers/user.controller';
import { authenticate, isAdmin, isAdminOrTechnician, isSelfOrAdmin } from '../middleware/auth';
import { validateRequest } from '../middleware/validation';
import {
  CreateUserSchema,
  UpdateUserSchema,
  LoginSchema,
  CreateTechnicianScheduleSchema
} from '../dto/user.dto';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();
const userController = new UserController();

// Public routes
router.post('/register', validateRequest(CreateUserSchema), asyncHandler(userController.register));
router.post('/login', validateRequest(LoginSchema), asyncHandler(userController.login));

// Protected routes - All users
router.get('/profile', authenticate, asyncHandler(userController.getProfile));

// Protected routes - Admin and Technician
router.post(
  '/',
  authenticate,
  isAdminOrTechnician,
  validateRequest(CreateUserSchema),
  asyncHandler(userController.createUser)
);

router.get(
  '/technicians',
  authenticate,
  isAdminOrTechnician,
  asyncHandler(userController.getAllTechnicians)
);

router.get(
  '/clients',
  authenticate,
  isAdminOrTechnician,
  asyncHandler(userController.getAllClients)
);

// Protected routes - Admin only
router.get('/', authenticate, isAdmin, asyncHandler(userController.getAllUsers));

// User management
router.get('/:id', authenticate, isSelfOrAdmin, asyncHandler(userController.getUserById));

router.put(
  '/:id',
  authenticate,
  validateRequest(UpdateUserSchema),
  asyncHandler(userController.updateUser)
);

router.delete('/:id', authenticate, isAdmin, asyncHandler(userController.deleteUser));

// Technician schedules
router.post(
  '/schedules',
  authenticate,
  isAdminOrTechnician,
  validateRequest(CreateTechnicianScheduleSchema),
  asyncHandler(userController.createTechnicianSchedule)
);

router.get(
  '/schedules/:technicianId',
  authenticate,
  asyncHandler(userController.getTechnicianSchedules)
);

router.put(
  '/schedules/:scheduleId',
  authenticate,
  isAdminOrTechnician,
  asyncHandler(userController.updateTechnicianSchedule)
);

router.delete(
  '/schedules/:scheduleId',
  authenticate,
  isAdminOrTechnician,
  asyncHandler(userController.deleteTechnicianSchedule)
);

router.delete(
  '/schedules/technician/:technicianId',
  authenticate,
  isAdminOrTechnician,
  asyncHandler(userController.deleteAllTechnicianSchedules)
);

export default router;