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
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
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
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center shadow-lg shadow-primary/25">
                <Bot className="h-5 w-5 text-white" />
              </div>
              AI Assistant
              <Badge variant="outline" className="ml-2 text-xs bg-gradient-to-r from-primary/10 to-purple-500/10">
                <Sparkles className="h-3 w-3 mr-1" />
                GPT-4 Powered
              </Badge>
            </h1>
            <p className="text-muted-foreground mt-1">
              Your intelligent support companion with conversation memory
            </p>
          </div>
          <div className="flex items-center gap-2">
            {hasMessages && (
              <>
                <Badge variant="outline" className="text-xs px-3 py-1">
                  <History className="h-3 w-3 mr-1" />
                  {memoryStats.messageCount}/20 messages
                </Badge>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={clearChat}
                  className="hover:bg-destructive/10 hover:text-destructive hover:border-destructive/50 transition-colors"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  New Chat
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Chat Container */}
        <Card className="flex-1 flex flex-col overflow-hidden border-0 shadow-lg bg-gradient-to-b from-card to-card/80">
          <ScrollArea className="flex-1 p-6">
            {displayMessages.length === 0 ? (
              // Empty State - Enhanced
              <div className="h-full flex flex-col items-center justify-center text-center p-6">
                <div className="relative mb-6">
                  <div className="absolute inset-0 bg-gradient-to-br from-primary to-purple-600 rounded-full blur-xl opacity-30 animate-pulse" />
                  <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center shadow-xl">
                    <Bot className="h-10 w-10 text-white" />
                  </div>
                </div>
                <h3 className="font-bold text-xl mb-2">
                  How can I help you today?
                </h3>
                <p className="text-muted-foreground text-sm mb-8 max-w-md">
                  I&apos;m here to help you with customer responses, analyze messages, 
                  track orders, and provide support guidance.
                </p>
                
                {/* Suggested Prompts - Enhanced */}
                <div className="space-y-3 w-full max-w-lg">
                  <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider mb-3">
                    Popular Questions
                  </p>
                  {SUGGESTED_PROMPTS.slice(0, 4).map((prompt, i) => (
                    <button
                      key={i}
                      className={cn(
                        "w-full flex items-center gap-4 p-4 rounded-xl border bg-card/50",
                        "hover:bg-muted/50 hover:border-primary/50 hover:shadow-md",
                        "transition-all duration-200 text-left group"
                      )}
                      onClick={() => handleSuggestedPrompt(prompt)}
                    >
                      <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary/20 to-purple-500/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                        <MessageSquare className="h-5 w-5 text-primary" />
                      </div>
                      <span className="text-sm flex-1">{prompt}</span>
                      <Send className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              // Messages List - Enhanced
              <div className="space-y-6">
                {displayMessages.map((message, index) => (
                  <div
                    key={message.id}
                    className={cn(
                      "flex gap-4 animate-fade-in-up",
                      message.role === 'user' ? "justify-end" : "justify-start"
                    )}
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
                    {message.role === 'assistant' && (
                      <div className="relative">
                        <div className="absolute inset-0 bg-gradient-to-br from-primary to-purple-600 rounded-full blur opacity-30" />
                        <Avatar className="h-10 w-10 flex-shrink-0 border-2 border-primary/20">
                          <AvatarFallback className="bg-gradient-to-br from-primary to-purple-600 text-white">
                            <Bot className="h-5 w-5" />
                          </AvatarFallback>
                        </Avatar>
                      </div>
                    )}
                    
                    <div
                      className={cn(
                        "max-w-[75%] rounded-2xl px-5 py-4 shadow-sm",
                        message.role === 'user'
                          ? "bg-gradient-to-br from-primary to-purple-600 text-white rounded-br-md"
                          : message.isError
                          ? "bg-destructive/10 border border-destructive/20 rounded-bl-md"
                          : "bg-muted/80 backdrop-blur-sm border border-border/50 rounded-bl-md"
                      )}
                    >
                      <div className="text-sm leading-relaxed">
                        {message.content ? (
                          message.role === 'assistant' ? (
                            <div className="prose prose-sm dark:prose-invert max-w-none text-foreground prose-p:my-2 prose-p:text-foreground prose-headings:my-3 prose-headings:text-foreground prose-ul:my-2 prose-ol:my-2 prose-li:my-0.5 prose-li:text-foreground prose-hr:my-4 prose-strong:text-foreground prose-strong:font-semibold prose-a:text-primary prose-code:text-foreground prose-pre:bg-muted/50 prose-pre:text-foreground">
                              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                {message.content}
                              </ReactMarkdown>
                            </div>
                          ) : (
                            <span className="whitespace-pre-wrap">{message.content}</span>
                          )
                        ) : (
                          <div className="flex items-center gap-3">
                            <div className="flex gap-1">
                              <span className="w-2 h-2 rounded-full bg-current animate-bounce" style={{ animationDelay: '0ms' }} />
                              <span className="w-2 h-2 rounded-full bg-current animate-bounce" style={{ animationDelay: '150ms' }} />
                              <span className="w-2 h-2 rounded-full bg-current animate-bounce" style={{ animationDelay: '300ms' }} />
                            </div>
                            <span className="text-muted-foreground">AI is thinking...</span>
                          </div>
                        )}
                      </div>
                      
                      {/* Message Actions - Enhanced */}
                      {message.role === 'assistant' && message.content && (
                        <div className="flex items-center gap-2 mt-3 pt-3 border-t border-border/50">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 px-3 text-xs hover:bg-primary/10 hover:text-primary"
                            onClick={() => copyToClipboard(message.content, message.id)}
                          >
                            {copiedId === message.id ? (
                              <>
                                <Check className="h-3.5 w-3.5 mr-1.5 text-green-600" />
                                <span className="text-green-600">Copied!</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5 mr-1.5" />
                                Copy response
                              </>
                            )}
                          </Button>
                        </div>
                      )}
                    </div>

                    {message.role === 'user' && (
                      <Avatar className="h-10 w-10 flex-shrink-0 border-2 border-primary/20">
                        <AvatarFallback className="bg-secondary">
                          <User className="h-5 w-5" />
                        </AvatarFallback>
                      </Avatar>
                    )}
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>
            )}
          </ScrollArea>

          {/* Input Area - Enhanced */}
          <div className="p-4 border-t bg-muted/30 backdrop-blur-sm">
            <form onSubmit={handleSubmit} className="flex gap-3">
              <div className="flex-1 relative">
                <Textarea
                  ref={inputRef}
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask me anything about customer support..."
                  className="min-h-[52px] max-h-[120px] resize-none pr-4 rounded-xl border-0 bg-card shadow-sm focus:ring-2 focus:ring-primary/20"
                  disabled={isLoading}
                />
              </div>
              <Button 
                type="submit" 
                size="icon"
                className="h-[52px] w-[52px] rounded-xl bg-gradient-to-br from-primary to-purple-600 hover:opacity-90 shadow-lg shadow-primary/25"
                disabled={!inputValue.trim() || isLoading}
              >
                {isLoading ? (
                  <RefreshCw className="h-5 w-5 animate-spin" />
                ) : (
                  <Send className="h-5 w-5" />
                )}
              </Button>
            </form>
            <div className="flex items-center justify-between mt-2">
              <p className="text-xs text-muted-foreground">
                Press <kbd className="px-1.5 py-0.5 rounded bg-muted font-mono text-[10px]">Enter</kbd> to send, <kbd className="px-1.5 py-0.5 rounded bg-muted font-mono text-[10px]">Shift+Enter</kbd> for new line
              </p>
              {hasMessages && (
                <p className="text-xs text-muted-foreground">
                  {20 - memoryStats.messageCount} messages remaining
                </p>
              )}
            </div>
          </div>
        </Card>
      </div>

      {/* Sidebar - Quick Actions - Enhanced */}
      <div className="w-80 flex flex-col gap-4">
        {/* Quick Actions Card */}
        <Card className="border-0 shadow-lg">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-primary/20 to-purple-500/20 flex items-center justify-center">
                <Sparkles className="h-3.5 w-3.5 text-primary" />
              </div>
              Quick Actions
            </CardTitle>
            <CardDescription className="text-xs">
              Templates and tools for faster responses
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {QUICK_ACTIONS.map((action) => {
              const Icon = action.icon
              const categoryColors = {
                rag: 'from-green-500/20 to-emerald-500/20 text-green-600',
                template: 'from-blue-500/20 to-cyan-500/20 text-blue-600',
                analysis: 'from-orange-500/20 to-amber-500/20 text-orange-600',
                response: 'from-purple-500/20 to-pink-500/20 text-purple-600',
              }
              return (
                <Button
                  key={action.id}
                  variant="outline"
                  className="w-full justify-start h-auto py-3 px-3 hover:bg-muted/50 hover:border-primary/50 transition-all group border-0 shadow-sm"
                  onClick={() => handleQuickAction(action)}
                >
                  <div className={cn(
                    "w-9 h-9 rounded-lg bg-gradient-to-br flex items-center justify-center mr-3 group-hover:scale-110 transition-transform",
                    categoryColors[action.category]
                  )}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="flex flex-col items-start flex-1 min-w-0">
                    <span className="text-sm font-medium">{action.label}</span>
                    <span className="text-xs text-muted-foreground truncate w-full">
                      {action.description}
                    </span>
                  </div>
                </Button>
              )
            })}
          </CardContent>
        </Card>

        {/* Stats Card - Enhanced */}
        <Card className="border-0 shadow-lg">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-primary/20 to-purple-500/20 flex items-center justify-center">
                <History className="h-3.5 w-3.5 text-primary" />
              </div>
              Session Stats
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between items-center p-2 rounded-lg bg-muted/50">
              <span className="text-xs text-muted-foreground">Messages</span>
              <Badge variant="outline" className="font-mono">{memoryStats.messageCount}/20</Badge>
            </div>
            <div className="flex justify-between items-center p-2 rounded-lg bg-muted/50">
              <span className="text-xs text-muted-foreground">Your messages</span>
              <Badge variant="outline" className="font-mono">{memoryStats.userMessageCount}</Badge>
            </div>
            <div className="flex justify-between items-center p-2 rounded-lg bg-muted/50">
              <span className="text-xs text-muted-foreground">AI responses</span>
              <Badge variant="outline" className="font-mono">{memoryStats.assistantMessageCount}</Badge>
            </div>
            <div className="flex justify-between items-center p-2 rounded-lg bg-muted/50">
              <span className="text-xs text-muted-foreground">Est. tokens</span>
              <Badge variant="outline" className="font-mono">{memoryStats.totalTokens}</Badge>
            </div>
            <div className="flex justify-between items-center p-2 rounded-lg bg-muted/50">
              <span className="text-xs text-muted-foreground">Memory</span>
              <Badge 
                variant={memoryStats.messageCount >= 18 ? "destructive" : "outline"}
                className={cn(
                  memoryStats.messageCount >= 18 
                    ? "bg-gradient-to-r from-red-500 to-rose-500 border-0" 
                    : "bg-gradient-to-r from-green-500/10 to-emerald-500/10 text-green-600 border-green-500/30"
                )}
              >
                {memoryStats.messageCount >= 18 ? 'Almost full' : 'Active'}
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
