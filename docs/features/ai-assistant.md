# AI Assistant

AI-powered chat assistant for customer support agents.

## Overview

AI Assistant is an interactive chat interface that helps customer support agents prepare professional and empathetic responses. This assistant, powered by OpenAI GPT-4 with RAG (Retrieval-Augmented Generation), can analyze customer messages, suggest response drafts, look up real order data, and provide guidance on support best practices.

## Features

### 1. Interactive Chat Interface

- Real-time streaming responses
- Message history
- Copy functionality
- Clear chat feature

### 2. RAG Integration

The AI Assistant uses Hybrid RAG to provide accurate responses:

| Feature | Description |
|---------|-------------|
| Entity Extraction | Automatically finds order IDs in messages |
| Order Lookup | Fetches real order data from database |
| Semantic Search | Searches knowledge base for policies |
| Intent Routing | Routes queries to appropriate data sources |

### 3. Quick Actions

| Action | Description | Category |
|--------|-------------|----------|
| Order Status Template | Order status response template | Template |
| Delay Apology | Delay apology response | Template |
| Refund Request | Refund request response | Template |
| Analyze Message | Customer message analysis | Analysis |
| Improve Response | Response improvement | Response |
| Escalation Check | Escalation requirement check | Analysis |
| Lookup Order | Look up specific order by ID | Data |
| Search Policies | Search company policies | Data |

### 4. Suggested Prompts

Ready-to-use question suggestions:
- "How should I respond to an angry customer about a lost package?"
- "What's the best way to explain our refund policy?"
- "Help me write a follow-up message for an unresolved ticket"
- And more...

### 5. Activity Tracking

- Sent message count
- AI response count
- Session status

## Usage

### Sending Messages

1. Type your question in the text area
2. Press Enter or click send button
3. Wait for AI response

### Keyboard Shortcuts

| Shortcut | Function |
|----------|----------|
| Enter | Send message |
| Shift + Enter | New line |

### Using Quick Actions

1. Select an action from the Quick Actions panel on the right
2. Related prompt is automatically added to text area
3. Edit if needed and send

## Technical Details

### File Location
```
app/dashboard/ai/page.tsx
```

### API Endpoint
```
POST /api/ai/chat
```

### Request Format
```typescript
interface ChatRequest {
  message: string;
  context?: 'support_assistant' | 'general';
}
```

### Response Format
- Streaming text response (on success)
- JSON error response (on error)

## RAG Pipeline

The AI Assistant uses the following RAG pipeline:

```
1. User Message
   ↓
2. Entity Extraction (find order IDs)
   ↓
3. Intent Detection (tracking, policy, general)
   ↓
4. Data Retrieval
   ├── Structured: Database lookup for orders
   └── Semantic: Vector search for policies
   ↓
5. Context Building
   ↓
6. AI Generation with RAG Context
   ↓
7. Streaming Response
```

## Security Features

### Input Sanitization
```typescript
import { sanitizeInput, sanitizeForDisplay } from "@/lib/utils/sanitize"
```

- XSS protection
- HTML entity escaping
- Control character cleaning

### Rate Limiting

- Daily API usage limit
- Cost control with cost tracker

### Error Handling

- Safe error messages (API key hiding)
- User-friendly error display
- Fallback responses

## System Prompt

AI Assistant takes on this role:
- Help write professional customer responses
- Analyze customer message sentiment
- Provide guidance for difficult situations
- Offer response improvement suggestions
- Share customer service best practices
- **Always respond in English**

**Important Rule**: Never use competitor brand names (FedEx, UPS, DHL), always say "NovaLogistics" or "our service".

## Test Coverage

```
tests/unit/ai-assistant-page.test.tsx
tests/unit/ai-chat-api.test.ts
```

### Test Categories

**Page Tests:**
- Render tests
- Input handling
- Quick actions
- Message sending
- Error handling
- Clear chat
- Copy functionality
- Keyboard navigation
- Suggested prompts

**API Tests:**
- Input validation
- OpenAI configuration
- Rate limiting
- Success response
- Input sanitization
- Error handling
- Context parameter
- RAG integration

## UI Components

Newly added UI components:

```
components/ui/scroll-area.tsx - Scrollable area
components/ui/avatar.tsx - Avatar/profile image
```

These components use Radix UI primitives:
```bash
npm install @radix-ui/react-scroll-area @radix-ui/react-avatar
```

## Performance

1. **Streaming Responses**: Tokens are shown instantly
2. **Debounced Input**: Prevents unnecessary re-renders
3. **Memoized Components**: Chat messages are optimized
4. **Auto-scroll**: Automatic scrolling to new messages

## Future Improvements

- [ ] Conversation context (remember previous messages)
- [ ] Template saving
- [ ] Multi-language support
- [ ] Response rating system
- [ ] Expand keyboard shortcuts
