import { Button } from "@/components/ui/button";
import { LogOut, Menu, User, X } from "lucide-react";
import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import AuthModal from "../components/AuthModal";
import { useAuth } from "../contexts/AuthContext";

export const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuth();

  const navLinks = [
    // { name: "Home", path: "/" },
    { name: "", path: "/mcq-generator" },
    // { name: "Mains Evaluation", path: "/answer-writing" },
    // { name: "AI Map", path: "/ai-map" },
    // { name: "Daily News", path: "/daily-news" },
    // { name: "Study Roadmap", path: "/study-roadmap" },
    // { name: "Test History", path: "/test-history" },
    // { name: "Profile", path: "/profile" } // Add if profile route exists
  ];

  return (
    <nav className="w-full bg-[#0b0b1a] text-white shadow-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-6 py-1 flex justify-between items-center">
        {/* Logo */}
        <h1 className="text-2xl font-bold text-pink-500">MCQ Generator</h1>

        {/* Desktop Menu */}
        <ul className="hidden md:flex space-x-8 text-sm font-medium">
          {navLinks.map((link) => (
            <li key={link.name}>
              <NavLink
                to={link.path}
                className={({ isActive }) =>
                  `transition-colors cursor-pointer px-2 py-1 rounded ${
                    isActive ? "text-pink-500" : "hover:text-pink-500 hover:bg-[#1a1b3a]"
                  }`
                }
              >
                {link.name}
              </NavLink>
            </li>
          ))}
        </ul>

        {/* CTA Button / User Profile */}
        <div className="hidden md:flex items-center space-x-4">
          {/* <LanguageSwitcher /> */}
          {isAuthenticated ? (
            <>
              <button 
                onClick={() => navigate('/profile')}
                className="flex items-center space-x-2 hover:text-pink-500 hover:bg-[#1a1b3a] px-2 py-1 rounded transition-colors cursor-pointer"
              >
                <User className="w-4 h-4" />
                <span className="text-sm">{user?.name}</span>
              </button>
              <Button
                variant="outline"
                size="sm"
                onClick={logout}
                className="border-pink-500 text-pink-500 hover:bg-pink-500 hover:text-white"
              >
                <LogOut className="w-4 h-4 mr-1" />
                Logout
              </Button>
            </>
          ) : (
            <Button
              className="bg-pink-500 hover:bg-pink-600 text-white rounded-xl"
              onClick={() => setShowLoginModal(true)}
            >
              Get Started
            </Button>
          )}
        </div>

        {/* Mobile Menu Icon */}
        <div className="md:hidden">
          <button onClick={() => setIsOpen(!isOpen)}>
            {isOpen ? (
              <X className="text-pink-500" />
            ) : (
              <Menu className="text-pink-500" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {isOpen && (
        <div className="md:hidden bg-[#0b0b1a] px-6 pb-4">
          <ul className="flex flex-col space-y-4 text-sm font-medium">
            {navLinks.map((link) => (
              <li key={link.name}>
                <NavLink
                  to={link.path}
                  className={({ isActive }) =>
                    `transition-colors cursor-pointer ${
                      isActive ? "text-pink-500" : "hover:text-pink-500"
                    }`
                  }
                  onClick={() => setIsOpen(false)} // close menu on click
                >
                  {link.name}
                </NavLink>
              </li>
            ))}
          </ul>
          {isAuthenticated ? (
            <div className="mt-4 space-y-2">
              <button 
                onClick={() => {
                  navigate('/profile');
                  setIsOpen(false);
                }}
                className="flex items-center space-x-2 text-sm hover:text-pink-500 hover:bg-[#1a1b3a] px-2 py-1 rounded transition-colors w-full text-left"
              >
                <User className="w-4 h-4" />
                <span>{user?.name}</span>
              </button>
              <Button 
                onClick={logout}
                className="w-full bg-red-500 hover:bg-red-600 text-white rounded-xl"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </Button>
            </div>
          ) : (
            <Button 
              onClick={() => {
                setShowLoginModal(true);
                setIsOpen(false);
              }}
              className="mt-4 w-full bg-pink-500 hover:bg-pink-600 text-white rounded-xl"
            >
              Get Started
            </Button>
          )}
        </div>
      )}
      
      {/* Auth Modal */}
      <AuthModal
        isOpen={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        onSuccess={() => {
          setShowLoginModal(false);
          navigate("/mcq-generator");
        }}
        title="Welcome to UPSC Prep!"
        message="Sign in to start generating MCQs and track your progress."
      />
    </nav>
  );
};
