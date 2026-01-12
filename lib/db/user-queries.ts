/**
 * User Database Queries
 * 
 * Database operations for user management including:
 * - User CRUD operations
 * - User stats queries
 * - Authentication queries
 * 
 * Security: Uses supabaseAdmin to bypass RLS for server-side operations.
 * 
 * @module lib/db/user-queries
 */

import { supabaseAdmin, handleSupabaseError } from './supabase';
import { User, UserStats, UserWithStats, CreateUserDto, UpdateUserDto, UserRole } from '@/types/auth';
import { hashPassword, verifyPassword, sanitizeEmail } from '@/lib/auth/utils';
import { Database } from '@/types/database';

type UserRow = Database['public']['Tables']['users']['Row'];
type UserStatsRow = Database['public']['Tables']['user_stats']['Row'];

// ============================================================================
// USER QUERIES
// ============================================================================

/**
 * Get user by ID
 * 
 * @param id - User UUID
 * @returns User or null if not found
 */
export async function getUserById(id: string): Promise<User | null> {
  try {
    const { data, error } = await supabaseAdmin
      .from('users')
      .select('id, email, name, role, department, phone, avatar_url, created_at, last_active')
      .eq('id', id)
      .single();

    if (error || !data) return null;
    return data as User;
  } catch (error) {
    console.error('[getUserById] Error:', error);
    return null;
  }
}

/**
 * Get user by email
 * 
 * @param email - User email address
 * @returns User or null if not found
 */
export async function getUserByEmail(email: string): Promise<User | null> {
  try {
    const normalizedEmail = sanitizeEmail(email);
    const { data, error } = await supabaseAdmin
      .from('users')
      .select('id, email, name, role, department, phone, avatar_url, created_at, last_active')
      .eq('email', normalizedEmail)
      .single();

    if (error || !data) return null;
    return data as User;
  } catch (error) {
    console.error('[getUserByEmail] Error:', error);
    return null;
  }
}

/**
 * Get all users (admin only)
 * 
 * @returns Array of all users
 */
export async function getAllUsers(): Promise<User[]> {
  try {
    const { data, error } = await supabaseAdmin
      .from('users')
      .select('id, email, name, role, department, phone, avatar_url, created_at, last_active')
      .order('created_at', { ascending: false });

    if (error) throw new Error(handleSupabaseError(error));
    return (data || []) as User[];
  } catch (error) {
    console.error('[getAllUsers] Error:', error);
    return [];
  }
}

/**
 * Get users by role
 * 
 * @param role - User role to filter by
 * @returns Array of users with specified role
 */
export async function getUsersByRole(role: UserRole): Promise<User[]> {
  try {
    const { data, error } = await supabaseAdmin
      .from('users')
      .select('id, email, name, role, department, phone, avatar_url, created_at, last_active')
      .eq('role', role)
      .order('name');

    if (error) throw new Error(handleSupabaseError(error));
    return (data || []) as User[];
  } catch (error) {
    console.error('[getUsersByRole] Error:', error);
    return [];
  }
}

/**
 * Create a new user
 * 
 * @param userData - User creation data
 * @returns Created user or null on error
 */
export async function createUser(userData: CreateUserDto): Promise<User | null> {
  try {
    const normalizedEmail = sanitizeEmail(userData.email);
    
    // Check if email already exists
    const existing = await getUserByEmail(normalizedEmail);
    if (existing) {
      throw new Error('Email already exists');
    }
    
    // Hash password
    const passwordHash = await hashPassword(userData.password);
    
    const { data, error } = await supabaseAdmin
      .from('users')
      .insert({
        email: normalizedEmail,
        password_hash: passwordHash,
        name: userData.name,
        role: userData.role,
        department: userData.department,
        phone: userData.phone || null,
      })
      .select('id, email, name, role, department, phone, avatar_url, created_at, last_active')
      .single();

    if (error) throw new Error(handleSupabaseError(error));
    
    // Initialize user stats
    if (data) {
      await initializeUserStats(data.id);
    }
    
    return data as User;
  } catch (error) {
    console.error('[createUser] Error:', error);
    throw error;
  }
}

/**
 * Update user profile
 * 
 * @param id - User ID
 * @param updates - Fields to update
 * @returns Updated user or null on error
 */
