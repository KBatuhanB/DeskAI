# Authentication System Documentation

## Overview

DeskAI uses a **session-based authentication system** with **role-based access control (RBAC)**. Sessions are stored in **Supabase database** for persistence across server restarts.

**Key Features:**
- Supabase-backed persistent sessions
- HTTP-only secure cookies
- SHA-256 password hashing with salt
- Two user roles: Admin and Agent
- Automatic session cleanup

## User Roles

### Admin
- Full system access
- Can create, edit, and delete user accounts
- Can change user roles
- Access to user management page (`/dashboard/settings/users`)
- Cannot delete their own account (safety feature)

### Agent
- Standard system access
- Can view and manage tickets
- Access to personal profile
- No user management capabilities

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      Client (Browser)                        │
├─────────────────────────────────────────────────────────────┤
│  AuthContext (React Context)                                 │
│  - Provides user state across the app                        │
│  - Handles login/logout actions                              │
│  - SSR support with initialUser prop                         │
│  - isLoading state for auth checks                           │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                      Middleware                              │
│  src/middleware.ts                                           │
│  - Checks session cookie on every request                    │
│  - Redirects unauthenticated users to /login                 │
│  - Protects /dashboard/* and /api/* routes                   │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                    Server Actions                            │
│  actions/auth-actions.ts                                     │
│  - loginAction, logoutAction                                 │
│  - createUserAction, updateUserAction, deleteUserAction      │
│  - getUserProfileAction, getAllUsersAction                   │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                   Session Management                         │
│  lib/auth/session.ts                                         │
│  - Supabase-backed session storage                           │
│  - HTTP-only cookies                                         │
│  - 7-day session duration                                    │
│  - Automatic expired session cleanup                         │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                      Database                                │
│  Supabase Tables:                                            │
│  - users (user accounts)                                     │
│  - user_stats (performance metrics)                          │
│  - sessions (authentication sessions)                        │
└─────────────────────────────────────────────────────────────┘
```

## Security Features

### Password Security
- **SHA-256 hashing** with random 32-byte salt
- Stored as `salt:hash` format
- Password requirements:
  - Minimum 8 characters
  - At least 1 uppercase letter
  - At least 1 lowercase letter
  - At least 1 number

```typescript
// Password hashing example
const salt = crypto.randomBytes(32).toString('hex');
const hash = crypto.createHash('sha256')
  .update(password + salt)
  .digest('hex');
const stored = `${salt}:${hash}`;
```

### Session Security
- **HTTP-only cookies** (prevents XSS attacks)
- **Secure cookie flag** in production (HTTPS only)
- **SameSite=Lax** protection (CSRF protection)
- **Random 64-character** session tokens
- **7-day expiration** with automatic cleanup
- **Database-backed** sessions (survives server restarts)

### Route Protection
- Middleware checks every request
- Automatic redirect to `/login` for unauthenticated users
- API routes return 401 JSON response
- Role-based access for admin features

## Database Schema

### users Table
```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT DEFAULT 'agent' CHECK (role IN ('admin', 'agent')),
  department TEXT NOT NULL,
  phone TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  last_active TIMESTAMPTZ
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
```

### user_stats Table
```sql
CREATE TABLE user_stats (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  tickets_resolved INTEGER DEFAULT 0,
  tickets_assigned INTEGER DEFAULT 0,
  avg_resolution_time_minutes INTEGER,
  first_response_time_minutes INTEGER,
  customer_satisfaction_avg NUMERIC(3,2),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### sessions Table
```sql
CREATE TABLE sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token TEXT UNIQUE NOT NULL,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  user_agent TEXT,
  ip_address TEXT
);

CREATE INDEX idx_sessions_token ON sessions(token);
CREATE INDEX idx_sessions_user_id ON sessions(user_id);
CREATE INDEX idx_sessions_expires_at ON sessions(expires_at);
```

## File Structure

```
types/
  auth.ts                 # User types, validation functions

lib/
  auth/
    index.ts              # Module exports
    utils.ts              # Password hashing, token generation
    session.ts            # Supabase-backed session management

  db/
    user-queries.ts       # User database operations

actions/
  auth-actions.ts         # Server actions for auth

context/
  AuthContext.tsx         # React context provider

src/
  middleware.ts           # Route protection (Next.js 15+)

app/
  login/
    page.tsx              # Login page
  dashboard/
    profile/
      page.tsx            # Profile page with real data
    settings/
      page.tsx            # Settings with admin panel
      users/
        page.tsx          # Admin user management

scripts/
  create-admin.ts         # Create admin account
  init-admin-stats.ts     # Initialize admin stats
  init-sessions-table.ts  # Create sessions table

supabase/
  migrations/
    001_create_users_table.sql
    002_create_user_stats_table.sql
    003_create_sessions_table.sql
```

## Usage Examples

### Login Flow
```typescript
// In a client component
import { useAuth } from '@/context/AuthContext';

function LoginForm() {
  const { login, isLoading, error } = useAuth();
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const success = await login({ email, password });
    if (success) {
      // Automatically redirects to /dashboard
    }
  };
  
  return (
    <form onSubmit={handleSubmit}>
      {error && <p className="text-red-500">{error}</p>}
      <input type="email" value={email} onChange={...} />
      <input type="password" value={password} onChange={...} />
      <button disabled={isLoading}>
        {isLoading ? 'Signing in...' : 'Sign In'}
      </button>
    </form>
  );
}
```

### Check Admin Status
```typescript
import { useAuth } from '@/context/AuthContext';

function AdminOnlyFeature() {
  const { user, isLoading } = useAuth();
  const isAdmin = user?.role === 'admin';
  
  if (isLoading) return <Spinner />;
  if (!isAdmin) return null;
  
  return <AdminPanel />;
}
```

### Server-Side Auth Check
```typescript
// In a server action
import { requireAuth, requireAdmin } from '@/lib/auth';

export async function adminOnlyAction() {
  const user = await requireAdmin(); // Throws if not admin
  // ... admin logic
}

export async function anyUserAction() {
  const user = await requireAuth(); // Throws if not authenticated
  // ... user logic
}
```

### Get User Profile with Stats
```typescript
import { getUserProfileAction } from '@/actions/auth-actions';

// In a component
useEffect(() => {
  async function loadProfile() {
    const profile = await getUserProfileAction(userId);
    if (profile) {
      setUser(profile);
      setStats(profile.stats);
    }
  }
  loadProfile();
}, [userId]);
```

## API Reference

### Auth Actions

| Action | Description | Admin Only |
|--------|-------------|------------|
| `loginAction(credentials)` | Authenticate user, create session | No |
| `logoutAction()` | Destroy session, redirect to login | No |
| `getCurrentUserAction()` | Get current user from session | No |
| `getCurrentUserWithStatsAction()` | Get user with performance stats | No |
| `createUserAction(userData)` | Create new user account | Yes |
| `updateUserAction(id, data)` | Update user details | Yes |
| `deleteUserAction(id)` | Delete user account | Yes |
| `updateUserRoleAction(id, role)` | Change user role | Yes |
| `updateUserPasswordAction(id, password)` | Change user password | Yes |
| `getAllUsersAction()` | List all users | Yes |
| `getUserProfileAction(id?)` | Get user with stats | No |

### Session Functions

| Function | Description |
|----------|-------------|
| `createSession(user)` | Create new session in Supabase |
| `getSession()` | Get current session from cookie |
| `getCurrentUser()` | Get user from session |
| `destroySession()` | Delete session from Supabase |
| `updateSession(user)` | Update session timestamp |
| `requireAuth()` | Assert authenticated (throws if not) |
| `requireAdmin()` | Assert admin role (throws if not) |
| `cleanupExpiredSessions()` | Remove expired sessions |
| `invalidateAllUserSessions(userId)` | Logout user from all devices |

## Error Handling

The system uses typed error codes for consistent error handling:

```typescript
const AUTH_ERRORS = {
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  SESSION_EXPIRED: 'SESSION_EXPIRED',
  UNAUTHORIZED: 'UNAUTHORIZED',
  USER_NOT_FOUND: 'USER_NOT_FOUND',
  EMAIL_EXISTS: 'EMAIL_EXISTS',
  WEAK_PASSWORD: 'WEAK_PASSWORD',
  SELF_DELETE: 'SELF_DELETE',
  ROLE_CHANGE_SELF: 'ROLE_CHANGE_SELF',
};

const AUTH_ERROR_MESSAGES = {
  INVALID_CREDENTIALS: 'Invalid email or password',
  SESSION_EXPIRED: 'Session expired, please sign in again',
  UNAUTHORIZED: 'You are not authorized for this action',
  // ...
};
```

## Admin Setup

### Creating First Admin Account

Run the setup script:
```bash
npm run create:admin
```

This creates:
- Email: `admin@novalojistik.com`
- Password: `Admin123!`
- Role: `admin`

### Initialize Admin Stats
```bash
npm run init:admin-stats
```

### Create Sessions Table
```bash
npm run init:sessions
```

Or run the SQL migration directly in Supabase SQL Editor.

## Testing

Key test scenarios covered:
- ✅ Successful login with valid credentials
- ✅ Failed login with invalid credentials
- ✅ Password validation rules
- ✅ Session creation and validation
- ✅ Session persistence across restarts
- ✅ Role-based access control
- ✅ Admin user management operations
- ✅ Session expiration handling
- ✅ Profile page with real data

## Troubleshooting

### "Session not found" Error
1. Check if sessions table exists in Supabase
2. Verify session cookie is being set
3. Check session expiry date is correct (should be 7 days ahead)
4. Clear browser cookies and re-login

### "User not found" Error
1. Verify user exists in users table
2. Check user_stats entry exists
3. Ensure AuthContext is loaded before accessing user

### Session Lost After Server Restart
Sessions are now stored in Supabase, so they persist. If still having issues:
1. Verify sessions table has data
2. Check SUPABASE_SERVICE_ROLE_KEY is correct
3. Ensure session token in cookie matches database

## Related Documentation

- [Profile Page](./profile.md)
- [Settings Page](./settings.md)
- [Server Actions](../api/server-actions.md)
- [Database Schema](../files/database.md)
