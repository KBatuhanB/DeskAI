# Chat Memory System

The chat memory system provides conversation history management for the AI Assistant, allowing the AI to maintain context across multiple messages within a session.

## Overview

The memory system remembers the last 20 messages in a conversation, providing context to the AI for more coherent and relevant responses. When a new chat is started (via "New Chat" button), the memory is cleared.

## Features

### 1. Message History

- Stores up to 20 messages (user + assistant)
- Automatically prunes oldest messages when limit is reached
- Token estimation to prevent context overflow
- Session persistence to sessionStorage

### 2. Security

| Feature | Description |
|---------|-------------|
| Input Sanitization | All messages are sanitized before storage |
| Length Limits | Maximum 5000 characters per message |
| History Validation | API validates and sanitizes incoming history |
| Memory Limits | Hard cap of 20 messages and ~4000 tokens |

### 3. Persistence

- Session data persists to browser's sessionStorage
- Automatically restored when page is refreshed
- Cleared when "New Chat" is clicked or browser tab is closed

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    AI Assistant Page                      │
│                                                           │
│  ┌─────────────────────────────────────────────────────┐ │
│  │              useChatMemory Hook                      │ │
│  │  - Manages React state                               │ │
│  │  - Handles persistence                               │ │
│  │  - Provides API interface                            │ │
│  └───────────────────────┬─────────────────────────────┘ │
│                          │                                │
│  ┌───────────────────────▼─────────────────────────────┐ │
│  │           ChatMemoryManager (lib/ai/memory)          │ │
│  │  - Message storage                                   │ │
│  │  - Token estimation                                  │ │
│  │  - Automatic pruning                                 │ │
│  │  - Session serialization                             │ │
│  └───────────────────────┬─────────────────────────────┘ │
└──────────────────────────┼──────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────┐
│                   /api/ai/chat                           │
│  - Receives message + history                            │
│  - Validates and sanitizes history                       │
│  - Builds prompt with conversation context               │
│  - Generates response with full context                  │
└─────────────────────────────────────────────────────────┘
```

## File Structure

```
lib/ai/memory/
├── types.ts          # Type definitions
├── chat-memory.ts    # ChatMemoryManager class
└── index.ts          # Module exports

hooks/
└── useChatMemory.ts  # React hook for memory management

app/api/ai/chat/
└── route.ts          # API with history support
```

## Usage

### In React Components

```tsx
import { useChatMemory } from '@/hooks/useChatMemory';

function ChatComponent() {
  const {
    messages,           // All messages in session
    addUserMessage,     // Add user message
    addAssistantMessage,// Add AI response
    getMessagesForAPI,  // Get formatted history for API
    clearMemory,        // Start new conversation
    stats,              // Memory statistics
    hasMessages,        // Check if chat has messages
  } = useChatMemory({
    config: {
      maxMessages: 20,  // Message limit
      maxTokens: 4000,  // Token limit
    },
    persist: true,      // Save to sessionStorage
  });

  const handleSend = async (content: string) => {
    addUserMessage(content);
    
    // Get history for API (system message excluded)
    const history = getMessagesForAPI().filter(m => m.role !== 'system');
    
    // Send to API with history
    const response = await fetch('/api/ai/chat', {
      method: 'POST',
      body: JSON.stringify({
        message: content,
        history: history.slice(0, -1), // Exclude current message
      }),
    });
    
    // Add response to memory
    const aiResponse = await response.text();
    addAssistantMessage(aiResponse);
  };

  return (
    <div>
      {messages.map(msg => (
        <Message key={msg.id} {...msg} />
      ))}
    </div>
  );
}
```

### Direct Memory Manager Usage

```typescript
import { createChatMemory } from '@/lib/ai/memory';

// Create memory instance
const memory = createChatMemory({
  maxMessages: 20,
  maxTokens: 4000,
});

// Add messages
memory.addMessage('user', 'Hello!');
memory.addMessage('assistant', 'Hi! How can I help?');

// Get messages for API
const apiMessages = memory.getMessagesForAPI(systemPrompt);

// Get statistics
const stats = memory.getStats();
console.log(`Messages: ${stats.messageCount}, Tokens: ${stats.totalTokens}`);

// Export/Import for persistence
const json = memory.exportSession();
memory.importSession(json);

// Clear session
memory.clearSession();
```

## API Integration

### Request Format

```typescript
POST /api/ai/chat
{
  "message": "What is the status of order ORD-12345?",
  "context": "support_assistant",
  "history": [
    { "role": "user", "content": "Hello" },
    { "role": "assistant", "content": "Hi! How can I help you today?" },
    { "role": "user", "content": "I have a question about my order" },
    { "role": "assistant", "content": "Sure, I'd be happy to help with your order." }
  ]
}
```

### History Validation

The API performs these validations on history:

1. **Type Check**: Must be an array
2. **Size Limit**: Maximum 20 messages
3. **Role Validation**: Only 'user' or 'assistant' roles
4. **Content Sanitization**: XSS prevention on all content
5. **Length Limit**: 5000 characters per message

## Memory Configuration

| Option | Default | Description |
|--------|---------|-------------|
| maxMessages | 20 | Maximum messages to retain |
| maxTokens | 4000 | Maximum estimated tokens |
| includeSystemMessages | false | Include system messages in history |
| minRecentMessages | 4 | Minimum messages to always keep |

## Token Estimation

The system estimates tokens using a simple approximation:
- ~4 characters per token (English text)
- 10% buffer for safety

This is conservative to prevent context overflow.

## Automatic Pruning

When limits are exceeded, the system removes oldest messages:

1. **By Message Count**: Removes oldest messages first
2. **By Token Count**: Continues pruning until under token limit
3. **Minimum Retention**: Always keeps at least 4 recent messages

## Session Statistics

```typescript
interface MemoryStats {
  messageCount: number;      // Total messages
  totalTokens: number;       // Estimated tokens
  sessionAge: number;        // Session age in ms
  userMessageCount: number;  // User messages
  assistantMessageCount: number; // AI messages
}
```

## Testing

```
tests/unit/chat-memory.test.ts
```

Tests cover:
- Message addition and retrieval
- Token estimation
- Automatic pruning
- Session persistence
- Input sanitization
- History validation
- Edge cases

## Security Considerations

1. **No Sensitive Data**: Never store sensitive information in memory
2. **Sanitization**: All inputs sanitized before storage and display
3. **Validation**: API validates all incoming history
4. **Limits**: Hard caps prevent memory/token abuse
5. **Session Scope**: Data only persists for current browser session

## Future Improvements

- [ ] Server-side session storage for persistence across devices
- [ ] Conversation summarization for longer context
- [ ] Selective memory (remember important context longer)
- [ ] Export conversation to file
- [ ] Search within conversation history
