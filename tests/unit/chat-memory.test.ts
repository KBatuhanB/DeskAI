/**
 * Chat Memory System Tests
 *
 * Tests for the ChatMemoryManager class and related utilities
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  ChatMemoryManager,
  createChatMemory,
  estimateTokens,
  generateMessageId,
  generateSessionId,
} from '@/lib/ai/memory';
import type { MemoryConfig, MemoryMessage } from '@/lib/ai/memory';

describe('ChatMemoryManager', () => {
  let memory: ChatMemoryManager;
  let defaultConfig: MemoryConfig;

  beforeEach(() => {
    defaultConfig = {
      maxMessages: 20,
      maxTokens: 4000,
      includeSystemMessages: false,
      minRecentMessages: 4,
    };
    memory = new ChatMemoryManager(defaultConfig);
  });

  describe('Message Management', () => {
    it('should add user messages correctly', () => {
      const id = memory.addMessage('user', 'Hello, how are you?');

      expect(id).toBeTruthy();
      const messages = memory.getMessages();
      expect(messages).toHaveLength(1);
      expect(messages[0].role).toBe('user');
      expect(messages[0].content).toBe('Hello, how are you?');
    });

    it('should add assistant messages correctly', () => {
      const id = memory.addMessage('assistant', 'I am doing well, thank you!');

      expect(id).toBeTruthy();
      const messages = memory.getMessages();
      expect(messages).toHaveLength(1);
      expect(messages[0].role).toBe('assistant');
    });

    it('should add system messages correctly', () => {
      const id = memory.addMessage('system', 'You are a helpful assistant');

      expect(id).toBeTruthy();
      const messages = memory.getMessages();
      expect(messages).toHaveLength(1);
      expect(messages[0].role).toBe('system');
    });

    it('should maintain message order', () => {
      memory.addMessage('user', 'First');
      memory.addMessage('assistant', 'Second');
      memory.addMessage('user', 'Third');

      const messages = memory.getMessages();
      expect(messages[0].content).toBe('First');
      expect(messages[1].content).toBe('Second');
      expect(messages[2].content).toBe('Third');
    });

    it('should get last N messages', () => {
      memory.addMessage('user', 'Message 1');
      memory.addMessage('assistant', 'Message 2');
      memory.addMessage('user', 'Message 3');
      memory.addMessage('assistant', 'Message 4');
      memory.addMessage('user', 'Message 5');

      const lastThree = memory.getRecentMessages(3);
      expect(lastThree).toHaveLength(3);
      expect(lastThree[0].content).toBe('Message 3');
      expect(lastThree[2].content).toBe('Message 5');
    });

    it('should remove last message', () => {
      memory.addMessage('user', 'Keep');
      memory.addMessage('assistant', 'Remove');

      memory.removeLastMessage();
      const messages = memory.getMessages();
      expect(messages).toHaveLength(1);
      expect(messages[0].content).toBe('Keep');
    });
  });

  describe('Input Sanitization', () => {
    it('should sanitize HTML tags', () => {
      memory.addMessage('user', '<script>alert("xss")</script>Hello');

      const messages = memory.getMessages();
      expect(messages[0].content).not.toContain('<script>');
      expect(messages[0].content).not.toContain('</script>');
    });

    it('should preserve safe content', () => {
      const safeContent = 'Hello, how are you today?';
      memory.addMessage('user', safeContent);

      const messages = memory.getMessages();
      expect(messages[0].content).toBe(safeContent);
    });

    it('should trim whitespace', () => {
      memory.addMessage('user', '  Hello World  ');

      const messages = memory.getMessages();
      expect(messages[0].content).toBe('Hello World');
    });

    it('should handle special characters', () => {
      const content = "What's the status of order #12345?";
      memory.addMessage('user', content);

      const messages = memory.getMessages();
      expect(messages[0].content).toBe(content);
    });
  });

  describe('Automatic Pruning', () => {
    it('should prune messages when maxMessages is exceeded', () => {
      const smallConfig: MemoryConfig = {
        ...defaultConfig,
        maxMessages: 5,
        minRecentMessages: 2,
      };
      memory = new ChatMemoryManager(smallConfig);

      // Add 7 messages
      for (let i = 1; i <= 7; i++) {
        memory.addMessage('user', `Message ${i}`);
      }

      const messages = memory.getMessages();
      expect(messages.length).toBeLessThanOrEqual(5);
    });

    it('should keep minimum recent messages', () => {
      const smallConfig: MemoryConfig = {
        ...defaultConfig,
        maxMessages: 3,
        minRecentMessages: 2,
        maxTokens: 100,
      };
      memory = new ChatMemoryManager(smallConfig);

      memory.addMessage('user', 'A'.repeat(50));
      memory.addMessage('assistant', 'B'.repeat(50));
      memory.addMessage('user', 'C'.repeat(50));

      const messages = memory.getMessages();
      expect(messages.length).toBeGreaterThanOrEqual(2);
    });

    it('should prune by token count', () => {
      const smallConfig: MemoryConfig = {
        ...defaultConfig,
        maxMessages: 20,
        maxTokens: 100, // Very small token limit
        minRecentMessages: 1,
      };
      memory = new ChatMemoryManager(smallConfig);

      // Add messages that exceed token limit
      for (let i = 1; i <= 5; i++) {
        memory.addMessage('user', 'A'.repeat(100)); // Each ~25 tokens
      }

      const stats = memory.getStats();
      expect(stats.totalTokens).toBeLessThanOrEqual(110); // With 10% buffer
    });
  });

  describe('API Message Format', () => {
    it('should format messages for API correctly', () => {
      memory.addMessage('user', 'Hello');
      memory.addMessage('assistant', 'Hi there!');

      const apiMessages = memory.getMessagesForAPI();
      expect(apiMessages).toHaveLength(2);
      expect(apiMessages[0]).toEqual({ role: 'user', content: 'Hello' });
      expect(apiMessages[1]).toEqual({ role: 'assistant', content: 'Hi there!' });
    });

    it('should include system prompt when provided', () => {
      memory.addMessage('user', 'Hello');

      const systemPrompt = 'You are a helpful assistant';
      const apiMessages = memory.getMessagesForAPI(systemPrompt);

      expect(apiMessages[0]).toEqual({ role: 'system', content: systemPrompt });
      expect(apiMessages).toHaveLength(2);
    });

    it('should filter system messages when configured', () => {
      memory = new ChatMemoryManager({
        ...defaultConfig,
        includeSystemMessages: false,
      });

      memory.addMessage('system', 'System message');
      memory.addMessage('user', 'Hello');

      const apiMessages = memory.getMessagesForAPI();
      expect(apiMessages).toHaveLength(1);
      expect(apiMessages[0].role).toBe('user');
    });

    it('should include system messages when configured', () => {
      memory = new ChatMemoryManager({
        ...defaultConfig,
        includeSystemMessages: true,
      });

      memory.addMessage('system', 'System message');
      memory.addMessage('user', 'Hello');

      const apiMessages = memory.getMessagesForAPI();
      expect(apiMessages).toHaveLength(2);
    });
  });

  describe('Statistics', () => {
    it('should calculate message counts correctly', () => {
      memory.addMessage('user', 'User 1');
      memory.addMessage('assistant', 'Assistant 1');
      memory.addMessage('user', 'User 2');
      memory.addMessage('assistant', 'Assistant 2');
      memory.addMessage('system', 'System');

      const stats = memory.getStats();
      expect(stats.messageCount).toBe(5);
      expect(stats.userMessageCount).toBe(2);
      expect(stats.assistantMessageCount).toBe(2);
    });

    it('should estimate tokens correctly', () => {
      const longMessage = 'A'.repeat(400); // ~100 tokens
      memory.addMessage('user', longMessage);

      const stats = memory.getStats();
      expect(stats.totalTokens).toBeGreaterThan(90);
      expect(stats.totalTokens).toBeLessThan(120);
    });

    it('should track session age', () => {
      const stats = memory.getStats();
      expect(stats.sessionAge).toBeGreaterThanOrEqual(0);
    });

    it('should have hasMessages property', () => {
      expect(memory.hasMessages()).toBe(false);

      memory.addMessage('user', 'Hello');
      expect(memory.hasMessages()).toBe(true);
    });
  });

  describe('Session Management', () => {
    it('should clear session', () => {
      memory.addMessage('user', 'Hello');
      memory.addMessage('assistant', 'Hi');

      memory.clearSession();

      expect(memory.getMessages()).toHaveLength(0);
      expect(memory.hasMessages()).toBe(false);
    });

    it('should export and import session', () => {
      memory.addMessage('user', 'Hello');
      memory.addMessage('assistant', 'Hi there!');

      const exported = memory.exportSession();
      expect(exported).toBeTruthy();

      // Create new memory and import
      const newMemory = new ChatMemoryManager(defaultConfig);
      newMemory.importSession(exported);

      const messages = newMemory.getMessages();
      expect(messages).toHaveLength(2);
      expect(messages[0].content).toBe('Hello');
    });

    it('should generate unique session IDs', () => {
      const exported1 = memory.exportSession();
      memory.clearSession();
      const exported2 = memory.exportSession();

      const session1 = JSON.parse(exported1);
      const session2 = JSON.parse(exported2);

      expect(session1.sessionId).not.toBe(session2.sessionId);
    });

    it('should preserve session ID on import', () => {
      memory.addMessage('user', 'Test');
      const exported = memory.exportSession();
      const originalSession = JSON.parse(exported);

      const newMemory = new ChatMemoryManager(defaultConfig);
      newMemory.importSession(exported);
      const newExported = newMemory.exportSession();
      const newSession = JSON.parse(newExported);

      expect(newSession.sessionId).toBe(originalSession.sessionId);
    });

    it('should handle invalid import gracefully', () => {
      expect(() => {
        memory.importSession('invalid json');
      }).not.toThrow();

      expect(memory.hasMessages()).toBe(false);
    });

    it('should handle null/empty import', () => {
      expect(() => {
        memory.importSession('');
      }).not.toThrow();

      expect(() => {
        memory.importSession('null');
      }).not.toThrow();
    });
  });
});

describe('Utility Functions', () => {
  describe('estimateTokens', () => {
    it('should estimate tokens for short text', () => {
      const tokens = estimateTokens('Hello');
      expect(tokens).toBeGreaterThan(0);
      expect(tokens).toBeLessThan(10);
    });

    it('should estimate tokens for long text', () => {
      const text = 'A'.repeat(400); // ~100 tokens
      const tokens = estimateTokens(text);
      expect(tokens).toBeGreaterThanOrEqual(90);
      expect(tokens).toBeLessThanOrEqual(120);
    });

    it('should handle empty string', () => {
      const tokens = estimateTokens('');
      expect(tokens).toBe(0);
    });

    it('should include buffer', () => {
      const text = 'A'.repeat(40); // 10 tokens without buffer
      const tokens = estimateTokens(text);
      expect(tokens).toBeGreaterThan(10); // Should be ~11 with 10% buffer
    });
  });

  describe('generateMessageId', () => {
    it('should generate unique IDs', () => {
      const id1 = generateMessageId();
      const id2 = generateMessageId();
      expect(id1).not.toBe(id2);
    });

    it('should have correct prefix', () => {
      const id = generateMessageId();
      expect(id).toMatch(/^mem-/);
    });
  });

  describe('generateSessionId', () => {
    it('should generate unique IDs', () => {
      const id1 = generateSessionId();
      const id2 = generateSessionId();
      expect(id1).not.toBe(id2);
    });

    it('should have correct prefix', () => {
      const id = generateSessionId();
      expect(id).toMatch(/^session-/);
    });
  });

  describe('createChatMemory', () => {
    it('should create memory with default config', () => {
      const memory = createChatMemory();
      expect(memory).toBeInstanceOf(ChatMemoryManager);
    });

    it('should create memory with custom config', () => {
      const memory = createChatMemory({
        maxMessages: 10,
        maxTokens: 2000,
      });

      // Add 15 messages
      for (let i = 0; i < 15; i++) {
        memory.addMessage('user', `Message ${i}`);
      }

      expect(memory.getMessages().length).toBeLessThanOrEqual(10);
    });
  });
});

describe('Edge Cases', () => {
  let memory: ChatMemoryManager;

  beforeEach(() => {
    memory = new ChatMemoryManager({
      maxMessages: 20,
      maxTokens: 4000,
      includeSystemMessages: false,
      minRecentMessages: 4,
    });
  });

  it('should handle empty memory operations', () => {
    expect(memory.getMessages()).toEqual([]);
    expect(memory.getRecentMessages(5)).toEqual([]);
    expect(memory.hasMessages()).toBe(false);

    // Should not throw
    memory.removeLastMessage();
    memory.clearSession();
  });

  it('should handle very long messages', () => {
    const longContent = 'A'.repeat(10000);
    memory.addMessage('user', longContent);

    const messages = memory.getMessages();
    expect(messages).toHaveLength(1);
    expect(messages[0].content.length).toBeLessThanOrEqual(10000);
  });

  it('should handle unicode content', () => {
    const unicodeContent = '你好世界 🌍 مرحبا Привет';
    memory.addMessage('user', unicodeContent);

    const messages = memory.getMessages();
    expect(messages[0].content).toBe(unicodeContent);
  });

  it('should handle newlines in content', () => {
    const multilineContent = 'Line 1\nLine 2\nLine 3';
    memory.addMessage('user', multilineContent);

    const messages = memory.getMessages();
    // Sanitization normalizes whitespace, converting newlines to spaces
    expect(messages[0].content).toBe('Line 1 Line 2 Line 3');
  });

  it('should handle rapid message additions', () => {
    for (let i = 0; i < 100; i++) {
      memory.addMessage('user', `Message ${i}`);
    }

    expect(memory.getMessages().length).toBeLessThanOrEqual(20);
  });

  it('should handle alternating clear and add', () => {
    memory.addMessage('user', 'First');
    memory.clearSession();
    memory.addMessage('user', 'Second');
    memory.clearSession();
    memory.addMessage('user', 'Third');

    const messages = memory.getMessages();
    expect(messages).toHaveLength(1);
    expect(messages[0].content).toBe('Third');
  });
});

describe('API History Validation', () => {
  // These tests simulate the validation that happens in the API

  const validateHistory = (
    history: unknown
  ): Array<{ role: string; content: string }> | null => {
    if (!Array.isArray(history)) return null;

    const maxHistoryMessages = 20;
    const maxMessageLength = 5000;

    return history
      .slice(-maxHistoryMessages)
      .filter(
        (msg): msg is { role: string; content: string } =>
          msg &&
          typeof msg === 'object' &&
          'role' in msg &&
          'content' in msg &&
          (msg.role === 'user' || msg.role === 'assistant') &&
          typeof msg.content === 'string'
      )
      .map((msg) => ({
        role: msg.role,
        content: msg.content
          .replace(/<[^>]*>/g, '')
          .trim()
          .slice(0, maxMessageLength),
      }));
  };

  it('should validate valid history', () => {
    const history = [
      { role: 'user', content: 'Hello' },
      { role: 'assistant', content: 'Hi!' },
    ];

    const result = validateHistory(history);
    expect(result).toHaveLength(2);
  });

  it('should reject non-array history', () => {
    expect(validateHistory('not an array')).toBeNull();
    expect(validateHistory({ role: 'user' })).toBeNull();
    expect(validateHistory(null)).toBeNull();
  });

  it('should filter invalid roles', () => {
    const history = [
      { role: 'user', content: 'Valid' },
      { role: 'system', content: 'Invalid' },
      { role: 'admin', content: 'Invalid' },
      { role: 'assistant', content: 'Valid' },
    ];

    const result = validateHistory(history);
    expect(result).toHaveLength(2);
    expect(result?.map((m) => m.role)).toEqual(['user', 'assistant']);
  });

  it('should filter messages without content', () => {
    const history = [
      { role: 'user', content: 'Valid' },
      { role: 'user' },
      { role: 'assistant', content: null },
      { role: 'assistant', content: 'Valid' },
    ];

    const result = validateHistory(history);
    expect(result).toHaveLength(2);
  });

  it('should limit history length', () => {
    const history = Array.from({ length: 30 }, (_, i) => ({
      role: i % 2 === 0 ? 'user' : 'assistant',
      content: `Message ${i}`,
    }));

    const result = validateHistory(history);
    expect(result).toHaveLength(20);
    expect(result?.[0].content).toBe('Message 10'); // Takes last 20
  });

  it('should sanitize HTML in content', () => {
    const history = [
      { role: 'user', content: '<script>alert("xss")</script>Hello' },
    ];

    const result = validateHistory(history);
    expect(result?.[0].content).not.toContain('<script>');
    expect(result?.[0].content).toContain('Hello');
  });

  it('should truncate long messages', () => {
    const history = [{ role: 'user', content: 'A'.repeat(10000) }];

    const result = validateHistory(history);
    expect(result?.[0].content.length).toBeLessThanOrEqual(5000);
  });

  it('should handle empty history', () => {
    const result = validateHistory([]);
    expect(result).toEqual([]);
  });
});
