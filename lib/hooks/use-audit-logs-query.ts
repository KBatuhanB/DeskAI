/**
 * Audit Logs Query Hook
 * 
 * Audit log verilerini React Query ile yönetir.
 * 
 * @module lib/hooks/use-audit-logs-query
 */

import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/providers/query-provider';
import { fetchAuditLogsAction } from '@/actions/audit-actions';
import type { AuditLog, AuditAction } from '@/types/audit';

/**
 * Audit log filtre parametreleri
 */
export interface AuditLogFilters {
  action?: AuditAction;
  userId?: string;
  entityType?: string;
  dateFrom?: string;
  dateTo?: string;
  searchQuery?: string;
  page?: number;
  pageSize?: number;
}

/**
 * Audit logs response tipi
 */
interface AuditLogsResponse {
  logs: AuditLog[];
  total: number;
  page: number;
  pageSize: number;
}

/**
 * Audit log listesini getir
 * 
 * Admin-only hook. Filtreleme ve pagination destekler.
 * 
 * @param filters - Filtre parametreleri
 * @returns Query sonucu
 * 
 * @example
 * ```tsx
 * function AuditLogsPage() {
 *   const { logs, isLoading, total } = useAuditLogsQuery({
 *     action: 'USER_LOGIN',
 *     dateFrom: '2026-01-01',
 *     page: 1,
 *   });
 *   
 *   if (isLoading) return <Spinner />;
 *   
 *   return (
 *     <div>
 *       {logs.map(log => (
 *         <AuditLogItem key={log.id} log={log} />
 *       ))}
 *     </div>
 *   );
 * }
 * ```
 */
export function useAuditLogsQuery(filters: AuditLogFilters = {}) {
  const query = useQuery({
    queryKey: ['audit-logs', 'list', filters] as const,
    queryFn: async (): Promise<AuditLogsResponse> => {
      const result = await fetchAuditLogsAction(filters);

      if (!result.success || !result.data) {
        throw new Error(result.error || 'Failed to load audit logs');
      }

      const response = result.data;
      return {
        logs: response.logs || [],
        total: response.total || 0,
        page: response.page || filters.page || 1,
        pageSize: response.page_size || filters.pageSize || 50,
      };
    },
    // Audit logs 2 dakika boyunca fresh kabul edilir
    staleTime: 2 * 60 * 1000,
    // Background'da her 60 saniyede bir yenile (real-time monitoring için)
    refetchInterval: 60 * 1000,
  });

  return {
    logs: query.data?.logs || [],
    total: query.data?.total || 0,
    page: query.data?.page || 1,
    pageSize: query.data?.pageSize || 50,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error,
    refetch: query.refetch,
  };
}

/**
 * Audit log istatistiklerini getir
 * 
 * Dashboard için kullanılır.
 * 
 * @returns Audit log stats
 */
export function useAuditLogStatsQuery() {
  const query = useQuery({
    queryKey: ['audit-logs', 'stats'] as const,
    queryFn: async () => {
      // TODO: Implement dedicated stats action
      // Şimdilik son 24 saatin verilerini al
      const result = await fetchAuditLogsAction({
        date_from: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
        page_size: 1000,
      });

      if (!result.success || !result.data) {
        throw new Error(result.error || 'İstatistikler yüklenemedi');
      }

      const logs = result.data.logs || [];

      // İstatistikleri hesapla
      const stats = {
        totalToday: logs.length,
        successfulLogins: logs.filter((l: AuditLog) => l.action === 'LOGIN_SUCCESS').length,
        failedLogins: logs.filter((l: AuditLog) => l.action === 'LOGIN_FAILED').length,
        criticalActions: logs.filter((l: AuditLog) => 
          ['USER_DELETED', 'USER_ROLE_CHANGED', 'USER_PASSWORD_CHANGED'].includes(l.action)
        ).length,
        byAction: logs.reduce((acc: Record<string, number>, log: AuditLog) => {
          acc[log.action] = (acc[log.action] || 0) + 1;
          return acc;
        }, {} as Record<string, number>),
      };

      return stats;
    },
    // Stats 5 dakika cache
    staleTime: 5 * 60 * 1000,
  });

  return {
    stats: query.data,
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
  };
}
