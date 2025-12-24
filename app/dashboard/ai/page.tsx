/**
 * AI Assistant Page
 * 
 * Interactive AI-powered chat assistant for customer support agents.
 * Provides quick answers, template responses, and support insights.
 * 
 * @page /dashboard/ai
 * 
 * Features:
 * - Interactive chat interface with AI
 * - Conversation memory (remembers last 20 messages)
 * - Quick action templates
 * - Context-aware suggestions
 * - Ticket analysis integration
 * - Response history with session persistence
 * 
 * Security:
 * - All user inputs are sanitized
 * - Rate limiting applied to API calls
 * - No sensitive data stored in session
 * - XSS prevention on displayed content
 * - Memory limits to prevent abuse
 */

"use client"

import * as React from "react"
import {
  Bot,
  Send,
  Sparkles,
  RefreshCw,
  Copy,
  Check,
  MessageSquare,
  HelpCircle,
  Lightbulb,
  Trash2,
  User,
  AlertCircle,
  Package,
  Clock,
  FileText,
  History,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { sanitizeInput, sanitizeForDisplay } from "@/lib/utils/sanitize"
import { useChatMemory } from "@/hooks/useChatMemory"

// Message types for chat
interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
  isError?: boolean
}

// Quick action templates
interface QuickAction {
  id: string
  label: string
  description: string
  icon: React.ElementType
  prompt: string
  category: 'response' | 'analysis' | 'template' | 'rag'
}

// Quick actions available to agents - includes RAG-powered actions
const QUICK_ACTIONS: QuickAction[] = [
  {
    id: 'track-order',
    label: 'Track Order',
    description: 'Look up order status by ID',
    icon: Package,
    prompt: 'Look up the status of order ORD-',
    category: 'rag',
  },
  {
    id: 'shipping-policy',
    label: 'Shipping Policies',
    description: 'Query shipping policies',
    icon: FileText,
    prompt: 'What is our shipping policy for international deliveries?',
    category: 'rag',
  },
  {
    id: 'refund-policy',
    label: 'Refund Policy',
    description: 'Query refund and return policies',
    icon: FileText,
    prompt: 'What is our refund policy? How long do customers have to request a refund?',
    category: 'rag',
  },
  {
    id: 'order-status',
    label: 'Order Status Template',
    description: 'Generate order status response',
    icon: Package,
    prompt: 'Generate a professional response for a customer asking about their order status. Include placeholders for order number and estimated delivery.',
    category: 'template',
  },
  {
    id: 'delay-apology',
    label: 'Delay Apology',
    description: 'Apologize for shipping delays',
    icon: Clock,
    prompt: 'Create an empathetic apology response for a customer experiencing shipping delays. Acknowledge their frustration and provide reassurance.',
    category: 'template',
  },
  {
    id: 'analyze-sentiment',
    label: 'Analyze Message',
    description: 'Analyze customer sentiment',
    icon: Lightbulb,
    prompt: 'I will paste a customer message. Analyze the sentiment, identify key issues, and suggest the best approach to respond.',
    category: 'analysis',
  },
  {
    id: 'improve-response',
    label: 'Improve Response',
    description: 'Enhance draft response',
    icon: Sparkles,
    prompt: 'I will paste my draft response. Please improve it to be more professional, empathetic, and effective.',
    category: 'response',
  },
  {
    id: 'escalation-check',
    label: 'Escalation Check',
    description: 'Determine if escalation needed',
    icon: AlertCircle,
    prompt: 'Help me determine if this customer issue requires escalation to a supervisor or specialist team.',
    category: 'analysis',
  },
]

// Suggested prompts for inspiration - includes RAG examples
const SUGGESTED_PROMPTS = [
  "What is the status of order ORD-12345?",
  "What are our shipping options for international orders?",
  "What is our policy on damaged packages?",
  "How should I respond to an angry customer about a lost package?",
  "What's the best way to explain our refund policy?",
]

