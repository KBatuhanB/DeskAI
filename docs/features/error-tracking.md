# Sentry Error Tracking

This document explains how Sentry is integrated into DeskAI for error tracking, performance monitoring, and user feedback collection.

## Overview

Sentry provides:
- **Error Tracking**: Automatic capture of JavaScript errors
- **Performance Monitoring**: Transaction tracing and metrics
- **Session Replay**: Record user sessions for debugging
- **User Feedback**: Collect feedback when errors occur
- **Release Tracking**: Associate errors with specific deployments

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                     DeskAI App                          │
└───────────────┬─────────────────────────────────────────┘
                │
    ┌───────────┼───────────┬───────────────┐
    │           │           │               │
    ▼           ▼           ▼               ▼
┌───────┐  ┌───────┐  ┌───────┐       ┌───────────┐
│Client │  │Server │  │ Edge  │       │   Error   │
│Config │  │Config │  │Config │       │ Boundary  │
└───┬───┘  └───┬───┘  └───┬───┘       └─────┬─────┘
    │          │          │                 │
    └──────────┴──────────┴─────────────────┘
                          │
                          ▼
              ┌─────────────────────┐
              │   Sentry.io Cloud   │
              │  (Error Dashboard)  │
              └─────────────────────┘
```

## File Structure

```
/
├── sentry.client.config.ts   # Browser-side configuration
├── sentry.server.config.ts   # Node.js server configuration
├── sentry.edge.config.ts     # Edge runtime configuration
├── app/
│   └── error.tsx             # Global error boundary
└── .env.example              # Environment variables
```

## Setup

### 1. Environment Variables

Add to your `.env.local`:

```env
# Required
NEXT_PUBLIC_SENTRY_DSN=https://xxx@xxx.ingest.sentry.io/xxx
SENTRY_DSN=https://xxx@xxx.ingest.sentry.io/xxx

# Optional (for source maps)
SENTRY_AUTH_TOKEN=sntrys_xxx
SENTRY_ORG=your-org
SENTRY_PROJECT=desk-ai

# App version for releases
NEXT_PUBLIC_APP_VERSION=0.1.0
```

### 2. Get Your DSN

1. Go to [sentry.io](https://sentry.io)
2. Create a new project (select Next.js)
3. Copy the DSN from **Settings > Projects > [Your Project] > Client Keys**

### 3. Configuration Files

The configuration files are already set up:

**sentry.client.config.ts** - Browser errors
```typescript
Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  tracesSampleRate: 0.1, // 10% of transactions
  replaysSessionSampleRate: 0.1, // 10% of sessions
  replaysOnErrorSampleRate: 1.0, // 100% on error
});
```

**sentry.server.config.ts** - Server errors
```typescript
Sentry.init({
  dsn: process.env.SENTRY_DSN,
  tracesSampleRate: 0.1,
  profilesSampleRate: 0.1, // CPU profiling
});
```

**sentry.edge.config.ts** - Edge function errors
```typescript
Sentry.init({
  dsn: process.env.SENTRY_DSN,
  tracesSampleRate: 0.05, // 5% (edge is high volume)
});
```

## Features

### 1. Automatic Error Capture

All unhandled errors are automatically captured:

```typescript
// This error will be sent to Sentry automatically
throw new Error('Something went wrong');

// Async errors too
async function fetchData() {
  const response = await fetch('/api/data');
  if (!response.ok) {
    throw new Error('API request failed');
  }
}
```

### 2. Manual Error Capture

```typescript
import * as Sentry from '@sentry/nextjs';

