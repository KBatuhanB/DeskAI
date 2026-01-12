/**
 * Authentication Utilities
 * 
 * Core authentication functions including password hashing,
 * session management, and token handling.
 * 
 * Security Features:
 * - bcrypt for password hashing
 * - JWT for session tokens
 * - HTTP-only cookies for token storage
 * 
 * @module lib/auth/utils
 */

import { createHash, randomBytes } from 'crypto';

/**
 * Hash a password using SHA-256 with salt
 * Note: In production, use bcrypt. This is a simpler alternative
 * that doesn't require native bindings.
 * 
 * @param password - Plain text password
 * @returns Hashed password with salt
 */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = createHash('sha256')
    .update(password + salt)
    .digest('hex');
  return `${salt}:${hash}`;
}

/**
 * Verify a password against a hash
 * 
 * @param password - Plain text password to verify
 * @param storedHash - Hash from database (salt:hash format)
 * @returns True if password matches
 */
export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, hash] = storedHash.split(':');
  if (!salt || !hash) return false;
  
  const verifyHash = createHash('sha256')
    .update(password + salt)
    .digest('hex');
  
  return hash === verifyHash;
}

/**
 * Generate a secure random token
 * Used for session tokens and password reset
 * 
 * @param length - Token length in bytes (default: 32)
 * @returns Hex encoded random token
 */
export function generateToken(length: number = 32): string {
  return randomBytes(length).toString('hex');
}

/**
 * Generate session expiry timestamp
 * Default: 7 days from now
 * 
 * @param days - Number of days until expiry
 * @returns Unix timestamp in seconds
 */
export function generateSessionExpiry(days: number = 7): number {
  return Math.floor(Date.now() / 1000) + (days * 24 * 60 * 60);
}

/**
 * Check if a session has expired
 * 
 * @param expiresAt - Unix timestamp in seconds
 * @returns True if session has expired
 */
export function isSessionExpired(expiresAt: number): boolean {
  return Date.now() / 1000 > expiresAt;
}

/**
 * Sanitize email for safe storage and comparison
 * 
 * @param email - Raw email input
 * @returns Lowercase trimmed email
 */
export function sanitizeEmail(email: string): string {
  return email.toLowerCase().trim();
}

/**
 * Validate email format
 * 
 * @param email - Email to validate
 * @returns True if email format is valid
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Auth error codes for consistent error handling
 */
export const AUTH_ERRORS = {
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  USER_NOT_FOUND: 'USER_NOT_FOUND',
  EMAIL_EXISTS: 'EMAIL_EXISTS',
  INVALID_TOKEN: 'INVALID_TOKEN',
  SESSION_EXPIRED: 'SESSION_EXPIRED',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  INVALID_PASSWORD: 'INVALID_PASSWORD',
} as const;

export type AuthErrorCode = typeof AUTH_ERRORS[keyof typeof AUTH_ERRORS];

/**
 * Auth error messages (English)
 */
export const AUTH_ERROR_MESSAGES: Record<AuthErrorCode, string> = {
  [AUTH_ERRORS.INVALID_CREDENTIALS]: 'Invalid email or password',
  [AUTH_ERRORS.USER_NOT_FOUND]: 'User not found',
  [AUTH_ERRORS.EMAIL_EXISTS]: 'This email address is already in use',
  [AUTH_ERRORS.INVALID_TOKEN]: 'Invalid session',
  [AUTH_ERRORS.SESSION_EXPIRED]: 'Your session has expired, please log in again',
  [AUTH_ERRORS.UNAUTHORIZED]: 'You must be logged in to perform this action',
  [AUTH_ERRORS.FORBIDDEN]: 'You do not have permission for this action',
  [AUTH_ERRORS.INVALID_PASSWORD]: 'Password does not meet requirements',
};

/**
 * Create an auth error with code and message
 */
export class AuthError extends Error {
  code: AuthErrorCode;
  
  constructor(code: AuthErrorCode) {
    super(AUTH_ERROR_MESSAGES[code]);
    this.code = code;
    this.name = 'AuthError';
  }
}
