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
} from "lucide-react"
import { Ticket, TicketStatus, SentimentType } from "@/types/ticket"
import { SENTIMENT_CONFIG, STATUS_CONFIG, PRIORITY_CONFIG } from "@/config/constants"
import { formatDate, truncateText } from "@/lib/utils"

interface TicketTableProps {
  tickets: Ticket[]
  isLoading?: boolean
  onStatusChange?: (ticketId: string, status: TicketStatus) => void
  onDelete?: (ticketId: string) => void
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
      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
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
              <TableRow key={i}>
                <TableCell><Skeleton className="h-8 w-8 rounded-full" /></TableCell>
                <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                <TableCell className="hidden md:table-cell"><Skeleton className="h-4 w-48" /></TableCell>
                <TableCell><Skeleton className="h-6 w-20" /></TableCell>
                <TableCell><Skeleton className="h-6 w-16" /></TableCell>
                <TableCell className="hidden sm:table-cell"><Skeleton className="h-4 w-24" /></TableCell>
                <TableCell><Skeleton className="h-8 w-8" /></TableCell>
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
      <div className="border rounded-lg p-8 text-center">
        <p className="text-muted-foreground">No tickets found</p>
      </div>
    )
  }

  return (
    <div className="border rounded-lg">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-12">
              <span className="sr-only">Sentiment</span>
            </TableHead>
            <TableHead>
              <Button variant="ghost" size="sm" className="-ml-3 h-8">
                Customer
                <ArrowUpDown className="ml-2 h-4 w-4" />
              </Button>
            </TableHead>
            <TableHead className="hidden md:table-cell">Message</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Priority</TableHead>
            <TableHead className="hidden sm:table-cell">
              <Button variant="ghost" size="sm" className="-ml-3 h-8">
                Date
                <ArrowUpDown className="ml-2 h-4 w-4" />
              </Button>
            </TableHead>
            <TableHead className="w-12">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {tickets.map((ticket) => {
            // Normalize values for config lookup (DB has "Open" but config expects "open")
            const normalizedStatus = (ticket.status?.toLowerCase() || "open") as keyof typeof STATUS_CONFIG
            const normalizedSentiment = (ticket.ai_sentiment?.toLowerCase()?.trim() || "neutral") as keyof typeof SENTIMENT_CONFIG
            const normalizedPriority = (ticket.ai_priority?.toLowerCase()?.trim() || "normal") as keyof typeof PRIORITY_CONFIG
            
            const sentimentConfig = SENTIMENT_CONFIG[normalizedSentiment] || SENTIMENT_CONFIG.neutral
            const statusConfig = STATUS_CONFIG[normalizedStatus] || STATUS_CONFIG.open
            const priorityConfig = PRIORITY_CONFIG[normalizedPriority] || PRIORITY_CONFIG.normal

            return (
              <TableRow key={ticket.id} className="group">
                {/* Sentiment Emoji */}
                <TableCell>
                  <div 
                    className="flex items-center justify-center w-8 h-8 rounded-full bg-muted text-lg"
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
                      className="font-medium hover:underline"
                    >
                      {ticket.customer_name}
                    </Link>
                    {ticket.customer_email && (
                      <span className="text-xs text-muted-foreground">
                        {ticket.customer_email}
                      </span>
                    )}
                  </div>
                </TableCell>

                {/* Message Preview */}
                <TableCell className="hidden md:table-cell max-w-xs">
                  <p className="text-sm text-muted-foreground truncate">
                    {truncateText(ticket.message_text, 60)}
                  </p>
                </TableCell>

                {/* Status Badge */}
                <TableCell>
                  <Badge variant={normalizedStatus}>
                    {statusConfig.label}
                  </Badge>
                </TableCell>

                {/* Priority Badge */}
                <TableCell>
                  <Badge variant={normalizedPriority}>
                    {priorityConfig.label}
                  </Badge>
                </TableCell>

                {/* Date */}
                <TableCell className="hidden sm:table-cell text-sm text-muted-foreground">
                  {formatDate(ticket.created_at)}
                </TableCell>

                {/* Actions Dropdown */}
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                        <span className="sr-only">Open menu</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>Actions</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem asChild>
                        <Link href={`/dashboard/tickets/${ticket.id}`}>
                          <Eye className="mr-2 h-4 w-4" />
                          View Details
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem>
                        <Bot className="mr-2 h-4 w-4" />
                        Generate AI Reply
                      </DropdownMenuItem>
                      {normalizedStatus !== "closed" && (
                        <DropdownMenuItem 
                          onClick={() => onStatusChange?.(ticket.id, "closed")}
                        >
                          <CheckCircle className="mr-2 h-4 w-4" />
                          Mark as Resolved
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem 
                        className="text-destructive focus:text-destructive"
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
