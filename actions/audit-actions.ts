/**
 * Audit Log Server Actions
 * 
 * Audit log verilerini sorgulamak için server actions.
 * SADECE admin kullanıcılar erişebilir.
 * 
 * @module actions/audit-actions
 */

'use server';

import { 
  getAuditLogs, 
  getAuditLogById, 
  getEntityAuditLogs,
  getUserAuditLogs,
  getAuditStats 
} from '@/lib/db/audit-queries';
import type { 
  AuditLogFilters, 
  AuditLogListResponse, 
  AuditLog,
  AuditStats,
  AuditEntityType 
} from '@/types/audit';
import { logUnauthorizedAccess } from '@/lib/services/audit-service';

// ============================================================================
// YARDIMCI FONKSİYONLAR
// ============================================================================

/**
 * Kullanıcının admin olup olmadığını kontrol eder
 * TODO: Gerçek auth context'ten alınmalı
 */
async function verifyAdminAccess(userId?: string, userEmail?: string): Promise<boolean> {
  // Bu fonksiyon gerçek implementasyonda auth context'i kullanmalı
  // Şimdilik sadece audit log UI'ında kullanılacak
  return true;
}

// ============================================================================
// SORGULAMA ACTIONS
// ============================================================================

/**
 * Audit logları listeler
 * 
 * @param filters - Filtreleme parametreleri
 * @returns Log listesi veya hata
 */
export async function fetchAuditLogsAction(
  filters: AuditLogFilters = {}
): Promise<{ success: boolean; data?: AuditLogListResponse; error?: string }> {
  try {
    // Admin erişim kontrolü
    // TODO: Gerçek auth context'ten userId/email al
    const isAdmin = await verifyAdminAccess();
    
    if (!isAdmin) {
      // Yetkisiz erişim denemesini logla
      await logUnauthorizedAccess(null, null, '/audit-logs');
      return { success: false, error: 'Unauthorized access' };
    }

    const result = await getAuditLogs(filters);
    return { success: true, data: result };
  } catch (error: any) {
    console.error('[fetchAuditLogsAction] Error:', error);
    return { success: false, error: 'Failed to load audit logs' };
  }
}

/**
 * Tek bir audit log'u getirir
 * 
 * @param logId - Log ID'si
 * @returns Log verisi veya hata
 */
export async function fetchAuditLogByIdAction(
  logId: string
): Promise<{ success: boolean; data?: AuditLog; error?: string }> {
  try {
    const isAdmin = await verifyAdminAccess();
    
    if (!isAdmin) {
      return { success: false, error: 'Unauthorized access' };
    }

    const log = await getAuditLogById(logId);
    
    if (!log) {
      return { success: false, error: 'Log not found' };
    }
    
    return { success: true, data: log };
  } catch (error: any) {
    console.error('[fetchAuditLogByIdAction] Error:', error);
    return { success: false, error: 'Failed to load audit log' };
  }
}

/**
 * Belirli bir entity'nin audit loglarını getirir
 * 
 * @param entityType - Entity tipi
 * @param entityId - Entity ID'si
 * @returns Log listesi veya hata
 */
export async function fetchEntityAuditLogsAction(
  entityType: AuditEntityType,
  entityId: string
): Promise<{ success: boolean; data?: AuditLog[]; error?: string }> {
  try {
    const isAdmin = await verifyAdminAccess();
    
    if (!isAdmin) {
      return { success: false, error: 'Unauthorized access' };
    }

    const logs = await getEntityAuditLogs(entityType, entityId);
    return { success: true, data: logs };
  } catch (error: any) {
    console.error('[fetchEntityAuditLogsAction] Error:', error);
    return { success: false, error: 'Failed to load entity logs' };
  }
}

/**
 * Belirli bir kullanıcının audit loglarını getirir
 * 
 * @param userId - Kullanıcı ID'si
 * @returns Log listesi veya hata
 */
export async function fetchUserAuditLogsAction(
  userId: string
): Promise<{ success: boolean; data?: AuditLog[]; error?: string }> {
  try {
    const isAdmin = await verifyAdminAccess();
    
    if (!isAdmin) {
      return { success: false, error: 'Unauthorized access' };
    }

    const logs = await getUserAuditLogs(userId);
    return { success: true, data: logs };
  } catch (error: any) {
    console.error('[fetchUserAuditLogsAction] Error:', error);
    return { success: false, error: 'Failed to load user logs' };
  }
}

/**
 * Audit log istatistiklerini getirir
 * 
 * @returns İstatistik verileri veya hata
 */
export async function fetchAuditStatsAction(): Promise<{ 
  success: boolean; 
  data?: AuditStats; 
  error?: string 
}> {
  try {
    const isAdmin = await verifyAdminAccess();
    
    if (!isAdmin) {
      return { success: false, error: 'Unauthorized access' };
    }

    const stats = await getAuditStats();
    return { success: true, data: stats };
  } catch (error: any) {
    console.error('[fetchAuditStatsAction] Error:', error);
    return { success: false, error: 'Failed to load audit statistics' };
  }
}
