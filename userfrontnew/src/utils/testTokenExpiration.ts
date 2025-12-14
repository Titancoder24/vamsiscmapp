/**
 * Test utility for token expiration
 * This can be used in browser console to test token expiration
 */

import { decodeJWT, getStoredToken, getTimeUntilExpiration, getTokenExpirationTime, isTokenExpired } from './tokenUtils';

/**
 * Test token expiration - logs token status to console
 * Usage: In browser console, call testTokenExpiration()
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

// Make it available globally for testing
if (typeof window !== 'undefined') {
  (window as any).testTokenExpiration = testTokenExpiration;
}

