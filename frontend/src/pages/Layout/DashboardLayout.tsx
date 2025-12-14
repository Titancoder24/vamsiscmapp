import { AppSidebar } from "@/components/AppSidebar";
import { Navbar } from "@/components/Navbar";
import { SidebarProvider } from "@/components/ui/sidebar";
import { getStoredToken, handleTokenExpiration, isTokenExpired } from "@/utils/tokenUtils";
import { useEffect } from "react";
import { Toaster } from "react-hot-toast";
import { Outlet } from "react-router-dom";

const DashboardLayout = () => {

  // Check token expiration when accessing protected routes
  useEffect(() => {
    const token = getStoredToken();
    if (!token || isTokenExpired(token)) {
      // Token is missing or expired, redirect to login
      handleTokenExpiration("/");
    }
  }, []);

  return (
    <SidebarProvider>
      <Toaster position="top-right" />
      <div className="flex h-screen w-full overflow-hidden">
        <AppSidebar />

        <div className="flex flex-col flex-1 min-w-0">
          <Navbar />
          <main className="flex-1 overflow-auto p-4">
            {/* Temporarily disable auth check for testing */}
            <Outlet />
            {/* {isAuthenticated ? <Outlet /> : <Navigate to="/" replace />} */}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default DashboardLayout;
