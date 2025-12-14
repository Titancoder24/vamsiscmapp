import { BookOpen, Calendar, FileText, Home, Search, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const NotFound = () => {
  const navigate = useNavigate();

  const navigationLinks = [
    {
      name: "Home",
      path: "/",
      icon: Home,
      description: "Go back to homepage",
      color: "from-pink-500 to-purple-500"
    },
    {
      name: "MCQ Generator",
      path: "/mcq-generator",
      icon: FileText,
      description: "Generate multiple choice questions",
      color: "from-purple-500 to-pink-500"
    },
    {
      name: "Mains Evaluation",
      path: "/answer-writing",
      icon: BookOpen,
      description: "Evaluate your answer writing",
      color: "from-blue-500 to-purple-500"
    },
    {
      name: "Daily News",
      path: "/daily-news",
      icon: Search,
      description: "Read daily news and bookmarks",
      color: "from-green-500 to-blue-500"
    },
    {
      name: "Study Roadmap",
      path: "/study-roadmap",
      icon: Calendar,
      description: "Plan your study schedule",
      color: "from-orange-500 to-pink-500"
    },
    {
      name: "Profile",
      path: "/profile",
      icon: User,
      description: "View your profile",
      color: "from-indigo-500 to-purple-500"
    }
  ];

  return (
    <div className="min-h-screen bg-[#0C0C0C] text-white flex items-center justify-center p-8">
      <div className="max-w-4xl w-full text-center">
        {/* 404 Animation/Illustration */}
        <div className="mb-8">
          <div className="relative inline-block">
            <h1 className="text-9xl font-bold bg-gradient-to-r from-pink-500 via-purple-500 to-pink-500 bg-clip-text text-transparent animate-pulse">
              404
            </h1>
            <div className="absolute -top-4 -right-4 w-24 h-24 bg-gradient-to-r from-pink-500 to-purple-500 rounded-full opacity-20 blur-3xl animate-pulse"></div>
            <div className="absolute -bottom-4 -left-4 w-32 h-32 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full opacity-20 blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
          </div>
        </div>

        {/* Error Message */}
        <div className="mb-12">
          <h2 className="text-3xl font-bold mb-4">Page Not Found</h2>
          <p className="text-gray-400 text-lg max-w-2xl mx-auto">
            Oops! The page you're looking for doesn't exist. It might have been moved, deleted, or you entered the wrong URL.
          </p>
        </div>

        {/* Navigation Cards */}
        <div className="mb-8">
          <h3 className="text-xl font-semibold mb-6 text-gray-300">Quick Navigation</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {navigationLinks.map((link) => {
              const Icon = link.icon;
              return (
                <button
                  key={link.path}
                  onClick={() => navigate(link.path)}
                  className="group relative bg-[#1C1C1C] border border-[#3C3C3C] rounded-xl p-6 text-left hover:border-pink-500 hover:bg-[#2D2D2D] transition-all duration-300 transform hover:scale-105 hover:shadow-lg hover:shadow-pink-500/20"
                >
                  <div className={`w-12 h-12 rounded-lg bg-gradient-to-r ${link.color} p-3 mb-4 group-hover:scale-110 transition-transform`}>
                    <Icon className="w-full h-full text-white" />
                  </div>
                  <h4 className="text-lg font-semibold mb-2 group-hover:text-pink-400 transition-colors">
                    {link.name}
                  </h4>
                  <p className="text-sm text-gray-400 group-hover:text-gray-300 transition-colors">
                    {link.description}
                  </p>
                  <div className="absolute bottom-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                    <span className="text-pink-500 text-sm font-medium">→</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Back Button */}
        <div className="flex justify-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className="px-6 py-3 bg-[#1C1C1C] border border-[#3C3C3C] rounded-lg hover:bg-[#2D2D2D] hover:border-pink-500 text-gray-300 hover:text-white transition-colors"
          >
            ← Go Back
          </button>
          <button
            onClick={() => navigate('/')}
            className="px-6 py-3 bg-gradient-to-r from-pink-500 to-purple-500 rounded-lg hover:from-pink-600 hover:to-purple-600 text-white font-semibold transition-all transform hover:scale-105"
          >
            Go to Homepage
          </button>
        </div>
      </div>
    </div>
  );
};

export default NotFound;

