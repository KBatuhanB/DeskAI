/**
 * Chat Memory Manager
 * 
 * Manages conversation history for the AI Assistant with:
 * - Message storage with configurable limits
 * - Token estimation for context management
 * - Automatic pruning to stay within limits
 * - Security through input sanitization
 * 
 * @module lib/ai/memory/chat-memory
 */

import { sanitizeInput } from '@/lib/utils/sanitize';
import {
  type MemoryMessage,
  type MessageRole,
  type MessageMetadata,
  type ConversationSession,
  type MemoryConfig,
  type APIMessage,
  type AddMessageResult,
  type MemoryStats,
  DEFAULT_MEMORY_CONFIG,
} from './types';

/**
 * Estimate token count for a string
 * Uses a simple approximation: ~4 characters per token
 * This is conservative to prevent context overflow
 * 
 * @param text - Text to estimate tokens for
 * @returns Estimated token count
 */
export function estimateTokens(text: string): number {
  if (!text) return 0;
  // Rough estimation: 1 token ≈ 4 characters for English
  // Add 10% buffer for safety
  return Math.ceil((text.length / 4) * 1.1);
}

/**
 * Generate a unique message ID
 * Uses timestamp + random string for uniqueness
 * 
 * @returns Unique message ID
 */
export function generateMessageId(): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 9);
  return `mem-${timestamp}-${random}`;
}

/**
 * Generate a unique session ID
 * 
 * @returns Unique session ID
 */
export function generateSessionId(): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 11);
  return `session-${timestamp}-${random}`;
}

/**
 * Chat Memory Manager Class
 * 
 * Handles all memory operations for a conversation session.
 * Thread-safe and immutable operations where possible.
 */
export class ChatMemoryManager {
  private session: ConversationSession;
  private config: MemoryConfig;

  /**
   * Create a new ChatMemoryManager instance
   * 
   * @param config - Optional memory configuration
   * @param existingSession - Optional existing session to restore
   */
  constructor(
    config: Partial<MemoryConfig> = {},
    existingSession?: ConversationSession
  ) {
    this.config = { ...DEFAULT_MEMORY_CONFIG, ...config };
    
    if (existingSession) {
      this.session = this.validateAndRestoreSession(existingSession);
    } else {
      this.session = this.createNewSession();
    }
  }

  /**
   * Create a new empty session
   */
  private createNewSession(): ConversationSession {
    const now = Date.now();
    return {
      sessionId: generateSessionId(),
      messages: [],
      createdAt: now,
      updatedAt: now,
      totalTokenEstimate: 0,
    };
  }

  /**
   * Validate and restore an existing session
   * Ensures data integrity and security
   */
  private validateAndRestoreSession(session: ConversationSession): ConversationSession {
    // Validate session structure
    if (!session.sessionId || !Array.isArray(session.messages)) {
      console.warn('[ChatMemory] Invalid session structure, creating new session');
      return this.createNewSession();
    }

    // Sanitize all message content
    const sanitizedMessages = session.messages.map(msg => ({
      ...msg,
      content: sanitizeInput(msg.content || ''),
    }));

    // Recalculate token estimate
    const totalTokens = sanitizedMessages.reduce(
      (sum, msg) => sum + estimateTokens(msg.content),
      0
    );

    return {
      ...session,
      messages: sanitizedMessages,
      totalTokenEstimate: totalTokens,
      updatedAt: Date.now(),
    };
  }

  /**
   * Add a message to the conversation history
   * 
   * @param role - Role of the message sender
   * @param content - Message content (will be sanitized)
   * @param metadata - Optional message metadata
   * @returns Result of the add operation
   */
  addMessage(
    role: MessageRole,
    content: string,
    metadata?: MessageMetadata
  ): AddMessageResult {
    // Validate inputs
    if (!content || typeof content !== 'string') {
      return {
        success: false,
        messageCount: this.session.messages.length,
        prunedCount: 0,
        error: 'Invalid message content',
      };
    }

    // Sanitize content
    const sanitizedContent = sanitizeInput(content.trim());
    if (!sanitizedContent) {
      return {
        success: false,
        messageCount: this.session.messages.length,
        prunedCount: 0,
        error: 'Empty content after sanitization',
      };
    }

    // Estimate tokens
    const tokenEstimate = estimateTokens(sanitizedContent);

    // Create message
    const message: MemoryMessage = {
      id: generateMessageId(),
      role,
      content: sanitizedContent,
      timestamp: Date.now(),
      metadata: {
        ...metadata,
        tokenEstimate,
      },
    };

    // Add message
    this.session.messages.push(message);
    this.session.totalTokenEstimate += tokenEstimate;
    this.session.updatedAt = Date.now();

    // Prune if needed
    const prunedCount = this.pruneIfNeeded();

    return {
      success: true,
      message,
      messageCount: this.session.messages.length,
      prunedCount,
    };
  }

