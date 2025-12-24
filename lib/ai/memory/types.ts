/**
 * Chat Memory Types
 * 
 * Type definitions for the AI Assistant chat memory system.
 * Used to maintain conversation context across multiple messages.
 * 
 * @module lib/ai/memory/types
 */

/**
 * Role of a message in the conversation
 */
export type MessageRole = 'user' | 'assistant' | 'system';

/**
 * A single message in the chat history
 */
export interface MemoryMessage {
  /** Unique identifier for the message */
  id: string;
  /** Role of the message sender */
  role: MessageRole;
  /** Content of the message (sanitized) */
  content: string;
  /** Timestamp when message was created */
  timestamp: number;
  /** Optional metadata for the message */
  metadata?: MessageMetadata;
}

/**
 * Optional metadata attached to a message
 */
export interface MessageMetadata {
  /** Whether the message had RAG context */
  hasRAGContext?: boolean;
  /** Detected intent from the message */
  intent?: string;
  /** Whether order data was included */
  hasOrderData?: boolean;
  /** Whether knowledge base was used */
  hasKnowledgeBase?: boolean;
  /** Token count estimate for the message */
  tokenEstimate?: number;
  /** Whether this message resulted in an error */
  isError?: boolean;
}

/**
 * Conversation session containing message history
 */
export interface ConversationSession {
  /** Unique session identifier */
  sessionId: string;
  /** Array of messages in the conversation */
  messages: MemoryMessage[];
  /** When the session was created */
  createdAt: number;
  /** When the session was last updated */
  updatedAt: number;
  /** Total estimated tokens in session */
  totalTokenEstimate: number;
}

/**
 * Configuration for memory management
 */
export interface MemoryConfig {
  /** Maximum number of messages to retain (default: 20) */
  maxMessages: number;
  /** Maximum estimated tokens to retain (default: 4000) */
  maxTokens: number;
  /** Whether to include system messages in history */
  includeSystemMessages: boolean;
  /** Minimum messages to always keep (most recent) */
  minRecentMessages: number;
}

/**
 * Default memory configuration
 */
export const DEFAULT_MEMORY_CONFIG: MemoryConfig = {
  maxMessages: 20,
  maxTokens: 4000,
  includeSystemMessages: false,
  minRecentMessages: 4,
};

/**
 * Format for messages sent to the AI API
 */
export interface APIMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

/**
 * Result of adding a message to memory
 */
export interface AddMessageResult {
  /** Whether the operation was successful */
  success: boolean;
  /** The added message */
  message?: MemoryMessage;
  /** Number of messages after adding */
  messageCount: number;
  /** Number of messages pruned (if any) */
  prunedCount: number;
  /** Error message if operation failed */
  error?: string;
}

/**
 * Memory statistics
 */
export interface MemoryStats {
  /** Current message count */
  messageCount: number;
  /** Estimated total tokens */
  totalTokens: number;
  /** Session age in milliseconds */
  sessionAge: number;
  /** User message count */
  userMessageCount: number;
  /** Assistant message count */
  assistantMessageCount: number;
}
