# Server Actions

Server Actions are functions that run on the server but can be called from client components.

## What Are Server Actions?

Server Actions let you write backend code that client components can call directly, without creating API endpoints.

**Benefits:**
- No need to create API routes
- Type-safe (TypeScript)
- Automatic revalidation
- Simpler code

## Ticket Actions

**File:** `actions/ticket-actions.ts`

### updateTicketStatus

**Purpose:** Change ticket status

**Function:**
```typescript
async function updateTicketStatus(
  ticketId: string, 
  status: TicketStatus
)
```

**Usage:**
```typescript
'use client'

import { updateTicketStatus } from '@/actions/ticket-actions'

function TicketDetail({ ticketId }) {
  const handleResolve = async () => {
    await updateTicketStatus(ticketId, 'RESOLVED')
    // Page automatically refreshes
  }
  
  return <Button onClick={handleResolve}>Resolve</Button>
}
```

**What it does:**
1. Validates input
2. Updates Supabase
3. Revalidates cache
4. Returns success/error

---

### updateTicketPriority

**Purpose:** Change ticket priority

**Function:**
```typescript
async function updateTicketPriority(
  ticketId: string,
  priority: 'low' | 'normal' | 'high' | 'urgent'
)
```

**Usage:**
```typescript
await updateTicketPriority(ticketId, 'urgent')
```

---

### createTicket

**Purpose:** Create new ticket

**Function:**
```typescript
async function createTicket(data: {
  customerName: string
  customerEmail: string
  message: string
})
```

**Usage:**
```typescript
const result = await createTicket({
  customerName: 'John Doe',
  customerEmail: 'john@example.com',
  message: 'I need help with my order'
})

if (result.success) {
  console.log('Created:', result.ticketId)
}
```

---

## AI Actions

**File:** `actions/ai-actions.ts`

### analyzeSentiment

**Purpose:** Get AI sentiment analysis

**Function:**
```typescript
async function analyzeSentiment(
  messageText: string
): Promise<SentimentResult>
```

**Returns:**
```typescript
{
  sentiment: 'ANGRY' | 'NEUTRAL' | 'SATISFIED' | 'POTENTIAL_CHURN',
  confidence: number,
  reasoning: string
}
```

**Usage:**
```typescript
const result = await analyzeSentiment("I'm very disappointed!")

// Returns:
// {
//   sentiment: 'ANGRY',
//   confidence: 0.95,
//   reasoning: 'Strong negative language'
// }
```

---

### detectPriority

**Purpose:** Calculate ticket priority with RAG

**Function:**
```typescript
async function detectPriority(
  messageText: string,
  ticketId?: string
)
```

**What it does:**
1. Extracts order IDs
2. Looks up orders
3. Analyzes order status
4. Overrides priority if needed

**Returns:**
```typescript
{
  priority: 'low' | 'normal' | 'high' | 'urgent',
  confidence: number,
  reasoning: string,
  dataFactors: string[]
}
```

**Usage:**
```typescript
const result = await detectPriority(
  "My order ORD-12345 hasn't arrived"
)

// If order is lost:
// {
//   priority: 'urgent',
//   confidence: 1.0,
//   reasoning: 'Order status is LOST',
//   dataFactors: ['lost_package', 'auto_escalated']
// }
```

---

### generateReply

**Purpose:** Generate AI response (non-streaming)

**Function:**
```typescript
async function generateReply(
  messageText: string,
  ticketId?: string
)
```

**Returns:**
```typescript
{
  reply: string,
  tokensUsed: number,
  cost: number
}
```

**Usage:**
```typescript
const result = await generateReply(
  "Where is my order?",
  "ticket-uuid"
)

console.log(result.reply)
// "Your order is currently in transit..."
```

---

## Error Handling

All server actions return consistent result objects:

**Success:**
```typescript
{
  success: true,
  data: { ... }
}
```

**Error:**
```typescript
{
  success: false,
  error: "Error message"
}
```

**Usage pattern:**
```typescript
const result = await updateTicketStatus(id, status)

if (!result.success) {
  // Show error to user
  toast.error(result.error)
  return
}

// Continue with success case
toast.success('Updated successfully')
```

## Revalidation

Server Actions automatically revalidate cached data.

**How it works:**
```typescript
'use server'

import { revalidatePath } from 'next/cache'

export async function updateTicket(id, data) {
  // Update database
  await supabase.from('Mail').update(data).eq('id', id)
  
  // Revalidate pages that show this data
  revalidatePath('/dashboard/tickets')
  revalidatePath(`/dashboard/tickets/${id}`)
  
  return { success: true }
}
```

After calling this action, Next.js will:
1. Clear cache for those paths
2. Refetch data on next request
3. Show updated data to user

## Client Usage Pattern

### With React Hook

```typescript
'use client'

import { useState } from 'react'
import { updateTicketStatus } from '@/actions/ticket-actions'

function TicketActions({ ticketId }) {
  const [loading, setLoading] = useState(false)
  
  const handleResolve = async () => {
    setLoading(true)
    
    try {
      const result = await updateTicketStatus(ticketId, 'RESOLVED')
      
      if (result.success) {
        toast.success('Ticket resolved!')
      } else {
        toast.error(result.error)
      }
    } catch (error) {
      toast.error('Something went wrong')
    } finally {
      setLoading(false)
    }
  }
  
  return (
    <Button onClick={handleResolve} disabled={loading}>
      {loading ? 'Resolving...' : 'Resolve Ticket'}
    </Button>
  )
}
```

### With Form

