// src/services/user.service.ts
import { UserRepository } from '../repositories/user.repository';
import { UserRole, UserResponse, TechnicianSchedule } from '../types/user.types';
import { CreateUserDto, UpdateUserDto, LoginDto, CreateTechnicianScheduleDto } from '../dto/user.dto';
import { PasswordUtils } from '../utils/password';
import { JwtUtils } from '../utils/jwt';
import { NotFoundError, UnauthorizedError, ValidationError, ForbiddenError } from '../utils/errors';

export class UserService {
  private userRepository: UserRepository;

  constructor() {
    this.userRepository = new UserRepository();
  }

  /**
   * Register a new user
   */
  async register(dto: CreateUserDto): Promise<{ user: UserResponse; token: string }> {
    // Check if email already exists
    const existingUser = await this.userRepository.findByEmail(dto.email);
    if (existingUser) {
      throw new ValidationError('Email already registered');
    }

    // Hash password
    const password_hash = await PasswordUtils.hash(dto.password);

    // Create user
    const user = await this.userRepository.create({
      name: dto.name,
      email: dto.email,
      password_hash,
      role: dto.role,
      phone: dto.phone,
    } as any);

    // Generate JWT token
    const token = JwtUtils.generateToken({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    // Return user without password
    const { password_hash: _, ...userResponse } = user;

    return { user: userResponse, token };
  }

  /**
   * Login user
   */
  async login(dto: LoginDto): Promise<{ user: UserResponse; token: string }> {
    // Find user by email
    const user = await this.userRepository.findByEmail(dto.email);
    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    // Verify password
    const isPasswordValid = await PasswordUtils.compare(dto.password, user.password_hash);
    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    // Generate JWT token
    const token = JwtUtils.generateToken({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    // Return user without password
    const { password_hash: _, ...userResponse } = user;

    return { user: userResponse, token };
  }

  /**
   * Create a new user (by admin or technician)
   */
  async createUser(dto: CreateUserDto, creatorRole: UserRole): Promise<UserResponse> {
    // Check permissions: only admins and technicians can create users
    if (creatorRole === UserRole.CLIENT) {
      throw new ForbiddenError('Clients cannot create users');
    }

    // Technicians can only create clients
    if (creatorRole === UserRole.TECHNICIAN && dto.role !== UserRole.CLIENT) {
      throw new ForbiddenError('Technicians can only create clients');
    }

    // Check if phone already exists
    const existingUser = await this.userRepository.findByPhone(dto.phone || '');
    if (existingUser) {
      throw new ValidationError('Phone already exists');
    }

    // Hash password
    const password_hash = await PasswordUtils.hash(dto.password);

    // Create user
    const user = await this.userRepository.create({
      name: dto.name,
      email: dto.email ? dto.email : '',
      password_hash,
      role: dto.role,
      phone: dto.phone,
    } as any);

    console.log(user);

    // Return user without password
    const { password_hash: _, ...userResponse } = user;
    return userResponse;
  }

  /**
   * Get user by ID
   */
  async getUserById(userId: string): Promise<UserResponse> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }

    const { password_hash: _, ...userResponse } = user;
    return userResponse;
  }

  /**
   * Get all users (admin only, with optional role filter)
   */
  async getAllUsers(role?: UserRole): Promise<UserResponse[]> {
    return this.userRepository.findAll(role);
  }

  /**
   * Get all technicians
   */
  async getAllTechnicians(): Promise<UserResponse[]> {
    return this.userRepository.findAllTechnicians();
  }

  /**
   * Get all clients (accessible by admins and technicians)
   */
  async getAllClients(): Promise<UserResponse[]> {
    return this.userRepository.findAllClients();
  }

  /**
   * Update user
   */
  async updateUser(userId: string, dto: UpdateUserDto, requesterId: string, requesterRole: UserRole): Promise<UserResponse> {
    // Check permissions
    if (requesterRole === UserRole.CLIENT && userId !== requesterId) {
      throw new ForbiddenError('You can only update your own profile');
    }

    // Prevent users from changing their own role
    if (dto.role && userId === requesterId) {
      throw new ForbiddenError('You cannot change your own role');
    }

    // Only admins can change roles
    if (dto.role && requesterRole !== UserRole.ADMIN) {
      throw new ForbiddenError('Only admins can change user roles');
    }

    const user = await this.userRepository.update(userId, dto);
    const { password_hash: _, ...userResponse } = user;
    return userResponse;
  }

  /**
   * Delete user (admin only)
   */
  async deleteUser(userId: string): Promise<void> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }

    await this.userRepository.delete(userId);
  }

  /**
   * Create technician schedule
   */
  async createTechnicianSchedule(dto: CreateTechnicianScheduleDto): Promise<TechnicianSchedule> {
    // Verify technician exists
    const technician = await this.userRepository.findById(dto.technician_id);
    if (!technician) {
      throw new NotFoundError('Technician not found');
    }

    if (technician.role !== UserRole.TECHNICIAN && technician.role !== UserRole.ADMIN) {
      throw new ValidationError('User is not a technician');
    }

    // Validate time range
    if (dto.start_time >= dto.end_time) {
      throw new ValidationError('End time must be after start time');
    }

    return this.userRepository.createSchedule(dto);
  }

  /**
   * Get technician schedules
   */
  async getTechnicianSchedules(technicianId: string): Promise<TechnicianSchedule[]> {
    return this.userRepository.getSchedulesByTechnicianId(technicianId);
  }

  /**
   * Update technician schedule
   */
  async updateTechnicianSchedule(scheduleId: string, updates: { start_time?: string; end_time?: string }): Promise<TechnicianSchedule> {
    // Validate time range if both are provided
    if (updates.start_time && updates.end_time && updates.start_time >= updates.end_time) {
      throw new ValidationError('End time must be after start time');
    }

    return this.userRepository.updateSchedule(scheduleId, updates);
  }

  /**
   * Delete technician schedule
   */
  async deleteTechnicianSchedule(scheduleId: string): Promise<void> {
    await this.userRepository.deleteSchedule(scheduleId);
  }

  /**
   * Delete all schedules for a technician
   */
  async deleteAllTechnicianSchedules(technicianId: string): Promise<void> {
    await this.userRepository.deleteAllSchedules(technicianId);
  }
}