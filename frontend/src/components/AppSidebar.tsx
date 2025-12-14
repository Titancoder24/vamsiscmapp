import type { RootState } from "@/app/store";
import Logo from "@/assets/images/logo.png";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { useAuth } from "@/hooks/useAuth";
import {
  FaBook,
  FaChartPie,
  FaClipboardList,
  FaCog,
  FaCommentDots,
  FaLayerGroup,
  FaRss,
  FaUserTie
} from "react-icons/fa";
import { useSelector } from "react-redux";
import { NavLink } from "react-router-dom";

const navigationItems = [
  {
    title: "Dashboard",
    url: "/dashboard",
    icon: FaChartPie,
  },
  {
    title: "Employee Management",
    url: "/employee",
    icon: FaUserTie,
  },
  {
    title: "Student Management",
    url: "/user",
    icon: FaLayerGroup,
  },
  {
    title: "Student Answer Evaluation",
    url: "/student-answer-evaluation",
    icon: FaCommentDots,
  },
  {
    title: "Subject Management",
    url: "/subject-management",
    icon: FaBook,
  },
  {
    title: "MCQ Generator",
    url: "/mcq-generator",
    icon: FaUserTie,
  },
  {
    title: "MCQ Bank",
    url: "/mcq-bank",
    icon: FaClipboardList,
  },
  {
    title: "Settings",
    url: "/settings-page",
    icon: FaCog,
  },
  // {
  //   title: "AI Map Management",
  //   url: "/ai-map-management",
  //   icon: FaMap,
  // },
  {
    title: "RSS Feed Management",
    url: "/rss-feed-management",
    icon: FaRss,
  },
];

export function AppSidebar() {
  const { user } = useAuth();
  const userFromRedux = useSelector((state: RootState) => state.auth.user);

  // Get user data (prefer Redux state over useAuth hook)
  const currentUser = userFromRedux || user;
  const userRole = currentUser?.role;

  // All users have access to all navigation items
  const visibleItems = navigationItems;

  return (
    <Sidebar>
      <SidebarContent className="bg-[#0f1e3e] text-white h-screen border-r border-[#1f2f4a] shadow-md">
        {/* Logo and Title */}
        <div className="p-4 border-b border-[#1f2f4a] mb-2">
          <div className="flex items-center gap-3">
            <img src={Logo} alt="logo" className="h-8 w-auto object-contain" />
            <span className="font-bold text-white text-lg">UPSC AI</span>
          </div>
        </div>

        {/* User Role Badge */}
        {currentUser && (
          <div className="px-4 pb-2">
            <div className="text-xs text-white/60 mb-1 gap-1 flex items-center">
              <span>Logged in as:</span>
              <span
                className={`text-xs px-2  rounded-lg ${
                  userRole === "Admin"
                    ? "bg-green-600 text-white"
                    : "bg-blue-600 text-white"
                }`}
              >
                {userRole}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-white/80 truncate">
                {currentUser.name}
              </span>
            </div>
          </div>
        )}

        {/* Menu Items */}
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {visibleItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink
                      to={item.url}
                      end
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-4 py-2 rounded-md transition-colors duration-200 ${
                          isActive
                            ? "bg-gray-700 bg-opacity-20 text-white"
                            : "text-white/80 hover:bg-gray-700"
                        }`
                      }
                    >
                      <item.icon className="text-lg" />
                      <span className="text-sm">{item.title}</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Permissions Debug (Development Only) */}
        {import.meta.env.DEV && currentUser && (
          <div className="px-4 py-2 border-t border-[#1f2f4a] mt-auto">
            <div className="text-xs text-white/50">
              Visible items: {visibleItems.length}/{navigationItems.length}
            </div>
          </div>
        )}
      </SidebarContent>
    </Sidebar>
  );
}
