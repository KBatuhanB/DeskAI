/**
 * Audit Logging Service
 * 
 * Sistem genelinde kullanılan audit logging helper fonksiyonları.
 * Server actions ve API routes içinden çağrılır.
 * 
 * KULLANIM:
 * - Her kritik işlemden sonra ilgili log fonksiyonu çağrılmalı
 * - Async fire-and-forget pattern kullanılır (ana işlemi bloklamaz)
 * - Hata durumunda sessizce loglanır, exception fırlatılmaz
 * 
 * @module lib/services/audit-service
 */

import { headers } from 'next/headers';
import { createAuditLog } from '@/lib/db/audit-queries';
import type { 
  CreateAuditLogDto, 
  AuditAction, 
  AuditEntityType, 
  AuditSeverity,
  AuditMetadata 
} from '@/types/audit';

// ============================================================================
// YARDIMCI FONKSİYONLAR
// ============================================================================

/**
 * Request headers'dan client bilgilerini çıkarır
 * IP adresi ve User-Agent bilgisi alınır
 */
async function getClientInfo(): Promise<{ ip: string | null; userAgent: string | null }> {
  try {
    const headersList = await headers();
    
    // IP adresi - çeşitli header'ları kontrol et
    const ip = 
      headersList.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      headersList.get('x-real-ip') ||
      headersList.get('cf-connecting-ip') ||
      null;
    
    // User agent
    const userAgent = headersList.get('user-agent') || null;
    
    return { ip, userAgent };
  } catch {
    // Headers erişilemezse (client component, vs.)
    return { ip: null, userAgent: null };
  }
}

/**
 * Base audit log oluşturma fonksiyonu
 * Diğer tüm helper'lar bu fonksiyonu kullanır
 */
async function logAudit(
  data: Omit<CreateAuditLogDto, 'ip_address' | 'user_agent'>
): Promise<void> {
  // Fire-and-forget pattern - await etmeden çalıştır
  // Ana işlemi yavaşlatmamak için
  const clientInfo = await getClientInfo();
  
  createAuditLog({
    ...data,
    ip_address: clientInfo.ip,
    user_agent: clientInfo.userAgent,
  }).catch(err => {
    // Audit log hatası sessizce loglanır
    console.error('[AuditService] Log failed:', err);
  });
}

// ============================================================================
// AUTH LOG FONKSİYONLARI
// ============================================================================

/**
 * Başarılı login işlemini loglar
 */
export async function logLoginSuccess(
  userId: string,
  userEmail: string
): Promise<void> {
  await logAudit({
    user_id: userId,
    user_email: userEmail,
    action: 'LOGIN_SUCCESS',
    entity_type: 'auth',
    entity_id: userId,
    description: `User ${userEmail} logged in successfully`,
    severity: 'info',
  });
}

/**
 * Başarısız login denemesini loglar
 */
export async function logLoginFailed(
  email: string,
  reason: string
): Promise<void> {
  await logAudit({
    user_id: null,
    user_email: email,
    action: 'LOGIN_FAILED',
    entity_type: 'auth',
    description: `Failed login attempt: ${email} - ${reason}`,
    severity: 'warning',
    metadata: { reason },
  });
}

/**
 * Logout işlemini loglar
 */
export async function logLogout(
  userId: string,
  userEmail: string
): Promise<void> {
  await logAudit({
    user_id: userId,
    user_email: userEmail,
    action: 'LOGOUT',
    entity_type: 'auth',
    entity_id: userId,
    description: `User ${userEmail} logged out`,
    severity: 'info',
  });
}

/**
 * Yetkisiz erişim denemesini loglar
 */
export async function logUnauthorizedAccess(
  userId: string | null,
  userEmail: string | null,
  attemptedResource: string
): Promise<void> {
  await logAudit({
    user_id: userId,
    user_email: userEmail,
    action: 'UNAUTHORIZED_ACCESS_ATTEMPT',
    entity_type: 'auth',
    description: `Unauthorized access attempt: ${attemptedResource}`,
    severity: 'warning',
    metadata: { attemptedResource },
  });
}

