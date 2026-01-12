/**
 * Session Management
 * 
 * Handles user sessions using HTTP-only cookies with Supabase persistence.
 * Provides server-side session validation and management.
 * 
 * @module lib/auth/session
 * 
 * Security features:
 * - HTTP-only cookies (prevents XSS attacks)
 * - Secure flag in production (HTTPS only)
 * - SameSite=lax (CSRF protection)
 * - Database-backed sessions (survives server restarts)
 * - Automatic session expiry cleanup
 */

import { cookies } from 'next/headers';
import { User } from '@/types/auth';
import { supabaseAdmin } from '@/lib/db/supabase';
import { generateToken, generateSessionExpiry, isSessionExpired } from './utils';
import { getUserById } from '@/lib/db/user-queries';

/**
 * Session cookie configuration
 */
const SESSION_COOKIE_NAME = 'desk_ai_session';
const SESSION_MAX_AGE = 7 * 24 * 60 * 60; // 7 days in seconds

/**
 * Create a new session for a user
 * 
 * @param user - User to create session for
 * @returns Session token
 */
export async function createSession(user: User): Promise<string> {
  const token = generateToken();
  // generateSessionExpiry returns seconds, convert to milliseconds for Date
  const expiresAt = new Date(generateSessionExpiry(7) * 1000).toISOString();
  
  try {
    // Create new session in database
    const { error } = await supabaseAdmin
      .from('sessions')
      .insert({
        token,
        user_id: user.id,
        expires_at: expiresAt,
      });

    if (error) {
      console.error('[createSession] Database error:', error);
      throw new Error('Failed to create session');
    }

    // Set HTTP-only cookie
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: SESSION_MAX_AGE,
      path: '/',
    });

    return token;
  } catch (error) {
    console.error('[createSession] Error:', error);
    throw error;
  }
}

/**
 * Get current session from request cookies
 * 
 * @returns Session data with user or null if no valid session
 */
export async function getSession(): Promise<{ userId: string; user: User } | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    
    if (!token) {
      return null;
    }

    // Look up session in database
    const { data: session, error } = await supabaseAdmin
      .from('sessions')
      .select('*')
      .eq('token', token)
      .single();

    if (error || !session) {
      return null;
    }

    // Check if session is expired
    const expiresAt = new Date(session.expires_at).getTime();
    if (isSessionExpired(expiresAt)) {
      // Clean up expired session
      await supabaseAdmin.from('sessions').delete().eq('token', token);
      return null;
    }

    // Fetch fresh user data from database
    const user = await getUserById(session.user_id);
    
    if (!user) {
      // User no longer exists, clean up session
      await supabaseAdmin.from('sessions').delete().eq('token', token);
      return null;
    }

    return {
      userId: session.user_id,
      user,
    };
  } catch (error) {
    console.error('[getSession] Error:', error);
    return null;
  }
}

/**
 * Get current authenticated user
 * 
 * @returns User or null if not authenticated
 */
export async function getCurrentUser(): Promise<User | null> {
  const session = await getSession();
  return session?.user || null;
}

/**
 * Destroy current session (logout)
 */
export async function destroySession(): Promise<void> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    
    if (token) {
      // Delete session from database
      await supabaseAdmin.from('sessions').delete().eq('token', token);
    }
    
    // Clear cookie
    cookieStore.delete(SESSION_COOKIE_NAME);
  } catch (error) {
    console.error('[destroySession] Error:', error);
  }
}

/**
 * Update session timestamp
 * With database-backed sessions, user data is always fetched fresh
 * 
 * @param user - Updated user data (kept for API compatibility)
 */
export async function updateSession(user: User): Promise<void> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    
    if (token) {
      await supabaseAdmin
        .from('sessions')
        .update({ updated_at: new Date().toISOString() })
        .eq('token', token);
    }
  } catch (error) {
    console.error('[updateSession] Error:', error);
  }
}

/**
 * Check if user is authenticated (server-side)
 * 
 * @returns True if user has valid session
 */
export async function isAuthenticated(): Promise<boolean> {
  const session = await getSession();
  return session !== null;
}

/**
 * Require authentication - throws if not authenticated
 * Use in API routes and server actions
 */
export async function requireAuth(): Promise<User> {
  const user = await getCurrentUser();
  
  if (!user) {
    throw new Error('Authentication required');
  }
  
  return user;
}

/**
 * Require admin role - throws if not admin
 * Use for admin-only operations
 */
export async function requireAdmin(): Promise<User> {
  const user = await requireAuth();
  
  if (user.role !== 'admin') {
    throw new Error('Admin access required');
  }
  
  return user;
}

/**
 * Clean up expired sessions
 * Can be called periodically via cron job
 * 
 * @returns Number of deleted sessions
 */
export async function cleanupExpiredSessions(): Promise<number> {
  try {
    const { data, error } = await supabaseAdmin
      .from('sessions')
      .delete()
      .lt('expires_at', new Date().toISOString())
      .select('id');

    if (error) {
      console.error('[cleanupExpiredSessions] Error:', error);
      return 0;
    }

    return data?.length || 0;
  } catch (error) {
    console.error('[cleanupExpiredSessions] Error:', error);
    return 0;
  }
}

/**
 * Invalidate all sessions for a user
 * Useful for password change or security concerns
 * 
 * @param userId - User ID
 */
export async function invalidateAllUserSessions(userId: string): Promise<void> {
  try {
    await supabaseAdmin.from('sessions').delete().eq('user_id', userId);
  } catch (error) {
    console.error('[invalidateAllUserSessions] Error:', error);
  }
}
