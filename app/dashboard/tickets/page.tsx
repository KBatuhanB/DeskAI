/**
 * Tickets List Page
 * 
 * Main page for viewing and managing all tickets.
 * Features filtering, sorting, and quick actions.
 * 
 * @page /dashboard/tickets
 */

"use client"

import * as React from "react"
import { RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { TicketTable } from "@/components/tickets/TicketTable"
import { TicketFilters, type TicketFilters as TicketFiltersState } from "@/components/tickets/TicketFilters"
import { useTickets } from "@/hooks/useTickets"
import { updateTicketAction, deleteTicketAction } from "@/actions/ticket-actions"
import { TicketStatus } from "@/types/ticket"

export default function TicketsPage() {
  // Use polling-based auto-refresh (more reliable than Realtime)
  // Polls every 3 seconds to detect new tickets
  const { tickets, loading, error, refetch } = useTickets({ 
    autoRefresh: true,         // Polling every 3 seconds
    enableAutoAnalyze: true,   // Auto-analyze null sentiment/priority
  })
  
  // Filter state
  const [filters, setFilters] = React.useState<TicketFiltersState>({
    search: "",
    status: "all",
    sentiment: "all",
    priority: "all",
  })

  // Filter tickets based on current filters
  const filteredTickets = React.useMemo(() => {
    return tickets.filter((ticket) => {
      // Normalize ticket values (DB has "Open" but filters expect "open")
      const normalizedStatus = ticket.status?.toLowerCase() || "open"
      const normalizedSentiment = ticket.ai_sentiment?.toLowerCase()?.trim() || "neutral"
      const normalizedPriority = ticket.ai_priority?.toLowerCase()?.trim() || "normal"
      
      // Search filter
      if (filters.search) {
        const searchLower = filters.search.toLowerCase()
        const matchesSearch = 
          ticket.customer_name.toLowerCase().includes(searchLower) ||
          ticket.customer_email?.toLowerCase().includes(searchLower) ||
          ticket.message_text.toLowerCase().includes(searchLower)
        if (!matchesSearch) return false
      }

      // Status filter
      if (filters.status !== "all" && normalizedStatus !== filters.status) {
        return false
      }

      // Sentiment filter
      if (filters.sentiment !== "all" && normalizedSentiment !== filters.sentiment) {
        return false
      }

      // Priority filter
      if (filters.priority !== "all" && normalizedPriority !== filters.priority) {
        return false
      }

      return true
    })
  }, [tickets, filters])

  // Handle status change
  const handleStatusChange = async (ticketId: string, status: TicketStatus) => {
    try {
      await updateTicketAction(ticketId, { status })
      refetch()
    } catch (err) {
      console.error("Failed to update ticket status:", err)
    }
  }

  // Handle delete
  const handleDelete = async (ticketId: string) => {
    if (!confirm("Are you sure you want to delete this ticket?")) return
    
    try {
      await deleteTicketAction(ticketId)
      refetch()
    } catch (err) {
      console.error("Failed to delete ticket:", err)
    }
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text">
            Tickets
          </h1>
          <p className="text-muted-foreground mt-1">
            Manage and respond to customer support tickets
          </p>
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={refetch} 
            disabled={loading}
            className="bg-background/50 backdrop-blur-sm hover:bg-background/80 transition-all"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-xl text-destructive backdrop-blur-sm animate-in fade-in slide-in-from-top-2 duration-300">
          <p className="font-medium">Failed to load tickets</p>
          <p className="text-sm mt-1 opacity-80">{error}</p>
        </div>
      )}

      {/* Filters */}
      <TicketFilters
        filters={filters}
        onFiltersChange={setFilters}
        totalCount={tickets.length}
        filteredCount={filteredTickets.length}
      />

      {/* Tickets Table */}
      <TicketTable
        tickets={filteredTickets}
        isLoading={loading}
        onStatusChange={handleStatusChange}
        onDelete={handleDelete}
      />
    </div>
  )
}
