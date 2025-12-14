import type { RootState } from "@/app/store";
import { logout } from "@/features/auth/authSlice";
import { handleTokenExpiration } from "@/utils/tokenUtils";
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation } from "react-router-dom";
import { toast } from "sonner";

export const useInactivityTracker = () => {
  const dispatch = useDispatch();
  const location = useLocation();
  const { isAuthenticated } = useSelector((state: RootState) => state.auth);

  useEffect(() => {
    // Only track if user is authenticated
    if (!isAuthenticated) return;

    // Public routes that don't require inactivity tracking
    const publicRoutes = ['/', '/reset-password', '/change-password'];
    const isPublicRoute = publicRoutes.some(route => location.pathname.startsWith(route));
    if (isPublicRoute) return;

    const INACTIVITY_TIMEOUT = 60 * 60 * 5000; // 1 hour in milliseconds
    let inactivityTimer: NodeJS.Timeout | null = null;

    // Activity events to track
    const activityEvents = [
      'mousedown',
      'mousemove',
      'keypress',
      'scroll',
      'touchstart',
      'click',
      'keydown'
    ];

    // Reset inactivity timer
    const resetInactivityTimer = () => {
      if (inactivityTimer) {
        clearTimeout(inactivityTimer);
      }

      inactivityTimer = setTimeout(() => {
        // Tab has been inactive for 1 hour
        dispatch(logout());
        handleTokenExpiration("/");
        toast.error("Session expired due to inactivity");
      }, INACTIVITY_TIMEOUT);
    };

    // Handle tab visibility changes
    const handleVisibilityChange = () => {
      if (document.hidden) {
        // Tab is hidden, pause timer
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
    activityEvents.forEach(event => {
      document.addEventListener(event, resetInactivityTimer, true);
    });

    // Set up visibility change listener
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Initialize timer
    resetInactivityTimer();

    // Cleanup
    return () => {
      activityEvents.forEach(event => {
        document.removeEventListener(event, resetInactivityTimer, true);
      });
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (inactivityTimer) {
        clearTimeout(inactivityTimer);
      }
    };
  }, [isAuthenticated, location.pathname, dispatch]);
};