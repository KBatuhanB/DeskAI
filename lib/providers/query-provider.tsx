/**
 * React Query Provider
 * 
 * TanStack Query (React Query) için global provider.
 * Client-side data fetching, caching, ve state management sağlar.
 * 
 * Özellikler:
 * - Otomatik caching (5 dakika stale time)
 * - Background refetching (window focus'ta)
 * - Retry logic (3 deneme)
 * - DevTools (sadece development'ta)
 * 
 * @module lib/providers/query-provider
 */

'use client';

import { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';

/**
 * Query client varsayılan konfigürasyonu
 * 
 * staleTime: 5 dakika - Bu süre boyunca cache'deki veri "taze" kabul edilir
 * gcTime: 30 dakika - Kullanılmayan cache bu süre sonra temizlenir
 * retry: 3 - Başarısız request'ler 3 kez tekrar denenir
 * refetchOnWindowFocus: true - Pencere focus'a geldiğinde veri yenilenir
 */
const queryClientConfig = {
  defaultOptions: {
    queries: {
      // Cache stratejisi: 5 dakika boyunca veri "taze" kabul edilir
      staleTime: 5 * 60 * 1000,
      
      // Garbage collection: 30 dakika sonra kullanılmayan cache temizlenir
      gcTime: 30 * 60 * 1000,
      
      // Hata durumunda 3 kez tekrar dene (exponential backoff ile)
      retry: 3,
      retryDelay: (attemptIndex: number) => Math.min(1000 * 2 ** attemptIndex, 30000),
      
      // Kullanıcı pencereye döndüğünde otomatik yenile
      refetchOnWindowFocus: true,
      
      // Mount'ta otomatik refetch etme (SSR uyumlu)
      refetchOnMount: false,
      
      // Ağ bağlantısı geri geldiğinde yenile
      refetchOnReconnect: true,
    },
    mutations: {
      // Mutation hatalarında da 1 kez tekrar dene
      retry: 1,
    },
  },
};

/**
 * QueryProvider Props
 */
interface QueryProviderProps {
  children: React.ReactNode;
}

/**
 * React Query Provider Component
 * 
 * Uygulamanın tamamını saran provider. Client component olarak çalışır
 * çünkü React Query client-side state management gerektirir.
 * 
 * @example
 * ```tsx
 * // app/layout.tsx içinde kullanım
 * <QueryProvider>
 *   <App />
 * </QueryProvider>
 * ```
 */
export function QueryProvider({ children }: QueryProviderProps) {
  // QueryClient'ı useState ile oluştur - SSR uyumlu
  // Her render'da yeni client oluşmasını önler
  const [queryClient] = useState(() => new QueryClient(queryClientConfig));

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      {/* DevTools sadece development modunda görünür */}
      {process.env.NODE_ENV === 'development' && (
        <ReactQueryDevtools 
          initialIsOpen={false} 
          buttonPosition="bottom-left"
        />
      )}
    </QueryClientProvider>
  );
}

/**
 * Query key factory
 * 
 * Tutarlı ve type-safe query key'ler oluşturmak için kullanılır.
 * Tüm query key'ler bu factory üzerinden üretilmeli.
 * 
 * @example
 * ```typescript
 * // Ticket listesi için key
 * queryKeys.tickets.list({ status: 'open' })
 * // => ['tickets', 'list', { status: 'open' }]
 * 
 * // Tek ticket için key
 * queryKeys.tickets.detail('ticket-123')
 * // => ['tickets', 'detail', 'ticket-123']
 * ```
 */
export const queryKeys = {
  // Ticket query keys
  tickets: {
    all: ['tickets'] as const,
    lists: () => [...queryKeys.tickets.all, 'list'] as const,
    list: (filters: Record<string, unknown>) => [...queryKeys.tickets.lists(), filters] as const,
    details: () => [...queryKeys.tickets.all, 'detail'] as const,
    detail: (id: string) => [...queryKeys.tickets.details(), id] as const,
  },
  
  // User query keys
  users: {
    all: ['users'] as const,
    lists: () => [...queryKeys.users.all, 'list'] as const,
    list: (filters?: Record<string, unknown>) => [...queryKeys.users.lists(), filters] as const,
    details: () => [...queryKeys.users.all, 'detail'] as const,
    detail: (id: string) => [...queryKeys.users.details(), id] as const,
    stats: (id: string) => [...queryKeys.users.detail(id), 'stats'] as const,
  },
  
  // Dashboard query keys
  dashboard: {
    all: ['dashboard'] as const,
    stats: () => [...queryKeys.dashboard.all, 'stats'] as const,
    trends: (period: string) => [...queryKeys.dashboard.all, 'trends', period] as const,
    analytics: (dateRange?: { from: string; to: string }) => 
      [...queryKeys.dashboard.all, 'analytics', dateRange] as const,
  },
  
  // Evaluation query keys
  evaluation: {
    all: ['evaluation'] as const,
    runs: () => [...queryKeys.evaluation.all, 'runs'] as const,
    run: (id: string) => [...queryKeys.evaluation.runs(), id] as const,
    results: (runId: string) => [...queryKeys.evaluation.run(runId), 'results'] as const,
    stats: () => [...queryKeys.evaluation.all, 'stats'] as const,
  },
  
  // AI/Chat query keys
  ai: {
    all: ['ai'] as const,
    suggestions: (ticketId: string) => [...queryKeys.ai.all, 'suggestions', ticketId] as const,
    history: (conversationId: string) => [...queryKeys.ai.all, 'history', conversationId] as const,
  },
  
  // Audit log query keys
  auditLogs: {
    all: ['audit-logs'] as const,
    lists: () => [...queryKeys.auditLogs.all, 'list'] as const,
    list: (filters?: Record<string, unknown>) => [...queryKeys.auditLogs.lists(), filters] as const,
    stats: () => [...queryKeys.auditLogs.all, 'stats'] as const,
  },
} as const;

// Type exports
export type QueryKeys = typeof queryKeys;
