/**
 * Dashboard Query Hooks
 * 
 * Dashboard istatistikleri ve analytics verilerini yönetmek için
 * React Query hook'ları.
 * 
 * @module lib/hooks/use-dashboard-query
 */

import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/providers/query-provider';
import { fetchDetailedAnalyticsAction } from '@/actions/ticket-actions';

// ============================================================================
// TİPLER
// ============================================================================

/**
 * Dashboard stats tipi
 */
interface DashboardStats {
  totalTickets: number;
  openTickets: number;
  closedTickets: number;
  averageResponseTime: number;
  customerSatisfaction: number;
  ticketsByPriority: Record<string, number>;
  ticketsBySentiment: Record<string, number>;
}

/**
 * Trend data tipi
 */
interface TrendData {
  date: string;
  tickets: number;
  resolved: number;
  avgResponseTime: number;
}

// ============================================================================
// STATS HOOK
// ============================================================================

/**
 * Dashboard istatistiklerini getir
 * 
 * Ana dashboard sayfasında kullanılır.
 * Her 5 dakikada bir otomatik yenilenir.
 * 
 * @returns Dashboard stats ve query state
 * 
 * @example
 * ```tsx
 * function DashboardPage() {
 *   const { stats, isLoading } = useDashboardStats();
 *   
 *   if (isLoading) return <DashboardSkeleton />;
 *   
 *   return (
 *     <div>
 *       <StatCard title="Toplam Ticket" value={stats.totalTickets} />
 *       <StatCard title="Açık Ticket" value={stats.openTickets} />
 *     </div>
 *   );
 * }
 * ```
 */
export function useDashboardStats() {
  const query = useQuery({
    queryKey: queryKeys.dashboard.stats(),
    queryFn: async (): Promise<DashboardStats> => {
      const result = await fetchDetailedAnalyticsAction();
      
      if (!result.success || !result.data) {
        throw new Error(result.error || 'İstatistikler yüklenemedi');
      }
      
      const analytics = result.data;
      
      // DetailedAnalytics'i DashboardStats formatına dönüştür
      return {
        totalTickets: analytics.total_customers || 0,
        openTickets: 0, // TODO: Implement from real data
        closedTickets: 0, // TODO: Implement from real data
        averageResponseTime: 0, // TODO: Calculate from hourly_distribution
        customerSatisfaction: analytics.ai_accuracy_rate || 0,
        ticketsByPriority: {}, // TODO: Implement from real data
        ticketsBySentiment: {}, // TODO: Implement from real data
      };
    },
    // Dashboard stats 5 dakika boyunca taze kabul edilir
    staleTime: 5 * 60 * 1000,
    // Background'da her 30 saniyede bir kontrol et
    refetchInterval: 30 * 1000,
  });

  return {
    stats: query.data,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error,
    refetch: query.refetch,
  };
}

// ============================================================================
// TRENDS HOOK
// ============================================================================

/**
 * Dashboard trend verilerini getir
 * 
 * Grafikler için kullanılır.
 * 
 * @param period - Zaman periyodu ('7d' | '30d' | '90d')
 * @returns Trend data ve query state
 * 
 * @example
 * ```tsx
 * function TrendChart() {
 *   const { trends, isLoading } = useDashboardTrends('30d');
 *   
 *   if (isLoading) return <ChartSkeleton />;
 *   
 *   return <LineChart data={trends} />;
 * }
 * ```
 */
export function useDashboardTrends(period: '7d' | '30d' | '90d' = '30d') {
  const query = useQuery({
    queryKey: queryKeys.dashboard.trends(period),
    queryFn: async (): Promise<TrendData[]> => {
      // TODO: Implement dedicated trends action
      // Şimdilik boş array döndür
      return [];
    },
    // Trend data daha uzun süre cache'lenebilir
    staleTime: 10 * 60 * 1000,
  });

  return {
    trends: query.data || [],
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
  };
}

// ============================================================================
// ANALYTICS HOOK
// ============================================================================

/**
 * Detaylı analytics verilerini getir
 * 
 * Analytics sayfasında kullanılır.
 * Date range filtreleme destekler.
 * 
 * @param dateRange - Tarih aralığı
 * @returns Analytics data ve query state
 */
export function useDashboardAnalytics(dateRange?: { from: string; to: string }) {
  const query = useQuery({
    queryKey: queryKeys.dashboard.analytics(dateRange),
    queryFn: async () => {
      // Analytics action'ı burada çağrılacak
      // const result = await getAnalyticsAction(dateRange);
      // return result.data;
      
      // Placeholder - gerçek implementasyon için action gerekli
      return {
        ticketVolume: [],
        responseTimeDistribution: [],
        sentimentBreakdown: [],
        agentPerformance: [],
      };
    },
    staleTime: 5 * 60 * 1000,
    // Date range değiştiğinde yeni query
    enabled: true,
  });

  return {
    analytics: query.data,
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
  };
}
