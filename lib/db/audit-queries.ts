/**
 * Audit Logging Database Operations
 * 
 * Audit log CRUD işlemleri için veritabanı sorguları.
 * Tüm sistem aktiviteleri burada loglanır ve sorgulanır.
 * 
 * GÜVENLİK NOTU: Audit loglar asla silinmez veya değiştirilmez.
 * Sadece INSERT ve SELECT operasyonları yapılır (immutable).
 * 
 * NOT: audit_logs tablosu henüz Supabase tiplerinde tanımlı değil.
 * Migration çalıştırıldıktan sonra tipler otomatik güncellenecek.
 * Bu nedenle .from() çağrılarında 'any' casting kullanılıyor.
 * 
 * @module lib/db/audit-queries
 */

import { supabaseAdmin, supabase } from './supabase';
import type { 
  AuditLog, 
  CreateAuditLogDto, 
  AuditLogFilters, 
  AuditLogListResponse,
  AuditStats,
  AuditSeverity,
  AuditEntityType
} from '@/types/audit';

// Supabase client'ı any olarak cast et - audit_logs tablosu henüz tip tanımlarında yok
// Migration çalıştırıldıktan sonra bu geçici çözüm kaldırılabilir
const getAuditClient = () => {
  const client = supabaseAdmin || supabase;
  return client as any;
};

// ============================================================================
// YARATMA İŞLEMLERİ
// ============================================================================

/**
 * Yeni audit log oluşturur
 * 
 * PERFORMANS: Async olarak çalışır, ana işlemi bloklamaz.
 * Hata durumunda sessizce loglar (audit log hatası ana işlemi durdurmaz).
 * 
 * @param data - Log verisi
 * @returns Oluşturulan log veya null (hata durumunda)
 */
export async function createAuditLog(data: CreateAuditLogDto): Promise<AuditLog | null> {
  try {
    // Admin client kullan - RLS bypass gerekli
    const client = getAuditClient();
    
    const logData = {
      user_id: data.user_id || null,
      user_email: data.user_email || null,
      action: data.action,
      entity_type: data.entity_type,
      entity_id: data.entity_id || null,
      description: data.description,
      metadata: data.metadata || null,
      ip_address: data.ip_address || null,
      user_agent: data.user_agent || null,
      severity: data.severity || 'info',
    };

    const { data: log, error } = await client
      .from('audit_logs')
      .insert(logData)
      .select()
      .single();

    if (error) {
      // Audit log hatası sessizce loglanır, exception fırlatılmaz
      console.error('[AuditLog] Insert error:', error.message);
      return null;
    }

    return log as AuditLog;
  } catch (error) {
    // Kritik olmayan hata - logla ve devam et
    console.error('[AuditLog] Unexpected error:', error);
    return null;
  }
}

/**
 * Toplu audit log oluşturur
 * 
 * Batch işlemler için optimize edilmiş.
 * Tek transaction'da birden fazla log ekler.
 * 
 * @param logs - Log verileri dizisi
 * @returns Başarıyla eklenen log sayısı
 */
export async function createAuditLogBatch(logs: CreateAuditLogDto[]): Promise<number> {
  try {
    const client = getAuditClient();
    
    const logData = logs.map(data => ({
      user_id: data.user_id || null,
      user_email: data.user_email || null,
      action: data.action,
      entity_type: data.entity_type,
      entity_id: data.entity_id || null,
      description: data.description,
      metadata: data.metadata || null,
      ip_address: data.ip_address || null,
      user_agent: data.user_agent || null,
      severity: data.severity || 'info',
    }));

    const { data: result, error } = await client
      .from('audit_logs')
      .insert(logData)
      .select('id');

    if (error) {
      console.error('[AuditLog] Batch insert error:', error.message);
      return 0;
    }

    return result?.length || 0;
  } catch (error) {
    console.error('[AuditLog] Batch unexpected error:', error);
    return 0;
  }
}

// ============================================================================
// SORGULAMA İŞLEMLERİ
// ============================================================================

/**
 * Audit logları filtreli olarak listeler
 * 
 * Sayfalama, filtreleme ve sıralama destekler.
 * Sadece admin kullanıcılar erişebilir.
 * 
 * @param filters - Filtreleme parametreleri
 * @returns Log listesi ve sayfalama bilgisi
 */