try {
  riskyOperation();
} catch (error) {
  Sentry.captureException(error, {
    tags: {
      feature: 'ticket-creation',
      userId: user.id,
    },
    extra: {
      ticketData: sanitizedData,
    },
  });
}
```

### 3. Error Boundary

The global error boundary (`app/error.tsx`) provides:
- User-friendly error message
- Error reporting to Sentry
- Retry functionality
- User feedback dialog

```tsx
// Error is automatically captured
export default function Error({ error, reset }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <div>
      <h1>Something went wrong</h1>
      <button onClick={reset}>Try again</button>
      <button onClick={showFeedbackDialog}>Report this issue</button>
    </div>
  );
}
```

### 4. User Feedback

When an error occurs, users can submit feedback:

```typescript
Sentry.showReportDialog({
  eventId: Sentry.lastEventId(),
  title: 'It looks like we\'re having issues.',
  subtitle: 'Our team has been notified.',
  subtitle2: 'If you\'d like to help, tell us what happened below.',
});
```

### 5. Performance Monitoring

Automatic transaction tracing for:
- Page loads
- Route changes
- API calls
- Database queries

```typescript
// Custom span for specific operations
const span = Sentry.startSpan({
  name: 'AI Response Generation',
  op: 'ai.generate',
}, () => {
  return generateAIResponse(prompt);
});
```

### 6. Session Replay

In production, user sessions are recorded (10% sample rate):
- Mouse movements
- Clicks
- Form inputs (masked)
- Console logs
- Network requests

**Privacy Features:**
- Form inputs are automatically masked
- Sensitive data is filtered
- Email addresses are partially hidden

## Filtering

### Ignored Errors

Some errors are ignored to reduce noise:

```typescript
ignoreErrors: [
  'Network request failed',      // Network issues
  'AbortError',                  // User cancelled
  'ResizeObserver loop',         // Browser quirk
  'Permission denied',           // User denied permission
];
```

### Denied URLs

Errors from these sources are ignored:

```typescript
denyUrls: [
  /extensions\//i,               // Browser extensions
  /^chrome:\/\//i,               // Chrome internal
  /googletagmanager/i,           // Analytics scripts
];
```

## Best Practices

### 1. Add Context to Errors

```typescript
Sentry.setUser({
  id: user.id,
  email: user.email,
  role: user.role,
});

Sentry.setTag('page', 'dashboard');
Sentry.setExtra('ticketCount', tickets.length);
```

### 2. Use Breadcrumbs

```typescript
Sentry.addBreadcrumb({
  category: 'user-action',
  message: 'User clicked submit button',
  level: 'info',
});
```

### 3. Handle Expected Errors

```typescript
// Don't send expected errors to Sentry
try {
  await validateInput(data);
} catch (error) {
  if (error instanceof ValidationError) {
    // Show user error, don't report to Sentry
    toast.error(error.message);
    return;
  }
  // Unexpected error, report it
  Sentry.captureException(error);
  throw error;
}
```

### 4. Environment Separation

```typescript
// Different behavior in dev vs prod
Sentry.init({
  environment: process.env.NODE_ENV,
  tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
  debug: process.env.NODE_ENV === 'development',
});
```

## Sentry Dashboard

### Key Features

1. **Issues** - All captured errors grouped by type
2. **Performance** - Transaction traces and metrics
3. **Releases** - Errors per deployment
4. **Alerts** - Notifications for new/regressed issues

### Useful Queries

```
# Errors in the last 24 hours
is:unresolved age:-24h

# High priority errors
is:unresolved level:error

# Errors for specific user
user.id:123

# API errors
transaction:/api/*
```

## Source Maps

For readable stack traces in production, upload source maps:

### Automatic (Vercel)

If deploying to Vercel, add these env vars in Vercel dashboard:
- `SENTRY_AUTH_TOKEN`
- `SENTRY_ORG`
- `SENTRY_PROJECT`

### Manual

```bash
# Install Sentry CLI
npm install @sentry/cli

# Upload source maps after build
npx sentry-cli releases files VERSION upload-sourcemaps .next
```

## Troubleshooting

### Errors Not Appearing

1. Check DSN is correct
2. Verify environment variables are loaded
3. Check browser console for Sentry logs
4. Ensure error isn't in `ignoreErrors` list

### Too Many Errors

1. Lower `tracesSampleRate`
2. Add more patterns to `ignoreErrors`
3. Use `beforeSend` to filter

### Performance Impact

1. Lower sample rates in production
2. Disable session replay if not needed
3. Use lazy loading for Sentry SDK

## Related Documentation

- [Error Handling](./error-handling.md)
- [Security](../security/overview.md)
- [Architecture Overview](../architecture/overview.md)
