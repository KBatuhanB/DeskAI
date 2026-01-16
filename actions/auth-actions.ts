/**
 * Authentication Server Actions
 * 
 * Server-side actions for user authentication including:
 * - Login/logout
 * - User management (admin only)
 * - Session refresh
 * 
 * @module actions/auth-actions
 */

'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { 
  LoginCredentials, 
  CreateUserDto, 
  UpdateUserDto,
  User,
  UserWithStats,
  validatePassword,
  isAdmin,
} from '@/types/auth';
import {
  createSession,
  destroySession,
  getCurrentUser,
  requireAuth,
  requireAdmin,
  isValidEmail,
  AUTH_ERRORS,
  AUTH_ERROR_MESSAGES,
} from '@/lib/auth';
import {
  authenticateUser,
  createUser,
  updateUser,
  deleteUser,
  getAllUsers,
  getUserWithStats,
  updateUserPassword,
  updateUserRole,
  getUserById,
  getUserProfileAnalytics,
  UserProfileAnalytics,
  verifyUserPassword,
} from '@/lib/db/user-queries';
import {
  logLoginSuccess,
  logLoginFailed,
  logLogout,
  logUserCreated,
  logUserUpdated,
  logUserDeleted,
  logUserRoleChanged,
  logPasswordChanged,
} from '@/lib/services/audit-service';

// ============================================================================
// CONSTANTS
// ============================================================================

/** Protected admin account that cannot be modified or deleted */
const PROTECTED_ADMIN_EMAIL = 'admin@novalojistik.com';

// ============================================================================
// AUTHENTICATION ACTIONS
// ============================================================================

/**
 * Login action
 * 
 * @param credentials - Email and password
 * @returns Success status and error message if failed
 */
export async function loginAction(credentials: LoginCredentials): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    // Validate input
    if (!credentials.email || !credentials.password) {
      // Audit: Eksik bilgi ile login denemesi
      await logLoginFailed(credentials.email || 'unknown', 'Eksik email veya şifre');
      return { success: false, error: 'Email and password are required' };
    }

    if (!isValidEmail(credentials.email)) {
      // Audit: Geçersiz email formatı
      await logLoginFailed(credentials.email, 'Geçersiz email formatı');
      return { success: false, error: 'Invalid email address' };
    }

    // Authenticate
    const user = await authenticateUser(credentials.email, credentials.password);
    
    if (!user) {
      // Audit: Hatalı şifre veya kullanıcı bulunamadı
      await logLoginFailed(credentials.email, 'Geçersiz kimlik bilgileri');
      return { success: false, error: AUTH_ERROR_MESSAGES[AUTH_ERRORS.INVALID_CREDENTIALS] };
    }

    // Create session
    await createSession(user);

    // Audit: Başarılı login
    await logLoginSuccess(user.id, user.email);

    return { success: true };
  } catch (error: any) {
    console.error('[loginAction] Error:', error);
    // Audit: Beklenmedik hata
    await logLoginFailed(credentials.email || 'unknown', `Sistem hatası: ${error.message}`);
    return { success: false, error: 'An error occurred, please try again' };
  }
}

/**
 * Logout action
 * 
 * Session destroy et - client side redirect yok.
 * Client, AuthContext'teki logout fonksiyonundan yönlendirilecek.
 * 
 * Bu design seçimi: Server'da session kapanıyor,
 * fakat yönlendirme tamamen client tarafında kontrol ediliyor
 * ve state senkronizasyonu sağlanıyor.
 */
export async function logoutAction(): Promise<void> {
  // Logout öncesi mevcut kullanıcıyı al (audit için)
  const user = await getCurrentUser();
  
  await destroySession();
  
  // Audit: Logout işlemi
  if (user) {
    await logLogout(user.id, user.email);
  }
  // NOT: redirect() kullanma! Client side yönlendirme işlenir
}

/**
 * Get current authenticated user
 * 
 * @returns User or null
 */
export async function getCurrentUserAction(): Promise<User | null> {
  return getCurrentUser();
}

/**
 * Get current user with stats
 * 
 * @returns UserWithStats or null
 */
