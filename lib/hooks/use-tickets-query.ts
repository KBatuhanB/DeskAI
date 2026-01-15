/**
 * Tickets Query Hooks
 * 
 * Ticket verilerini yönetmek için React Query hook'ları.
 * Server actions ile entegre çalışır ve otomatik caching sağlar.
 * 
 * Özellikler:
 * - Otomatik caching ve invalidation
 * - Optimistic updates
 * - Loading ve error states
 * - Type-safe API
 * 
 * @module lib/hooks/use-tickets-query
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/providers/query-provider';
import { 
  fetchTicketsAction, 
  fetchTicketByIdAction,
  updateTicketAction,
  createTicketAction,
} from '@/actions/ticket-actions';
import type { Ticket, TicketStatus, PriorityLevel, SentimentType, CreateTicketDto } from '@/types/ticket';

// ============================================================================
// TİPLER
// ============================================================================

/**
 * Ticket filtre parametreleri
 */
export interface TicketFilters {
  status?: TicketStatus | 'all';
  priority?: PriorityLevel | 'all';
  sentiment?: SentimentType | 'all';
  searchQuery?: string;
  page?: number;
  pageSize?: number;
  dateFrom?: string;
  dateTo?: string;
}

/**
 * Ticket listesi response tipi
 */
interface TicketsResponse {
  tickets: Ticket[];
  total: number;
  page: number;
  pageSize: number;
}

// ============================================================================
// LIST HOOK
// ============================================================================

/**
 * Ticket listesini getir
 * 
 * Filtreleme, pagination ve caching destekler.
 * 
 * @param filters - Filtre parametreleri
 * @returns Query sonucu (tickets, isLoading, error, refetch)
 * 
 * @example
 * ```tsx
 * function TicketList() {
 *   const { tickets, isLoading, error } = useTicketsQuery({ status: 'open' });
 *   
 *   if (isLoading) return <Spinner />;
 *   if (error) return <Error message={error.message} />;
 *   
 *   return <div>{tickets.map(t => <TicketCard key={t.id} ticket={t} />)}</div>;
 * }
 * ```
 */
export function useTicketsQuery(filters: TicketFilters = {}) {
  const query = useQuery({
    // Unique key - filtreler değiştiğinde yeni query
    queryKey: queryKeys.tickets.list(filters as Record<string, unknown>),
    
    // Data fetching fonksiyonu
    queryFn: async (): Promise<TicketsResponse> => {
      const result = await fetchTicketsAction(
        filters.status !== 'all' ? filters.status : undefined,
        filters.pageSize || 20
      );

      if (!result.success) {
        throw new Error(result.error || 'Ticketlar yüklenemedi');
      }

      // fetchTicketsAction Ticket[] döndürür, TicketsResponse formatına çevir
      const tickets = result.data || [];
      return {
        tickets,
        total: tickets.length,
        page: filters.page || 1,
        pageSize: filters.pageSize || 20,
      };
    },
    
    // 3 dakika boyunca "taze" kabul et
    staleTime: 3 * 60 * 1000,
    
    // Placeholder data - loading sırasında boş array göster
    placeholderData: (previousData) => previousData,
  });

  return {
    tickets: query.data?.tickets || [],
    total: query.data?.total || 0,
    page: query.data?.page || 1,
    pageSize: query.data?.pageSize || 20,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error,
    refetch: query.refetch,
  };
}

// ============================================================================
// DETAIL HOOK
// ============================================================================

/**
 * Tek bir ticket'ın detaylarını getir
 * 
 * @param ticketId - Ticket ID'si
 * @returns Query sonucu
 * 
 * @example
 * ```tsx
 * function TicketDetail({ id }: { id: string }) {
 *   const { ticket, isLoading } = useTicketQuery(id);
 *   
 *   if (isLoading) return <Spinner />;
 *   return <TicketDetailView ticket={ticket} />;
 * }
 * ```
 */
export function useTicketQuery(ticketId: string) {
  const query = useQuery({
    queryKey: queryKeys.tickets.detail(ticketId),
    queryFn: async () => {
      const result = await fetchTicketByIdAction(ticketId);
      
      if (!result.success) {
        throw new Error(result.error || 'Ticket bulunamadı');
      }
      
      return result.data as Ticket;
    },
    // ID olmadan query çalıştırma
    enabled: !!ticketId,
    // Detay sayfası için daha uzun cache
    staleTime: 5 * 60 * 1000,
  });

  return {
    ticket: query.data,
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
  };
}

