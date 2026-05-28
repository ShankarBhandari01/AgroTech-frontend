/**
 * Development helper file - API testing utilities
 * This file can be used in browser console to test auth APIs
 */

// Test login
async function testLogin(email = "test@example.com", password = "password123") {
  try {
    const response = await fetch("http://localhost:8080/api/v1/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await response.json();
    console.log("Login response:", data);
    if (data.token) {
      localStorage.setItem("authToken", data.token);
      localStorage.setItem("authUser", JSON.stringify(data.user));
      console.log("✓ Token saved to localStorage");
    }
    return data;
  } catch (error) {
    console.error("✗ Login failed:", error);
  }
}

// Test register
async function testRegister(
  fullName = "Test User",
  email = "test@example.com",
  password = "password123",
) {
  try {
    const response = await fetch("http://localhost:8080/api/v1/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fullName, email, password }),
    });
    const data = await response.json();
    console.log("Register response:", data);
    if (data.token) {
      localStorage.setItem("authToken", data.token);
      localStorage.setItem("authUser", JSON.stringify(data.user));
      console.log("✓ Token saved to localStorage");
    }
    return data;
  } catch (error) {
    console.error("✗ Register failed:", error);
  }
}

// Test protected endpoint (requires auth)
async function testProtected(endpoint = "/api/v1/users/me") {
  const token = localStorage.getItem("authToken");
  if (!token) {
    console.error("✗ No token found. Login first.");
    return;
  }

  try {
    const response = await fetch(`http://localhost:8080${endpoint}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await response.json();
    console.log("Protected endpoint response:", data);
    return data;
  } catch (error) {
    console.error("✗ Protected request failed:", error);
  }
}

// Clear auth
function clearAuth() {
  localStorage.removeItem("authToken");
  localStorage.removeItem("authUser");
  console.log("✓ Auth cleared");
}

// Show current auth state
function showAuthState() {
  const token = localStorage.getItem("authToken");
  const user = localStorage.getItem("authUser");
  console.log({
    authenticated: !!token,
    token: token ? `${token.slice(0, 20)}...` : null,
    user: user ? JSON.parse(user) : null,
  });
}

// Usage examples in browser console:
// testLogin('user@example.com', 'password')
// testRegister('John Doe', 'john@example.com', 'password')
// testProtected('/api/v1/users/me')
// showAuthState()
// clearAuth()

console.log(
  "%cAuth Testing Utilities Loaded",
  "color: green; font-weight: bold",
);
console.log("Available functions:");
console.log("  testLogin(email, password) - Test login endpoint");
console.log(
  "  testRegister(fullName, email, password) - Test register endpoint",
);
console.log("  testProtected(endpoint) - Test protected endpoint with token");
console.log("  showAuthState() - Show current auth state");
console.log("  clearAuth() - Clear stored auth data");
