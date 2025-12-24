/**
 * useChatMemory Hook
 * 
 * React hook for managing AI Assistant chat memory.
 * Provides a simple interface for components to interact with
 * the chat memory system while handling persistence and state.
 * 
 * Features:
 * - Automatic session management
 * - Message history with limits
 * - Persistence to sessionStorage (optional)
 * - Clear and reset functionality
 * - Memory statistics
 * 
 * Security:
 * - All inputs are sanitized before storage
 * - No sensitive data persisted
 * - Session isolation
 * 
 * @module hooks/useChatMemory
 */

"use client"

import * as React from 'react';
import {
  ChatMemoryManager,
  createChatMemory,
  type MemoryMessage,
  type MemoryConfig,
  type MemoryStats,
  type APIMessage,
  type MessageMetadata,
} from '@/lib/ai/memory';

// ============================================================================
// Types
// ============================================================================

/**
 * Options for the useChatMemory hook
 */
interface UseChatMemoryOptions {
  /** Memory configuration overrides */
  config?: Partial<MemoryConfig>;
  /** Whether to persist session to storage */
  persist?: boolean;
  /** Storage key for persistence */
  storageKey?: string;
  /** Callback when session is cleared */
  onClear?: () => void;
  /** Callback when message is added */
  onMessageAdded?: (message: MemoryMessage) => void;
}

/**
 * Return type for the useChatMemory hook
 */
interface UseChatMemoryReturn {
  /** All messages in the current session */
  messages: MemoryMessage[];
  /** Add a user message to memory */
  addUserMessage: (content: string, metadata?: MessageMetadata) => boolean;
  /** Add an assistant message to memory */
  addAssistantMessage: (content: string, metadata?: MessageMetadata) => boolean;
  /** Get messages formatted for API requests */
  getMessagesForAPI: (systemPrompt?: string) => APIMessage[];
  /** Clear all messages and start new session */
  clearMemory: () => void;
  /** Remove the last message (for error recovery) */
  removeLastMessage: () => MemoryMessage | undefined;
  /** Get recent messages */
  getRecentMessages: (count: number) => MemoryMessage[];
  /** Memory statistics */
  stats: MemoryStats;
  /** Current session ID */
  sessionId: string;
  /** Whether there are any messages */
  hasMessages: boolean;
}

// ============================================================================
// Constants
// ============================================================================

const DEFAULT_STORAGE_KEY = 'desk-ai-chat-memory';

// ============================================================================
// Hook Implementation
// ============================================================================

/**
 * React hook for managing AI Assistant chat memory
 * 
 * @param options - Hook configuration options
 * @returns Chat memory interface
 * 
 * @example
 * ```tsx
 * function ChatComponent() {
 *   const {
 *     messages,
 *     addUserMessage,
 *     addAssistantMessage,
 *     getMessagesForAPI,
 *     clearMemory,
 *     stats
 *   } = useChatMemory({ persist: true });
 * 
 *   const handleSend = async (content: string) => {
 *     addUserMessage(content);
 *     const apiMessages = getMessagesForAPI(systemPrompt);
 *     const response = await sendToAI(apiMessages);
 *     addAssistantMessage(response);
 *   };
 * 
 *   return <Chat messages={messages} onSend={handleSend} />;
 * }
 * ```
 */
