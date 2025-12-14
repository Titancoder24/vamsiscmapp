/**
 * JWT Token utilities for handling token expiration and validation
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
 * Check if token will expire within specified minutes
 */
export function isTokenExpiringSoon(token: string, minutesThreshold: number = 5): boolean {
  const timeUntilExpiration = getTimeUntilExpiration(token);
  if (!timeUntilExpiration) return true;
  
  const thresholdMs = minutesThreshold * 60 * 1000;
  return timeUntilExpiration <= thresholdMs;
}

/**
 * Get user info from token
 */
export function getUserFromToken(token: string): { userId?: string; email?: string } | null {
  const decoded = decodeJWT(token);
  if (!decoded) return null;
  
  return {
    userId: decoded.userId || decoded.sub || decoded.id,
    email: decoded.email
  };
}

/**
 * Format time remaining until expiration
 */
export function formatTimeUntilExpiration(token: string): string {
  const timeUntilExpiration = getTimeUntilExpiration(token);
  if (!timeUntilExpiration) return 'Expired';
  
  if (timeUntilExpiration <= 0) return 'Expired';
  
  const minutes = Math.floor(timeUntilExpiration / (1000 * 60));
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  
  if (days > 0) return `${days}d ${hours % 24}h`;
  if (hours > 0) return `${hours}h ${minutes % 60}m`;
  return `${minutes}m`;
}

/**
 * Validate token format (basic check)
 */
export function isValidTokenFormat(token: string): boolean {
  if (!token || typeof token !== 'string') return false;
  
  const parts = token.split('.');
  return parts.length === 3;
}

/**
 * Get token from localStorage
 */
export function getStoredToken(): string | null {
  try {
    const user = localStorage.getItem('user');
    if (!user) return null;
    
    const userData = JSON.parse(user);
    return userData.token || null;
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
    localStorage.clear(); // Clear all localStorage to avoid any cached state
    sessionStorage.clear(); // Also clear sessionStorage
  } catch (error) {
    console.error('Error clearing auth data:', error);
  }
}

/**
 * Check if user should be logged out due to token expiration
 */
export function shouldLogoutUser(): boolean {
  const token = getStoredToken();
  if (!token) return true;
  
  return isTokenExpired(token);
}
