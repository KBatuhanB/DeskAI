# Notifications Feature Documentation

## Overview

The Notifications feature provides real-time alerts and updates to users about important events in the system, including ticket updates, mentions, AI suggestions, and system announcements.

## Architecture

### File Structure

```
app/dashboard/notifications/
├── page.tsx                    # Full notifications list page

components/layout/
├── NotificationPopover.tsx     # Header notification dropdown

hooks/
├── useNotifications.ts         # Notifications state management

types/
├── notification.ts             # TypeScript type definitions
```

### Data Flow

```
User Action → useNotifications Hook → localStorage → UI Update
     ↓
Notification Click → markAsRead() → Update State → Re-render
```

## Notification Types

| Type | Description | Icon | Priority |
|------|-------------|------|----------|
| `ticket_new` | New ticket created | Inbox | Normal |
| `ticket_urgent` | Urgent ticket requiring attention | AlertTriangle | Urgent |
| `ticket_assigned` | Ticket assigned to user | UserCheck | High |
| `ticket_updated` | Ticket status changed | RefreshCw | Normal |
| `ticket_resolved` | Ticket resolved | CheckCircle | Low |
| `mention` | User mentioned in comment | AtSign | Normal |
| `system` | System notification | Info | Normal |
| `ai_suggestion` | AI generated suggestion | Sparkles | Normal |
| `report_ready` | Report ready for download | FileText | Normal |

## API Reference

### useNotifications Hook

```typescript
import { useNotifications } from '@/hooks/useNotifications';

const {
  notifications,        // Notification[] - filtered (non-archived)
  unreadCount,          // number - count of unread notifications
  isLoading,            // boolean
  error,                // string | null
  markAsRead,           // (id: string) => Promise<void>
  markAllAsRead,        // () => Promise<void>
  archive,              // (id: string) => Promise<void>
  deleteNotification,   // (id: string) => Promise<void>
  refresh,              // () => Promise<void>
} = useNotifications();
```

### Notification Interface

```typescript
interface Notification {
  id: string;
  type: NotificationType;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  title: string;
  message: string;
  entityId?: string;      // Related ticket/entity ID
  actionUrl?: string;     // URL to navigate on click
  isRead: boolean;
  isArchived: boolean;
  createdAt: string;      // ISO timestamp
  readAt?: string;        // ISO timestamp when read
  metadata?: {
    customerName?: string;
    ticketStatus?: string;
    sentiment?: string;
    priority?: string;
    triggeredBy?: string;
  };
}
```

## Components

### NotificationPopover

Header dropdown showing recent notifications with quick actions.

**Features:**
- Unread count badge
- Mark as read on click
- Mark all as read button
- Refresh notifications
- Link to full notifications page

**Usage:**

```tsx
import { NotificationPopover } from '@/components/layout/NotificationPopover';

// In Header component
<NotificationPopover />
```

### NotificationsPage

Full page view with advanced filtering and bulk actions.

**Features:**
- Search notifications
- Filter by type/read status
- Bulk select and actions
- Individual notification actions
- Responsive design

## Storage

Notifications are stored in `localStorage`:

| Key | Description |
|-----|-------------|
| `deskai-notifications` | Array of notification objects |
| `deskai-notifications-last-read` | Timestamp of last mark all as read |

## Security Considerations

### Data Sanitization

- All notification content is escaped before display
- External URLs in actionUrl are validated
- Metadata is sanitized before storage

### Privacy

- Notifications are stored locally only
- No notification data is sent to third parties
- Users can delete notifications permanently

### Performance

- Archived notifications are filtered client-side
- Lazy loading for large notification lists
- Efficient re-renders with useMemo

## Usage Examples

### Mark Notification as Read

```typescript
const { markAsRead } = useNotifications();

// When user clicks a notification
const handleNotificationClick = async (id: string) => {
  await markAsRead(id);
  // Navigate to related content
};
```

### Filter Unread Notifications

```typescript
const { notifications } = useNotifications();

const unreadNotifications = notifications.filter(n => !n.isRead);
const urgentNotifications = notifications.filter(n => n.priority === 'urgent');
```

### Custom Notification Actions

```typescript
const { archive, deleteNotification } = useNotifications();

// Archive instead of delete
const handleDismiss = async (id: string, permanent: boolean) => {
  if (permanent) {
    await deleteNotification(id);
  } else {
    await archive(id);
  }
};
```

## Mock Data

For development, the hook initializes with mock notifications if no data exists in localStorage. This includes:

- 1 urgent ticket notification
- 1 assigned ticket notification
- 1 AI suggestion notification
- 1 resolved ticket notification
- 1 system notification
- 1 mention notification

## Future Enhancements

1. **Real-time WebSocket Integration** - Live notification updates
2. **Push Notifications** - Browser push notification support
3. **Sound Alerts** - Configurable notification sounds
4. **Notification Groups** - Group similar notifications
5. **Snooze Feature** - Temporarily hide notifications

## Testing

See `tests/unit/notifications.test.tsx` for comprehensive test coverage including:

- Initial load and mock data
- Mark as read functionality
- Mark all as read
- Archive notifications
- Delete notifications
- Filter and search
- Bulk operations
- Error handling