  /**
   * Prune old messages if limits are exceeded
   * Keeps the most recent messages, respecting minRecentMessages
   * 
   * @returns Number of messages pruned
   */
  private pruneIfNeeded(): number {
    let prunedCount = 0;

    // Prune by message count
    while (this.session.messages.length > this.config.maxMessages) {
      const removed = this.session.messages.shift();
      if (removed) {
        this.session.totalTokenEstimate -= removed.metadata?.tokenEstimate || 0;
        prunedCount++;
      }
    }

    // Prune by token count (keeping minRecentMessages)
    while (
      this.session.totalTokenEstimate > this.config.maxTokens &&
      this.session.messages.length > this.config.minRecentMessages
    ) {
      const removed = this.session.messages.shift();
      if (removed) {
        this.session.totalTokenEstimate -= removed.metadata?.tokenEstimate || 0;
        prunedCount++;
      }
    }

    return prunedCount;
  }

  /**
   * Get messages formatted for API requests
   * Optionally includes a system message
   * 
   * @param systemMessage - Optional system message to prepend
   * @returns Array of API-formatted messages
   */
  getMessagesForAPI(systemMessage?: string): APIMessage[] {
    const messages: APIMessage[] = [];

    // Add system message if provided
    if (systemMessage) {
      messages.push({
        role: 'system',
        content: systemMessage,
      });
    }

    // Add conversation history
    for (const msg of this.session.messages) {
      if (msg.role === 'system' && !this.config.includeSystemMessages) {
        continue;
      }
      messages.push({
        role: msg.role,
        content: msg.content,
      });
    }

    return messages;
  }

  /**
   * Get all messages in the session
   * Returns a copy to prevent external modification
   * 
   * @returns Copy of all messages
   */
  getMessages(): MemoryMessage[] {
    return [...this.session.messages];
  }

  /**
   * Get the current session
   * Returns a deep copy for serialization
   * 
   * @returns Copy of the current session
   */
  getSession(): ConversationSession {
    return {
      ...this.session,
      messages: this.session.messages.map(msg => ({ ...msg })),
    };
  }

  /**
   * Get the session ID
   * 
   * @returns Current session ID
   */
  getSessionId(): string {
    return this.session.sessionId;
  }

  /**
   * Get memory statistics
   * 
   * @returns Current memory stats
   */
  getStats(): MemoryStats {
    return {
      messageCount: this.session.messages.length,
      totalTokens: this.session.totalTokenEstimate,
      sessionAge: Date.now() - this.session.createdAt,
      userMessageCount: this.session.messages.filter(m => m.role === 'user').length,
      assistantMessageCount: this.session.messages.filter(m => m.role === 'assistant').length,
    };
  }

  /**
   * Clear all messages and start a new session
   */
  clearSession(): void {
    this.session = this.createNewSession();
  }

  /**
   * Remove the last message (useful for error recovery)
   * 
   * @returns The removed message, or undefined if no messages
   */
  removeLastMessage(): MemoryMessage | undefined {
    const removed = this.session.messages.pop();
    if (removed) {
      this.session.totalTokenEstimate -= removed.metadata?.tokenEstimate || 0;
      this.session.updatedAt = Date.now();
    }
    return removed;
  }

  /**
   * Check if the session has any messages
   * 
   * @returns True if there are messages
   */
  hasMessages(): boolean {
    return this.session.messages.length > 0;
  }

  /**
   * Get the last N messages
   * 
   * @param count - Number of messages to get
   * @returns Last N messages
   */
  getRecentMessages(count: number): MemoryMessage[] {
    const safeCount = Math.max(0, Math.min(count, this.session.messages.length));
    return this.session.messages.slice(-safeCount);
  }

  /**
   * Export session as JSON string for storage
   * 
   * @returns JSON string of the session
   */
  exportSession(): string {
    return JSON.stringify(this.getSession());
  }

  /**
   * Import session from JSON string
   * 
   * @param jsonString - JSON string of a session
   * @returns True if import was successful
   */
  importSession(jsonString: string): boolean {
    try {
      const parsed = JSON.parse(jsonString) as ConversationSession;
      this.session = this.validateAndRestoreSession(parsed);
      return true;
    } catch (error) {
      console.error('[ChatMemory] Failed to import session:', error);
      return false;
    }
  }
}

/**
 * Create a new chat memory manager instance
 * Factory function for convenience
 * 
 * @param config - Optional memory configuration
 * @returns New ChatMemoryManager instance
 */
export function createChatMemory(config?: Partial<MemoryConfig>): ChatMemoryManager {
  return new ChatMemoryManager(config);
}