// ============================================================================
// USER LOG FONKSİYONLARI
// ============================================================================

/**
 * Kullanıcı oluşturma işlemini loglar
 */
export async function logUserCreated(
  performedByUserId: string,
  performedByEmail: string,
  newUserId: string,
  newUserEmail: string,
  role: string
): Promise<void> {
  await logAudit({
    user_id: performedByUserId,
    user_email: performedByEmail,
    action: 'USER_CREATED',
    entity_type: 'user',
    entity_id: newUserId,
    description: `New user created: ${newUserEmail} (${role})`,
    severity: 'info',
    metadata: { newUserEmail, role },
  });
}

/**
 * Kullanıcı güncelleme işlemini loglar
 */
export async function logUserUpdated(
  performedByUserId: string,
  performedByEmail: string,
  targetUserId: string,
  targetUserEmail: string,
  changes: Record<string, { old: unknown; new: unknown }>
): Promise<void> {
  const changesList = Object.keys(changes).join(', ');
  await logAudit({
    user_id: performedByUserId,
    user_email: performedByEmail,
    action: 'USER_UPDATED',
    entity_type: 'user',
    entity_id: targetUserId,
    description: `User updated: ${targetUserEmail} - Changed fields: ${changesList}`,
    severity: 'info',
    metadata: { targetUserEmail, changes },
  });
}

/**
 * Kullanıcı silme işlemini loglar
 */
export async function logUserDeleted(
  performedByUserId: string,
  performedByEmail: string,
  deletedUserId: string,
  deletedUserEmail: string
): Promise<void> {
  await logAudit({
    user_id: performedByUserId,
    user_email: performedByEmail,
    action: 'USER_DELETED',
    entity_type: 'user',
    entity_id: deletedUserId,
    description: `User deleted: ${deletedUserEmail}`,
    severity: 'warning',
    metadata: { deletedUserEmail },
  });
}

/**
 * Rol değişikliğini loglar
 */
export async function logUserRoleChanged(
  performedByUserId: string,
  performedByEmail: string,
  targetUserId: string,
  targetUserEmail: string,
  oldRole: string,
  newRole: string
): Promise<void> {
  await logAudit({
    user_id: performedByUserId,
    user_email: performedByEmail,
    action: 'USER_ROLE_CHANGED',
    entity_type: 'user',
    entity_id: targetUserId,
    description: `User role changed: ${targetUserEmail} (${oldRole} → ${newRole})`,
    severity: 'warning',
    metadata: { targetUserEmail, oldRole, newRole },
  });
}

/**
 * Şifre değişikliğini loglar
 */
export async function logPasswordChanged(
  userId: string,
  userEmail: string,
  changedByAdmin: boolean = false
): Promise<void> {
  await logAudit({
    user_id: userId,
    user_email: userEmail,
    action: 'USER_PASSWORD_CHANGED',
    entity_type: 'user',
    entity_id: userId,
    description: changedByAdmin 
      ? `User password changed by admin: ${userEmail}`
      : `User changed their password: ${userEmail}`,
    severity: changedByAdmin ? 'warning' : 'info',
    metadata: { changedByAdmin },
  });
}

// ============================================================================
// TICKET LOG FONKSİYONLARI
// ============================================================================

/**
 * Ticket oluşturma işlemini loglar
 */
export async function logTicketCreated(
  userId: string | null,
  userEmail: string | null,
  ticketId: string,
  customerName: string
): Promise<void> {
  await logAudit({
    user_id: userId,
    user_email: userEmail,
    action: 'TICKET_CREATED',
    entity_type: 'ticket',
    entity_id: ticketId,
    description: `New ticket created: ${customerName}`,
    severity: 'info',
    metadata: { customerName },
  });
}

/**
 * Ticket görüntüleme işlemini loglar
 */
export async function logTicketViewed(
  userId: string,
  userEmail: string,
  ticketId: string
): Promise<void> {
  await logAudit({
    user_id: userId,
    user_email: userEmail,
    action: 'TICKET_VIEWED',
    entity_type: 'ticket',
    entity_id: ticketId,
    description: `Ticket viewed: #${ticketId.slice(0, 8)}`,
    severity: 'info',
  });
}

