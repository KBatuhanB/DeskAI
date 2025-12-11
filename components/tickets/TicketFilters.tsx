/**
 * Ticket Filters Component
 * 
 * Filter controls for the ticket list.
 * Allows filtering by status, priority, and sentiment.
 * 
 * @component
 */

"use client"

import * as React from "react"
import { Search, Filter, X } from "lucide-react"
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
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search tickets..."
            value={filters.search}
            onChange={(e) => onFiltersChange({ ...filters, search: e.target.value })}
            className="pl-9"
          />
        </div>

        {/* Filter Dropdowns */}
        <div className="flex gap-2">
          {/* Status Filter */}
          <Select
            value={filters.status}
            onValueChange={(value) => onFiltersChange({ ...filters, status: value as TicketStatus | "all" })}
          >
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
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
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Sentiment" />
            </SelectTrigger>
            <SelectContent>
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
            <SelectTrigger className="w-[130px]">
              <SelectValue placeholder="Priority" />
            </SelectTrigger>
            <SelectContent>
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
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {activeFilters > 0 && (
              <>
                <Badge variant="secondary">
                  <Filter className="w-3 h-3 mr-1" />
                  {activeFilters} filter{activeFilters > 1 ? "s" : ""} active
                </Badge>
                <Button variant="ghost" size="sm" onClick={clearFilters}>
                  <X className="w-3 h-3 mr-1" />
                  Clear all
                </Button>
              </>
            )}
          </div>
          {totalCount !== undefined && (
            <p className="text-sm text-muted-foreground">
              Showing {filteredCount ?? totalCount} of {totalCount} tickets
            </p>
          )}
        </div>
      )}
    </div>
  )
}
