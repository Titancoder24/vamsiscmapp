/**
 * Test utility for token expiration
 * This can be used in browser console to test token expiration
 */

import { decodeJWT, getStoredToken, getTimeUntilExpiration, getTokenExpirationTime, isTokenExpired } from './tokenUtils';

/**
 * Test token expiration - logs token status to console
 * Usage: In browser console, import and call testTokenExpiration()
 */
export function testTokenExpiration() {
  const token = getStoredToken();
  
  if (!token) {
    console.log('❌ No token found in storage');
    return {
      hasToken: false,
      isExpired: true,
      message: 'No token found'
    };
  }
  
  const decoded = decodeJWT(token);
  const isExpired = isTokenExpired(token);
  const expirationTime = getTokenExpirationTime(token);
  const timeUntilExpiration = getTimeUntilExpiration(token);
  
  console.log('🔍 Token Status:');
  console.log('  Token exists:', !!token);
  console.log('  Token decoded:', decoded ? 'Yes' : 'No');
  console.log('  Is expired:', isExpired);
  
  if (decoded) {
    console.log('  User ID:', decoded.userId || decoded.id || 'N/A');
    console.log('  Email:', decoded.email || 'N/A');
    console.log('  Expiration timestamp:', decoded.exp);
    
    if (expirationTime) {
      const expirationDate = new Date(expirationTime);
      console.log('  Expiration date:', expirationDate.toLocaleString());
    }
    
    if (timeUntilExpiration) {
      const minutes = Math.floor(timeUntilExpiration / (1000 * 60));
      const hours = Math.floor(minutes / 60);
      console.log('  Time until expiration:', `${hours}h ${minutes % 60}m`);
    }
  }
  
  return {
    hasToken: true,
    isExpired,
    decoded,
    expirationTime,
    timeUntilExpiration,
    message: isExpired ? 'Token is expired' : 'Token is valid'
  };
}

/**
 * Simulate token expiration by modifying localStorage
 * WARNING: This is for testing only
 */
export function simulateTokenExpiration() {
  const token = getStoredToken();
  if (!token) {
    console.log('❌ No token to expire');
    return;
  }
  
  const decoded = decodeJWT(token);
  if (!decoded) {
    console.log('❌ Cannot decode token');
    return;
  }
  
  // Create an expired token by setting exp to past time
  const expiredToken = {
    ...decoded,
    exp: Math.floor(Date.now() / 1000) - 3600 // Expired 1 hour ago
  };
  
  // Note: This won't actually work because we can't recreate the JWT signature
  // This is just for demonstration
  console.log('⚠️ Cannot simulate token expiration by modifying token (JWT signature required)');
  console.log('💡 To test expiration:');
  console.log('   1. Wait for token to expire naturally (24 hours)');
  console.log('   2. Or manually clear localStorage: localStorage.clear()');
  console.log('   3. Or modify backend JWT_EXPIRES_IN to a shorter time');
}

// Make it available globally for testing
if (typeof window !== 'undefined') {
  (window as any).testTokenExpiration = testTokenExpiration;
  (window as any).simulateTokenExpiration = simulateTokenExpiration;
  
  // Also attach immediately to ensure it's available
  console.log('✅ Token expiration test utilities loaded. Use testTokenExpiration() in console.');
}

