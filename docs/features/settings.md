# Settings Feature Documentation

## Overview

The Settings feature provides users with comprehensive control over their account preferences, notification settings, appearance customization, and security configuration.

## Architecture

### File Structure

```
app/dashboard/settings/
├── page.tsx                    # Main settings page with tabs

hooks/
├── useSettings.ts              # Settings state management hook

types/
├── settings.ts                 # TypeScript type definitions
```

### Components

The Settings page uses a tabbed interface with four main sections:

1. **Profile Tab** - Personal information and regional settings
2. **Notifications Tab** - Email, push, and desktop notification preferences
3. **Appearance Tab** - Theme, font size, and UI preferences
4. **Security Tab** - Password, 2FA, and session management

## API Reference

### useSettings Hook

```typescript
import { useSettings } from '@/hooks/useSettings';

const {
  notifications,           // NotificationSettings object
  appearance,              // AppearanceSettings object
  isLoading,               // boolean
  isSaving,                // boolean
  error,                   // string | null
  lastSyncedAt,            // string | null
  updateNotificationSettings,  // (settings: Partial<NotificationSettings>) => Promise<void>
  updateAppearanceSettings,    // (settings: Partial<AppearanceSettings>) => Promise<void>
  updateTheme,             // (theme: ThemeMode) => void
  resetToDefaults,         // () => void
  exportSettings,          // () => string
  importSettings,          // (data: string) => boolean
} = useSettings();
```

### Type Definitions

#### NotificationSettings

```typescript
interface NotificationSettings {
  email: {
    enabled: boolean;
    urgentTickets: boolean;
    assignedTickets: boolean;
    mentions: boolean;
    weeklyDigest: boolean;
    marketingEmails: boolean;
  };
  push: {
    enabled: boolean;
    urgentTickets: boolean;
    assignedTickets: boolean;
    mentions: boolean;
  };
  desktop: {
    enabled: boolean;
    sound: boolean;
  };
  quietHours: {
    enabled: boolean;
    startTime: string;  // "HH:mm" format
    endTime: string;    // "HH:mm" format
  };
}
```

#### AppearanceSettings

```typescript
interface AppearanceSettings {
  theme: 'light' | 'dark' | 'system';
  accentColor: 'blue' | 'green' | 'purple' | 'orange' | 'red';
  fontSize: 'small' | 'medium' | 'large';
  compactMode: boolean;
  sidebarCollapsed: boolean;
  reducedMotion: boolean;
  highContrast: boolean;
  showAvatars: boolean;
}
```

## Storage

Settings are persisted to `localStorage` with the following keys:

| Key | Description |
|-----|-------------|
| `deskai-notification-settings` | Notification preferences |
| `deskai-appearance-settings` | Appearance/UI preferences |
| `deskai-settings-last-sync` | Last sync timestamp |

## Security Considerations

### Data Validation

- All settings are validated before being saved
- Type checking ensures only valid values are stored
- Quiet hours require both start and end times when enabled

### Error Handling

- All storage operations are wrapped in try-catch blocks
- Errors are logged and user-friendly messages are displayed
- Invalid data gracefully falls back to defaults

### Import/Export

- Exported settings include a version number for future compatibility
- Import validates the data structure before applying
- Invalid imports are rejected with clear error messages

## Accessibility

- All form inputs have associated labels
- Theme changes are immediately reflected
- Reduced motion setting respects user preference
- High contrast mode improves visibility

## Usage Examples

### Update Theme

```typescript
const { updateTheme } = useSettings();

// Change to dark mode
updateTheme('dark');

// Follow system preference
updateTheme('system');
```

### Update Notification Settings

```typescript
const { updateNotificationSettings } = useSettings();

// Disable email notifications
await updateNotificationSettings({
  email: { enabled: false }
});

// Enable quiet hours
await updateNotificationSettings({
  quietHours: {
    enabled: true,
    startTime: '22:00',
    endTime: '08:00'
  }
});
```

### Export and Import Settings

```typescript
const { exportSettings, importSettings } = useSettings();

// Export to JSON
const json = exportSettings();
// Save to file...

// Import from JSON
const success = importSettings(jsonString);
if (!success) {
  console.error('Import failed');
}
```

## Testing

See `tests/unit/settings.test.tsx` for comprehensive test coverage including:

- Default value initialization
- Setting updates and persistence
- Theme application
- Import/export functionality
- Error handling
- Edge cases
