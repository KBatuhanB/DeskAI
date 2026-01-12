/**
 * Auth Module Index
 * 
 * Exports all authentication-related utilities and functions.
 * 
 * @module lib/auth
 */

// Utilities
export {
  hashPassword,
  verifyPassword,
  generateToken,
  sanitizeEmail,
  isValidEmail,
  AUTH_ERRORS,
  AUTH_ERROR_MESSAGES,
  AuthError,
} from './utils';
export type { AuthErrorCode } from './utils';

// Session Management
export {
  createSession,
  getSession,
  getCurrentUser,
  destroySession,
  updateSession,
  isAuthenticated,
  requireAuth,
  requireAdmin,
} from './session';
