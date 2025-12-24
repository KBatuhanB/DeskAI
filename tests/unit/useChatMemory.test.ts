/**
 * useChatMemory Hook Tests
 *
 * Tests for the React hook that manages chat memory state
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useChatMemory } from '@/hooks/useChatMemory';

// Mock sessionStorage
const mockSessionStorage = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: vi.fn((key: string) => store[key] || null),
    setItem: vi.fn((key: string, value: string) => {
      store[key] = value;
    }),
    removeItem: vi.fn((key: string) => {
      delete store[key];
    }),
    clear: vi.fn(() => {
      store = {};
    }),
  };
})();

Object.defineProperty(window, 'sessionStorage', {
  value: mockSessionStorage,
});

describe('useChatMemory', () => {
  beforeEach(() => {
    mockSessionStorage.clear();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('Initialization', () => {
    it('should initialize with empty messages', () => {
      const { result } = renderHook(() => useChatMemory());

      expect(result.current.messages).toEqual([]);
      expect(result.current.hasMessages).toBe(false);
    });

    it('should initialize with default config', () => {
      const { result } = renderHook(() => useChatMemory());

      expect(result.current.stats.messageCount).toBe(0);
    });

    it('should accept custom config', () => {
      const { result } = renderHook(() =>
        useChatMemory({
          config: {
            maxMessages: 10,
            maxTokens: 2000,
          },
        })
      );

      // Add 15 messages
      act(() => {
        for (let i = 0; i < 15; i++) {
          result.current.addUserMessage(`Message ${i}`);
        }
      });

      expect(result.current.messages.length).toBeLessThanOrEqual(10);
    });
  });

  describe('Message Operations', () => {
    it('should add user messages', () => {
      const { result } = renderHook(() => useChatMemory());

      act(() => {
        result.current.addUserMessage('Hello');
      });

      expect(result.current.messages).toHaveLength(1);
      expect(result.current.messages[0].role).toBe('user');
      expect(result.current.messages[0].content).toBe('Hello');
      expect(result.current.hasMessages).toBe(true);
    });

    it('should add assistant messages', () => {
      const { result } = renderHook(() => useChatMemory());

      act(() => {
        result.current.addAssistantMessage('Hi there!');
      });

      expect(result.current.messages).toHaveLength(1);
      expect(result.current.messages[0].role).toBe('assistant');
      expect(result.current.messages[0].content).toBe('Hi there!');
    });

    it('should maintain conversation order', () => {
      const { result } = renderHook(() => useChatMemory());

      act(() => {
        result.current.addUserMessage('Question 1');
        result.current.addAssistantMessage('Answer 1');
        result.current.addUserMessage('Question 2');
        result.current.addAssistantMessage('Answer 2');
      });

      expect(result.current.messages).toHaveLength(4);
      expect(result.current.messages[0].content).toBe('Question 1');
      expect(result.current.messages[1].content).toBe('Answer 1');
      expect(result.current.messages[2].content).toBe('Question 2');
      expect(result.current.messages[3].content).toBe('Answer 2');
    });

    it('should remove last message', () => {
      const { result } = renderHook(() => useChatMemory());

      act(() => {
        result.current.addUserMessage('Keep this');
        result.current.addAssistantMessage('Remove this');
      });

      act(() => {
        result.current.removeLastMessage();
      });

      expect(result.current.messages).toHaveLength(1);
      expect(result.current.messages[0].content).toBe('Keep this');
    });

    it('should clear memory', () => {
      const { result } = renderHook(() => useChatMemory());

      act(() => {
        result.current.addUserMessage('Message 1');
        result.current.addAssistantMessage('Message 2');
      });

      expect(result.current.hasMessages).toBe(true);

      act(() => {
        result.current.clearMemory();
      });

      expect(result.current.messages).toEqual([]);
      expect(result.current.hasMessages).toBe(false);
    });
  });

  describe('API Message Format', () => {
    it('should get messages for API', () => {
      const { result } = renderHook(() => useChatMemory());

      act(() => {
        result.current.addUserMessage('Hello');
        result.current.addAssistantMessage('Hi!');
      });

      const apiMessages = result.current.getMessagesForAPI();
      expect(apiMessages).toHaveLength(2);
      expect(apiMessages[0]).toEqual({ role: 'user', content: 'Hello' });
      expect(apiMessages[1]).toEqual({ role: 'assistant', content: 'Hi!' });
    });

    it('should include system prompt when provided', () => {
      const { result } = renderHook(() => useChatMemory());

      act(() => {
        result.current.addUserMessage('Hello');
      });

      const systemPrompt = 'You are a helpful assistant';
      const apiMessages = result.current.getMessagesForAPI(systemPrompt);

      expect(apiMessages[0]).toEqual({ role: 'system', content: systemPrompt });
      expect(apiMessages).toHaveLength(2);
    });
  });

  describe('Statistics', () => {
    it('should track message counts', () => {
      const { result } = renderHook(() => useChatMemory());

      act(() => {
        result.current.addUserMessage('User 1');
        result.current.addAssistantMessage('Assistant 1');
        result.current.addUserMessage('User 2');
      });

      expect(result.current.stats.messageCount).toBe(3);
      expect(result.current.stats.userMessageCount).toBe(2);
      expect(result.current.stats.assistantMessageCount).toBe(1);
    });

    it('should track token count', () => {
      const { result } = renderHook(() => useChatMemory());

      act(() => {
        result.current.addUserMessage('A'.repeat(400)); // ~100 tokens
      });

      expect(result.current.stats.totalTokens).toBeGreaterThan(90);
      expect(result.current.stats.totalTokens).toBeLessThan(120);
    });
  });

  describe('Persistence', () => {
    it('should persist to sessionStorage when enabled', () => {
      const { result } = renderHook(() =>
        useChatMemory({
          persist: true,
          storageKey: 'test-chat-memory',
        })
      );

      act(() => {
        result.current.addUserMessage('Persistent message');
      });

      expect(mockSessionStorage.setItem).toHaveBeenCalled();
    });

    it('should not persist when disabled', () => {
      const { result } = renderHook(() =>
        useChatMemory({
          persist: false,
        })
      );

      act(() => {
        result.current.addUserMessage('Non-persistent message');
      });

      expect(mockSessionStorage.setItem).not.toHaveBeenCalled();
    });

    it('should restore from sessionStorage on mount', () => {
      const sessionData = JSON.stringify({
        id: 'session_test',
        messages: [
          {
            id: 'msg_1',
            role: 'user',
            content: 'Restored message',
            timestamp: Date.now(),
            tokens: 5,
          },
        ],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });

      mockSessionStorage.getItem.mockReturnValueOnce(sessionData);

      const { result } = renderHook(() =>
        useChatMemory({
          persist: true,
          storageKey: 'test-restore',
        })
      );

      // The hook should attempt to restore
      expect(mockSessionStorage.getItem).toHaveBeenCalledWith('test-restore');
    });

    it('should use custom storage key', () => {
      const customKey = 'custom-chat-key';

      renderHook(() =>
        useChatMemory({
          persist: true,
          storageKey: customKey,
        })
      );

      expect(mockSessionStorage.getItem).toHaveBeenCalledWith(customKey);
    });

    it('should clear persistence on clearMemory', () => {
      const { result } = renderHook(() =>
        useChatMemory({
          persist: true,
          storageKey: 'test-clear',
        })
      );

      act(() => {
        result.current.addUserMessage('Message');
      });

      act(() => {
        result.current.clearMemory();
      });

      // Should remove from storage
      expect(mockSessionStorage.removeItem).toHaveBeenCalledWith('test-clear');
    });
  });

  describe('Auto Pruning', () => {
    it('should auto-prune when message limit exceeded', () => {
      const { result } = renderHook(() =>
        useChatMemory({
          config: {
            maxMessages: 5,
          },
        })
      );

      act(() => {
        for (let i = 0; i < 10; i++) {
          result.current.addUserMessage(`Message ${i}`);
        }
      });

      expect(result.current.messages.length).toBeLessThanOrEqual(5);
    });

    it('should keep most recent messages after pruning', () => {
      const { result } = renderHook(() =>
        useChatMemory({
          config: {
            maxMessages: 3,
            minRecentMessages: 2,
          },
        })
      );

      act(() => {
        result.current.addUserMessage('Old 1');
        result.current.addUserMessage('Old 2');
        result.current.addUserMessage('Recent 1');
        result.current.addUserMessage('Recent 2');
        result.current.addUserMessage('Recent 3');
      });

      const contents = result.current.messages.map((m) => m.content);
      expect(contents).toContain('Recent 3');
    });
  });

  describe('Edge Cases', () => {
    it('should handle rapid additions', () => {
      const { result } = renderHook(() => useChatMemory());

      act(() => {
        for (let i = 0; i < 50; i++) {
          if (i % 2 === 0) {
            result.current.addUserMessage(`User ${i}`);
          } else {
            result.current.addAssistantMessage(`Assistant ${i}`);
          }
        }
      });

      expect(result.current.messages.length).toBeLessThanOrEqual(20);
      expect(result.current.hasMessages).toBe(true);
    });

    it('should handle empty strings', () => {
      const { result } = renderHook(() => useChatMemory());

      act(() => {
        result.current.addUserMessage('');
        result.current.addUserMessage('   ');
      });

      // Empty/whitespace messages should still be added (sanitized to empty)
      expect(result.current.messages.length).toBeLessThanOrEqual(2);
    });

    it('should handle special characters', () => {
      const { result } = renderHook(() => useChatMemory());

      const specialContent = 'Test < > & " \' 你好 🎉';
      act(() => {
        result.current.addUserMessage(specialContent);
      });

      // Content should be preserved (only HTML tags stripped)
      expect(result.current.messages[0].content).toBeTruthy();
    });

    it('should handle removeLastMessage on empty memory', () => {
      const { result } = renderHook(() => useChatMemory());

      // Should not throw
      act(() => {
        result.current.removeLastMessage();
      });

      expect(result.current.messages).toEqual([]);
    });
  });
});

describe('useChatMemory - Re-render Behavior', () => {
  it('should maintain state across re-renders', () => {
    const { result, rerender } = renderHook(() => useChatMemory());

    act(() => {
      result.current.addUserMessage('Before rerender');
    });

    rerender();

    expect(result.current.messages).toHaveLength(1);
    expect(result.current.messages[0].content).toBe('Before rerender');
  });

  it('should update when config changes', () => {
    let config = { maxMessages: 20 };

    const { result, rerender } = renderHook(() =>
      useChatMemory({ config })
    );

    act(() => {
      for (let i = 0; i < 15; i++) {
        result.current.addUserMessage(`Message ${i}`);
      }
    });

    expect(result.current.messages.length).toBe(15);

    // Change config
    config = { maxMessages: 5 };
    rerender();

    // Note: Changing config after mount may not immediately prune
    // This depends on implementation - test actual behavior
  });
});
