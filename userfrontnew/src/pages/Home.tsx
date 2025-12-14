import {
  BarChart,
  BarChart3,
  Bolt,
  BookOpen,
  Brain,
  CheckCircle,
  CircleDot,
  FileText,
  GraduationCap,
  Instagram,
  Linkedin,
  Play,
  Rocket,
  Trophy,
  Twitter,
  Users,
  Youtube,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import AuthModal from "../components/AuthModal";
import { useAuth } from "../contexts/AuthContext";

export default function Home() {
  const [showLoginModal, setShowLoginModal] = useState(false);
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Check if user was redirected here after logout
  useEffect(() => {
    const fromLogout = searchParams.get('fromLogout');
    if (fromLogout === 'true') {
      setShowLoginModal(true);
      // Clean up the URL parameter
      navigate('/', { replace: true });
    }
  }, [searchParams, navigate]);

  const handleGetStarted = () => {
    if (isAuthenticated) {
      navigate("/mcq-generator");
    } else {
      setShowLoginModal(true);
    }
  };

  return (
    <section className="bg-[#141333] text-white">
      {/* Hero Section */}
      <div className="max-w-7xl mx-auto px-6 py-16 grid md:grid-cols-2 gap-10 items-center">
        {/* Left Content */}
        <div>
          <h1 className="text-4xl md:text-5xl font-bold leading-tight">
          Crack UPSC Smarter –
            <br />
            {/* With AI-Powered Learning */}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-pink-500 to-purple-500">
              With AI-Powered Learning
            </span>
          </h1>
          <p className="mt-6 text-gray-300">
            Personalized practice, writing evaluations, and daily updates — built for serious aspirants
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <button 
              onClick={handleGetStarted}
              className="px-6 py-3 rounded-md bg-gradient-to-r from-purple-500 to-pink-500 font-semibold hover:opacity-90 transition-opacity"
            >
              {isAuthenticated ? "Continue Learning" : "Start Learning Free"}
            </button>
            <button className="px-6 py-3 rounded-md border border-gray-500 flex items-center gap-2 hover:bg-gray-800 transition">
              <Play size={18} /> Watch How It Works
            </button>
          </div>
        </div>

        {/* Right Image */}
        <div>
          <img
            src="https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=800&q=80&auto=format&fit=crop"
            alt="People working on laptop"
            className="rounded-lg shadow-lg"
          />
        </div>
      </div>

      {/* AI Technology Section */}
      <div className="bg-[#0D0C1F] py-16">
        <div className="max-w-7xl mx-auto px-6">
          <h2 className="text-center text-2xl font-semibold mb-10">
            Powered by Advanced AI Technology
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
            {[
              {
                icon: <Brain className="text-pink-500" size={28} />,
                title: "AI MCQ Generator",
                desc: "Generate personalized MCQs from your study materials or specific topics",
                path: "/mcq-generator",
              },
              {
                icon: <FileText className="text-pink-500" size={28} />,
                title: "Mains Evaluation + Feedback",
                desc: "Get AI and mentor evaluations for your mains practice",
                path: "/answer-writing",
              },
              {
                icon: <Rocket className="text-pink-500" size={28} />,
                title: "Daily News GIST",
                desc: "Automatically tagged UPSC-relevant news updates",
                path: "/daily-news",
              },
              {
                icon: <BarChart3 className="text-pink-500" size={28} />,
                title: "Study Roadmap",
                desc: "AI-generated personalized preparation path with progress tracking",
                path: "/study-roadmap",
              },
            ].map((item, idx) => (
              <div 
                key={idx} 
                onClick={() => {
                  if (isAuthenticated) {
                    navigate(item.path);
                  } else {
                    setShowLoginModal(true);
                  }
                }}
                className="bg-[#111426] p-6 rounded-lg cursor-pointer hover:bg-[#1a1b3a] transition-colors duration-200 hover:scale-105 transform"
              >
                {item.icon}
                <h3 className="mt-4 font-semibold">{item.title}</h3>
                <p className="text-gray-400 text-sm mt-2">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* How It Works Section */}
      <div className="max-w-7xl mx-auto px-6 py-16">
        <h2 className="text-center text-2xl font-semibold mb-12">How StudyBuddy Works</h2>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-10 text-center">
          {[
            {
              icon: <FileText className="w-10 h-10 mx-auto text-pink-400 mb-3" />,
              title: "Upload",
              desc: "Upload your study materials or select topics",
            },
            {
              icon: <Bolt className="w-10 h-10 mx-auto text-pink-400 mb-3" />,
              title: "Generate",
              desc: "AI creates personalized practice questions",
            },
            {
              icon: <GraduationCap className="w-10 h-10 mx-auto text-pink-400 mb-3" />,
              title: "Learn",
              desc: "Practice with smart-generated questions",
            },
            {
              icon: <CheckCircle className="w-10 h-10 mx-auto text-pink-400 mb-3" />,
              title: "Evaluate",
              desc: "Get instant AI + mentor feedback",
            },
            {
              icon: <BarChart className="w-10 h-10 mx-auto text-pink-400 mb-3" />,
              title: "Track Progress",
              desc: "Monitor your improvement daily",
            },
          ].map((step, idx) => (
            <div key={idx}>
              {step.icon}
              <h4 className="font-medium">{step.title}</h4>
              <p className="text-gray-400 text-sm">{step.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Learn Together Section */}
      <div className="bg-[#0D0C1F] text-white px-6 md:px-16 py-16">
        <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-10 items-center">
          {/* Left */}
          <div>
            <h2 className="text-3xl md:text-4xl font-semibold mb-8">
              Learn Together, Grow Together
            </h2>
            <div className="space-y-4">
              {[
                {
                  icon: <Users className="text-pink-400" size={28} />,
                  title: "Join Peer Groups",
                  desc: "Connect with fellow UPSC aspirants",
                },
                {
                  icon: <GraduationCap className="text-pink-400" size={28} />,
                  title: "Chat with Mentors",
                  desc: "Get guidance from experienced mentors",
                },
                {
                  icon: <CircleDot className="text-pink-400" size={28} />,
                  title: "Live Doubt Sessions",
                  desc: "Get guidance from experienced mentors",
                },
              ].map((card, idx) => (
                <div key={idx} className="flex items-center bg-[#2C2B43] rounded-lg p-5 gap-4">
                  <div className="bg-pink-500/10 p-3 rounded-full">{card.icon}</div>
                  <div>
                    <h3 className="text-lg font-semibold">{card.title}</h3>
                    <p className="text-sm text-gray-300">{card.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right */}
          <div className="flex justify-center">
            <img
              src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=800&q=80"
              alt="People learning together"
              className="rounded-lg shadow-lg w-full max-w-md"
            />
          </div>
        </div>
      </div>

      {/* Progress Section */}
      <div>
        <div className="max-w-6xl mx-auto text-white px-6 space-y-20 md:px-16 py-16 text-center">
          <h2 className="text-3xl md:text-4xl font-semibold mb-8">Track Your Progress</h2>
          <div className="grid md:grid-cols-3 gap-6 mb-8">
            {[
              {
                icon: <BarChart3 className="text-pink-400 mb-4" size={36} />,
                title: "Performance Analytics",
                desc: "Detailed analysis of your preparation",
              },
              {
                icon: <Trophy className="text-pink-400 mb-4" size={36} />,
                title: "Smart Rank Tracking",
                desc: "Compare with other aspirants",
              },
              {
                icon: <BookOpen className="text-pink-400 mb-4" size={36} />,
                title: "Subject-wise Progress",
                desc: "Track your improvement in each subject",
              },
            ].map((card, idx) => (
              <div key={idx} className="bg-[#1C1B38] rounded-lg p-6 flex flex-col items-center text-center">
                {card.icon}
                <h3 className="text-lg font-semibold">{card.title}</h3>
                <p className="text-sm text-gray-400 mt-2">{card.desc}</p>
              </div>
            ))}
          </div>
          <button 
            onClick={handleGetStarted}
            className="px-6 py-3 rounded-md bg-gradient-to-r from-pink-500 to-purple-500 text-white font-medium hover:opacity-90 transition"
          >
            {isAuthenticated ? "View Your Progress" : "Track your UPSC readiness daily"}
          </button>
        </div>

        {/* Success Stories */}
        <div className="mx-auto bg-[#0D0C1F] text-white px-6 md:px-16 py-16 text-center space-y-20">
          <h2 className="text-3xl md:text-4xl font-semibold mb-8">Success Stories</h2>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                name: "R",
                feedback: "StudyBuddy's AI-powered practice helped me focus on my weak areas effectively.",
                rank: "UPSC CSE 2023 Rank 42",
              },
              {
                name: "O",
                feedback: "The personalized roadmap and mentor feedback were game-changers in my preparation.",
                rank: "UPSC CSE 2023 Rank 156",
              },
              {
                name: "A",
                feedback: "The daily news GST feature kept me updated with current affairs efficiently.",
                rank: "UPSC CSE 2023 Rank 389",
              },
            ].map((story, idx) => (
              <div key={idx} className="bg-[#1C1B38] rounded-lg p-6 text-left">
                <div className="w-10 h-10 rounded-full bg-pink-500 flex items-center justify-center text-lg font-bold">
                  {story.name}
                </div>
                <p className="mt-4 text-sm text-gray-300">{story.feedback}</p>
                <p className="mt-3 text-pink-400 text-sm font-medium">{story.rank}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <section className="bg-gradient-to-r from-purple-600 to-pink-500 text-white py-16 text-center">
        <h2 className="text-2xl md:text-3xl font-semibold mb-4">Start Your Journey for ₹0/month</h2>
        <p className="mb-6">No card needed. Try all core features for free.</p>
        <button 
          onClick={handleGetStarted}
          className="bg-white text-purple-700 hover:bg-gray-100 font-medium px-6 py-2 rounded-md shadow transition"
        >
          {isAuthenticated ? "Go to Dashboard" : "Get Started Now"}
        </button>
      </section>

      {/* Footer */}
      <footer className="bg-[#0D0C1F] text-gray-300 py-12">
        <div className="container mx-auto px-6 md:px-12 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div>
            <div className="flex items-center space-x-2 mb-3">
              <div className="w-6 h-6 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full" />
              <span className="text-lg font-semibold text-white">StudyBuddy</span>
            </div>
            <p className="text-sm">
              Empowering UPSC aspirants with AI-powered learning solutions.
            </p>
          </div>

          <div>
            <h3 className="text-white font-medium mb-3">Quick Links</h3>
            <ul className="space-y-2 text-sm">
              {["About Us", "Features", "Pricing", "Contact"].map((link, idx) => (
                <li key={idx}>
                  <a href="#" className="hover:underline">{link}</a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-white font-medium mb-3">Resources</h3>
            <ul className="space-y-2 text-sm">
              {["Blog", "Study Materials", "Success Stories", "FAQ"].map((link, idx) => (
                <li key={idx}>
                  <a href="#" className="hover:underline">{link}</a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-white font-medium mb-3">Connect With Us</h3>
            <div className="flex space-x-4">
              {[Twitter, Linkedin, Instagram, Youtube].map((Icon, idx) => (
                <a key={idx} href="#" aria-label={Icon.name} className="hover:text-white">
                  <Icon size={20} />
                </a>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-8 text-center text-sm text-gray-500">
          © 2024 StudyBuddy UPSC. All rights reserved.
        </div>
      </footer>
      
      {/* Auth Modal */}
      <AuthModal
        isOpen={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        onSuccess={() => {
          setShowLoginModal(false);
          navigate("/mcq-generator");
        }}
        title="Welcome to UPSC Prep!"
        message="Sign in to start your UPSC preparation journey with AI-powered tools."
      />
    </section>
  );
}
