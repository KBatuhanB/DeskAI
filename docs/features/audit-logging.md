# Audit Logging System

This document explains the Audit Logging system integrated into DeskAI for tracking system activities, security monitoring, and compliance.

## Overview

The Audit Logging system provides:
- **Activity Tracking**: Records all critical user and system actions
- **Security Monitoring**: Tracks login attempts, unauthorized access, and suspicious activities
- **Compliance**: GDPR-ready audit trail with configurable retention
- **Real-time Analysis**: Dashboard for monitoring system health and user activities

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      User Action                             │
└─────────────────────┬───────────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────┐
│                   Server Action                              │
│  (loginAction, createUserAction, updateTicketAction, etc.)  │
└─────────────────────┬───────────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────┐
│                   Audit Service                              │
│  (lib/services/audit-service.ts)                            │
│  - Fire-and-forget pattern                                   │
│  - Extracts client info (IP, User Agent)                    │
│  - Non-blocking (doesn't slow main operation)               │
└─────────────────────┬───────────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────┐
│                   Audit Queries                              │
│  (lib/db/audit-queries.ts)                                  │
│  - Database operations                                       │
│  - Statistics calculation                                    │
└─────────────────────┬───────────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────┐
│                   audit_logs Table                           │
│  (Supabase PostgreSQL)                                      │
│  - RLS protected (admin only)                               │
│  - Indexed for fast queries                                 │
└─────────────────────────────────────────────────────────────┘
```

## File Structure

```
types/
└── audit.ts                    # Type definitions

lib/
├── db/
│   └── audit-queries.ts        # Database operations
└── services/
    └── audit-service.ts        # Helper functions

actions/
└── audit-actions.ts            # Server actions

app/dashboard/admin/audit-logs/
├── page.tsx                    # Main page (server component)
├── audit-logs-client.tsx       # Client component
└── audit-logs-skeleton.tsx     # Loading skeleton

supabase/migrations/
└── 20260115_audit_logs.sql     # Database migration
```

## Database Setup

### Run Migration

1. Open Supabase Dashboard
2. Go to SQL Editor
3. Copy and run the migration from `supabase/migrations/20260115_audit_logs.sql`

### Table Schema

```sql
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  user_email TEXT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  description TEXT NOT NULL,
  metadata JSONB,
  ip_address INET,
  user_agent TEXT,
  severity TEXT DEFAULT 'info',
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

## Usage

### Automatic Logging

Audit logging is integrated into auth-actions. No manual logging needed for:
- Login success/failure
- Logout
- User creation
- User deletion
- Role changes
- Password changes

### Manual Logging

For custom actions, use the audit service:

```typescript
import { 
  logTicketCreated,
  logTicketStatusChanged,
  logCustomAudit 
} from '@/lib/services/audit-service';

// Log ticket creation
await logTicketCreated(userId, userEmail, ticketId, customerName);

// Log status change
await logTicketStatusChanged(
  userId, 
  userEmail, 
  ticketId, 
  'open', 
  'closed'
);

// Custom log
await logCustomAudit(
  userId,
  userEmail,
  'CUSTOM_ACTION',
  'system',
  null,
  'Custom action performed',
  'info',
  { customData: 'value' }
);
```

## Available Log Functions

### Authentication
| Function | Description |
|----------|-------------|
| `logLoginSuccess` | Successful login |
| `logLoginFailed` | Failed login attempt |
| `logLogout` | User logout |
| `logUnauthorizedAccess` | Unauthorized access attempt |

### User Management
| Function | Description |
|----------|-------------|
| `logUserCreated` | New user created |
| `logUserUpdated` | User profile updated |
| `logUserDeleted` | User deleted |
| `logUserRoleChanged` | User role changed |
| `logPasswordChanged` | Password changed |

### Tickets
| Function | Description |
|----------|-------------|
| `logTicketCreated` | New ticket created |
| `logTicketViewed` | Ticket viewed |
| `logTicketUpdated` | Ticket updated |
| `logTicketStatusChanged` | Status changed |
| `logTicketClosed` | Ticket closed |
| `logTicketDeleted` | Ticket deleted |
| `logTicketAIResponseSent` | AI response sent |

### AI Chat
| Function | Description |
|----------|-------------|
| `logAIChatStarted` | Chat session started |
| `logAISuggestionUsed` | AI suggestion used |

### System
| Function | Description |
|----------|-------------|
| `logSystemError` | System error occurred |
| `logAPIError` | API error occurred |
| `logRateLimitExceeded` | Rate limit exceeded |

## Severity Levels

| Level | Description | Use Case |
|-------|-------------|----------|
| `info` | Normal operations | Login, view, create |
| `warning` | Attention needed | Failed login, delete, role change |
| `error` | Error occurred | System errors, API failures |
| `critical` | Critical issue | Security breach, data corruption |

## Entity Types

| Type | Description |
|------|-------------|
| `user` | User management operations |
| `ticket` | Ticket operations |
| `ai_chat` | AI conversation operations |
| `evaluation` | RAGAS evaluation operations |
| `settings` | System settings changes |
| `auth` | Authentication operations |
| `system` | System-level events |

## Admin UI

### Accessing Audit Logs

1. Login as admin user
2. Navigate to `/dashboard/admin/audit-logs`

### Features

- **Statistics Cards**: Total logs, today's count, warnings, errors
- **Search**: Filter by description or email
- **Filters**: Severity level, entity type
- **Pagination**: Navigate through large datasets
- **Detail View**: Click any row to see full details

### Screenshot

```
┌──────────────────────────────────────────────────────────────┐
│  Audit Logs                                                   │
│  Sistem genelindeki tüm aktiviteleri görüntüleyin            │
├──────────────────────────────────────────────────────────────┤
│  [Total: 1,234]  [Today: 45]  [Warnings: 12]  [Errors: 3]    │
├──────────────────────────────────────────────────────────────┤
│  🔍 Search...  │ Severity ▼ │ Category ▼ │ Clear │ Refresh │
├──────────────────────────────────────────────────────────────┤
│  Date          │ Severity │ Category │ User      │ Action    │
│  15/01/26 14:30│ Info     │ Auth     │ user@...  │ Login...  │
│  15/01/26 14:25│ Warning  │ Auth     │ unknown   │ Failed... │
│  15/01/26 14:20│ Info     │ User     │ admin@... │ Created...│
└──────────────────────────────────────────────────────────────┘
```

## Best Practices

### 1. Don't Log Sensitive Data
```typescript
// ❌ Bad: Logging password
await logCustomAudit(..., { password: 'secret' });

// ✅ Good: Log action only
await logPasswordChanged(userId, email, false);
```

### 2. Use Appropriate Severity
```typescript
// ✅ Info for normal operations
await logLoginSuccess(userId, email); // severity: 'info'

// ✅ Warning for attention-needed
await logLoginFailed(email, reason); // severity: 'warning'

// ✅ Error for failures
await logSystemError(error, context); // severity: 'error'
```

### 3. Fire-and-Forget Pattern
```typescript
// ✅ Correct: Don't await in critical path
logLoginSuccess(userId, email); // No await

// The main operation continues immediately
return { success: true };
```

### 4. Include Context
```typescript
// ✅ Good: Rich context
await logTicketStatusChanged(
  userId,
  userEmail,
  ticketId,
  'open',      // old status
  'closed'    // new status
);

// ❌ Bad: Missing context
await logCustomAudit(..., 'Status changed', ...);
```

## Security Considerations

### Access Control
- Audit logs are **admin-only** (RLS enforced)
- Agents cannot view audit logs
- Service role has full access for server-side operations

### Data Retention
- Default retention: 1 year
- GDPR compliance: `cleanup_old_audit_logs()` function
- Configure retention in production settings

### Immutability
- Audit logs are **append-only**
- No UPDATE or DELETE operations exposed
- Only admin cleanup function can remove old logs

## Performance

### Optimization Strategies
1. **Fire-and-Forget**: Logging doesn't block main operations
2. **Indexes**: Optimized for common queries
3. **Pagination**: Server-side pagination for large datasets
4. **Denormalization**: user_email stored for fast lookup

### Index Coverage
```sql
-- Covered queries
WHERE user_id = ?
WHERE entity_type = ?
WHERE severity = ?
WHERE created_at > ?
WHERE severity = ? AND created_at > ?
```

## Troubleshooting

### Logs Not Appearing

1. Check database table exists
2. Verify RLS policies
3. Check service role key is set
4. Look for console errors

### Performance Issues

1. Run VACUUM ANALYZE on audit_logs
2. Check index usage with EXPLAIN
3. Consider partitioning for very large tables

### Missing Client Info

1. Verify headers() is accessible
2. Check proxy configuration (X-Forwarded-For)
3. Cloudflare: Use CF-Connecting-IP

## Related Documentation

- [Authentication](./authentication.md)
- [Error Tracking](./error-tracking.md)
- [Security Overview](../security/overview.md)
