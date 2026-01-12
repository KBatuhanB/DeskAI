# DeskAI Tests

## Structure

```
tests/
  unit/
    auth.test.ts      # Authentication system tests
  integration/        # Integration tests (future)
  e2e/               # End-to-end tests (future)
```

## Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage

# Run specific test file
npm test -- tests/unit/auth.test.ts
```

## Test Categories

### Unit Tests

Unit tests cover individual functions and modules in isolation:

- **Password Utilities** (`auth.test.ts`)
  - Password hashing with salt
  - Password verification
  - Token generation
  
- **Validation Functions**
  - Password validation rules
  - Email validation and sanitization
  
- **Role Helpers**
  - Admin/agent role checks
  - Access control functions

### Integration Tests

Integration tests verify that components work together:

- **Authentication Flow**
  - Login with valid credentials
  - Login with invalid credentials
  - Session creation and management
  - Logout flow

- **User Management**
  - Admin creating users
  - Role changes
  - User deletion

### End-to-End Tests

E2E tests simulate real user scenarios:

- **Login Page**
  - Form validation
  - Error display
  - Successful login redirect

- **Protected Routes**
  - Redirect to login when unauthenticated
  - Access to dashboard when authenticated

- **Admin Features**
  - User management page access
  - CRUD operations on users

## Test Coverage Goals

| Module | Target Coverage |
|--------|-----------------|
| Password utilities | 100% |
| Validation functions | 100% |
| Session management | 90% |
| Server actions | 85% |
| UI components | 70% |

## Writing New Tests

### Test File Naming
- Unit tests: `*.test.ts`
- Integration tests: `*.integration.test.ts`
- E2E tests: `*.e2e.test.ts`

### Test Structure
```typescript
describe('Module Name', () => {
  describe('Function Name', () => {
    it('should do expected behavior', () => {
      // Arrange
      // Act
      // Assert
    });
  });
});
```

### Mocking Guidelines

1. **Database**: Mock Supabase client
2. **Cookies**: Mock Next.js cookies() function
3. **Redirects**: Mock Next.js redirect() function
4. **Time**: Use vitest's fake timers for session expiry

## CI/CD Integration

Tests run automatically on:
- Pull request creation
- Push to main branch

Failed tests block deployment.
