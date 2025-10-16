// src/controllers/user.controller.ts
import { Response } from 'express';
import { UserService } from '../services/user.service';
import { ResponseHandler } from '../utils/response';
import { AuthRequest } from '../middleware/auth';
import { UserRole } from '../types/user.types';

export class UserController {
  private userService: UserService;

  constructor() {
    this.userService = new UserService();
  }

  /**
   * Register a new user (public endpoint)
   */
  register = async (req: AuthRequest, res: Response) => {
    const result = await this.userService.register(req.body);
    return ResponseHandler.created(res, result, 'User registered successfully');
  };

  /**
   * Login user (public endpoint)
   */
  login = async (req: AuthRequest, res: Response) => {
    const result = await this.userService.login(req.body);
    return ResponseHandler.success(res, result, 'Login successful');
  };

  /**
   * Create a new user (by admin or technician)
   */
  createUser = async (req: AuthRequest, res: Response) => {
    const user = await this.userService.createUser(req.body, req.user!.role);
    return ResponseHandler.created(res, user, 'User created successfully');
  };

  /**
   * Get user by ID
   */
  getUserById = async (req: AuthRequest, res: Response) => {
    const user = await this.userService.getUserById(req.params.id);
    return ResponseHandler.success(res, user);
  };

  /**
   * Get all users (with optional role filter)
   */
  getAllUsers = async (req: AuthRequest, res: Response) => {
    const role = req.query.role as UserRole | undefined;
    const users = await this.userService.getAllUsers(role);
    return ResponseHandler.success(res, users);
  };

  /**
   * Get all technicians
   */
  getAllTechnicians = async (req: AuthRequest, res: Response) => {
    const technicians = await this.userService.getAllTechnicians();
    return ResponseHandler.success(res, technicians);
  };

  /**
   * Get all clients
   */
  getAllClients = async (req: AuthRequest, res: Response) => {
    const clients = await this.userService.getAllClients();
    return ResponseHandler.success(res, clients);
  };

  /**
   * Get current user profile
   */
  getProfile = async (req: AuthRequest, res: Response) => {
    const user = await this.userService.getUserById(req.user!.id);
    return ResponseHandler.success(res, user);
  };

  /**
   * Update user
   */
  updateUser = async (req: AuthRequest, res: Response) => {
    const user = await this.userService.updateUser(
      req.params.id,
      req.body,
      req.user!.id,
      req.user!.role
    );
    return ResponseHandler.success(res, user, 'User updated successfully');
  };

  /**
   * Delete user (admin only)
   */
  deleteUser = async (req: AuthRequest, res: Response) => {
    await this.userService.deleteUser(req.params.id);
    return ResponseHandler.success(res, null, 'User deleted successfully');
  };

  /**
   * Create technician schedule
   */
  createTechnicianSchedule = async (req: AuthRequest, res: Response) => {
    const schedule = await this.userService.createTechnicianSchedule(req.body);
    return ResponseHandler.created(res, schedule, 'Schedule created successfully');
  };

  /**
   * Get technician schedules
   */
  getTechnicianSchedules = async (req: AuthRequest, res: Response) => {
    const schedules = await this.userService.getTechnicianSchedules(req.params.technicianId);
    return ResponseHandler.success(res, schedules);
  };

  /**
   * Update technician schedule
   */
  updateTechnicianSchedule = async (req: AuthRequest, res: Response) => {
    const schedule = await this.userService.updateTechnicianSchedule(req.params.scheduleId, req.body);
    return ResponseHandler.success(res, schedule, 'Schedule updated successfully');
  };

  /**
   * Delete technician schedule
   */
  deleteTechnicianSchedule = async (req: AuthRequest, res: Response) => {
    await this.userService.deleteTechnicianSchedule(req.params.scheduleId);
    return ResponseHandler.success(res, null, 'Schedule deleted successfully');
  };

  /**
   * Delete all schedules for a technician
   */
  deleteAllTechnicianSchedules = async (req: AuthRequest, res: Response) => {
    await this.userService.deleteAllTechnicianSchedules(req.params.technicianId);
    return ResponseHandler.success(res, null, 'All schedules deleted successfully');
  };
}