import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Helmet } from "react-helmet";
import { Route, Routes, useLocation } from "react-router-dom";
import Login from "./pages/Login";

import { Toaster } from "@/components/ui/toaster"; // ADDED
import { useEffect } from "react";
import { useDispatch } from "react-redux";
import {
  loadUserFromStorage
} from "./features/auth/authSlice";
import { useInactivityTracker } from "./hooks/useInactivityTracker";
import AiMapManagement from "./pages/AiMapManagement";
import ChangePassword from "./pages/ChangePassword";
import Dashboard from "./pages/Dashboard";
import EditProfile from "./pages/EditProfile";
import EmployeeManagement from "./pages/EmployeeManagement";
import DashboardLayout from "./pages/Layout/DashboardLayout";
import MCQBank from "./pages/MCQBank";
import MCQCollection from "./pages/MCQCollection";
import McqGenerator from "./pages/MCQGenerator";
import NotFound from "./pages/NotFound";
import ResetPassword from "./pages/ResetPassword";
import RSSFeedManagement from "./pages/RSSFeedManagement";
import SettingsPage from "./pages/SettingsPage";
import StudentAnswerEvaluation from "./pages/StudentAnswerEvaluation";
import StudentDetail from "./pages/StudentDetail";
import SubjectManagement from "./pages/SubjectManagement";
import TestCreation from "./pages/TestCreation";
import UserManagement from "./pages/UserManagement";
import { getStoredToken, handleTokenExpiration, isTokenExpired } from "./utils/tokenUtils";
import { UserSyncService } from "./utils/userSync";

const queryClient = new QueryClient();

const App = () => {

  const dispatch = useDispatch();
  const location = useLocation();

  // Check token expiration on app initialization and route changes
  useEffect(() => {
    // Public routes that don't require authentication
    const publicRoutes = ['/', '/reset-password', '/change-password'];
    const isPublicRoute = publicRoutes.some(route => location.pathname.startsWith(route));
    
    // Skip token check for public routes
    if (isPublicRoute) {
      return;
    }

    // Check if token is expired
    const token = getStoredToken();
    if (!token || isTokenExpired(token)) {
      // Token is missing or expired, redirect to login
      handleTokenExpiration("/");
      return;
    }
  }, [location.pathname]);

  // Load user from localStorage on app initialization
  useEffect(() => {
    // Sync userfront users to admin format
    UserSyncService.syncUserfrontToAdmin();
    
    dispatch(loadUserFromStorage());
  }, [dispatch]);

  // Add inactivity tracking
  useInactivityTracker();
  
  return (
    <QueryClientProvider client={queryClient}>
      <Helmet>
        <title>UPSC Admin Panel</title>
      </Helmet>
      <Toaster /> {/* ADDED */}
      <Routes>
            {/* Public Routes */}
            <Route path="/" element={<Login />} />
            <Route path="/reset-password/:token" element={<ResetPassword />} />
            <Route path="/change-password" element={<ChangePassword />} />

            {/* Routes with Layout */}
            <Route element={<DashboardLayout />}>
              <Route path="/edit-profile" element={<EditProfile />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/user" element={<UserManagement />} />
              <Route path="/student/:id" element={<StudentDetail />} />
              <Route path="/employee" element={<EmployeeManagement />} />
              <Route path="/student-answer-evaluation" element={<StudentAnswerEvaluation />} />
              <Route path="/subject-management" element={<SubjectManagement />} />
              <Route path="/mcq-generator" element={<McqGenerator />} />
              <Route path="/mcq-bank" element={<MCQBank />} />
              <Route path="/mcq-collection" element={<MCQCollection />} />
              <Route path="/test-creation" element={<TestCreation />} />
              <Route path="/settings-page" element={<SettingsPage />} />
              <Route path="/ai-map-management" element={<AiMapManagement />} />
              <Route path="/rss-feed-management" element={<RSSFeedManagement />} />
            </Route>

            {/* 404 */}
            <Route path="*" element={<NotFound />} />
          </Routes>
    </QueryClientProvider>
  );
};

export default App;