export async function updateUser(id: string, updates: UpdateUserDto): Promise<User | null> {
  try {
    const { data, error } = await supabaseAdmin
      .from('users')
      .update(updates)
      .eq('id', id)
      .select('id, email, name, role, department, phone, avatar_url, created_at, last_active')
      .single();

    if (error) throw new Error(handleSupabaseError(error));
    return data as User;
  } catch (error) {
    console.error('[updateUser] Error:', error);
    return null;
  }
}

/**
 * Update user role (admin only)
 * 
 * @param id - User ID
 * @param role - New role
 * @returns Updated user or null on error
 */
export async function updateUserRole(id: string, role: UserRole): Promise<User | null> {
  try {
    const { data, error } = await supabaseAdmin
      .from('users')
      .update({ role })
      .eq('id', id)
      .select('id, email, name, role, department, phone, avatar_url, created_at, last_active')
      .single();

    if (error) throw new Error(handleSupabaseError(error));
    return data as User;
  } catch (error) {
    console.error('[updateUserRole] Error:', error);
    return null;
  }
}

/**
 * Update user password
 * 
 * @param id - User ID
 * @param newPassword - New plain text password
 * @returns True if successful
 */
export async function updateUserPassword(id: string, newPassword: string): Promise<boolean> {
  try {
    const passwordHash = await hashPassword(newPassword);
    
    const { error } = await supabaseAdmin
      .from('users')
      .update({ password_hash: passwordHash })
      .eq('id', id);

    if (error) throw new Error(handleSupabaseError(error));
    return true;
  } catch (error) {
    console.error('[updateUserPassword] Error:', error);
    return false;
  }
}

/**
 * Update last active timestamp
 * 
 * @param id - User ID
 */
export async function updateLastActive(id: string): Promise<void> {
  try {
    await supabaseAdmin
      .from('users')
      .update({ last_active: new Date().toISOString() })
      .eq('id', id);
  } catch (error) {
    console.error('[updateLastActive] Error:', error);
  }
}

/**
 * Delete user (admin only)
 * 
 * @param id - User ID
 * @returns True if successful
 */
export async function deleteUser(id: string): Promise<boolean> {
  try {
    // Delete user stats first (foreign key constraint)
    await supabaseAdmin
      .from('user_stats')
      .delete()
      .eq('user_id', id);
    
    const { error } = await supabaseAdmin
      .from('users')
      .delete()
      .eq('id', id);

    if (error) throw new Error(handleSupabaseError(error));
    return true;
  } catch (error) {
    console.error('[deleteUser] Error:', error);
    return false;
  }
}

// ============================================================================
// AUTHENTICATION QUERIES
// ============================================================================

/**
 * Authenticate user with email and password
 * 
 * @param email - User email
 * @param password - Plain text password
 * @returns User if authenticated, null otherwise
 */
export async function authenticateUser(email: string, password: string): Promise<User | null> {
  try {
    const normalizedEmail = sanitizeEmail(email);
    
    // Get user with password hash
    const { data, error } = await supabaseAdmin
      .from('users')
      .select('*')
      .eq('email', normalizedEmail)
      .single();

    if (error || !data) return null;
    
    // Verify password
    const isValid = await verifyPassword(password, data.password_hash);
    if (!isValid) return null;
    
    // Update last active
    await updateLastActive(data.id);
    
    // Return user without password hash
    const { password_hash, ...user } = data;
    return user as User;
  } catch (error) {
    console.error('[authenticateUser] Error:', error);
    return null;
  }
}

// ============================================================================
// USER STATS QUERIES
// ============================================================================

/**
 * Initialize stats for a new user
 * 
 * @param userId - User ID
 */
export async function initializeUserStats(userId: string): Promise<void> {
  try {
    await supabaseAdmin
      .from('user_stats')
      .insert({
        user_id: userId,
        tickets_resolved: 0,
        tickets_assigned: 0,
        avg_resolution_time_minutes: null,
        first_response_time_minutes: null,
        customer_satisfaction_avg: null,
      });
  } catch (error) {
    console.error('[initializeUserStats] Error:', error);
  }
}

/**
 * Get user stats by user ID
 * 
 * @param userId - User ID
 * @returns User stats or null
 */
export async function getUserStats(userId: string): Promise<UserStats | null> {
  try {
    const { data, error } = await supabaseAdmin
      .from('user_stats')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error || !data) return null;
    return data as UserStats;
  } catch (error) {
    console.error('[getUserStats] Error:', error);
    return null;
  }
}

/**
 * Get user with stats
 * 
 * @param userId - User ID
 * @returns User with stats or null
 */
