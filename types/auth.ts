/**
 * Authentication Type Definitions
 * 
 * Types for user authentication, authorization, and session management.
 * 
 * @module types/auth
 */

/**
 * User Role Types
 * - admin: Full access, can manage other users
 * - agent: Standard access, can handle tickets
 */
export type UserRole = 'admin' | 'agent';

/**
 * User Profile Interface
 * Core user information stored in the database
 */
export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  department: string;
  phone: string | null;
  avatar_url: string | null;
  created_at: string;
  last_active: string | null;
}

/**
 * User Stats Interface
 * Performance metrics calculated from ticket activities
 */
export interface UserStats {
  user_id: string;
  tickets_resolved: number;
  tickets_assigned: number;
  avg_resolution_time_minutes: number | null;
  first_response_time_minutes: number | null;
  customer_satisfaction_avg: number | null;
  updated_at: string;
}

/**
 * User with Stats Interface
 * Combined user profile and performance metrics
 */
export interface UserWithStats extends User {
  stats: UserStats | null;
}

/**
 * Login Credentials
 * Data required for user authentication
 */
export interface LoginCredentials {
  email: string;
  password: string;
}

/**
 * Create User DTO
 * Data required to create a new user (admin only)
 */
export interface CreateUserDto {
  email: string;
  password: string;
  name: string;
  role: UserRole;
  department: string;
  phone?: string;
}

/**
 * Update User DTO
 * Optional fields for updating user profile
 */
export interface UpdateUserDto {
  name?: string;
  department?: string;
  phone?: string;
  avatar_url?: string;
}

/**
 * Update User Role DTO
 * Admin-only: Change user role
 */
export interface UpdateUserRoleDto {
  role: UserRole;
}

/**
 * Auth Session Interface
 * Current authenticated session data
 */
export interface AuthSession {
  user: User;
  accessToken: string;
  expiresAt: number;
}

/**
 * Auth State Interface
 * Client-side auth state management
 */
export interface AuthState {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  error: string | null;
}

/**
 * Auth Context Interface
 * Provided by AuthProvider for app-wide auth state
 */
export interface AuthContextType extends AuthState {
  login: (credentials: LoginCredentials) => Promise<boolean>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

/**
 * Password Requirements
 * Minimum security requirements for passwords
 */
export const PASSWORD_REQUIREMENTS = {
  minLength: 8,
  requireUppercase: true,
  requireLowercase: true,
  requireNumber: true,
  requireSpecial: false, // Optional for now
} as const;

/**
 * Validate password against requirements
 */
export function validatePassword(password: string): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (password.length < PASSWORD_REQUIREMENTS.minLength) {
    errors.push(`Password must be at least ${PASSWORD_REQUIREMENTS.minLength} characters`);
  }

  if (PASSWORD_REQUIREMENTS.requireUppercase && !/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }

  if (PASSWORD_REQUIREMENTS.requireLowercase && !/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }

  if (PASSWORD_REQUIREMENTS.requireNumber && !/[0-9]/.test(password)) {
    errors.push('Password must contain at least one number');
  }

  if (PASSWORD_REQUIREMENTS.requireSpecial && !/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    errors.push('Password must contain at least one special character');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Check if user has admin privileges
 */
export function isAdmin(user: User | null): boolean {
  return user?.role === 'admin';
}

/**
 * Check if user can access a protected resource
 */
export function canAccess(user: User | null, requiredRole?: UserRole): boolean {
  if (!user) return false;
  if (!requiredRole) return true;
  if (user.role === 'admin') return true; // Admin can access everything
  return user.role === requiredRole;
}