export function useChatMemory(options: UseChatMemoryOptions = {}): UseChatMemoryReturn {
  const {
    config,
    persist = false,
    storageKey = DEFAULT_STORAGE_KEY,
    onClear,
    onMessageAdded,
  } = options;

  // Initialize memory manager ref (stable across renders)
  const memoryRef = React.useRef<ChatMemoryManager | null>(null);
  const initializedRef = React.useRef(false);

  // State for triggering re-renders when messages change
  const [version, setVersion] = React.useState(0);

  /**
   * Initialize memory manager on mount
   * Restore from storage if persistence is enabled
   */
  React.useEffect(() => {
    // Only initialize once
    if (initializedRef.current) return;
    initializedRef.current = true;

    let initialSession;

    // Try to restore from sessionStorage if persist is enabled
    if (persist && typeof window !== 'undefined') {
      try {
        const stored = sessionStorage.getItem(storageKey);
        if (stored) {
          initialSession = JSON.parse(stored);
        }
      } catch (error) {
        console.warn('[useChatMemory] Failed to restore session:', error);
      }
    }

    // Create memory manager
    memoryRef.current = new ChatMemoryManager(config, initialSession);
    setVersion(v => v + 1);

    // Cleanup on unmount - save to storage if persist is enabled
    return () => {
      if (persist && memoryRef.current && typeof window !== 'undefined') {
        try {
          sessionStorage.setItem(storageKey, memoryRef.current.exportSession());
        } catch (error) {
          console.warn('[useChatMemory] Failed to persist session:', error);
        }
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Only run once on mount

  /**
   * Get the memory manager (ensures it's initialized)
   */
  const getMemory = React.useCallback((): ChatMemoryManager => {
    if (!memoryRef.current) {
      memoryRef.current = createChatMemory(config);
    }
    return memoryRef.current;
  }, []); // No dependencies - stable reference

  /**
   * Persist current state to storage
   */
  const persistToStorage = React.useCallback(() => {
    if (persist && memoryRef.current && typeof window !== 'undefined') {
      try {
        sessionStorage.setItem(storageKey, memoryRef.current.exportSession());
      } catch (error) {
        console.warn('[useChatMemory] Failed to persist:', error);
      }
    }
  }, [persist, storageKey]);

  /**
   * Add a user message
   */
  const addUserMessage = React.useCallback((
    content: string,
    metadata?: MessageMetadata
  ): boolean => {
    const memory = getMemory();
    const result = memory.addMessage('user', content, metadata);

    if (result.success) {
      setVersion(v => v + 1);
      persistToStorage();
      if (result.message && onMessageAdded) {
        onMessageAdded(result.message);
      }
    }

    return result.success;
  }, [getMemory, persistToStorage, onMessageAdded]);

  /**
   * Add an assistant message
   */
  const addAssistantMessage = React.useCallback((
    content: string,
    metadata?: MessageMetadata
  ): boolean => {
    const memory = getMemory();
    const result = memory.addMessage('assistant', content, metadata);

    if (result.success) {
      setVersion(v => v + 1);
      persistToStorage();
      if (result.message && onMessageAdded) {
        onMessageAdded(result.message);
      }
    }

    return result.success;
  }, [getMemory, persistToStorage, onMessageAdded]);

  /**
   * Get messages formatted for API
   */
  const getMessagesForAPI = React.useCallback((systemPrompt?: string): APIMessage[] => {
    const memory = getMemory();
    return memory.getMessagesForAPI(systemPrompt);
  }, [getMemory]);

  /**
   * Clear all messages
   */
  const clearMemory = React.useCallback(() => {
    const memory = getMemory();
    memory.clearSession();
    setVersion(v => v + 1);

    // Clear from storage
    if (persist && typeof window !== 'undefined') {
      try {
        sessionStorage.removeItem(storageKey);
      } catch (error) {
        console.warn('[useChatMemory] Failed to clear storage:', error);
      }
    }

    if (onClear) {
      onClear();
    }
  }, [getMemory, persist, storageKey, onClear]);

  /**
   * Remove the last message
   */
  const removeLastMessage = React.useCallback((): MemoryMessage | undefined => {
    const memory = getMemory();
    const removed = memory.removeLastMessage();

    if (removed) {
      setVersion(v => v + 1);
      persistToStorage();
    }

    return removed;
  }, [getMemory, persistToStorage]);

  /**
   * Get recent messages
   */
  const getRecentMessages = React.useCallback((count: number): MemoryMessage[] => {
    const memory = getMemory();
    return memory.getRecentMessages(count);
  }, [getMemory]);

  // Memoized values
  const messages = React.useMemo(() => {
    return getMemory().getMessages();
  }, [getMemory, version]);

  const stats = React.useMemo(() => {
    return getMemory().getStats();
  }, [getMemory, version]);

  const sessionId = React.useMemo(() => {
    return getMemory().getSessionId();
  }, [getMemory, version]);

  const hasMessages = React.useMemo(() => {
    return getMemory().hasMessages();
  }, [getMemory, version]);

  return {
    messages,
    addUserMessage,
    addAssistantMessage,
    getMessagesForAPI,
    clearMemory,
    removeLastMessage,
    getRecentMessages,
    stats,
    sessionId,
    hasMessages,
  };
}

export default useChatMemory;
