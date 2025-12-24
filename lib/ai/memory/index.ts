/**
 * Chat Memory Module Index
 * 
 * Central export point for chat memory functionality.
 * Provides conversation history management for AI Assistant.
 * 
 * Features:
 * - Message history with configurable limits
 * - Token estimation and management
 * - Automatic pruning to prevent context overflow
 * - Session persistence support
 * - Security through input sanitization
 * 
 * @module lib/ai/memory
 */

// ============================================================================
// Types
// ============================================================================
export {
  type MessageRole,
  type MemoryMessage,
  type MessageMetadata,
  type ConversationSession,
  type MemoryConfig,
  type APIMessage,
  type AddMessageResult,
  type MemoryStats,
  DEFAULT_MEMORY_CONFIG,
} from './types';

// ============================================================================
// Chat Memory Manager
// ============================================================================
export {
  ChatMemoryManager,
  createChatMemory,
  estimateTokens,
  generateMessageId,
  generateSessionId,
} from './chat-memory';
