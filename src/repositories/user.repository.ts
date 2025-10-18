// src/repositories/user.repository.ts
import { supabase } from "../config/supabase";
import {
  User,
  UserRole,
  UserResponse,
  TechnicianSchedule,
} from "../types/user.types";
import { NotFoundError, ConflictError } from "../utils/errors";

export class UserRepository {
  /**
   * Create a new user
   */
  async create(
    userData: Omit<User, "id" | "created_at" | "updated_at">
  ): Promise<User> {
    const userDataWithNullEmail = {
      ...userData,
      email: userData.email === "" ? null : userData.email,
    };
    const { data, error } = await supabase
      .from("users")
      .insert([userDataWithNullEmail])
      .select()
      .single();
    if (error) {
      if (error.code === "23505") {
        // Unique violation
        throw new ConflictError("Email already exists");
      }

      throw new Error(error.message);
    }

    return data;
  }

  /**
   * Find user by ID
   */
  async findById(id: string): Promise<User | null> {
    const { data, error } = await supabase
      .from("users")
      .select("*")
      .eq("id", id)
      .single();

    if (error && error.code !== "PGRST116") {
      // Not found error
      throw new Error(error.message);
    }

    return data;
  }

  /**
   * Find user by email
   */
  async findByEmail(email: string): Promise<User | null> {
    const { data, error } = await supabase
      .from("users")
      .select("*")
      .eq("email", email)
      .single();

    if (error && error.code !== "PGRST116") {
      throw new Error(error.message);
    }

    return data;
  }

  async findByPhone(phone: string): Promise<User | null> {
    const { data, error } = await supabase
      .from("users")
      .select("*")
      .eq("phone", phone)
      .single();

    if (error && error.code !== "PGRST116") {
      throw new Error(error.message);
    }

    return data;
  }

  /**
   * Find all users with optional role filter
   */
  async findAll(role?: UserRole): Promise<UserResponse[]> {
    let query = supabase
      .from("users")
      .select("id, name, email, role, phone, created_at, updated_at");

    if (role) {
      query = query.eq("role", role);
    }

    const { data, error } = await query.order("created_at", {
      ascending: false,
    });

    if (error) {
      throw new Error(error.message);
    }

    return data || [];
  }

  /**
   * Find all technicians
   */
  async findAllTechnicians(): Promise<UserResponse[]> {
    return this.findAll(UserRole.TECHNICIAN);
  }

  /**
   * Find all clients
   */
  async findAllClients(): Promise<UserResponse[]> {
    return this.findAll(UserRole.CLIENT);
  }

  /**
   * Update user
   */
  async update(
    id: string,
    updates: Partial<Omit<User, "id" | "created_at" | "updated_at">>
  ): Promise<User> {
    const { data, error } = await supabase
      .from("users")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      if (error.code === "PGRST116") {
        throw new NotFoundError("User not found");
      }
      if (error.code === "23505") {
        throw new ConflictError("Email already exists");
      }
      throw new Error(error.message);
    }

    return data;
  }

  /**
   * Delete user
   */
  async delete(id: string): Promise<void> {
    const { error } = await supabase.from("users").delete().eq("id", id);

    if (error) {
      throw new Error(error.message);
    }
  }

  /**
   * Create technician schedule
   */
  async createSchedule(
    scheduleData: Omit<TechnicianSchedule, "id" | "created_at" | "updated_at">
  ): Promise<TechnicianSchedule> {
    const { data, error } = await supabase
      .from("technician_schedules")
      .insert([scheduleData])
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        throw new ConflictError("Schedule already exists for this time slot");
      }
      throw new Error(error.message);
    }

    return data;
  }

  /**
   * Get technician schedules
   */
  async getSchedulesByTechnicianId(
    technicianId: string
  ): Promise<TechnicianSchedule[]> {
    const { data, error } = await supabase
      .from("technician_schedules")
      .select("*")
      .eq("technician_id", technicianId)
      .order("day_of_week", { ascending: true })
      .order("start_time", { ascending: true });

    if (error) {
      throw new Error(error.message);
    }

    return data || [];
  }

  /**
   * Get technician schedules by day
   */
  async getSchedulesByDay(
    technicianId: string,
    dayOfWeek: number
  ): Promise<TechnicianSchedule[]> {
    const { data, error } = await supabase
      .from("technician_schedules")
      .select("*")
      .eq("technician_id", technicianId)
      .eq("day_of_week", dayOfWeek)
      .order("start_time", { ascending: true });

    if (error) {
      throw new Error(error.message);
    }

    return data || [];
  }

  /**
   * Update technician schedule
   */
  async updateSchedule(
    scheduleId: string,
    updates: Partial<Pick<TechnicianSchedule, "start_time" | "end_time">>
  ): Promise<TechnicianSchedule> {
    const { data, error } = await supabase
      .from("technician_schedules")
      .update(updates)
      .eq("id", scheduleId)
      .select()
      .single();

    if (error) {
      if (error.code === "PGRST116") {
        throw new NotFoundError("Schedule not found");
      }
      throw new Error(error.message);
    }

    return data;
  }

  /**
   * Delete technician schedule
   */
  async deleteSchedule(scheduleId: string): Promise<void> {
    const { error } = await supabase
      .from("technician_schedules")
      .delete()
      .eq("id", scheduleId);

    if (error) {
      throw new Error(error.message);
    }
  }

  /**
   * Delete all schedules for a technician
   */
  async deleteAllSchedules(technicianId: string): Promise<void> {
    const { error } = await supabase
      .from("technician_schedules")
      .delete()
      .eq("technician_id", technicianId);

    if (error) {
      throw new Error(error.message);
    }
  }
}
