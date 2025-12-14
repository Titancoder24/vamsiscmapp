import { toast } from "@/hooks/use-toast";
import type { ReactNode } from "react";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { apiService } from "../services/api";
import type { AuthContextType, RegisterData, User } from "../types/auth";
import {
  clearAuthData,
  formatTimeUntilExpiration,
  getStoredToken,
  isTokenExpired,
  isTokenExpiringSoon,
} from "../utils/tokenUtils";

// Google OAuth types
declare global {
  interface Window {
    google: {
      accounts: {
        id: {
          initialize: (config: unknown) => void;
          prompt: () => void;
          renderButton: (element: HTMLElement, config: unknown) => void;
        };
        oauth2: {
          initTokenClient: (config: unknown) => {
            requestAccessToken: () => void;
          };
        };
      };
    };
  }
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

export { useAuth };

interface AuthProviderProps {
  children: ReactNode;
}

const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // Handle automatic logout
  const handleAutomaticLogout = useCallback(
    (reason: string = "Session expired") => {
      // Prevent multiple logout attempts
      if (isLoggingOut) {
        return;
      }

      // Check if we're already on home page with logout params to prevent loops
      const currentUrl = new URL(window.location.href);
      if (
        currentUrl.pathname === "/" &&
        currentUrl.searchParams.has("fromLogout")
      ) {
        return;
      }

      setIsLoggingOut(true);
      setUser(null);
      clearAuthData();

      toast({
        title: reason,
        description: "Your session has expired. Please login again.",
        variant: "destructive",
      });

      // Navigate to home page
      window.location.href = "/?fromLogout=true&reason=sessionExpired";
    },
    [isLoggingOut]
  );

  // Set up API service logout callback
  useEffect(() => {
    apiService.setLogoutCallback(() => {
      handleAutomaticLogout("Token expired");
    });
  }, [handleAutomaticLogout]);

  // Check token expiration periodically
  useEffect(() => {
    // Only run token checks if user is logged in
    if (!user) return;

    // Check if we're already on logout page to prevent loops
    const currentUrl = new URL(window.location.href);
    if (
      currentUrl.pathname === "/" &&
      currentUrl.searchParams.has("fromLogout")
    ) {
      return;
    }

    const checkTokenExpiration = () => {
      const token = getStoredToken();
      if (!token) return;

      if (isTokenExpired(token)) {
        handleAutomaticLogout("Token expired");
        return;
      }

      // Warn user if token is expiring soon (within 5 minutes)
      if (isTokenExpiringSoon(token, 5)) {
        const timeLeft = formatTimeUntilExpiration(token);

        toast({
          title: "Session Expiring Soon",
          description: `Your session will expire in ${timeLeft}. Please save your work.`,
          variant: "default",
        });
      }
    };

    // Check immediately
    checkTokenExpiration();

    // Set up periodic check every 30 seconds
    const interval = setInterval(checkTokenExpiration, 30000);

    return () => clearInterval(interval);
  }, [user, handleAutomaticLogout]);

  // Add this useEffect hook inside AuthProvider, after the existing useEffects (around line 128)

  // Inactivity tracking - logout after 1 hour of inactivity
  useEffect(() => {
    if (!user) return; // Only track if user is logged in

    const INACTIVITY_TIMEOUT = 60 * 60 * 1000; // 1 hour in milliseconds
    let inactivityTimer: NodeJS.Timeout | null = null;

    // Activity events to track
    const activityEvents = [
      "mousedown",
      "mousemove",
      "keypress",
      "scroll",
      "touchstart",
      "click",
      "keydown",
    ];

    // Reset inactivity timer
    const resetInactivityTimer = () => {
      if (inactivityTimer) {
        clearTimeout(inactivityTimer);
      }

      inactivityTimer = setTimeout(() => {
        // Tab has been inactive for 1 hour
        handleAutomaticLogout("Session expired due to inactivity");
      }, INACTIVITY_TIMEOUT);
    };

    // Handle tab visibility changes
    const handleVisibilityChange = () => {
      if (document.hidden) {
        // Tab is hidden, pause timer (we'll check when it becomes visible again)
        if (inactivityTimer) {
          clearTimeout(inactivityTimer);
          inactivityTimer = null;
        }
      } else {
        // Tab is visible again, reset timer
        resetInactivityTimer();
      }
    };

    // Set up activity listeners
    activityEvents.forEach((event) => {
      document.addEventListener(event, resetInactivityTimer, true);
    });

    // Set up visibility change listener
    document.addEventListener("visibilitychange", handleVisibilityChange);

    // Initialize timer
    resetInactivityTimer();

    // Cleanup
    return () => {
      activityEvents.forEach((event) => {
        document.removeEventListener(event, resetInactivityTimer, true);
      });
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (inactivityTimer) {
        clearTimeout(inactivityTimer);
      }
    };
  }, [user, handleAutomaticLogout]);

  useEffect(() => {
    // Skip auth check if already logging out
    if (isLoggingOut) return;

    // Check if we're already on logout page to prevent loops
    const currentUrl = new URL(window.location.href);
    if (
      currentUrl.pathname === "/" &&
      currentUrl.searchParams.has("fromLogout")
    ) {
      setIsLoading(false);
      return;
    }

    // Check if user is already logged in (from localStorage or API)
    const checkAuthStatus = async () => {
      try {
        const savedUser = localStorage.getItem("user");
        if (!savedUser) {
          setIsLoading(false);
          return;
        }

        const userData = JSON.parse(savedUser);
        const token = userData.token;

        if (!token) {
          setUser(null);
          clearAuthData();
          setIsLoading(false);
          return;
        }

        // Check if token is expired
        if (isTokenExpired(token)) {
          handleAutomaticLogout("Token expired on app load");
          return;
        }

        // Token is valid, set user
        setUser(userData);
      } catch (error) {
        console.error("Error checking auth status:", error);
        // Don't call handleAutomaticLogout here to avoid loops
        setUser(null);
        clearAuthData();
      } finally {
        setIsLoading(false);
      }
    };

    checkAuthStatus();
  }, [handleAutomaticLogout, isLoggingOut]);

  // Email/Password Login
  const login = async (email: string, password: string) => {
    try {
      setIsLoading(true);

      const response = await fetch(
        `${
          import.meta.env.VITE_API_URL || "http://localhost:5002/api/v1"
        }/student-auth/login`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        }
      );

      if (!response.ok) {
        const errorData = await response
          .json()
          .catch(() => ({ message: "Login failed" }));
        throw new Error(errorData.message || "Invalid email or password");
      }

      const data = await response.json();
      const userData = data.data;

      const user: User = {
        id: userData.user._id || userData.user.id,
        name: userData.user.fullName || userData.user.name,
        email: userData.user.email,
        mobile: userData.user.mobile,
        provider: "email",
      };

      // Store both user data and token
      const userWithToken = { ...user, token: userData.token };
      setUser(user);
      localStorage.setItem("user", JSON.stringify(userWithToken));
    } catch (error) {
      console.error("Email login failed:", error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // Registration
  const register = async (data: RegisterData) => {
    try {
      setIsLoading(true);

      const response = await fetch(
        `${
          import.meta.env.VITE_API_URL || "http://localhost:5002/api/v1"
        }/student-auth/register`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fullName: data.name,
            email: data.email,
            password: data.password,
            mobile: data.mobile,
            batch: new Date().getFullYear().toString(),
            course: data.course || "UPSC",
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response
          .json()
          .catch(() => ({ message: "Registration failed" }));
        throw new Error(errorData.message || "Registration failed");
      }

      const responseData = await response.json();
      const userData = responseData.data;

      const user: User = {
        id: userData.user._id || userData.user.id,
        name: userData.user.fullName || userData.user.name,
        email: userData.user.email,
        mobile: userData.user.mobile,
        provider: "email",
      };

      // Store both user data and token
      const userWithToken = { ...user, token: userData.token };
      setUser(user);
      localStorage.setItem("user", JSON.stringify(userWithToken));
    } catch (error) {
      console.error("Registration failed:", error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // Google OAuth Login
  const googleLogin = async () => {
    try {
      setIsLoading(true);

      // Initialize Google OAuth
      if (!window.google) {
        console.error("❌ Google OAuth library not loaded");
        throw new Error(
          "Google OAuth library not loaded. Please check your internet connection and try again."
        );
      }

      // Use Google OAuth to get user credentials
      interface GoogleOAuthResponse {
        access_token?: string;
        error?: string;
      }

      const credential = await new Promise<GoogleOAuthResponse>(
        (resolve, reject) => {
          window.google.accounts.oauth2
            .initTokenClient({
              client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
              scope: "openid email profile",
              callback: (response: GoogleOAuthResponse) => {
                if (response.error) {
                  reject(new Error(response.error));
                } else {
                  resolve(response);
                }
              },
            })
            .requestAccessToken();
        }
      );

      // Get user info from Google
      const userInfoResponse = await fetch(
        `https://www.googleapis.com/oauth2/v2/userinfo?access_token=${credential.access_token}`
      );
      if (!userInfoResponse.ok) {
        throw new Error("Failed to get user information from Google");
      }

      const googleUserInfo = await userInfoResponse.json();

      const googleUser = {
        name: googleUserInfo.name,
        email: googleUserInfo.email,
        googleId: googleUserInfo.id,
        avatar: googleUserInfo.picture,
      };

      // Call backend Google auth endpoint
      const response = await fetch(
        `${
          import.meta.env.VITE_API_URL || "http://localhost:5002/api/v1"
        }/student-auth/google`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(googleUser),
        }
      );

      if (!response.ok) {
        const errorData = await response
          .json()
          .catch(() => ({ message: "Authentication failed" }));
        throw new Error(errorData.message || "Backend authentication failed");
      }

      const data = await response.json();
      const userData = data.data;

      const user: User = {
        id: userData.user.id,
        name: userData.user.name,
        email: userData.user.email,
        avatar: userData.user.avatar || googleUser.avatar,
        provider: "google",
      };

      // Store both user data and token
      const userWithToken = { ...user, token: userData.token };
      setUser(user);
      localStorage.setItem("user", JSON.stringify(userWithToken));
    } catch (error) {
      console.error("Google login failed:", error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    // Prevent multiple logout attempts
    if (isLoggingOut) {
      return;
    }

    try {
      setIsLoggingOut(true);
      const user = JSON.parse(localStorage.getItem("user") || "{}");

      if (user.token) {
        // Call backend logout endpoint
        await fetch(
          `${
            import.meta.env.VITE_API_URL || "http://localhost:5002/api/v1"
          }/student-auth/logout`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${user.token}`,
            },
          }
        );
      }
    } catch (error) {
      console.error("❌ Logout error:", error);
    } finally {
      setUser(null);
      clearAuthData(); // Use the utility function

      // Navigate to home page with logout parameter
      window.location.href = "/?fromLogout=true";

      // Show logout toast
      toast({
        title: "Logged out",
        description: "You have been successfully logged out.",
        variant: "default",
      });
    }
  };

  const value: AuthContextType = {
    user,
    isAuthenticated: !!user,
    isLoading,
    login,
    register,
    googleLogin,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export { AuthProvider };
