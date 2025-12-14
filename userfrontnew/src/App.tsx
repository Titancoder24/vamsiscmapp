
import { BrowserRouter, Route, Routes } from "react-router-dom";
// import { Navbar } from "./components/Navbar";
import ScrollToTop from "./components/ScrollToTop";
import { Toaster } from './components/ui/toaster';
import { AuthProvider } from './contexts/AuthContext';
import { LanguageProvider } from './contexts/LanguageContext';
import { Navbar } from "./modules/Navbar";
// import AnswerEvaluationPage from "./pages/AnswerEvaluation";
// import AnswerWriting from "./pages/AnswerWriting";
// import CreateRoadmap from "./pages/CreateRoadmap";
// import DailyNews from "./pages/DailyNews";
// import DailyNewsDetail from "./pages/DailyNewsDetail";
// import Home from './pages/Home';
// import MCQGenerator from './pages/MCQGenerator';
import MCQGenerator from "./modules/MCQGeneration";
import NotFound from "./pages/NotFound";
import Profile from "./pages/Profile";
import QuizAttempt from "./pages/QuizAttempt";
// import StudyRoadmap from "./pages/StudyRoadmap";

const App = () => {
  return (
    <AuthProvider>
      <LanguageProvider>
        <BrowserRouter>
          <ScrollToTop />
          <div className="flex flex-col h-screen overflow-hidden">
            <Navbar />
            <div className="flex-1 overflow-y-auto main-content-scrollbar">
              <Routes>
                {/* Public Routes */}
                {/* <Route path="/" element={<Home />} /> */}
                <Route path="/mcq-generator" element={<MCQGenerator />} />
                {/* <Route path="/answer-writing" element={<AnswerWriting />} /> */}
                <Route path="/quiz-attempt" element={<QuizAttempt />} />
                {/* <Route path="/answer-evaluations/:evaluationId" element={<AnswerEvaluationPage />} /> */}
                {/* <Route path="/study-roadmap" element={<StudyRoadmap />} /> */}
                {/* <Route path="/study-roadmap/calendar" element={<StudyRoadmapCalendar />} /> */}
                {/* <Route path="/create-roadmap" element={<CreateRoadmap />} /> */}
                {/* <Route path="/daily-news" element={<DailyNews />} /> */}
                {/* <Route path="/daily-news/:newsId" element={<DailyNewsDetail />} /> */}
                <Route path="/profile" element={<Profile />} />
                {/* <Route path="/test-history" element={<TestHistory />} /> */}
                {/* <Route path="/ai-map" element={<AiMap />} /> */}

                {/* 404 */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </div>
          </div>
          <Toaster />
        </BrowserRouter>
      </LanguageProvider>
    </AuthProvider>
  );
};

export default App