```typescript
'use client'

import { createTicket } from '@/actions/ticket-actions'

function NewTicketForm() {
  async function handleSubmit(formData: FormData) {
    const result = await createTicket({
      customerName: formData.get('name') as string,
      customerEmail: formData.get('email') as string,
      message: formData.get('message') as string
    })
    
    if (result.success) {
      router.push('/dashboard/tickets')
    }
  }
  
  return (
    <form action={handleSubmit}>
      <input name="name" required />
      <input name="email" type="email" required />
      <textarea name="message" required />
      <button type="submit">Submit</button>
    </form>
  )
}
```

## Security

### Input Validation

Always validate inputs:

```typescript
'use server'

import { z } from 'zod'

const schema = z.object({
  customerName: z.string().min(1),
  customerEmail: z.string().email(),
  message: z.string().min(10)
})

export async function createTicket(data: unknown) {
  // Validate
  const validated = schema.parse(data)
  
  // Safe to use
  await supabase.from('Mail').insert(validated)
}
```

### Authentication (Future)

```typescript
'use server'

import { getSession } from '@/lib/auth'

export async function deleteTicket(id: string) {
  const session = await getSession()
  
  if (!session) {
    return { success: false, error: 'Unauthorized' }
  }
  
  // Allow action
}
```

## Best Practices

1. **Always return result objects**
   ```typescript
   return { success: true, data }
   // or
   return { success: false, error: message }
   ```

2. **Validate all inputs**
   ```typescript
   const validated = schema.parse(input)
   ```

3. **Revalidate after mutations**
   ```typescript
   revalidatePath('/relevant/path')
   ```

4. **Handle errors gracefully**
   ```typescript
   try {
     // action
   } catch (error) {
     return { success: false, error: error.message }
   }
   ```

5. **Keep actions focused**
   - One action = one operation
   - Don't combine multiple updates

---

## Auth Actions

**File:** `actions/auth-actions.ts`

### loginAction

**Purpose:** Authenticate user and create session

**Function:**
```typescript
async function loginAction(credentials: {
  email: string;
  password: string;
}): Promise<{ success: boolean; error?: string }>
```

**Usage:**
```typescript
const result = await loginAction({
  email: 'user@example.com',
  password: 'SecurePass123'
});

if (result.success) {
  // User is logged in, redirect to dashboard
}
```

**What it does:**
1. Validates email format
2. Looks up user in database
3. Verifies password hash
4. Creates session in Supabase
5. Sets HTTP-only cookie

---

### logoutAction

**Purpose:** End user session

**Function:**
```typescript
async function logoutAction(): Promise<void>
```

**Usage:**
```typescript
await logoutAction();
// Redirects to /login automatically
```

**What it does:**
1. Deletes session from Supabase
2. Clears session cookie
3. Redirects to login page

---

### getCurrentUserAction

**Purpose:** Get currently logged-in user

**Function:**
```typescript
async function getCurrentUserAction(): Promise<User | null>
```

**Returns:** User object or null if not authenticated

---

### getUserProfileAction

**Purpose:** Get user with performance stats

**Function:**
```typescript
async function getUserProfileAction(
  userId?: string
): Promise<UserWithStats | null>
```

**Usage:**
```typescript
// Get own profile
const myProfile = await getUserProfileAction();

// Get specific user's profile
const userProfile = await getUserProfileAction('user-uuid');
```

**Returns:**
```typescript
{
  id: string,
  email: string,
  name: string,
  role: 'admin' | 'agent',
  department: string,
  // ... other user fields
  stats: {
    tickets_resolved: number,
    tickets_assigned: number,
    avg_resolution_time_minutes: number | null,
    // ... other stats
  }
}
```

---

### createUserAction (Admin Only)

**Purpose:** Create a new user account

**Function:**
```typescript
async function createUserAction(userData: {
  email: string;
  password: string;
  name: string;
  role: 'admin' | 'agent';
  department: string;
  phone?: string;
}): Promise<{ success: boolean; user?: User; error?: string }>
```

**Usage:**
```typescript
const result = await createUserAction({
  email: 'newuser@company.com',
  password: 'SecurePass123',
  name: 'John Doe',
  role: 'agent',
  department: 'Customer Service'
});

if (result.success) {
  console.log('Created:', result.user);
}
```

**Security:**
- Requires admin role
- Validates password strength
- Checks for duplicate email
- Auto-initializes user stats

---

### updateUserAction (Admin Only)

**Purpose:** Update user details

**Function:**
```typescript
async function updateUserAction(
  id: string,
  data: Partial<{
    name: string;
    department: string;
    phone: string;
  }>
): Promise<{ success: boolean; user?: User; error?: string }>
```

---

### deleteUserAction (Admin Only)

**Purpose:** Delete a user account

**Function:**
```typescript
async function deleteUserAction(
  id: string
): Promise<{ success: boolean; error?: string }>
```

**Security:**
- Requires admin role
- Cannot delete own account
- Cascades to delete user_stats and sessions

---

### updateUserRoleAction (Admin Only)

**Purpose:** Change user role

**Function:**
```typescript
async function updateUserRoleAction(
  id: string,
  role: 'admin' | 'agent'
): Promise<{ success: boolean; error?: string }>
```

**Security:**
- Requires admin role
- Cannot change own role

---

### getAllUsersAction (Admin Only)

**Purpose:** List all users

**Function:**
```typescript
async function getAllUsersAction(): Promise<User[]>
```

**Security:**
- Requires admin role

---

## Next Steps

- See [API Endpoints](./endpoints.md) for read operations
- Check [Data Flow](../architecture/data-flow.md) for database details
- Learn about [AI Integration](../features/ai-integration/overview.md)
- Read [Authentication](../features/authentication.md) for full auth docs
