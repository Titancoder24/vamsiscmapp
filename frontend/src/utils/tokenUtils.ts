/**
 * Universal JWT Token utilities for handling token expiration and validation
 * Can be used in both admin and userfront applications
 */

interface DecodedToken {
  exp: number;
  iat: number;
  userId?: string;
  email?: string;
  [key: string]: any;
}

/**
 * Decode JWT token without verification (client-side only)
 * Note: This is for checking expiration only, not for security validation
 */
export function decodeJWT(token: string): DecodedToken | null {
  try {
    const base64Url = token.split('.')[1];
    if (!base64Url) return null;
    
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    
    return JSON.parse(jsonPayload);
  } catch (error) {
    console.error('Error decoding JWT token:', error);
    return null;
  }
}

/**
 * Check if JWT token is expired
 */
export function isTokenExpired(token: string): boolean {
  if (!token) return true;
  
  const decoded = decodeJWT(token);
  if (!decoded || !decoded.exp) return true;
  
  const currentTime = Math.floor(Date.now() / 1000);
  return decoded.exp < currentTime;
}

/**
 * Get token expiration time in milliseconds
 */
export function getTokenExpirationTime(token: string): number | null {
  const decoded = decodeJWT(token);
  if (!decoded || !decoded.exp) return null;
  
  return decoded.exp * 1000; // Convert to milliseconds
}

/**
 * Get time until token expires in milliseconds
 */
export function getTimeUntilExpiration(token: string): number | null {
  const expirationTime = getTokenExpirationTime(token);
  if (!expirationTime) return null;
  
  return expirationTime - Date.now();
}

/**
 * Get token from localStorage (supports both admin and userfront formats)
 */
export function getStoredToken(): string | null {
  try {
    // Try admin format first (token stored directly)
    let token = localStorage.getItem("token");
    if (token) return token;
    
    // Try userfront format (token in user object)
    const userStr = localStorage.getItem("user");
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        return user.token || null;
      } catch (error) {
        console.error('Error parsing user data from localStorage:', error);
      }
    }
    
    return null;
  } catch (error) {
    console.error('Error getting stored token:', error);
    return null;
  }
}

/**
 * Clear all authentication data from storage
 */
export function clearAuthData(): void {
  try {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    localStorage.clear(); // Clear all localStorage to avoid any cached state
    sessionStorage.clear(); // Also clear sessionStorage
  } catch (error) {
    console.error('Error clearing auth data:', error);
  }
}

/**
 * Handle token expiration - redirects to login page
 * This is a universal function that works for both admin and userfront
 */
export function handleTokenExpiration(loginPath: string = '/'): void {
  // Prevent multiple redirects
  const currentUrl = new URL(window.location.href);
  if (currentUrl.pathname === loginPath && currentUrl.searchParams.has('fromLogout')) {
    return;
  }
  
  // Clear auth data
  clearAuthData();
  
  // Redirect to login page
  window.location.href = `${loginPath}?fromLogout=true&reason=tokenExpired`;
}