/**
 * Ticket güncelleme işlemini loglar
 */
export async function logTicketUpdated(
  userId: string,
  userEmail: string,
  ticketId: string,
  changes: Record<string, { old: unknown; new: unknown }>
): Promise<void> {
  const changesList = Object.keys(changes).join(', ');
  await logAudit({
    user_id: userId,
    user_email: userEmail,
    action: 'TICKET_UPDATED',
    entity_type: 'ticket',
    entity_id: ticketId,
    description: `Ticket updated: #${ticketId.slice(0, 8)} - ${changesList}`,
    severity: 'info',
    metadata: { changes },
  });
}

/**
 * Ticket status değişikliğini loglar
 */
export async function logTicketStatusChanged(
  userId: string,
  userEmail: string,
  ticketId: string,
  oldStatus: string,
  newStatus: string
): Promise<void> {
  await logAudit({
    user_id: userId,
    user_email: userEmail,
    action: 'TICKET_STATUS_CHANGED',
    entity_type: 'ticket',
    entity_id: ticketId,
    description: `Ticket status changed: #${ticketId.slice(0, 8)} (${oldStatus} → ${newStatus})`,
    severity: 'info',
    metadata: { oldStatus, newStatus },
  });
}

/**
 * Ticket kapatma işlemini loglar
 */
export async function logTicketClosed(
  userId: string,
  userEmail: string,
  ticketId: string
): Promise<void> {
  await logAudit({
    user_id: userId,
    user_email: userEmail,
    action: 'TICKET_CLOSED',
    entity_type: 'ticket',
    entity_id: ticketId,
    description: `Ticket closed: #${ticketId.slice(0, 8)}`,
    severity: 'info',
  });
}

/**
 * Ticket silme işlemini loglar
 */
export async function logTicketDeleted(
  userId: string,
  userEmail: string,
  ticketId: string,
  customerName: string
): Promise<void> {
  await logAudit({
    user_id: userId,
    user_email: userEmail,
    action: 'TICKET_DELETED',
    entity_type: 'ticket',
    entity_id: ticketId,
    description: `Ticket deleted: ${customerName} (#${ticketId.slice(0, 8)})`,
    severity: 'warning',
    metadata: { customerName },
  });
}

/**
 * AI yanıtı gönderildiğinde loglar
 */
export async function logTicketAIResponseSent(
  userId: string,
  userEmail: string,
  ticketId: string,
  responseLength: number
): Promise<void> {
  await logAudit({
    user_id: userId,
    user_email: userEmail,
    action: 'TICKET_AI_RESPONSE_SENT',
    entity_type: 'ticket',
    entity_id: ticketId,
    description: `AI response sent: #${ticketId.slice(0, 8)}`,
    severity: 'info',
    metadata: { responseLength },
  });
}

// ============================================================================
// AI CHAT LOG FONKSİYONLARI
// ============================================================================

/**
 * AI chat başlatıldığında loglar
 */
export async function logAIChatStarted(
  userId: string,
  userEmail: string,
  conversationId: string
): Promise<void> {
  await logAudit({
    user_id: userId,
    user_email: userEmail,
    action: 'AI_CHAT_STARTED',
    entity_type: 'ai_chat',
    entity_id: conversationId,
    description: `AI chat started`,
    severity: 'info',
  });
}

/**
 * AI suggestion kullanıldığında loglar
 */
export async function logAISuggestionUsed(
  userId: string,
  userEmail: string,
  ticketId: string,
  suggestionType: string
): Promise<void> {
  await logAudit({
    user_id: userId,
    user_email: userEmail,
    action: 'AI_SUGGESTION_USED',
    entity_type: 'ai_chat',
    entity_id: ticketId,
    description: `AI suggestion used: ${suggestionType}`,
    severity: 'info',
    metadata: { suggestionType },
  });
}

// ============================================================================
// EVALUATION LOG FONKSİYONLARI
// ============================================================================

/**
 * Evaluation başlatıldığında loglar
 */