export async function getAuditLogs(filters: AuditLogFilters = {}): Promise<AuditLogListResponse> {
  const {
    user_id,
    entity_type,
    entity_id,
    action,
    severity,
    search,
    date_from,
    date_to,
    page = 1,
    page_size = 50,
  } = filters;

  const client = getAuditClient();
  
  // Offset hesapla
  const offset = (page - 1) * page_size;

  // Base query
  let query = client
    .from('audit_logs')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false });

  // Filtreleri uygula
  if (user_id) {
    query = query.eq('user_id', user_id);
  }
  
  if (entity_type) {
    query = query.eq('entity_type', entity_type);
  }
  
  if (entity_id) {
    query = query.eq('entity_id', entity_id);
  }
  
  if (action) {
    query = query.eq('action', action);
  }
  
  if (severity) {
    query = query.eq('severity', severity);
  }
  
  if (search) {
    // Açıklama veya user_email içinde arama
    query = query.or(`description.ilike.%${search}%,user_email.ilike.%${search}%`);
  }
  
  if (date_from) {
    query = query.gte('created_at', date_from);
  }
  
  if (date_to) {
    query = query.lte('created_at', date_to);
  }

  // Sayfalama
  query = query.range(offset, offset + page_size - 1);

  const { data, count, error } = await query;

  if (error) {
    console.error('[AuditLog] Query error:', error.message);
    throw new Error('Failed to load audit logs');
  }

  return {
    logs: (data || []) as AuditLog[],
    total: count || 0,
    page,
    page_size,
    total_pages: Math.ceil((count || 0) / page_size),
  };
}

/**
 * Tek bir audit log'u ID ile getirir
 * 
 * @param logId - Log ID'si
 * @returns Log verisi veya null
 */
export async function getAuditLogById(logId: string): Promise<AuditLog | null> {
  const client = getAuditClient();
  
  const { data, error } = await client
    .from('audit_logs')
    .select('*')
    .eq('id', logId)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      return null; // Not found
    }
    console.error('[AuditLog] GetById error:', error.message);
    throw new Error('Audit log yüklenirken hata oluştu');
  }

  return data as AuditLog;
}

/**
 * Belirli bir entity'nin tüm audit loglarını getirir
 * 
 * Örnek: Bir ticket'ın tüm değişiklik geçmişi
 * 
 * @param entityType - Entity tipi
 * @param entityId - Entity ID'si
 * @param limit - Maksimum kayıt sayısı
 * @returns Log listesi
 */
export async function getEntityAuditLogs(
  entityType: AuditEntityType,
  entityId: string,
  limit: number = 100
): Promise<AuditLog[]> {
  const client = getAuditClient();
  
  const { data, error } = await client
    .from('audit_logs')
    .select('*')
    .eq('entity_type', entityType)
    .eq('entity_id', entityId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    console.error('[AuditLog] GetEntityLogs error:', error.message);
    throw new Error('Entity audit logları yüklenirken hata oluştu');
  }

  return (data || []) as AuditLog[];
}

/**
 * Belirli bir kullanıcının audit loglarını getirir
 * 
 * @param userId - Kullanıcı ID'si
 * @param limit - Maksimum kayıt sayısı
 * @returns Log listesi
 */
export async function getUserAuditLogs(
  userId: string,
  limit: number = 100
): Promise<AuditLog[]> {
  const client = getAuditClient();
  
  const { data, error } = await client
    .from('audit_logs')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    console.error('[AuditLog] GetUserLogs error:', error.message);
    throw new Error('Kullanıcı audit logları yüklenirken hata oluştu');
  }

  return (data || []) as AuditLog[];
}

// ============================================================================
// İSTATİSTİK İŞLEMLERİ
// ============================================================================

/**
 * Audit log istatistiklerini hesaplar
 * 
 * Dashboard için özet bilgiler sağlar.
 * 
 * @returns İstatistik verileri
 */
