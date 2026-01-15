/**
 * Audit Logging Type Definitions
 * 
 * Sistem genelinde yapılan tüm kritik işlemlerin loglanması için
 * tip tanımlamaları. GDPR ve güvenlik compliance'ı için gerekli.
 * 
 * @module types/audit
 */

// ============================================================================
// AKSİYON KATEGORİLERİ
// ============================================================================

/**
 * Audit edilecek entity tipleri
 * Her entity tipi için farklı aksiyonlar tanımlanabilir
 */
export type AuditEntityType = 
  | 'user'           // Kullanıcı işlemleri
  | 'ticket'         // Ticket işlemleri
  | 'ai_chat'        // AI sohbet işlemleri
  | 'evaluation'     // RAGAS evaluation işlemleri
  | 'settings'       // Sistem ayarları
  | 'auth'           // Kimlik doğrulama
  | 'system';        // Sistem olayları

/**
 * Kullanıcı işlem aksiyonları
 */
export type UserAction = 
  | 'USER_CREATED'
  | 'USER_UPDATED'
  | 'USER_DELETED'
  | 'USER_ROLE_CHANGED'
  | 'USER_PASSWORD_CHANGED'
  | 'USER_PROFILE_UPDATED';

/**
 * Ticket işlem aksiyonları
 */
export type TicketAction = 
  | 'TICKET_CREATED'
  | 'TICKET_VIEWED'
  | 'TICKET_UPDATED'
  | 'TICKET_STATUS_CHANGED'
  | 'TICKET_ASSIGNED'
  | 'TICKET_CLOSED'
  | 'TICKET_REOPENED'
  | 'TICKET_DELETED'
  | 'TICKET_AI_RESPONSE_SENT';

/**
 * Auth işlem aksiyonları
 */
export type AuthAction = 
  | 'LOGIN_SUCCESS'
  | 'LOGIN_FAILED'
  | 'LOGOUT'
  | 'PASSWORD_RESET_REQUESTED'
  | 'PASSWORD_RESET_COMPLETED'
  | 'SESSION_EXPIRED'
  | 'UNAUTHORIZED_ACCESS_ATTEMPT';

/**
 * AI Chat işlem aksiyonları
 */
export type AIChatAction = 
  | 'AI_CHAT_STARTED'
  | 'AI_MESSAGE_SENT'
  | 'AI_RESPONSE_GENERATED'
  | 'AI_SUGGESTION_USED'
  | 'AI_SUGGESTION_REJECTED';

/**
 * Evaluation işlem aksiyonları
 */
export type EvaluationAction = 
  | 'EVALUATION_STARTED'
  | 'EVALUATION_COMPLETED'
  | 'EVALUATION_FAILED'
  | 'TEST_CASE_CREATED'
  | 'TEST_CASE_DELETED';

/**
 * Settings işlem aksiyonları
 */
export type SettingsAction = 
  | 'SETTINGS_UPDATED'
  | 'AI_CONFIG_CHANGED'
  | 'RATE_LIMIT_CHANGED';

/**
 * Sistem işlem aksiyonları
 */
export type SystemAction = 
  | 'SYSTEM_ERROR'
  | 'DATABASE_ERROR'
  | 'API_ERROR'
  | 'RATE_LIMIT_EXCEEDED';

/**
 * Tüm audit aksiyonları birleşimi
 */
export type AuditAction = 
  | UserAction 
  | TicketAction 
  | AuthAction 
  | AIChatAction 
  | EvaluationAction 
  | SettingsAction 
  | SystemAction;

// ============================================================================
// AUDIT LOG TANIMLAMALARI
// ============================================================================

/**
 * Audit Log severity seviyeleri
 * Log'un önem derecesini belirtir
 */
export type AuditSeverity = 'info' | 'warning' | 'error' | 'critical';

/**
 * Audit Log Database Row
 * Supabase'deki audit_logs tablosunun şeması
 */
export interface AuditLog {
  id: string;
  user_id: string | null;        // İşlemi yapan kullanıcı (null = sistem)
  user_email: string | null;     // Kullanıcı email'i (denormalized - hızlı erişim)
  action: AuditAction;           // Yapılan aksiyon
  entity_type: AuditEntityType;  // Etkilenen entity tipi
  entity_id: string | null;      // Etkilenen entity ID'si
  description: string;           // İnsan okunabilir açıklama
  metadata: AuditMetadata | null; // Ek veriler (JSON)
  ip_address: string | null;     // İstek IP adresi
  user_agent: string | null;     // Browser/client bilgisi
  severity: AuditSeverity;       // Önem derecesi
  created_at: string;            // Log oluşturulma zamanı
}

/**
 * Audit Metadata
 * Aksiyon detaylarını içeren JSON objesi
 */
export interface AuditMetadata {
  // Değişiklik detayları
  old_value?: unknown;           // Önceki değer
  new_value?: unknown;           // Yeni değer
  changes?: Record<string, { old: unknown; new: unknown }>;
  
  // Request bilgileri
  request_path?: string;         // API endpoint
  request_method?: string;       // HTTP method
  
  // Performans metrikleri
  duration_ms?: number;          // İşlem süresi
  
  // Hata detayları (error log'ları için)
  error_message?: string;
  error_stack?: string;
  error_code?: string;
  
  // Ek context
  [key: string]: unknown;
}

/**
 * Audit Log oluşturma payload'ı
 * Service fonksiyonlarına gönderilen veri
 */
export interface CreateAuditLogDto {
  user_id?: string | null;
  user_email?: string | null;
  action: AuditAction;
  entity_type: AuditEntityType;
  entity_id?: string | null;
  description: string;
  metadata?: AuditMetadata | null;
  ip_address?: string | null;
  user_agent?: string | null;
  severity?: AuditSeverity;
}

// ============================================================================
// FİLTRELEME VE SAYFALAMA
// ============================================================================

/**
 * Audit Log filtreleme parametreleri
 */
export interface AuditLogFilters {
  user_id?: string;              // Belirli kullanıcının logları
  entity_type?: AuditEntityType; // Belirli entity tipi
  entity_id?: string;            // Belirli entity'nin logları
  action?: AuditAction;          // Belirli aksiyon tipi
  severity?: AuditSeverity;      // Belirli önem derecesi
  search?: string;               // Açıklama içinde arama
  date_from?: string;            // Başlangıç tarihi
  date_to?: string;              // Bitiş tarihi
  page?: number;                 // Sayfa numarası
  page_size?: number;            // Sayfa başına kayıt
}

/**
 * Audit Log listesi response tipi
 */
export interface AuditLogListResponse {
  logs: AuditLog[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

// ============================================================================
// İSTATİSTİKLER
// ============================================================================

/**
 * Audit Log istatistikleri
 */
export interface AuditStats {
  total_logs: number;
  logs_today: number;
  logs_this_week: number;
  logs_by_severity: Record<AuditSeverity, number>;
  logs_by_entity_type: Record<AuditEntityType, number>;
  top_users: Array<{ user_email: string; count: number }>;
  recent_errors: AuditLog[];
}
