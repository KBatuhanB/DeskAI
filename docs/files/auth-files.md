# Authentication Files Documentation

This document details all files related to the authentication system.

---

## Type Definitions

### `types/auth.ts`

**Purpose:** TypeScript type definitions for authentication system.

**Key Types:**

```typescript
// User roles
type UserRole = 'admin' | 'agent';

// Core user type (without password)
interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  department: string;
  phone?: string | null;
  avatar_url?: string | null;
  created_at: string;
  last_active?: string | null;
}

// User with performance stats
interface UserWithStats extends User {
  stats: UserStats | null;
}

// User statistics
interface UserStats {
  user_id: string;
  tickets_resolved: number;
  tickets_assigned: number;
  avg_resolution_time_minutes: number | null;
  first_response_time_minutes: number | null;
  customer_satisfaction_avg: number | null;
  updated_at: string;
}

// Login credentials
interface LoginCredentials {
  email: string;
  password: string;
}

// Auth context state
interface AuthState {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  error: string | null;
}
```

**Validation Functions:**
- `validatePassword(password)` - Checks password meets requirements
- `isValidEmail(email)` - Validates email format

---

## Library Files

### `lib/auth/index.ts`

**Purpose:** Module exports for auth utilities.

**Exports:**
```typescript
// Session management
export { createSession, getSession, getCurrentUser, destroySession, ... } from './session';

// Utilities
export { hashPassword, verifyPassword, generateToken, ... } from './utils';
```

---

### `lib/auth/utils.ts`

**Purpose:** Cryptographic utilities for authentication.

**Functions:**

| Function | Description |
|----------|-------------|
| `hashPassword(password)` | SHA-256 hash with random salt |
| `verifyPassword(password, hash)` | Verify password against stored hash |
| `generateToken()` | Generate 64-char random token |
| `generateSessionExpiry(days)` | Create expiry timestamp |
| `isSessionExpired(expiresAt)` | Check if session expired |
| `sanitizeEmail(email)` | Lowercase and trim email |
| `isValidEmail(email)` | Validate email format |

**Security Implementation:**
```typescript
// Password hashing
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(32).toString('hex');
  const hash = crypto.createHash('sha256')
    .update(password + salt)
    .digest('hex');
  return `${salt}:${hash}`;
}

// Password verification
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [salt, hash] = stored.split(':');
  const testHash = crypto.createHash('sha256')
    .update(password + salt)
    .digest('hex');
  return hash === testHash;
}
```

---

### `lib/auth/session.ts`

**Purpose:** Supabase-backed session management.

**Key Features:**
- Sessions stored in Supabase `sessions` table
- HTTP-only cookies for security
- 7-day session duration
- Automatic expired session cleanup

**Functions:**

| Function | Description |
|----------|-------------|
| `createSession(user)` | Create session in DB, set cookie |
| `getSession()` | Get session from cookie, validate in DB |
| `getCurrentUser()` | Get user from current session |
| `destroySession()` | Delete session from DB, clear cookie |
| `updateSession(user)` | Update session timestamp |
| `requireAuth()` | Assert authenticated (throws if not) |
| `requireAdmin()` | Assert admin role (throws if not) |
| `cleanupExpiredSessions()` | Remove expired sessions from DB |
| `invalidateAllUserSessions(userId)` | Logout from all devices |

**Session Flow:**
```
Login → createSession() → Insert to DB → Set Cookie
                ↓
Request → getSession() → Read Cookie → Validate in DB → Return User
                ↓
Logout → destroySession() → Delete from DB → Clear Cookie
```

---

### `lib/db/user-queries.ts`

**Purpose:** Database operations for users.

**User CRUD Functions:**

| Function | Description |
|----------|-------------|
| `getUserById(id)` | Get user by UUID |
| `getUserByEmail(email)` | Get user by email |
| `getAllUsers()` | List all users |
| `getUsersByRole(role)` | Filter users by role |
| `createUser(data)` | Create new user |
| `updateUser(id, data)` | Update user details |
| `deleteUser(id)` | Delete user |
| `updateLastActive(id)` | Update last active timestamp |

**Authentication Functions:**

| Function | Description |
|----------|-------------|
| `authenticateUser(email, password)` | Verify credentials, return user |

**Stats Functions:**

| Function | Description |
|----------|-------------|
| `getUserStats(userId)` | Get user performance stats |
| `getUserWithStats(userId)` | Get user with stats joined |
| `initializeUserStats(userId)` | Create default stats for new user |
| `incrementTicketsResolved(userId)` | Increment resolved count |
| `incrementTicketsAssigned(userId)` | Increment assigned count |

---

## Actions

### `actions/auth-actions.ts`

**Purpose:** Server Actions for authentication operations.

**Authentication Actions:**

