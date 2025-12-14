/**
 * Utility to sync user data between userfront and admin applications
 * This ensures registered users from userfront appear in admin user management
 */

interface UserfrontUser {
  id: string;
  name: string;
  email: string;
  mobile?: string;
  provider: 'google' | 'email';
  token: string;
}

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  token: string;
}

export class UserSyncService {
  private static readonly USERFRONT_USER_KEY = 'user';
  private static readonly ADMIN_TOKEN_KEY = 'token';
  private static readonly ADMIN_USER_KEY = 'user';

  /**
   * Check if user is logged in via userfront and sync to admin format
   */
  static syncUserfrontToAdmin(): boolean {
    try {
      const userfrontUserStr = localStorage.getItem(this.USERFRONT_USER_KEY);
      
      if (!userfrontUserStr) {
        return false;
      }

      const userfrontUser: UserfrontUser = JSON.parse(userfrontUserStr);
      
      // Check if this is a student user (has token but no admin role)
      if (userfrontUser.token && !localStorage.getItem(this.ADMIN_TOKEN_KEY)) {
        // Convert userfront user to admin-compatible format
        const adminUser: AdminUser = {
          id: userfrontUser.id,
          name: userfrontUser.name,
          email: userfrontUser.email,
          role: 'Student', // Mark as student
          token: userfrontUser.token
        };

        // Store in admin format
        localStorage.setItem(this.ADMIN_TOKEN_KEY, userfrontUser.token);
        localStorage.setItem(this.ADMIN_USER_KEY, JSON.stringify(adminUser));
        
        console.log('✅ Synced userfront user to admin format');
        return true;
      }
    } catch (error) {
      console.error('❌ Failed to sync userfront user:', error);
    }
    
    return false;
  }

  /**
   * Clear all user data from both formats
   */
  static clearAllUserData(): void {
    localStorage.removeItem(this.USERFRONT_USER_KEY);
    localStorage.removeItem(this.ADMIN_TOKEN_KEY);
    localStorage.removeItem(this.ADMIN_USER_KEY);
    console.log('🧹 Cleared all user data');
  }

  /**
   * Get current user regardless of storage format
   */
  static getCurrentUser(): AdminUser | null {
    try {
      // First try admin format
      const adminUserStr = localStorage.getItem(this.ADMIN_USER_KEY);
      if (adminUserStr) {
        return JSON.parse(adminUserStr);
      }

      // Then try userfront format
      const userfrontUserStr = localStorage.getItem(this.USERFRONT_USER_KEY);
      if (userfrontUserStr) {
        const userfrontUser: UserfrontUser = JSON.parse(userfrontUserStr);
        return {
          id: userfrontUser.id,
          name: userfrontUser.name,
          email: userfrontUser.email,
          role: 'Student',
          token: userfrontUser.token
        };
      }
    } catch (error) {
      console.error('❌ Failed to get current user:', error);
    }
    
    return null;
  }

  /**
   * Check if user has admin privileges
   */
  static isAdmin(): boolean {
    const user = this.getCurrentUser();
    return user?.role === 'Admin' || user?.role === 'Employee';
  }

  /**
   * Check if user is a student
   */
  static isStudent(): boolean {
    const user = this.getCurrentUser();
    return user?.role === 'Student';
  }
}