export async function getCurrentUserWithStatsAction(): Promise<UserWithStats | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  
  return getUserWithStats(user.id);
}

/**
 * Check if current user is authenticated
 */
export async function isAuthenticatedAction(): Promise<boolean> {
  const user = await getCurrentUser();
  return user !== null;
}

/**
 * Check if current user is admin
 */
export async function isAdminAction(): Promise<boolean> {
  const user = await getCurrentUser();
  return isAdmin(user);
}

// ============================================================================
// USER MANAGEMENT ACTIONS (Admin Only)
// ============================================================================

/**
 * Create a new user (admin only)
 * 
 * @param userData - User creation data
 * @returns Created user or error
 */
export async function createUserAction(userData: CreateUserDto): Promise<{
  success: boolean;
  user?: User;
  error?: string;
}> {
  try {
    // Require admin
    const adminUser = await requireAdmin();

    // Validate email
    if (!isValidEmail(userData.email)) {
      return { success: false, error: 'Invalid email address' };
    }

    // Validate password
    const passwordValidation = validatePassword(userData.password);
    if (!passwordValidation.valid) {
      return { success: false, error: passwordValidation.errors.join(', ') };
    }

    // Create user
    const user = await createUser(userData);
    
    if (!user) {
      return { success: false, error: 'Failed to create user' };
    }

    // Audit: Yeni kullanıcı oluşturuldu
    await logUserCreated(
      adminUser.id,
      adminUser.email,
      user.id,
      user.email,
      user.role
    );

    revalidatePath('/dashboard/settings/users');
    return { success: true, user };
  } catch (error: any) {
    console.error('[createUserAction] Error:', error);
    
    if (error.message === 'Email already exists') {
      return { success: false, error: AUTH_ERROR_MESSAGES[AUTH_ERRORS.EMAIL_EXISTS] };
    }
    
    if (error.message === 'Admin access required') {
      return { success: false, error: AUTH_ERROR_MESSAGES[AUTH_ERRORS.FORBIDDEN] };
    }
    
    return { success: false, error: 'An error occurred' };
  }
}

/**
 * Update user profile
 * Users can update their own profile, admins can update anyone
 * 
 * @param userId - User ID to update
 * @param updates - Fields to update
 */
export async function updateUserAction(
  userId: string,
  updates: UpdateUserDto
): Promise<{
  success: boolean;
  user?: User;
  error?: string;
}> {
  try {
    const currentUser = await requireAuth();
    
    // Users can only update their own profile unless admin
    if (currentUser.id !== userId && currentUser.role !== 'admin') {
      return { success: false, error: AUTH_ERROR_MESSAGES[AUTH_ERRORS.FORBIDDEN] };
    }

    const user = await updateUser(userId, updates);
    
    if (!user) {
      return { success: false, error: 'Update failed' };
    }

    revalidatePath('/dashboard/profile');
    revalidatePath('/dashboard/settings');
    return { success: true, user };
  } catch (error: any) {
    console.error('[updateUserAction] Error:', error);
    return { success: false, error: 'An error occurred' };
  }
}

/**
 * Update user role (admin only)
 * 
 * Cannot modify the protected system administrator account.
 * 
 * @param userId - User ID
 * @param role - New role
 */
export async function updateUserRoleAction(
  userId: string,
  role: 'admin' | 'agent'
): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    const adminUser = await requireAdmin();
    
    // Fetch user to check if protected
    const user = await getUserById(userId);
    if (!user) {
      return { success: false, error: 'User not found' };
    }
    
    // Prevent modification of protected admin account
    if (user.email === PROTECTED_ADMIN_EMAIL) {
      return { 
        success: false, 
        error: 'Cannot modify system administrator account' 
      };
    }
    
    const oldRole = user.role;
    const updatedUser = await updateUserRole(userId, role);
    
    if (!updatedUser) {
      return { success: false, error: 'Update failed' };
    }

    // Audit: Rol değişikliği
    await logUserRoleChanged(
      adminUser.id,
      adminUser.email,
      userId,
      user.email,
      oldRole,
      role
    );

    revalidatePath('/dashboard/settings/users');
    return { success: true };
  } catch (error: any) {
    console.error('[updateUserRoleAction] Error:', error);
    return { success: false, error: 'An error occurred' };
  }
}

