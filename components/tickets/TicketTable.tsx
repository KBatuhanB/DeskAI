/**
 * Ticket Table Component
 * 
 * Displays tickets in a table format with sorting and actions.
 * Features sentiment indicators, status badges, and quick actions.
 * 
 * @component
 */

"use client"

import * as React from "react"
import Link from "next/link"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { 
  MoreHorizontal, 
  Eye, 
  Bot, 
  CheckCircle, 
  Trash2,
  ArrowUpDown,
  Inbox,
  Sparkles,
} from "lucide-react"
import { Ticket, TicketStatus, SentimentType } from "@/types/ticket"
import { SENTIMENT_CONFIG, STATUS_CONFIG, PRIORITY_CONFIG } from "@/config/constants"
import { formatDate, truncateText, cn } from "@/lib/utils"

interface TicketTableProps {
  tickets: Ticket[]
  isLoading?: boolean
  onStatusChange?: (ticketId: string, status: TicketStatus) => void
  onDelete?: (ticketId: string) => void
}

// Priority color mapping for left border indicator
const priorityBorderColors = {
  urgent: "border-l-red-500",
  high: "border-l-orange-500",
  normal: "border-l-blue-500",
  low: "border-l-slate-400",
}

export function TicketTable({ 
  tickets, 
  isLoading = false,
  onStatusChange,
  onDelete,
}: TicketTableProps) {
  
  // Loading skeleton
  if (isLoading) {
    return (
      <div className="border rounded-xl overflow-hidden bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50 hover:bg-muted/50">
              <TableHead className="w-12">Sentiment</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead className="hidden md:table-cell">Message</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Priority</TableHead>
              <TableHead className="hidden sm:table-cell">Date</TableHead>
              <TableHead className="w-12">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: 5 }).map((_, i) => (
              <TableRow key={i} className="border-l-4 border-l-transparent">
                <TableCell><Skeleton className="h-10 w-10 rounded-full" /></TableCell>
                <TableCell>
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                </TableCell>
                <TableCell className="hidden md:table-cell"><Skeleton className="h-4 w-48" /></TableCell>
                <TableCell><Skeleton className="h-6 w-24 rounded-full" /></TableCell>
                <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                <TableCell className="hidden sm:table-cell"><Skeleton className="h-4 w-24" /></TableCell>
                <TableCell><Skeleton className="h-8 w-8 rounded-lg" /></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    )
  }

  // Empty state
  if (tickets.length === 0) {
    return (
      <div className="border rounded-xl p-12 text-center bg-card shadow-sm">
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary/20 to-purple-500/20 flex items-center justify-center">
            <Inbox className="w-8 h-8 text-primary" />
          </div>
          <div className="space-y-2">
            <h3 className="text-lg font-semibold">No tickets found</h3>
            <p className="text-sm text-muted-foreground max-w-sm mx-auto">
              There are no tickets matching your current filters. Try adjusting your search criteria.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Sparkles className="w-3 h-3" />
            <span>Tickets will appear here automatically</span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="border rounded-xl overflow-hidden bg-card shadow-sm">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/50 hover:bg-muted/50">
            <TableHead className="w-12">
              <span className="sr-only">Sentiment</span>
            </TableHead>
            <TableHead>
              <Button variant="ghost" size="sm" className="-ml-3 h-8 font-semibold">
                Customer
                <ArrowUpDown className="ml-2 h-3 w-3 opacity-50" />
              </Button>
            </TableHead>
            <TableHead className="hidden md:table-cell font-semibold">Message</TableHead>
            <TableHead className="font-semibold">Status</TableHead>
            <TableHead className="font-semibold">Priority</TableHead>
            <TableHead className="hidden sm:table-cell">
              <Button variant="ghost" size="sm" className="-ml-3 h-8 font-semibold">
                Date
                <ArrowUpDown className="ml-2 h-3 w-3 opacity-50" />
              </Button>
            </TableHead>
            <TableHead className="w-12">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {tickets.map((ticket, index) => {
            // Normalize values for config lookup (DB has "Open" but config expects "open")
            const normalizedStatus = (ticket.status?.toLowerCase() || "open") as keyof typeof STATUS_CONFIG
            const normalizedSentiment = (ticket.ai_sentiment?.toLowerCase()?.trim() || "neutral") as keyof typeof SENTIMENT_CONFIG
            const normalizedPriority = (ticket.ai_priority?.toLowerCase()?.trim() || "normal") as keyof typeof PRIORITY_CONFIG
            
            const sentimentConfig = SENTIMENT_CONFIG[normalizedSentiment] || SENTIMENT_CONFIG.neutral
            const statusConfig = STATUS_CONFIG[normalizedStatus] || STATUS_CONFIG.open
            const priorityConfig = PRIORITY_CONFIG[normalizedPriority] || PRIORITY_CONFIG.normal
            const priorityBorder = priorityBorderColors[normalizedPriority] || priorityBorderColors.normal

            return (
              <TableRow 
                key={ticket.id} 
                className={cn(
                  "group border-l-4 transition-all duration-200",
                  "hover:bg-muted/50 hover:shadow-sm",
                  priorityBorder,
                  index % 2 === 0 ? "bg-transparent" : "bg-muted/20"
                )}
                style={{ animationDelay: `${index * 50}ms` }}
              >
                {/* Sentiment Emoji */}
                <TableCell>
                  <div 
                    className={cn(
                      "flex items-center justify-center w-10 h-10 rounded-full text-lg",
                      "bg-gradient-to-br from-muted to-muted/50",
                      "group-hover:scale-110 transition-transform duration-200",
                      "shadow-sm"
                    )}
                    title={sentimentConfig.label}
                  >
                    {sentimentConfig.emoji}
                  </div>
                </TableCell>

                {/* Customer Info */}
                <TableCell>
                  <div className="flex flex-col">
                    <Link 
                      href={`/dashboard/tickets/${ticket.id}`}
                      className="font-medium hover:text-primary transition-colors"
                    >
                      {ticket.customer_name}
                    </Link>
                    {ticket.customer_email && (
                      <span className="text-xs text-muted-foreground mt-0.5">
                        {ticket.customer_email}
                      </span>
                    )}
                  </div>
                </TableCell>

                {/* Message Preview */}
                <TableCell className="hidden md:table-cell max-w-xs">
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {truncateText(ticket.message_text, 80)}
                  </p>
                </TableCell>

                {/* Status Badge */}
                <TableCell>
                  <Badge 
                    variant={normalizedStatus}
                    className="shadow-sm"
                  >
                    {statusConfig.label}
                  </Badge>
                </TableCell>

                {/* Priority Badge */}
                <TableCell>
                  <Badge 
                    variant={normalizedPriority}
                    className="shadow-sm"
                  >
                    {priorityConfig.label}
                  </Badge>
                </TableCell>

                {/* Date */}
                <TableCell className="hidden sm:table-cell text-sm text-muted-foreground">
                  <span className="whitespace-nowrap">{formatDate(ticket.created_at)}</span>
                </TableCell>

                {/* Actions Dropdown */}
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="opacity-0 group-hover:opacity-100 transition-all duration-200 hover:bg-primary/10"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                        <span className="sr-only">Open menu</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                      <DropdownMenuLabel className="text-xs text-muted-foreground">Actions</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem asChild className="cursor-pointer">
                        <Link href={`/dashboard/tickets/${ticket.id}`} className="flex items-center">
                          <Eye className="mr-2 h-4 w-4 text-primary" />
                          View Details
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem className="cursor-pointer">
                        <Bot className="mr-2 h-4 w-4 text-purple-500" />
                        Generate AI Reply
                      </DropdownMenuItem>
                      {normalizedStatus !== "closed" && (
                        <DropdownMenuItem 
                          onClick={() => onStatusChange?.(ticket.id, "closed")}
                          className="cursor-pointer"
                        >
                          <CheckCircle className="mr-2 h-4 w-4 text-green-500" />
                          Mark as Resolved
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem 
                        className="text-destructive focus:text-destructive cursor-pointer"
                        onClick={() => onDelete?.(ticket.id)}
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