export async function logEvaluationStarted(
  userId: string,
  userEmail: string,
  runId: string,
  testCaseCount: number
): Promise<void> {
  await logAudit({
    user_id: userId,
    user_email: userEmail,
    action: 'EVALUATION_STARTED',
    entity_type: 'evaluation',
    entity_id: runId,
    description: `Evaluation started: ${testCaseCount} test cases`,
    severity: 'info',
    metadata: { testCaseCount },
  });
}

/**
 * Evaluation tamamlandığında loglar
 */
export async function logEvaluationCompleted(
  userId: string,
  userEmail: string,
  runId: string,
  results: { passed: number; failed: number; avgScore: number }
): Promise<void> {
  await logAudit({
    user_id: userId,
    user_email: userEmail,
    action: 'EVALUATION_COMPLETED',
    entity_type: 'evaluation',
    entity_id: runId,
    description: `Evaluation completed: ${results.passed} passed, ${results.failed} failed (Avg: ${results.avgScore.toFixed(2)})`,
    severity: 'info',
    metadata: results,
  });
}

// ============================================================================
// SETTINGS LOG FONKSİYONLARI
// ============================================================================

/**
 * Ayar değişikliğini loglar
 */
export async function logSettingsUpdated(
  userId: string,
  userEmail: string,
  settingKey: string,
  oldValue: unknown,
  newValue: unknown
): Promise<void> {
  await logAudit({
    user_id: userId,
    user_email: userEmail,
    action: 'SETTINGS_UPDATED',
    entity_type: 'settings',
    entity_id: settingKey,
    description: `Settings updated: ${settingKey}`,
    severity: 'warning',
    metadata: { settingKey, oldValue, newValue },
  });
}

// ============================================================================
// SYSTEM LOG FONKSİYONLARI
// ============================================================================

/**
 * Sistem hatasını loglar
 */
export async function logSystemError(
  error: Error,
  context: string,
  userId?: string,
  userEmail?: string
): Promise<void> {
  await logAudit({
    user_id: userId || null,
    user_email: userEmail || null,
    action: 'SYSTEM_ERROR',
    entity_type: 'system',
    description: `System error: ${context} - ${error.message}`,
    severity: 'error',
    metadata: {
      error_message: error.message,
      error_stack: error.stack,
      context,
    },
  });
}

/**
 * API hatasını loglar
 */
export async function logAPIError(
  endpoint: string,
  method: string,
  statusCode: number,
  errorMessage: string,
  userId?: string,
  userEmail?: string
): Promise<void> {
  await logAudit({
    user_id: userId || null,
    user_email: userEmail || null,
    action: 'API_ERROR',
    entity_type: 'system',
    description: `API error: ${method} ${endpoint} - ${statusCode}`,
    severity: statusCode >= 500 ? 'error' : 'warning',
    metadata: {
      endpoint,
      method,
      statusCode,
      error_message: errorMessage,
    },
  });
}

/**
 * Rate limit aşımını loglar
 */
export async function logRateLimitExceeded(
  userId: string | null,
  userEmail: string | null,
  endpoint: string,
  limit: number
): Promise<void> {
  await logAudit({
    user_id: userId,
    user_email: userEmail,
    action: 'RATE_LIMIT_EXCEEDED',
    entity_type: 'system',
    description: `Rate limit exceeded: ${endpoint} (limit: ${limit})`,
    severity: 'warning',
    metadata: { endpoint, limit },
  });
}

// ============================================================================
// GENEL LOG FONKSİYONU
// ============================================================================

/**
 * Genel amaçlı audit log oluşturma
 * 
 * Özel durumlar için kullanılır.
 * Mümkünse spesifik helper fonksiyonlarını tercih edin.
 */
export async function logCustomAudit(
  userId: string | null,
  userEmail: string | null,
  action: AuditAction,
  entityType: AuditEntityType,
  entityId: string | null,
  description: string,
  severity: AuditSeverity = 'info',
  metadata?: AuditMetadata
): Promise<void> {
  await logAudit({
    user_id: userId,
    user_email: userEmail,
    action,
    entity_type: entityType,
    entity_id: entityId,
    description,
    severity,
    metadata,
  });
}