/**
 * Kullanıcı şifresini güncelle
 * 
 * Güvenlik kontrolleri:
 * - Kullanıcı sadece kendi şifresini değiştirebilir (admin hariç)
 * - Mevcut şifre doğrulaması zorunlu (kendi şifresini değiştirirken)
 * - Yeni şifre güçlü şifre kurallarına uymalı
 * 
 * @param userId - Şifresi değiştirilecek kullanıcının ID'si
 * @param currentPassword - Doğrulama için mevcut şifre
 * @param newPassword - Yeni şifre (plain text)
 * @returns İşlem sonucu ve varsa hata mesajı
 */
export async function updatePasswordAction(
  userId: string,
  currentPassword: string,
  newPassword: string
): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    // Oturum kontrolü
    const currentUser = await requireAuth();
    
    // Korumalı demo hesaplar - şifreleri değiştirilemez
    const PROTECTED_DEMO_EMAILS = [
      'batuhankelami@gmail.com',
      'admin@novalojistik.com'
    ];
    
    // Hedef kullanıcının bilgilerini al
    const targetUser = await getUserById(userId);
    if (!targetUser) {
      return { success: false, error: 'Kullanıcı bulunamadı' };
    }
    
    // Demo hesap kontrolü
    if (PROTECTED_DEMO_EMAILS.includes(targetUser.email.toLowerCase())) {
      return { 
        success: false, 
        error: 'Bu demo hesabın şifresi güvenlik nedeniyle değiştirilemez' 
      };
    }
    
    // Yetki kontrolü: Kullanıcı sadece kendi şifresini değiştirebilir, admin herkesinki
    if (currentUser.id !== userId && currentUser.role !== 'admin') {
      return { success: false, error: AUTH_ERROR_MESSAGES[AUTH_ERRORS.FORBIDDEN] };
    }

    // Mevcut şifre doğrulaması (kullanıcı kendi şifresini değiştiriyorsa)
    if (currentUser.id === userId) {
      const isCurrentPasswordValid = await verifyUserPassword(userId, currentPassword);
      if (!isCurrentPasswordValid) {
        return { success: false, error: 'Mevcut şifre yanlış' };
      }
    }

    // Yeni şifre güç kontrolü (min 8 karakter, büyük-küçük harf, rakam)
    const passwordValidation = validatePassword(newPassword);
    if (!passwordValidation.valid) {
      return { success: false, error: passwordValidation.errors.join(', ') };
    }

    // Şifreyi güncelle (bcrypt ile hashlenecek)
    const success = await updateUserPassword(userId, newPassword);
    
    if (!success) {
      return { success: false, error: 'Şifre güncellenirken bir hata oluştu' };
    }

    // Audit: Şifre değişikliği
    const targetUser = await getUserById(userId);
    if (targetUser) {
      await logPasswordChanged(
        userId,
        targetUser.email,
        currentUser.id !== userId // Admin tarafından mı değiştirildi?
      );
    }

    console.log('[updatePasswordAction] ✅ Şifre başarıyla güncellendi. User ID:', userId);
    return { success: true };
  } catch (error: any) {
    console.error('[updatePasswordAction] ❌ Hata:', error);
    return { success: false, error: 'Şifre güncellenirken beklenmeyen bir hata oluştu' };
  }
}

/**
 * Delete user (admin only)
 * 
 * Cannot delete the protected system administrator account.
 * 
 * @param userId - User ID to delete
 */
