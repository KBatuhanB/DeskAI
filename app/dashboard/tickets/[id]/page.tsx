/**
 * Ticket Detail Page
 * 
 * Detailed view of a single ticket with AI reply assistant.
 * Features full message view, status management, and AI-powered responses.
 * 
 * @page /dashboard/tickets/[id]
 */

"use client"

import * as React from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { 
  ArrowLeft, 
  Bot, 
  Clock, 
  Mail, 
  User,
  CheckCircle,
  Loader2,
  Copy,
  RefreshCw,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Ticket, TicketStatus } from "@/types/ticket"
import { SENTIMENT_CONFIG, STATUS_CONFIG, PRIORITY_CONFIG } from "@/config/constants"
import { formatDate } from "@/lib/utils"
import { updateTicketAction } from "@/actions/ticket-actions"
import { generateAIReplyAction } from "@/actions/ai-actions"

export default function TicketDetailPage() {
  const params = useParams()
  const router = useRouter()
  const ticketId = params.id as string

  // State
  const [ticket, setTicket] = React.useState<Ticket | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [aiReply, setAiReply] = React.useState("")
  const [generatingReply, setGeneratingReply] = React.useState(false)
  const [savingStatus, setSavingStatus] = React.useState(false)

  // Fetch ticket on mount
  React.useEffect(() => {
    async function fetchTicket() {
      try {
        setLoading(true)
        const response = await fetch(`/api/tickets/${ticketId}`)
        const data = await response.json()

        if (!data.success) {
          throw new Error(data.error || "Failed to fetch ticket")
        }

        setTicket(data.data)
        if (data.data.ai_suggested_reply) {
          setAiReply(data.data.ai_suggested_reply)
        }
      } catch (err: any) {
        console.error("[TicketDetail] Error:", err)
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    fetchTicket()
  }, [ticketId])

  // Handle status change
  const handleStatusChange = async (status: TicketStatus) => {
    if (!ticket) return

    try {
      setSavingStatus(true)
      await updateTicketAction(ticket.id, { status })
      setTicket({ ...ticket, status })
    } catch (err) {
      console.error("Failed to update status:", err)
    } finally {
      setSavingStatus(false)
    }
  }

  // Generate AI reply
  const handleGenerateReply = async () => {
    if (!ticket) return

    try {
      setGeneratingReply(true)
      const response = await generateAIReplyAction(ticket.id, ticket.message_text, ticket.ai_sentiment)
      if (response.success && response.data) {
        setAiReply(response.data.reply)
        
        // Save the reply to the ticket
        await updateTicketAction(ticket.id, { ai_suggested_reply: response.data.reply })
      }
    } catch (err) {
      console.error("Failed to generate AI reply:", err)
    } finally {
      setGeneratingReply(false)
    }
  }

  // Copy reply to clipboard
  const handleCopyReply = () => {
    navigator.clipboard.writeText(aiReply)
  }

  // Loading state
  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 w-10" />
          <Skeleton className="h-8 w-64" />
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-96" />
          <Skeleton className="h-96" />
        </div>
      </div>
    )
  }

  // Error state
  if (error || !ticket) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" asChild>
          <Link href="/dashboard/tickets">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Tickets
          </Link>
        </Button>
        <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive">
          <p className="font-medium">Failed to load ticket</p>
          <p className="text-sm mt-1">{error || "Ticket not found"}</p>
        </div>
      </div>
    )
  }

  // Normalize values for config lookup (DB has "Open" but config expects "open")
  const normalizedStatus = (ticket.status?.toLowerCase() || "open") as TicketStatus
  const normalizedSentiment = (ticket.ai_sentiment?.toLowerCase()?.trim() || "neutral") as keyof typeof SENTIMENT_CONFIG
  const normalizedPriority = (ticket.ai_priority?.toLowerCase()?.trim() || "normal") as keyof typeof PRIORITY_CONFIG
  
  const sentimentConfig = SENTIMENT_CONFIG[normalizedSentiment] || SENTIMENT_CONFIG.neutral
  const statusConfig = STATUS_CONFIG[normalizedStatus] || STATUS_CONFIG.open
  const priorityConfig = PRIORITY_CONFIG[normalizedPriority] || PRIORITY_CONFIG.normal

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/dashboard/tickets">
              <ArrowLeft className="w-5 h-5" />
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-3">
              <span className="text-3xl">{sentimentConfig.emoji}</span>
              {ticket.customer_name}
            </h1>
            <p className="text-muted-foreground flex items-center gap-2 mt-1">
              <Mail className="w-4 h-4" />
              {ticket.customer_email || "No email provided"}
            </p>
          </div>
        </div>

        {/* Status Selector */}
        <div className="flex items-center gap-2">
          <Select
            value={normalizedStatus}
            onValueChange={handleStatusChange}
            disabled={savingStatus}
          >
            <SelectTrigger className="w-[160px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(STATUS_CONFIG) as TicketStatus[]).map((status) => (
                <SelectItem key={status} value={status}>
                  {STATUS_CONFIG[status].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {savingStatus && <Loader2 className="w-4 h-4 animate-spin" />}
        </div>
      </div>

      {/* Main Content */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Ticket Details Card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Ticket Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Meta Info */}
            <div className="flex flex-wrap gap-2">
              <Badge variant={normalizedStatus}>
                {statusConfig.label}
              </Badge>
              <Badge variant={normalizedPriority}>
                {priorityConfig.label}
              </Badge>
              <Badge variant={normalizedSentiment}>
                {sentimentConfig.emoji} {sentimentConfig.label}
              </Badge>
            </div>

            {/* Timestamps */}
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Clock className="w-4 h-4" />
                <div>
                  <p className="font-medium text-foreground">Created</p>
                  <p>{formatDate(ticket.created_at)}</p>
                </div>
              </div>
              {ticket.resolved_at && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <CheckCircle className="w-4 h-4" />
                  <div>
                    <p className="font-medium text-foreground">Resolved</p>
                    <p>{formatDate(ticket.resolved_at)}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Customer Message */}
            <div>
              <h3 className="font-medium mb-2 flex items-center gap-2">
                <User className="w-4 h-4" />
                Customer Message
              </h3>
              <div className="p-4 bg-muted rounded-lg">
                <p className="text-sm whitespace-pre-wrap">{ticket.message_text}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* AI Reply Assistant Card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Bot className="w-5 h-5 text-primary" />
              AI Reply Assistant
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* AI Suggested Reply */}
            <div>
              <label className="text-sm font-medium mb-2 block">
                Suggested Reply
              </label>
              <Textarea
                value={aiReply}
                onChange={(e) => setAiReply(e.target.value)}
                placeholder="Click 'Generate Reply' to get an AI-powered response..."
                className="min-h-[200px]"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2">
              <Button
                onClick={handleGenerateReply}
                disabled={generatingReply}
                className="flex-1"
              >
                {generatingReply ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Generate Reply
                  </>
                )}
              </Button>
              <Button
                variant="outline"
                onClick={handleCopyReply}
                disabled={!aiReply}
              >
                <Copy className="w-4 h-4 mr-2" />
                Copy
              </Button>
            </div>

            {/* AI Info */}
            <div className="p-3 bg-primary/5 rounded-lg border border-primary/10">
              <p className="text-xs text-muted-foreground">
                💡 AI replies are generated based on customer sentiment and message context. 
                Always review and personalize before sending.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