export async function getUserWithStats(userId: string): Promise<UserWithStats | null> {
  try {
    const user = await getUserById(userId);
    if (!user) return null;
    
    const stats = await getUserStats(userId);
    
    return {
      ...user,
      stats,
    };
  } catch (error) {
    console.error('[getUserWithStats] Error:', error);
    return null;
  }
}

/**
 * Increment tickets resolved for a user
 * 
 * @param userId - User ID
 */
export async function incrementTicketsResolved(userId: string): Promise<void> {
  try {
    let stats = await getUserStats(userId);
    if (!stats) {
      await initializeUserStats(userId);
      stats = await getUserStats(userId);
    }
    
    if (stats) {
      await supabaseAdmin
        .from('user_stats')
        .update({ 
          tickets_resolved: stats.tickets_resolved + 1,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', userId);
    }
  } catch (error) {
    console.error('[incrementTicketsResolved] Error:', error);
  }
}

/**
 * Increment tickets assigned for a user
 * 
 * @param userId - User ID
 */
export async function incrementTicketsAssigned(userId: string): Promise<void> {
  try {
    let stats = await getUserStats(userId);
    if (!stats) {
      await initializeUserStats(userId);
      stats = await getUserStats(userId);
    }
    
    await supabaseAdmin
      .from('user_stats')
      .update({ 
        tickets_assigned: (stats?.tickets_assigned || 0) + 1,
        updated_at: new Date().toISOString()
      })
      .eq('user_id', userId);
  } catch (error) {
    console.error('[incrementTicketsAssigned] Error:', error);
  }
}

/**
 * Update resolution time average
 * 
 * @param userId - User ID
 * @param resolutionMinutes - Time to resolve in minutes
 */
export async function updateResolutionTime(userId: string, resolutionMinutes: number): Promise<void> {
  try {
    const stats = await getUserStats(userId);
    if (!stats) return;
    
    // Calculate new average
    const currentAvg = stats.avg_resolution_time_minutes || 0;
    const resolved = stats.tickets_resolved || 1;
    const newAvg = ((currentAvg * (resolved - 1)) + resolutionMinutes) / resolved;
    
    await supabaseAdmin
      .from('user_stats')
      .update({ 
        avg_resolution_time_minutes: Math.round(newAvg),
        updated_at: new Date().toISOString()
      })
      .eq('user_id', userId);
  } catch (error) {
    console.error('[updateResolutionTime] Error:', error);
  }
}

/**
 * Update first response time average
 * 
 * @param userId - User ID
 * @param responseMinutes - First response time in minutes
 */
export async function updateFirstResponseTime(userId: string, responseMinutes: number): Promise<void> {
  try {
    const stats = await getUserStats(userId);
    if (!stats) return;
    
    // Calculate new average
    const currentAvg = stats.first_response_time_minutes || 0;
    const assigned = stats.tickets_assigned || 1;
    const newAvg = ((currentAvg * (assigned - 1)) + responseMinutes) / assigned;
    
    await supabaseAdmin
      .from('user_stats')
      .update({ 
        first_response_time_minutes: Math.round(newAvg),
        updated_at: new Date().toISOString()
      })
      .eq('user_id', userId);
  } catch (error) {
    console.error('[updateFirstResponseTime] Error:', error);
  }
}

/**
 * Get leaderboard stats (top performers)
 * 
 * @param limit - Number of users to return
 * @returns Array of users with stats, sorted by tickets resolved
 */
export async function getLeaderboard(limit: number = 10): Promise<UserWithStats[]> {
  try {
    const { data, error } = await supabaseAdmin
      .from('user_stats')
      .select(`
        *,
        users:user_id (
          id, email, name, role, department, phone, avatar_url, created_at, last_active
        )
      `)
      .order('tickets_resolved', { ascending: false })
      .limit(limit);

    if (error) throw new Error(handleSupabaseError(error));
    
    return (data || []).map((row: any) => ({
      ...row.users,
      stats: {
        user_id: row.user_id,
        tickets_resolved: row.tickets_resolved,
        tickets_assigned: row.tickets_assigned,
        avg_resolution_time_minutes: row.avg_resolution_time_minutes,
        first_response_time_minutes: row.first_response_time_minutes,
        customer_satisfaction_avg: row.customer_satisfaction_avg,
        updated_at: row.updated_at,
      },
    }));
  } catch (error) {
    console.error('[getLeaderboard] Error:', error);
    return [];
  }
}