export default function AIAssistantPage() {
  // Chat memory hook - manages conversation history with 20 message limit
  const {
    messages: memoryMessages,
    addUserMessage,
    addAssistantMessage,
    getMessagesForAPI,
    clearMemory,
    removeLastMessage,
    stats: memoryStats,
    hasMessages,
  } = useChatMemory({
    config: {
      maxMessages: 20,
      maxTokens: 4000,
    },
    persist: true, // Persist to sessionStorage
  });

  // Local UI state
  const [displayMessages, setDisplayMessages] = React.useState<ChatMessage[]>([])
  const [inputValue, setInputValue] = React.useState('')
  const [isLoading, setIsLoading] = React.useState(false)
  const [copiedId, setCopiedId] = React.useState<string | null>(null)
  
  // Refs
  const messagesEndRef = React.useRef<HTMLDivElement>(null)
  const inputRef = React.useRef<HTMLTextAreaElement>(null)

  // Sync memory messages to display messages
  React.useEffect(() => {
    const mapped: ChatMessage[] = memoryMessages.map(msg => ({
      id: msg.id,
      role: msg.role as 'user' | 'assistant',
      content: msg.content,
      timestamp: new Date(msg.timestamp),
      isError: msg.metadata?.isError,
    }));
    setDisplayMessages(mapped);
  }, [memoryMessages]);

  // Auto-scroll to bottom when messages change
  React.useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [displayMessages])

  /**
   * Send message to AI
   * Implements security best practices:
   * - Input sanitization before sending
   * - Output sanitization before display
   * - Error handling for failed requests
   * - Conversation history for context
   */
  const sendMessage = async (content: string) => {
    const sanitizedContent = sanitizeInput(content.trim())
    if (!sanitizedContent || isLoading) return

    // Add user message to memory
    addUserMessage(sanitizedContent);
    setInputValue('')
    setIsLoading(true)

    // Create temporary ID for streaming message
    const tempAssistantId = `temp-${Date.now()}`;
    
    // Add placeholder for assistant response
    setDisplayMessages(prev => [...prev, {
      id: tempAssistantId,
      role: 'assistant' as const,
      content: '',
      timestamp: new Date(),
    }]);

    try {
      // Get conversation history for API (excluding the message we just added)
      const historyForAPI = getMessagesForAPI().filter(m => m.role !== 'system');

      // Stream response from AI with conversation history
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: sanitizedContent,
          context: 'support_assistant',
          history: historyForAPI.slice(0, -1), // Exclude the current message (it's sent as 'message')
        }),
      })

      let finalContent = '';

      // Handle non-streaming JSON response
      const contentType = response.headers.get('content-type')
      if (contentType?.includes('application/json')) {
        const json = await response.json()
        if (json.error) {
          throw new Error(json.error)
        }
        finalContent = sanitizeForDisplay(json.reply || json.message || 'I apologize, but I couldn\'t generate a response. Please try again.');
        
        // Update display with final content
        setDisplayMessages(prev => prev.map(msg => 
          msg.id === tempAssistantId 
            ? { ...msg, content: finalContent }
            : msg
        ));
      } else if (response.body) {
        // Handle streaming response
        const reader = response.body.getReader()
        const decoder = new TextDecoder()
        let accumulatedContent = ''

        while (true) {
          const { done, value } = await reader.read()
          if (done) break

          const chunk = decoder.decode(value, { stream: true })
          accumulatedContent += chunk

          // Update message in real-time
          setDisplayMessages(prev => prev.map(msg => 
            msg.id === tempAssistantId 
              ? { ...msg, content: sanitizeForDisplay(accumulatedContent) }
              : msg
          ))
        }
        
        finalContent = sanitizeForDisplay(accumulatedContent);
      }

      // Add assistant response to memory
      if (finalContent) {
        addAssistantMessage(finalContent);
      }
    } catch (error) {
      console.error('[AIAssistant] Error:', error)
      
      // Remove the placeholder
      setDisplayMessages(prev => prev.filter(msg => msg.id !== tempAssistantId));
      
      // Add error message to memory
      addAssistantMessage('I apologize, but I encountered an error. Please try again or contact support if the issue persists.', {
        isError: true,
      });
    } finally {
      setIsLoading(false)
      inputRef.current?.focus()
    }
  }

  /**
   * Handle quick action click
   */
  const handleQuickAction = (action: QuickAction) => {
    setInputValue(action.prompt)
    inputRef.current?.focus()
  }

  /**
   * Handle suggested prompt click
   */
  const handleSuggestedPrompt = (prompt: string) => {
    sendMessage(prompt)
  }

  /**
   * Copy message to clipboard
   */
  const copyToClipboard = async (content: string, messageId: string) => {
    try {
      await navigator.clipboard.writeText(content)
      setCopiedId(messageId)
      setTimeout(() => setCopiedId(null), 2000)
    } catch (error) {
      console.error('[AIAssistant] Copy failed:', error)
    }
  }

  /**
   * Clear chat history
   * Clears both memory and display
   */
  const clearChat = () => {
    clearMemory();
    setDisplayMessages([]);
    setInputValue('');
  }

  /**
   * Handle form submission
   */
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    sendMessage(inputValue)
  }

  /**
   * Handle keyboard shortcuts
   */
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage(inputValue)
    }
  }

  return (
    <div className="flex gap-6 h-[calc(100vh-8rem)]">
      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <Bot className="h-6 w-6 text-primary" />
              AI Assistant
            </h1>
            <p className="text-muted-foreground">
              Your intelligent support companion with conversation memory.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {hasMessages && (
              <>
                <Badge variant="outline" className="text-xs">
                  <History className="h-3 w-3 mr-1" />
                  {memoryStats.messageCount}/20 messages
                </Badge>
                <Button variant="outline" size="sm" onClick={clearChat}>
                  <Trash2 className="h-4 w-4 mr-2" />
                  New Chat
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Chat Container */}
        <Card className="flex-1 flex flex-col overflow-hidden">
          <ScrollArea className="flex-1 p-4">
            {displayMessages.length === 0 ? (
              // Empty State
              <div className="h-full flex flex-col items-center justify-center text-center p-6">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                  <Bot className="h-8 w-8 text-primary" />
                </div>
                <h3 className="font-semibold text-lg mb-2">
                  How can I help you today?
                </h3>
                <p className="text-muted-foreground text-sm mb-6 max-w-md">
                  I&apos;m here to help you with customer responses, analyze messages, 
                  and provide support guidance. Try asking me something!
                </p>
                
                {/* Suggested Prompts */}
                <div className="space-y-2 w-full max-w-md">
                  <p className="text-xs text-muted-foreground font-medium mb-2">
                    Try asking:
                  </p>
                  {SUGGESTED_PROMPTS.slice(0, 3).map((prompt, i) => (
                    <Button
                      key={i}
                      variant="outline"
                      className="w-full justify-start text-left h-auto py-3 px-4"
                      onClick={() => handleSuggestedPrompt(prompt)}
                    >
                      <MessageSquare className="h-4 w-4 mr-3 flex-shrink-0 text-muted-foreground" />
                      <span className="text-sm">{prompt}</span>
                    </Button>
                  ))}
                </div>
              </div>
            ) : (
              // Messages List
              <div className="space-y-4">
                {displayMessages.map((message) => (
                  <div
                    key={message.id}
                    className={cn(
                      "flex gap-3",
                      message.role === 'user' ? "justify-end" : "justify-start"
                    )}
                  >
                    {message.role === 'assistant' && (
                      <Avatar className="h-8 w-8 flex-shrink-0">
                        <AvatarFallback className="bg-primary text-primary-foreground">
                          <Bot className="h-4 w-4" />
                        </AvatarFallback>
                      </Avatar>
                    )}
                    
                    <div
                      className={cn(
                        "max-w-[80%] rounded-lg px-4 py-3",
                        message.role === 'user'
                          ? "bg-primary text-primary-foreground"
                          : message.isError
                          ? "bg-destructive/10 border border-destructive/20"
                          : "bg-muted"
                      )}
                    >
                      <div className="text-sm whitespace-pre-wrap">
                        {message.content || (
                          <div className="flex items-center gap-2">
                            <RefreshCw className="h-3 w-3 animate-spin" />
                            <span>Thinking...</span>
                          </div>
                        )}
                      </div>
                      
                      {/* Message Actions */}
                      {message.role === 'assistant' && message.content && (
                        <div className="flex items-center gap-2 mt-2 pt-2 border-t border-border/50">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-xs"
                            onClick={() => copyToClipboard(message.content, message.id)}
                          >
                            {copiedId === message.id ? (
                              <Check className="h-3 w-3 mr-1 text-green-600" />
                            ) : (
                              <Copy className="h-3 w-3 mr-1" />
                            )}
                            {copiedId === message.id ? 'Copied!' : 'Copy'}
                          </Button>
                        </div>
                      )}
                    </div>

                    {message.role === 'user' && (
                      <Avatar className="h-8 w-8 flex-shrink-0">
                        <AvatarFallback className="bg-secondary">
                          <User className="h-4 w-4" />
                        </AvatarFallback>
                      </Avatar>
                    )}
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>
            )}
          </ScrollArea>

          {/* Input Area */}
          <div className="p-4 border-t">
            <form onSubmit={handleSubmit} className="flex gap-2">
              <Textarea
                ref={inputRef}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask me anything about customer support..."
                className="min-h-[44px] max-h-[120px] resize-none"
                disabled={isLoading}
              />
              <Button 
                type="submit" 
                size="icon" 
                disabled={!inputValue.trim() || isLoading}
              >
                {isLoading ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </form>
            <p className="text-xs text-muted-foreground mt-2">
              Press Enter to send, Shift+Enter for new line
            </p>
          </div>
        </Card>
      </div>

      {/* Sidebar - Quick Actions */}
      <div className="w-80 flex flex-col gap-4">
        {/* Quick Actions Card */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              Quick Actions
            </CardTitle>
            <CardDescription className="text-xs">
              Templates and tools for faster responses
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {QUICK_ACTIONS.map((action) => {
              const Icon = action.icon
              return (
                <Button
                  key={action.id}
                  variant="outline"
                  className="w-full justify-start h-auto py-2 px-3"
                  onClick={() => handleQuickAction(action)}
                >
                  <Icon className="h-4 w-4 mr-2 flex-shrink-0 text-muted-foreground" />
                  <div className="flex flex-col items-start">
                    <span className="text-sm font-medium">{action.label}</span>
                    <span className="text-xs text-muted-foreground">
                      {action.description}
                    </span>
                  </div>
                </Button>
              )
            })}
          </CardContent>
        </Card>

        {/* Stats Card */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <History className="h-4 w-4 text-primary" />
              Session Stats
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-xs text-muted-foreground">Messages</span>
              <Badge variant="outline">{memoryStats.messageCount}/20</Badge>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-muted-foreground">Your messages</span>
              <Badge variant="outline">{memoryStats.userMessageCount}</Badge>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-muted-foreground">AI responses</span>
              <Badge variant="outline">{memoryStats.assistantMessageCount}</Badge>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-muted-foreground">Est. tokens</span>
              <Badge variant="outline">{memoryStats.totalTokens}</Badge>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-muted-foreground">Memory</span>
              <Badge variant={memoryStats.messageCount >= 18 ? "destructive" : "outline"}>
                {memoryStats.messageCount >= 18 ? 'Almost full' : 'Active'}
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