// ============================================================================
// MUTATION HOOKS
// ============================================================================

/**
 * Ticket güncelleme mutation'ı
 * 
 * Optimistic update ile anında UI güncelleme sağlar.
 * Hata durumunda otomatik rollback yapar.
 * 
 * @returns Mutation fonksiyonları
 * 
 * @example
 * ```tsx
 * function TicketActions({ ticket }: { ticket: Ticket }) {
 *   const { updateTicket, isUpdating } = useUpdateTicketMutation();
 *   
 *   const handleStatusChange = async (status: TicketStatus) => {
 *     await updateTicket({ id: ticket.id, status });
 *   };
 *   
 *   return <Button onClick={() => handleStatusChange('closed')} disabled={isUpdating}>
 *     Kapat
 *   </Button>;
 * }
 * ```
 */
export function useUpdateTicketMutation() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async (data: { id: string } & Partial<Ticket>) => {
      const { id, ...updates } = data;
      // null değerleri undefined'a çevir (Dto uyumluluğu için)
      const sanitizedUpdates = Object.entries(updates).reduce((acc, [key, value]) => {
        acc[key as keyof typeof acc] = value === null ? undefined : value;
        return acc;
      }, {} as any);
      const result = await updateTicketAction(id, sanitizedUpdates);
      
      if (!result.success) {
        throw new Error(result.error || 'Güncelleme başarısız');
      }
      
      return result.data as Ticket;
    },
    
    // Optimistic update - sunucu yanıtını beklemeden UI'ı güncelle
    onMutate: async (newData) => {
      // Devam eden fetch'leri iptal et
      await queryClient.cancelQueries({ queryKey: queryKeys.tickets.all });

      // Önceki veriyi kaydet (rollback için)
      const previousTicket = queryClient.getQueryData<Ticket>(
        queryKeys.tickets.detail(newData.id)
      );

      // Cache'i optimistic olarak güncelle
      if (previousTicket) {
        queryClient.setQueryData(
          queryKeys.tickets.detail(newData.id),
          { ...previousTicket, ...newData }
        );
      }

      return { previousTicket };
    },
    
    // Hata durumunda rollback
    onError: (err, newData, context) => {
      if (context?.previousTicket) {
        queryClient.setQueryData(
          queryKeys.tickets.detail(newData.id),
          context.previousTicket
        );
      }
      console.error('[useUpdateTicketMutation] Error:', err);
    },
    
    // Başarılı olursa liste cache'ini invalidate et
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.tickets.lists() });
    },
  });

  return {
    updateTicket: mutation.mutateAsync,
    isUpdating: mutation.isPending,
    error: mutation.error,
  };
}

/**
 * Ticket oluşturma mutation'ı
 * 
 * @returns Mutation fonksiyonları
 */
export function useCreateTicketMutation() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async (data: CreateTicketDto) => {
      const result = await createTicketAction(data);
      
      if (!result.success) {
        throw new Error(result.error || 'Ticket oluşturulamadı');
      }
      
      return result.data as Ticket;
    },
    
    // Başarılı olursa liste cache'ini invalidate et
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.tickets.lists() });
    },
  });

  return {
    createTicket: mutation.mutateAsync,
    isCreating: mutation.isPending,
    error: mutation.error,
  };
}

// ============================================================================
// PREFETCH UTILITIES
// ============================================================================

/**
 * Ticket detayını önceden yükle (hover'da kullanmak için)
 * 
 * @param queryClient - Query client instance
 * @param ticketId - Ticket ID
 */
export function prefetchTicket(queryClient: ReturnType<typeof useQueryClient>, ticketId: string) {
  return queryClient.prefetchQuery({
    queryKey: queryKeys.tickets.detail(ticketId),
    queryFn: async () => {
      const result = await fetchTicketByIdAction(ticketId);
      if (!result.success) throw new Error(result.error);
      return result.data;
    },
    staleTime: 5 * 60 * 1000,
  });
}
