# Authentication Integration Guide

## Overview
This frontend is now integrated with the backend API at `http://localhost:8080/api/v1` for authentication. The system uses JWT tokens and React Context for global auth state management.

## Architecture

### Components

#### 1. **API Client** (`src/lib/api-client.ts`)
- Axios instance configured for `http://localhost:8080/api/v1`
- Request interceptor: Automatically attaches JWT token to `Authorization: Bearer <token>` header
- Response interceptor: Handles 401 errors (auto-logout on token expiration)
- Error normalization for consistent error handling

**Key methods:**
```typescript
apiClient.login(email, password)    // POST /auth/login
apiClient.register(fullName, email, password)  // POST /auth/register
```

#### 2. **Auth Service** (`src/lib/auth-service.ts`)
- LocalStorage management for tokens and user data
- Methods: `setToken()`, `getToken()`, `clearToken()`, `setUser()`, `getUser()`, `logout()`
- Handles persistence across page reloads

#### 3. **Auth Context** (`src/lib/auth-context.tsx`)
- Global auth state: `user`, `token`, `isLoading`, `error`
- Methods: `login()`, `register()`, `logout()`, `clearError()`
- Auto-hydrates from localStorage on app load
- Listens for 401 events to auto-logout

#### 4. **Validation Schemas** (`src/lib/validation-schemas.ts`)
- Zod schemas for client-side validation
- Login: email + password
- Register: email + password + confirmPassword + fullName
- Real-time form validation with meaningful error messages

### Usage in Components

```typescript
'use client';
import { useAuth } from '@/lib/auth-context';

export function MyComponent() {
  const { user, token, isLoading, error, login, logout } = useAuth();

  const handleLogin = async () => {
    try {
      await login('user@example.com', 'password123');
      // User is now logged in
    } catch (err) {
      console.error('Login failed:', err);
    }
  };

  return (
    <div>
      {isLoading && <p>Loading...</p>}
      {error && <p>Error: {error}</p>}
      {user && <p>Welcome {user.fullName}</p>}
      <button onClick={handleLogin}>Login</button>
      <button onClick={logout}>Logout</button>
    </div>
  );
}
```

## API Contract

### Backend Endpoints

**Login**
```http
POST /api/v1/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}

Response 200:
{
  "success": true,
  "token": "eyJhbGc...",
  "user": {
    "id": "user123",
    "email": "user@example.com",
    "fullName": "John Doe",
    "createdAt": "2024-01-01T00:00:00Z"
  }
}

Response 401:
{
  "success": false,
  "message": "Invalid email or password"
}
```

**Register**
```http
POST /api/v1/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "SecurePass123",
  "fullName": "John Doe"
}

Response 200:
{
  "success": true,
  "token": "eyJhbGc...",
  "user": {
    "id": "user123",
    "email": "user@example.com",
    "fullName": "John Doe",
    "createdAt": "2024-01-01T00:00:00Z"
  }
}

Response 400:
{
  "success": false,
  "message": "Email already exists"
}
```

## Features

✅ **Client-side validation** - Real-time error feedback using Zod
✅ **Token management** - Automatic token storage and retrieval
✅ **Auto-logout** - 401 responses trigger automatic logout
✅ **Global state** - No prop drilling, auth context available everywhere
✅ **Error handling** - Consistent error messages and user feedback
✅ **Loading states** - Loading indicators during API calls
✅ **Form integration** - Login and register forms connected to backend
✅ **Type safety** - Full TypeScript support

## Environment Variables

```bash
# .env.local (development)
NEXT_PUBLIC_API_URL=http://localhost:8080/api/v1
```

For production, update to your production backend URL.

## File Structure

```
src/
├── app/
│   ├── layout.tsx                 # Root layout with Providers
│   ├── providers.tsx              # Client-side providers (AuthProvider)
│   ├── login/page.tsx             # Login form (uses useAuth)
│   ├── register/page.tsx          # Register form (uses useAuth)
│   └── ...
├── lib/
│   ├── api-client.ts              # Axios instance & API methods
│   ├── auth-service.ts            # Token/user localStorage
│   ├── auth-context.tsx           # React Context & useAuth hook
│   ├── validation-schemas.ts      # Zod schemas
│   └── ...
└── types/
    └── index.ts                   # Type definitions (User, AuthResponse)
```

## Testing the Integration

### 1. Start your backend
```bash
# Backend should be running on http://localhost:8080
node server.js  # or your backend start command
```

### 2. Start the frontend dev server
```bash
npm run dev
```

### 3. Test login
- Navigate to `http://localhost:3000/login`
- Enter valid credentials from your backend
- Should redirect to `/dashboard` on success

### 4. Test register
- Navigate to `http://localhost:3000/register`
- Fill in the form
- Should redirect to `/dashboard` on success

### 5. Verify token persistence
- Login successfully
- Check browser DevTools → Application → Local Storage
- You should see `authToken` and `authUser` keys
- Refresh the page - you should stay logged in

### 6. Test auto-logout
- Make a request to a protected endpoint with an expired token
- Should get 401 error and auto-logout

## Protected Routes

To protect routes that require authentication:

```typescript
'use client';
import { useAuth } from '@/lib/auth-context';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function ProtectedPage() {
  const { user, token } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!token) {
      router.push('/login');
    }
  }, [token, router]);

  if (!token) return null;

  return <div>Protected content for {user?.fullName}</div>;
}
```

## Error Handling

Errors from the API are automatically normalized:

```typescript
const { error } = useAuth();
// error contains the backend error message
// e.g., "Invalid email or password" or "Email already exists"
```

To display errors in forms:

```typescript
const { error } = useAuth();
return (
  <form>
    {error && <div className="error-message">{error}</div>}
    {/* form fields */}
  </form>
);
```

## Next Steps

1. ✅ **Core auth integration** - DONE
2. ⏳ **Add refresh token endpoint** - Extend auth context with token refresh
3. ⏳ **Add password reset** - New endpoint and flow
4. ⏳ **Add email verification** - Verify user emails on registration
5. ⏳ **Add role-based access control** - Admin, user roles
6. ⏳ **Add logout from all devices** - Backend session management

## Production Considerations

- **HTTPS only** - Use secure cookies in production
- **Token rotation** - Implement refresh token rotation
- **CSRF protection** - Add CSRF tokens if needed
- **Rate limiting** - Backend should implement rate limiting
- **Monitoring** - Log failed auth attempts
- **Security headers** - Ensure backend sends proper security headers

## Troubleshooting

**Q: Login fails with "Invalid email or password"**
- A: Check that your backend is running on `http://localhost:8080/api/v1`
- A: Verify credentials are correct in backend
- A: Check browser console for detailed error

**Q: Token not persisting after page reload**
- A: Check that localStorage is enabled
- A: Check that `authToken` and `authUser` keys exist in DevTools
- A: Verify `authService.hydrateAuth()` is being called in AuthContext

**Q: Getting 401 errors on API calls**
- A: Token may have expired - try logging out and logging back in
- A: Check that backend is validating tokens correctly
- A: Verify token format is correct (Bearer scheme)

**Q: Form validation errors appearing before user types**
- A: This is expected behavior - client validates on change
- A: Submit will only work if form is valid

## Support

For issues or questions about the auth integration, check:
1. Backend API documentation
2. Zod validation schema errors
3. Browser console for detailed errors
4. `src/lib/auth-context.tsx` for implementation details
