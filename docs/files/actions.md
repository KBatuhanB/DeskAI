# Server Actions Documentation

This document explains Next.js Server Actions.

---

## Server Actions (`actions/`)

Server Actions are functions that run on the server side in Next.js. They are used as an alternative to API routes for form submission and mutation operations.

### `ai-actions.ts`
- **What It Does:** AI-related server-side operations
- **How It Works:**
  - `analyzeTicket(ticketId)`: Analyzes ticket with AI
  - `generateReply(ticketId, context)`: Generates AI response
  - Makes OpenAI API calls server-side
- **Why Created:** To securely perform AI operations server-side

**Example Usage:**
```typescript
// In component
import { analyzeTicket, generateReply } from '@/actions/ai-actions';

// As form action
<form action={analyzeTicket}>
  <input type="hidden" name="ticketId" value={ticket.id} />
  <button type="submit">Analyze</button>
</form>

// Programmatic usage
const result = await analyzeTicket(ticketId);
```

**Functions:**
| Function | Parameters | Return | Description |
|----------|------------|--------|-------------|
| `analyzeTicket` | `ticketId: string` | `AnalysisResult` | Ticket sentiment and category analysis |
| `generateReply` | `ticketId, context` | `string` | AI response text |
| `summarizeTicket` | `ticketId: string` | `string` | Ticket summary |

---

### `auto-analyze-actions.ts`
- **What It Does:** Automatic ticket analysis operations
- **How It Works:**
  - Automatically analyzes new tickets
  - Performs batch analysis
  - Can be triggered by cron job or webhook
- **Why Created:** To reduce need for manual analysis

**Functions:**
| Function | Parameters | Return | Description |
|----------|------------|--------|-------------|
| `autoAnalyzeNewTickets` | - | `void` | Analyzes unanalyzed tickets |
| `batchAnalyze` | `ticketIds[]` | `AnalysisResult[]` | Bulk ticket analysis |
| `scheduleAnalysis` | `ticketId, delay` | `void` | Schedules delayed analysis |

---

### `ticket-actions.ts`
- **What It Does:** Ticket CRUD operations
- **How It Works:**
  - Create, update, delete ticket
  - Change status
  - Change priority
  - Direct database interaction
- **Why Created:** For form-based ticket management

**Functions:**
| Function | Parameters | Return | Description |
|----------|------------|--------|-------------|
| `createTicket` | `FormData` | `Ticket` | Creates new ticket |
| `updateTicket` | `id, FormData` | `Ticket` | Updates ticket |
| `deleteTicket` | `id: string` | `void` | Deletes ticket |
| `updateStatus` | `id, status` | `Ticket` | Changes status |
| `assignTicket` | `id, agentId` | `Ticket` | Assigns agent |
| `closeTicket` | `id, resolution` | `Ticket` | Closes ticket |

---

## Server Actions vs API Routes

| Feature | Server Actions | API Routes |
|---------|---------------|------------|
| Usage | Form actions, mutations | REST API, external access |
| Type Safety | Full TypeScript support | Manual typing |
| Caching | Automatic revalidation | Manual cache control |
| Progressive Enhancement | Works without JS | Requires JavaScript |
| File Upload | FormData support | Multipart handling |

### When to Use Which?

**Use Server Actions for:**
- Form submissions
- Database mutations
- File uploads
- Internal app mutations

**Use API Routes for:**
- External API access
- Streaming responses
- Webhook endpoints
- Third-party integrations

---

## Usage Patterns

### Form Action Pattern
```tsx
// Server action
export async function updateStatus(formData: FormData) {
  'use server';
  const ticketId = formData.get('ticketId');
  const status = formData.get('status');
  // ... database update
  revalidatePath('/dashboard/tickets');
}

// Component
<form action={updateStatus}>
  <input type="hidden" name="ticketId" value={ticket.id} />
  <select name="status">
    <option value="open">Open</option>
    <option value="closed">Closed</option>
  </select>
  <button type="submit">Update</button>
</form>
```

### Programmatic Pattern
```tsx
// Server action with useTransition
import { useTransition } from 'react';
import { updateTicket } from '@/actions/ticket-actions';

function TicketEditor() {
  const [isPending, startTransition] = useTransition();
  
  const handleUpdate = () => {
    startTransition(async () => {
      await updateTicket(ticketId, newData);
    });
  };
  
  return (
    <button onClick={handleUpdate} disabled={isPending}>
      {isPending ? 'Saving...' : 'Save'}
    </button>
  );
}
```

---

## Error Handling

```typescript
// Server action with error handling
export async function createTicket(formData: FormData) {
  'use server';
  
  try {
    const data = validateTicketData(formData);
    const ticket = await db.tickets.create(data);
    revalidatePath('/dashboard/tickets');
    return { success: true, ticket };
  } catch (error) {
    if (error instanceof ValidationError) {
      return { success: false, error: error.message };
    }
    throw error; // Re-throw unexpected errors
  }
}
```

---

## File Structure

```
actions/
├── ai-actions.ts         # AI-related server actions
├── auto-analyze-actions.ts # Automatic analysis actions
└── ticket-actions.ts      # Ticket CRUD actions
```

---

## Related Documentation
- [API Routes](./api-routes.md) - Alternative to Server Actions
- [Tickets](./app-files.md#tickets-pages) - Where actions are used