export async function getAuditStats(): Promise<AuditStats> {
  const client = getAuditClient();
  
  // Bugünün başlangıcı
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  // Bu haftanın başlangıcı (Pazartesi)
  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - today.getDay() + 1);
  
  try {
    // Toplam log sayısı
    const { count: totalLogs } = await client
      .from('audit_logs')
      .select('*', { count: 'exact', head: true });

    // Bugünkü loglar
    const { count: logsToday } = await client
      .from('audit_logs')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', today.toISOString());

    // Bu haftaki loglar
    const { count: logsThisWeek } = await client
      .from('audit_logs')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', weekStart.toISOString());

    // Severity'e göre dağılım
    const severities: AuditSeverity[] = ['info', 'warning', 'error', 'critical'];
    const logsBySeverity: Record<AuditSeverity, number> = {
      info: 0,
      warning: 0,
      error: 0,
      critical: 0,
    };
    
    for (const severity of severities) {
      const { count } = await client
        .from('audit_logs')
        .select('*', { count: 'exact', head: true })
        .eq('severity', severity);
      logsBySeverity[severity] = count || 0;
    }

    // Entity type'a göre dağılım
    const entityTypes: AuditEntityType[] = ['user', 'ticket', 'ai_chat', 'evaluation', 'settings', 'auth', 'system'];
    const logsByEntityType: Record<AuditEntityType, number> = {
      user: 0,
      ticket: 0,
      ai_chat: 0,
      evaluation: 0,
      settings: 0,
      auth: 0,
      system: 0,
    };
    
    for (const entityType of entityTypes) {
      const { count } = await client
        .from('audit_logs')
        .select('*', { count: 'exact', head: true })
        .eq('entity_type', entityType);
      logsByEntityType[entityType] = count || 0;
    }

    // En aktif kullanıcılar (son 7 gün)
    const { data: topUsersData } = await client
      .from('audit_logs')
      .select('user_email')
      .gte('created_at', weekStart.toISOString())
      .not('user_email', 'is', null);

    // Manuel gruplama (Supabase'de group by aggregate yok)
    const userCounts = ((topUsersData || []) as Array<{ user_email: string | null }>).reduce(
      (acc: Record<string, number>, log) => {
        const email = log.user_email;
        if (email) {
          acc[email] = (acc[email] || 0) + 1;
        }
        return acc;
      }, 
      {} as Record<string, number>
    );

    const topUsers = Object.entries(userCounts)
      .map(([user_email, count]) => ({ user_email, count: count as number }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // Son hatalar
    const { data: recentErrors } = await client
      .from('audit_logs')
      .select('*')
      .in('severity', ['error', 'critical'])
      .order('created_at', { ascending: false })
      .limit(10);

    return {
      total_logs: totalLogs || 0,
      logs_today: logsToday || 0,
      logs_this_week: logsThisWeek || 0,
      logs_by_severity: logsBySeverity,
      logs_by_entity_type: logsByEntityType,
      top_users: topUsers,
      recent_errors: (recentErrors || []) as AuditLog[],
    };
  } catch (error) {
    console.error('[AuditLog] GetStats error:', error);
    throw new Error('Audit istatistikleri hesaplanırken hata oluştu');
  }
}

// ============================================================================
// TEMİZLİK İŞLEMLERİ (OPSIYONEL)
// ============================================================================

/**
 * Eski audit loglarını arşivler veya siler
 * 
 * GDPR compliance için belirli süreden eski loglar temizlenebilir.
 * DIKKAT: Bu fonksiyon sadece scheduled job olarak çalıştırılmalı.
 * 
 * @param olderThanDays - Kaç günden eski loglar temizlensin
 * @returns Silinen log sayısı
 */
export async function cleanupOldAuditLogs(olderThanDays: number = 365): Promise<number> {
  const client = getAuditClient();
  
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);
  
  // Önce sayısını al
  const { count } = await client
    .from('audit_logs')
    .select('*', { count: 'exact', head: true })
    .lt('created_at', cutoffDate.toISOString());

  // Silme işlemi (opsiyonel - arşivleme tercih edilebilir)
  // const { error } = await client
  //   .from('audit_logs')
  //   .delete()
  //   .lt('created_at', cutoffDate.toISOString());

  console.log(`[AuditLog] ${count} logs older than ${olderThanDays} days found for cleanup`);
  
  return count || 0;
}
