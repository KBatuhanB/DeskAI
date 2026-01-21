/**
 * Ticket Filters Component
 * 
 * Modern filter controls for the ticket list.
 * Allows filtering by status, priority, and sentiment.
 * 
 * @component
 * Features:
 * - Glass morphism styling
 * - Animated filter badges
 * - Enhanced hover states
 */

"use client"

import * as React from "react"
import { Search, Filter, X, SlidersHorizontal } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { TicketStatus, SentimentType, PriorityLevel } from "@/types/ticket"
import { STATUS_CONFIG, SENTIMENT_CONFIG, PRIORITY_CONFIG } from "@/config/constants"

export interface TicketFilters {
  search: string
  status: TicketStatus | "all"
  sentiment: SentimentType | "all"
  priority: PriorityLevel | "all"
}

interface TicketFiltersProps {
  filters: TicketFilters
  onFiltersChange: (filters: TicketFilters) => void
  totalCount?: number
  filteredCount?: number
}

export function TicketFilters({
  filters,
  onFiltersChange,
  totalCount,
  filteredCount,
}: TicketFiltersProps) {
  // Count active filters
  const activeFilters = [
    filters.status !== "all",
    filters.sentiment !== "all",
    filters.priority !== "all",
    filters.search.length > 0,
  ].filter(Boolean).length

  // Clear all filters
  const clearFilters = () => {
    onFiltersChange({
      search: "",
      status: "all",
      sentiment: "all",
      priority: "all",
    })
  }

  return (
    <div className="space-y-4">
      {/* Search and Filter Row */}
      <div className="flex flex-col sm:flex-row gap-4">
        {/* Search Input with enhanced styling */}
        <div className="relative flex-1 group">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground transition-colors group-focus-within:text-primary" />
          <Input
            placeholder="Search tickets by customer, email, or content..."
            value={filters.search}
            onChange={(e) => onFiltersChange({ ...filters, search: e.target.value })}
            className="pl-9 pr-9 bg-background/50 border-border/50 focus:border-primary/50 focus:bg-background transition-all"
          />
          {filters.search && (
            <button
              onClick={() => onFiltersChange({ ...filters, search: "" })}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors p-0.5 rounded-full hover:bg-muted"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Filter Dropdowns with enhanced styling */}
        <div className="flex gap-2 flex-wrap">
          {/* Status Filter */}
          <Select
            value={filters.status}
            onValueChange={(value) => onFiltersChange({ ...filters, status: value as TicketStatus | "all" })}
          >
            <SelectTrigger className="w-[140px] bg-background/50 border-border/50 hover:border-primary/30 transition-all">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent className="bg-background/95 backdrop-blur-xl border-border/50">
              <SelectItem value="all">All Status</SelectItem>
              {(Object.keys(STATUS_CONFIG) as TicketStatus[]).map((status) => (
                <SelectItem key={status} value={status}>
                  {STATUS_CONFIG[status].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Sentiment Filter */}
          <Select
            value={filters.sentiment}
            onValueChange={(value) => onFiltersChange({ ...filters, sentiment: value as SentimentType | "all" })}
          >
            <SelectTrigger className="w-[160px] bg-background/50 border-border/50 hover:border-primary/30 transition-all">
              <SelectValue placeholder="Sentiment" />
            </SelectTrigger>
            <SelectContent className="bg-background/95 backdrop-blur-xl border-border/50">
              <SelectItem value="all">All Sentiments</SelectItem>
              {(Object.keys(SENTIMENT_CONFIG) as SentimentType[]).map((sentiment) => (
                <SelectItem key={sentiment} value={sentiment}>
                  <span className="flex items-center gap-2">
                    <span>{SENTIMENT_CONFIG[sentiment].emoji}</span>
                    <span>{SENTIMENT_CONFIG[sentiment].label}</span>
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Priority Filter */}
          <Select
            value={filters.priority}
            onValueChange={(value) => onFiltersChange({ ...filters, priority: value as PriorityLevel | "all" })}
          >
            <SelectTrigger className="w-[130px] bg-background/50 border-border/50 hover:border-primary/30 transition-all">
              <SelectValue placeholder="Priority" />
            </SelectTrigger>
            <SelectContent className="bg-background/95 backdrop-blur-xl border-border/50">
              <SelectItem value="all">All Priority</SelectItem>
              {(Object.keys(PRIORITY_CONFIG) as PriorityLevel[]).map((priority) => (
                <SelectItem key={priority} value={priority}>
                  {PRIORITY_CONFIG[priority].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Active Filters & Results Count */}
      {(activeFilters > 0 || totalCount !== undefined) && (
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            {activeFilters > 0 && (
              <>
                <Badge variant="secondary" className="bg-primary/10 text-primary border border-primary/20 gap-1.5">
                  <SlidersHorizontal className="w-3 h-3" />
                  {activeFilters} filter{activeFilters > 1 ? "s" : ""} active
                </Badge>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={clearFilters}
                  className="text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all group"
                >
                  <X className="w-3 h-3 mr-1 transition-transform group-hover:rotate-90" />
                  Clear all
                </Button>
              </>
            )}
          </div>
          {totalCount !== undefined && (
            <p className="text-sm text-muted-foreground">
              Showing <span className="font-semibold text-foreground">{filteredCount ?? totalCount}</span> of <span className="font-semibold text-foreground">{totalCount}</span> tickets
            </p>
          )}
        </div>
      )}
    </div>
  )
}