```typescript
// Login user
export async function loginAction(credentials: LoginCredentials): Promise<{
  success: boolean;
  error?: string;
}>

// Logout user
export async function logoutAction(): Promise<void>

// Get current user
export async function getCurrentUserAction(): Promise<User | null>

// Get user with stats
export async function getUserProfileAction(userId?: string): Promise<UserWithStats | null>
```

**Admin Actions (require admin role):**

```typescript
// Create new user
export async function createUserAction(userData: CreateUserDto): Promise<{
  success: boolean;
  user?: User;
  error?: string;
}>

// Update user
export async function updateUserAction(id: string, data: UpdateUserDto): Promise<{
  success: boolean;
  user?: User;
  error?: string;
}>

// Delete user
export async function deleteUserAction(id: string): Promise<{
  success: boolean;
  error?: string;
}>

// Change user role
export async function updateUserRoleAction(id: string, role: UserRole): Promise<{
  success: boolean;
  error?: string;
}>

// Get all users
export async function getAllUsersAction(): Promise<User[]>
```

---

## Context

### `context/AuthContext.tsx`

**Purpose:** React Context for client-side auth state.

**Provider Props:**
```typescript
interface AuthProviderProps {
  children: React.ReactNode;
  initialUser?: User | null; // For SSR
}
```

**Context Value:**
```typescript
interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  error: string | null;
  login: (credentials: LoginCredentials) => Promise<boolean>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
}
```

**Usage:**
```typescript
// In a component
import { useAuth } from '@/context/AuthContext';

function MyComponent() {
  const { user, isLoading, isAuthenticated, login, logout } = useAuth();
  
  if (isLoading) return <Spinner />;
  if (!isAuthenticated) return <LoginPrompt />;
  
  return <div>Welcome, {user.name}!</div>;
}
```

**SSR Integration:**
```typescript
// In app/layout.tsx
export default async function RootLayout({ children }) {
  const initialUser = await getCurrentUser();
  
  return (
    <AuthProvider initialUser={initialUser}>
      {children}
    </AuthProvider>
  );
}
```

---

## Middleware

### `src/middleware.ts`

**Purpose:** Route protection for Next.js 15+.

**Protected Routes:**
- `/dashboard/*` - All dashboard pages
- `/api/*` - All API routes (except public ones)

**Public Routes:**
- `/login` - Login page
- `/api/public/*` - Public API endpoints

**Logic:**
```typescript
export function middleware(request: NextRequest) {
  const sessionCookie = request.cookies.get('desk_ai_session');
  
  if (!sessionCookie && isProtectedRoute(request.pathname)) {
    return NextResponse.redirect(new URL('/login', request.url));
  }
  
  return NextResponse.next();
}
```

---

## Pages

### `app/login/page.tsx`

**Purpose:** User login page.

**Features:**
- Email/password form
- Form validation
- Error display
- Loading states
- Redirect after login
- suppressHydrationWarning for browser extensions

---

### `app/dashboard/profile/page.tsx`

**Purpose:** User profile page with real data.

**Features:**
- Displays user info from database
- Performance statistics (tickets resolved, assigned, etc.)
- Achievement badges based on stats
- Recent activity timeline
- Handles auth loading state

**Data Flow:**
```
AuthContext.user.id → getUserProfileAction() → UserWithStats → Render
```

---

### `app/dashboard/settings/users/page.tsx`

**Purpose:** Admin user management page.

**Features (Admin Only):**
- List all users
- Create new user (modal form)
- Edit user details
- Change user role
- Delete user (with confirmation)
- Cannot delete self

**Access Control:**
- Requires admin role
- Redirects non-admins to dashboard

---

## Scripts

### `scripts/create-admin.ts`

**Purpose:** Create initial admin account.

**Usage:**
```bash
npm run create:admin
```

**Creates:**
- Email: `admin@novalojistik.com`
- Password: `Admin123!`
- Role: `admin`

---

### `scripts/init-admin-stats.ts`

**Purpose:** Initialize stats for admin user.

**Usage:**
```bash
npm run init:admin-stats
```

---

### `scripts/init-sessions-table.ts`

**Purpose:** Create sessions table in Supabase.

**Usage:**
```bash
npm run init:sessions
```

---

## Database Migrations

### `supabase/migrations/001_create_users_table.sql`

Creates the `users` table with all fields and indexes.

### `supabase/migrations/002_create_user_stats_table.sql`

Creates the `user_stats` table with foreign key to users.

### `supabase/migrations/003_create_sessions_table.sql`

Creates the `sessions` table for persistent session storage.

---

## Related Documentation

- [Authentication Overview](../features/authentication.md)
- [Server Actions](../api/server-actions.md)
- [Database Schema](./database.md)