export async function deleteUserAction(userId: string): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    const admin = await requireAdmin();
    
    // Prevent self-deletion
    if (admin.id === userId) {
      return { success: false, error: 'You cannot delete your own account' };
    }

    // Fetch user to check if protected
    const user = await getUserById(userId);
    if (!user) {
      return { success: false, error: 'User not found' };
    }
    
    // Prevent deletion of protected admin account
    if (user.email === PROTECTED_ADMIN_EMAIL) {
      return { 
        success: false, 
        error: 'Cannot delete system administrator account' 
      };
    }

    console.log('[deleteUserAction] Attempting to delete user:', userId, user.email);
    const deletedUserEmail = user.email; // Silmeden önce kaydet
    const success = await deleteUser(userId);
    
    if (!success) {
      console.error('[deleteUserAction] Delete operation failed for user:', userId);
      return { 
        success: false, 
        error: 'Failed to delete user. Please check server logs for details.' 
      };
    }

    // Audit: Kullanıcı silindi
    await logUserDeleted(
      admin.id,
      admin.email,
      userId,
      deletedUserEmail
    );

    console.log('[deleteUserAction] Successfully deleted user:', userId);
    revalidatePath('/dashboard/settings/users');
    return { success: true };
  } catch (error: any) {
    console.error('[deleteUserAction] Error:', error);
    const errorMessage = error?.message || 'An unexpected error occurred';
    return { 
      success: false, 
      error: `Delete failed: ${errorMessage}` 
    };
  }
}

/**
 * Get all users (admin only)
 * 
 * @returns Array of users
 */
export async function getAllUsersAction(): Promise<User[]> {
  try {
    await requireAdmin();
    return getAllUsers();
  } catch {
    return [];
  }
}

/**
 * Get user profile with stats
 * 
 * @param userId - User ID (optional, defaults to current user)
 */
export async function getUserProfileAction(userId?: string): Promise<UserWithStats | null> {
  try {
    const currentUser = await requireAuth();
    const targetId = userId || currentUser.id;
    
    return getUserWithStats(targetId);
  } catch {
    return null;
  }
}
/**
 * Kullanıcının profil sayfası için detaylı analytics verilerini getirir
 * Gerçek ticket verilerinden hesaplanır
 * 
 * @param userId - User ID (optional, defaults to current user)
 */
export async function getUserProfileAnalyticsAction(userId?: string): Promise<UserProfileAnalytics | null> {
  try {
    const currentUser = await requireAuth();
    const targetId = userId || currentUser.id;
    
    return getUserProfileAnalytics(targetId);
  } catch {
    return null;
  }
}

/**
 * Update user avatar
 * Uploads image to Supabase storage and updates user record
 * 
 * @param file - Image file as base64 data URL
 * @returns Success status and avatar URL or error message
 */
export async function updateUserAvatarAction(file: string): Promise<{
  success: boolean;
  avatarUrl?: string;
  error?: string;
}> {
  try {
    const currentUser = await requireAuth();
    
    // Extract file extension and data from base64
    const matches = file.match(/^data:image\/(\w+);base64,(.+)$/);
    if (!matches) {
      return { success: false, error: 'Invalid image format' };
    }
    
    const [, ext, base64Data] = matches;
    const fileName = `${currentUser.id}.${ext}`;
    
    // Convert base64 to buffer
    const buffer = Buffer.from(base64Data, 'base64');
    
    // Import supabase here to avoid issues
    const { supabaseAdmin } = await import('@/lib/db/supabase');
    
    // Upload to Supabase storage
    const { data: uploadData, error: uploadError } = await supabaseAdmin.storage
      .from('avatars')
      .upload(fileName, buffer, {
        contentType: `image/${ext}`,
        upsert: true, // Replace if exists
      });
    
    if (uploadError) {
      console.error('[updateUserAvatarAction] Upload error:', uploadError);
      return { success: false, error: 'Failed to upload image' };
    }
    
    // Get public URL
    const { data: { publicUrl } } = supabaseAdmin.storage
      .from('avatars')
      .getPublicUrl(fileName);
    
    // Update user record
    const { error: updateError } = await supabaseAdmin
      .from('users')
      .update({ avatar_url: publicUrl })
      .eq('id', currentUser.id);
    
    if (updateError) {
      console.error('[updateUserAvatarAction] Update error:', updateError);
      return { success: false, error: 'Failed to update user record' };
    }
    
    // Revalidate paths to refresh data
    revalidatePath('/dashboard/profile');
    revalidatePath('/dashboard/settings');
    
    return { success: true, avatarUrl: publicUrl };
  } catch (error: any) {
    console.error('[updateUserAvatarAction] Error:', error);
    return { success: false, error: 'An error occurred while updating avatar' };
  }
}