import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
    BarChart3,
    BookOpen,
    Calendar,
    CheckSquare,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    ChevronUp,
    FileText,
    Target,
    X,
} from "lucide-react";
import React, { useMemo, useState } from "react";
import { AiOutlineCalendar } from "react-icons/ai";
import { BsCheckCircle } from "react-icons/bs";
import { FaClock } from "react-icons/fa";

const StudyRoadmap: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    // Step 1
    planName: "",
    startDate: "",
    targetExamDate: "",
    examType: "Prelims + Mains",
    currentStage: "Beginner (Just Starting)",
    // Step 2
    dailyStudyHours: 8,
    morningStudyHours: 4,
    eveningStudyHours: 4,
    studyPattern: "Consistent Daily (Same hours every day)",
    weeklyOffDays: "No off days (7 days/week)",
    // Step 3
    selectedSubjects: ["gs4"],
    selectedTopics: 0,
    subjectPriorities: {} as Record<string, string>,
    subjectTopics: {} as Record<string, string[]>,
    expandedSubjects: ["gs4"] as string[],
    // Step 4
    revisionCycles: "3 Cycles (Recommended)",
    revisionStrategy: "Spaced Repetition",
    mockTestFrequency: "Weekly (Full-length)",
    // Step 5
    prelimsTargetScore: "",
    mainsTargetScore: "",
    studyResources: [] as string[],
    mainGoals: "",
    additionalNotes: "",
  });

  const stepTitles = [
    "Basic Information",
    "Study Schedule",
    "Subjects & Topics",
    "Revision & Tests",
    "Goals & Resources",
  ];

  const stepIcons = [
    <div className="w-8 h-8 bg-white rounded flex items-center justify-center text-[#0B0B23] font-bold text-sm">
      W
    </div>,
    <Calendar className="w-8 h-8 text-white" />,
    <BookOpen className="w-8 h-8 text-white" />,
    <Target className="w-8 h-8 text-white" />,
    <BarChart3 className="w-8 h-8 text-white" />,
  ];

  const weeklyStudyHours = useMemo(() => {
    const hoursPerDay = formData.dailyStudyHours;
    const daysPerWeek = formData.weeklyOffDays.includes("No off days") ? 7 : 6;
    return hoursPerDay * daysPerWeek;
  }, [formData.dailyStudyHours, formData.weeklyOffDays]);

  const subjectsList = [
    {
      id: "gs4",
      name: "General Studies 4",
      description: "Ethics, Integrity, Aptitude",
      topics: [
        "Ethics and Human Interface",
        "Attitude",
        "Aptitude and Foundational Values",
        "Emotional Intelligence",
        "Public/Civil Service Values",
        "Probity in Governance",
      ],
    },
    {
      id: "essay",
      name: "Essay Writing",
      description: "Essay techniques & practice",
      topics: [
        "Social Issues",
        "Economic Issues",
        "Political Issues",
        "Philosophical Issues",
        "Environmental Issues",
        "Science & Technology",
      ],
    },
    {
      id: "csat",
      name: "CSAT",
      description: "Comprehension & Aptitude",
      topics: [
        "Reading Comprehension",
        "Interpersonal Skills",
        "Logical Reasoning",
        "Analytical Ability",
        "Decision Making",
        "Basic Numeracy",
      ],
    },
    {
      id: "optional",
      name: "Optional Subject",
      description: "Your chosen optional",
      topics: [
        "Paper 1 Topics",
        "Paper 2 Topics",
        "Core Concepts",
        "Advanced Topics",
        "Case Studies",
        "Current Developments",
      ],
    },
    {
      id: "current",
      name: "Current Affairs",
      description: "Daily & monthly current affairs",
      topics: [
        "National News",
        "International News",
        "Economy & Business",
        "Science & Technology",
        "Environment & Ecology",
        "Polity & Governance",
      ],
    },
  ];

  const handleNext = () => {
    if (currentStep < 5) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSubjectToggle = (subjectId: string) => {
    setFormData((prev) => {
      const current = prev.selectedSubjects;
      if (current.includes(subjectId)) {
        const topicsCount = prev.subjectTopics[subjectId]?.length || 0;
        return {
          ...prev,
          selectedSubjects: current.filter((id) => id !== subjectId),
          selectedTopics: Math.max(0, prev.selectedTopics - topicsCount),
          expandedSubjects: prev.expandedSubjects.filter((id) => id !== subjectId),
        };
      } else {
        return {
          ...prev,
          selectedSubjects: [...current, subjectId],
          expandedSubjects: [...prev.expandedSubjects, subjectId],
        };
      }
    });
  };

  const toggleSubjectExpansion = (subjectId: string) => {
    setFormData((prev) => {
      const isExpanded = prev.expandedSubjects.includes(subjectId);
      return {
        ...prev,
        expandedSubjects: isExpanded
          ? prev.expandedSubjects.filter((id) => id !== subjectId)
          : [...prev.expandedSubjects, subjectId],
      };
    });
  };

  const handlePriorityChange = (subjectId: string, priority: string) => {
    setFormData((prev) => ({
      ...prev,
      subjectPriorities: {
        ...prev.subjectPriorities,
        [subjectId]: priority,
      },
    }));
  };

  const handleTopicToggle = (subjectId: string, topic: string) => {
    setFormData((prev) => {
      const currentTopics = prev.subjectTopics[subjectId] || [];
      const isSelected = currentTopics.includes(topic);
      const newTopics = isSelected
        ? currentTopics.filter((t) => t !== topic)
        : [...currentTopics, topic];
      
      const topicsDiff = isSelected ? -1 : 1;
      
      return {
        ...prev,
        subjectTopics: {
          ...prev.subjectTopics,
          [subjectId]: newTopics,
        },
        selectedTopics: prev.selectedTopics + topicsDiff,
      };
    });
  };

  const handleResourceToggle = (resource: string) => {
    setFormData((prev) => {
      const current = prev.studyResources;
      if (current.includes(resource)) {
        return {
          ...prev,
          studyResources: current.filter((r) => r !== resource),
        };
      } else {
        return {
          ...prev,
          studyResources: [...current, resource],
        };
      }
    });
  };

  const calculatePlanDuration = useMemo(() => {
    if (formData.startDate && formData.targetExamDate) {
      const start = new Date(formData.startDate);
      const end = new Date(formData.targetExamDate);
      const diffTime = Math.abs(end.getTime() - start.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays;
    }
    return 365; // default
  }, [formData.startDate, formData.targetExamDate]);

  const tasks = [
    {
      date: "Tuesday, 22 July",
      subject: "Economy",
      title: "Study Monetary Policy",
      duration: "2 hrs",
    },
    {
      date: "Wednesday, 23 July",
      subject: "History",
      title: "Medieval Period Notes",
      duration: "1.5 hrs",
    },
    {
      date: "Thursday, 24 July",
      subject: "Environment",
      title: "Climate Change Impact",
      duration: "2 hrs",
    },
  ];

  const subjects = [
    { name: "Polity", progress: 35 },
    { name: "Economy", progress: 35 },
    { name: "History", progress: 35 },
    { name: "Environment", progress: 35 },
  ];

  return (
    <div className="min-h-auto bg-[#0B0B23] text-white p-6 flex flex-col justify-center items-center gap-8 ">
      <div className="w-[80%] flex flex-col justify-center">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold">Study Roadmap</h1>
            <p className="text-gray-400">
              Your personalized UPSC preparation plan
            </p>
          </div>
          <div className="flex justify-end">
            <button
              onClick={() => {
                setCurrentStep(1);
                setIsModalOpen(true);
              }}
              className="bg-gradient-to-r from-pink-500 to-purple-500 px-4 py-2 rounded-lg font-medium"
            >
              Generate Plan
            </button>
          </div>
        </div>

        {/* Current Task */}
        <div className="bg-[#111132] rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-400">📅 Monday, 21 July</p>
            <span className="bg-[#4A3AFF] text-white text-xs px-3 py-1 rounded-full">
              AI Suggested
            </span>
          </div>

          <div>
            <h2 className="text-lg font-semibold">Polity</h2>
            <p className="text-gray-300 text-sm">
              Read Chapter 3: Parliament & Executive
            </p>
          </div>

          <div className="flex items-center gap-4 text-gray-400 text-sm">
            <FaClock /> 1.5 hrs
          </div>

          <button className="bg-gradient-to-r from-pink-500 to-purple-500 px-4 py-2 rounded-lg font-medium">
            Mark as Done
          </button>
        </div>

        {/* Upcoming Tasks */}
        <div>
          <h3 className="font-medium mb-4">Upcoming Tasks</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {tasks.map((task) => (
              <div
                key={task.title}
                className="bg-[#111132] rounded-xl p-4 space-y-3"
              >
                <p className="text-sm text-gray-400">📅 {task.date}</p>
                <span className="bg-[#1C1C3C] text-blue-300 text-xs px-2 py-1 rounded-full">
                  {task.subject}
                </span>
                <h4 className="text-base font-medium">{task.title}</h4>
                <div className="flex items-center gap-4 text-gray-400 text-sm">
                  <FaClock /> {task.duration}
                </div>
                <div className="flex gap-3 text-gray-400 text-lg">
                  <BsCheckCircle className="cursor-pointer hover:text-green-400" />
                  <AiOutlineCalendar className="cursor-pointer hover:text-blue-400" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Progress Overview */}
        <div>
          <h3 className="font-medium mb-4">Subject Progress Overview</h3>
          <div className="space-y-4">
            {subjects.map((sub) => (
              <div key={sub.name}>
                <div className="flex justify-between text-sm mb-1">
                  <span>{sub.name}</span>
                  <span>{sub.progress}%</span>
                </div>
                <div className="h-2 bg-[#1C1C3C] rounded-full">
                  <div
                    className="h-2 rounded-full bg-gradient-to-r from-pink-500 to-purple-500"
                    style={{ width: `${sub.progress}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 mt-4">
          <button className="bg-[#1C1C3C] px-4 py-2 rounded-lg font-medium text-purple-400">
            🔄 Regenerate Plan
          </button>
          <button className="bg-[#1C1C3C] px-4 py-2 rounded-lg font-medium text-purple-400">
            ➕ Add Custom Task
          </button>
          <button className="bg-gradient-to-r from-pink-500 to-purple-500 px-4 py-2 rounded-lg font-medium">
            📅 View Full Calendar
          </button>
        </div>
      </div>

      {/* Create Detailed Study Plan Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent
          className="bg-[#0B0B23] text-white w-[60vw] h-[90vh] p-0 rounded-lg [&>button]:hidden"
          style={{
            position: "fixed",
            left: "50%",
            top: "50%",
            transform: "translate(-50%, -50%)",
            maxHeight: "calc(100vh - 2rem)",
            maxWidth: "calc(100vw - 2rem)",
            overflow: "hidden",
          }}
        >
          <div className="flex flex-col h-full relative overflow-hidden">
            {/* Header */}
            <div className="sticky top-0 z-10 bg-[#0B0B23]">
              <div className="flex items-start justify-between p-4">
                <div className="flex-1 pl-2">
                  <div className="flex items-center gap-3 mb-1">
                    {stepIcons[currentStep - 1]}
                    <DialogTitle className="text-2xl font-bold text-left text-white">
                      Create Detailed Study Plan
                    </DialogTitle>
                  </div>
                  <p className="text-sm text-gray-300 ml-12">
                    Step {currentStep} of 5: {stepTitles[currentStep - 1]}
                  </p>
                </div>
                <button
                  onClick={() => {
                    setIsModalOpen(false);
                    setCurrentStep(1);
                  }}
                  className="text-gray-400 hover:text-gray-200"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {/* Progress Indicator */}
              <div className="flex gap-1 px-4 pb-2">
                {[1, 2, 3, 4, 5].map((step) => (
                  <div
                    key={step}
                    className={`h-2 w-full rounded cursor-pointer ${
                      step <= currentStep
                        ? "bg-gradient-to-r from-pink-500 to-purple-500"
                        : "bg-gray-700"
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Form Content */}
            <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
              <style>{`
                /* Custom Scrollbar for Webkit browsers (Chrome, Safari, Edge) */
                .custom-scrollbar::-webkit-scrollbar {
                  width: 8px;
                }
                
                .custom-scrollbar::-webkit-scrollbar-track {
                  background: #1a1a3a;
                  border-radius: 10px;
                }
                
                .custom-scrollbar::-webkit-scrollbar-thumb {
                  background: #4a4a6a;
                  border-radius: 12px;
                  transition: background 0.2s ease;
                }
                
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                  background: #6a6a8a;
                }
                
                /* Custom Scrollbar for Firefox */
                .custom-scrollbar {
                  scrollbar-width: thin;
                  scrollbar-color: #4a4a6a #1a1a3a;
                }
              `}</style>
              <div className="max-w-7xl mx-auto space-y-6">
                {/* Step 1: Basic Information */}
                {currentStep === 1 && (
                  <>
                    <div>
                      <label className="block text-sm font-medium mb-2 text-white">
                        Plan Name <span className="text-red-400">*</span>
                      </label>
                      <Input
                        type="text"
                        placeholder="e.g., UPSC CSE 2025 Comprehensive Plan"
                        value={formData.planName}
                        onChange={(e) =>
                          setFormData({ ...formData, planName: e.target.value })
                        }
                        className="bg-gray-800 border-0 rounded-lg text-white placeholder:text-gray-400"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium mb-2 text-white">
                          Start Date
                        </label>
                        <Input
                          type="date"
                          value={formData.startDate}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              startDate: e.target.value,
                            })
                          }
                          className="bg-gray-800 border-0 rounded-lg text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-2 text-white">
                          Target Exam Date{" "}
                          <span className="text-red-400">*</span>
                        </label>
                        <Input
                          type="date"
                          value={formData.targetExamDate}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              targetExamDate: e.target.value,
                            })
                          }
                          className="bg-gray-800 border-0 rounded-lg text-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-3 text-white">
                        Exam Type
                      </label>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setFormData({
                              ...formData,
                              examType: "Prelims Only",
                            })
                          }
                          className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                            formData.examType === "Prelims Only"
                              ? "bg-gradient-to-r from-pink-500 to-purple-500 text-white"
                              : "bg-gray-800 text-gray-300 hover:bg-gray-700"
                          }`}
                        >
                          Prelims Only
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setFormData({
                              ...formData,
                              examType: "Prelims + Mains",
                            })
                          }
                          className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                            formData.examType === "Prelims + Mains"
                              ? "bg-gradient-to-r from-pink-500 to-purple-500 text-white"
                              : "bg-gray-800 text-gray-300 hover:bg-gray-700"
                          }`}
                        >
                          Prelims + Mains
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setFormData({
                              ...formData,
                              examType: "Mains Only (Cleared Prelims)",
                            })
                          }
                          className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                            formData.examType === "Mains Only (Cleared Prelims)"
                              ? "bg-gradient-to-r from-pink-500 to-purple-500 text-white"
                              : "bg-gray-800 text-gray-300 hover:bg-gray-700"
                          }`}
                        >
                          Mains Only (Cleared Prelims)
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-2 text-white">
                        Current Preparation Stage
                      </label>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setFormData({
                              ...formData,
                              currentStage: "Beginner (Just Starting)",
                            })
                          }
                          className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                            formData.currentStage === "Beginner (Just Starting)"
                              ? "bg-gradient-to-r from-pink-500 to-purple-500 text-white"
                              : "bg-gray-800 text-gray-300 hover:bg-gray-700"
                          }`}
                        >
                          Beginner (Just Starting)
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setFormData({
                              ...formData,
                              currentStage:
                                "Intermediate (Some Preparation Done)",
                            })
                          }
                          className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                            formData.currentStage ===
                            "Intermediate (Some Preparation Done)"
                              ? "bg-gradient-to-r from-pink-500 to-purple-500 text-white"
                              : "bg-gray-800 text-gray-300 hover:bg-gray-700"
                          }`}
                        >
                          Intermediate (Some Preparation Done)
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setFormData({
                              ...formData,
                              currentStage: "Advanced (Extensive Preparation)",
                            })
                          }
                          className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                            formData.currentStage ===
                            "Advanced (Extensive Preparation)"
                              ? "bg-gradient-to-r from-pink-500 to-purple-500 text-white"
                              : "bg-gray-800 text-gray-300 hover:bg-gray-700"
                          }`}
                        >
                          Advanced (Extensive Preparation)
                        </button>
                      </div>
                    </div>
                  </>
                )}

                {/* Step 2: Study Schedule */}
                {currentStep === 2 && (
                  <>
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <label className="block text-sm font-medium text-white">
                          Daily Study Hours
                        </label>
                        <span className="text-sm font-medium text-white">
                          {formData.dailyStudyHours} hours
                        </span>
                      </div>
                      <input
                        type="range"
                        min="1"
                        max="24"
                        value={formData.dailyStudyHours}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            dailyStudyHours: parseInt(e.target.value),
                          })
                        }
                        className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer slider"
                        style={{
                          background: `linear-gradient(to right, #ec4899 0%, #a855f7 ${
                            ((formData.dailyStudyHours - 1) / 23) * 100
                          }%, #374151 ${
                            ((formData.dailyStudyHours - 1) / 23) * 100
                          }%, #374151 100%)`,
                        }}
                      />
                      <style>{`
                        .slider::-webkit-slider-thumb {
                          appearance: none;
                          width: 20px;
                          height: 20px;
                          background: ;
                          border: 2px solid #a855f7;
                          border-radius: 50%;
                          cursor: pointer;
                        }
                        .slider::-moz-range-thumb {
                          width: 20px;
                          height: 20px;
                          background: blur;
                          border: 2px solid #a855f7;
                          border-radius: 50%;
                          cursor: pointer;
                        }
                      `}</style>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium mb-2 text-white">
                          Morning Study Hours
                        </label>
                        <Input
                          type="number"
                          value={formData.morningStudyHours === 0 ? "" : formData.morningStudyHours}
                          onChange={(e) => {
                            const inputValue = e.target.value;
                            if (inputValue === "") {
                              setFormData({
                                ...formData,
                                morningStudyHours: 0,
                              });
                            } else {
                              const value = parseInt(inputValue);
                              if (!isNaN(value) && value >= 0) {
                                setFormData({
                                  ...formData,
                                  morningStudyHours: value,
                                });
                              }
                            }
                          }}
                          className="bg-gray-800 border-0 rounded-lg text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-2 text-white">
                          Evening Study Hours
                        </label>
                        <Input
                          type="number"
                          value={formData.eveningStudyHours === 0 ? "" : formData.eveningStudyHours}
                          onChange={(e) => {
                            const inputValue = e.target.value;
                            if (inputValue === "") {
                              setFormData({
                                ...formData,
                                eveningStudyHours: 0,
                              });
                            } else {
                              const value = parseInt(inputValue);
                              if (!isNaN(value) && value >= 0) {
                                setFormData({
                                  ...formData,
                                  eveningStudyHours: value,
                                });
                              }
                            }
                          }}
                          className="bg-gray-800 border-0 rounded-lg text-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-2 text-white">
                        Study Pattern
                      </label>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setFormData({
                              ...formData,
                              studyPattern:
                                "Consistent Daily (Same hours every day)",
                            })
                          }
                          className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                            formData.studyPattern ===
                            "Consistent Daily (Same hours every day)"
                              ? "bg-gradient-to-r from-pink-500 to-purple-500 text-white"
                              : "bg-gray-800 text-gray-300 hover:bg-gray-700"
                          }`}
                        >
                          Consistent Daily (Same hours every day)
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setFormData({
                              ...formData,
                              studyPattern: "Flexible (Variable hours)",
                            })
                          }
                          className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                            formData.studyPattern === "Flexible (Variable hours)"
                              ? "bg-gradient-to-r from-pink-500 to-purple-500 text-white"
                              : "bg-gray-800 text-gray-300 hover:bg-gray-700"
                          }`}
                        >
                          Flexible (Variable hours)
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setFormData({
                              ...formData,
                              studyPattern:
                                "Weekend Focused (More hours on weekends)",
                            })
                          }
                          className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                            formData.studyPattern ===
                            "Weekend Focused (More hours on weekends)"
                              ? "bg-gradient-to-r from-pink-500 to-purple-500 text-white"
                              : "bg-gray-800 text-gray-300 hover:bg-gray-700"
                          }`}
                        >
                          Weekend Focused (More hours on weekends)
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-2 text-white">
                        Weekly Off Days
                      </label>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setFormData({
                              ...formData,
                              weeklyOffDays: "No off days (7 days/week)",
                            })
                          }
                          className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                            formData.weeklyOffDays === "No off days (7 days/week)"
                              ? "bg-gradient-to-r from-pink-500 to-purple-500 text-white"
                              : "bg-gray-800 text-gray-300 hover:bg-gray-700"
                          }`}
                        >
                          No off days (7 days/week)
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setFormData({
                              ...formData,
                              weeklyOffDays: "1 day off (6 days/week)",
                            })
                          }
                          className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                            formData.weeklyOffDays === "1 day off (6 days/week)"
                              ? "bg-gradient-to-r from-pink-500 to-purple-500 text-white"
                              : "bg-gray-800 text-gray-300 hover:bg-gray-700"
                          }`}
                        >
                          1 day off (6 days/week)
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setFormData({
                              ...formData,
                              weeklyOffDays: "2 days off (5 days/week)",
                            })
                          }
                          className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                            formData.weeklyOffDays === "2 days off (5 days/week)"
                              ? "bg-gradient-to-r from-pink-500 to-purple-500 text-white"
                              : "bg-gray-800 text-gray-300 hover:bg-gray-700"
                          }`}
                        >
                          2 days off (5 days/week)
                        </button>
                      </div>
                    </div>

                    <div className="bg-[#111132] border border-gray-700 rounded-lg p-4 flex gap-2 items-center">
                      <div className="flex items-center gap-2">
                        <Target className="w-5 h-5 text-purple-400" />
                        <h4 className="font-medium text-white">
                          Weekly Study Hours
                        </h4>
                      </div>
                      <p className="text-sm text-white">
                        <strong>{weeklyStudyHours} hours</strong>
                      </p>
                    </div>
                  </>
                )}

                {/* Step 3: Subjects & Topics */}
                {currentStep === 3 && (
                  <>
                    <div>
                      <p className="text-sm font-medium mb-4 text-white">
                        Select subjects and specific topics you want to cover
                      </p>
                      <div className="inline-block bg-gray-800 px-3 py-1 rounded-full text-xs font-medium text-white">
                        {formData.selectedSubjects.length} subjects,{" "}
                        {formData.selectedTopics} topics selected
                      </div>
                    </div>

                    <div className="space-y-2">
                      {subjectsList.map((subject) => {
                        const isSelected = formData.selectedSubjects.includes(subject.id);
                        const isExpanded = formData.expandedSubjects.includes(subject.id);
                        const selectedTopics = formData.subjectTopics[subject.id] || [];
                        const priority = formData.subjectPriorities[subject.id] || "";

                        return (
                          <div
                            key={subject.id}
                            className="bg-[#111132] rounded-lg border border-gray-700 overflow-hidden"
                          >
                            {/* Subject Header */}
                            <div className="p-4 flex items-start gap-3">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => handleSubjectToggle(subject.id)}
                                className="w-5 h-5 mt-0.5 text-white bg-gray-800 border-gray-600 rounded cursor-pointer"
                              />
                              <div className="flex-1">
                                <div className="flex items-center justify-between mb-1">
                                  <div>
                                    <h4 className="font-medium text-sm text-white">
                                      {subject.name}
                                    </h4>
                                    <p className="text-xs text-gray-400">
                                      {subject.description}
                                    </p>
                                  </div>
                                  {isSelected && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        toggleSubjectExpansion(subject.id);
                                      }}
                                      className="text-gray-400 hover:text-gray-200"
                                    >
                                      {isExpanded ? (
                                        <ChevronUp className="w-5 h-5" />
                                      ) : (
                                        <ChevronDown className="w-5 h-5" />
                                      )}
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Expanded Content */}
                            {isSelected && isExpanded && (
                              <div className="px-4 pb-4 border-t border-gray-700 pt-4 space-y-4">
                                {/* Priority Selection */}
                                <div>
                                  <label className="block text-xs font-medium mb-2 text-white">
                                    Priority
                                  </label>
                                  <div className="flex flex-wrap gap-2">
                                    {["High", "Medium", "Low"].map((prio) => (
                                      <button
                                        key={prio}
                                        type="button"
                                        onClick={() =>
                                          handlePriorityChange(subject.id, prio)
                                        }
                                        className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
                                          priority === prio
                                            ? "bg-gradient-to-r from-pink-500 to-purple-500 text-white"
                                            : "bg-gray-800 text-gray-300 hover:bg-gray-700"
                                        }`}
                                      >
                                        {prio}
                                      </button>
                                    ))}
                                  </div>
                                </div>

                                {/* Topics Selection */}
                                <div>
                                  <label className="block text-xs font-medium mb-2 text-white">
                                    Select Topics ({selectedTopics.length} selected)
                                  </label>
                                  <div className="grid grid-cols-2 gap-2">
                                    {subject.topics.map((topic) => (
                                      <label
                                        key={topic}
                                        className="flex items-center gap-2 p-2 rounded-lg hover:bg-gray-800 cursor-pointer"
                                      >
                                        <input
                                          type="checkbox"
                                          checked={selectedTopics.includes(topic)}
                                          onChange={() =>
                                            handleTopicToggle(subject.id, topic)
                                          }
                                          className="w-4 h-4 text-white bg-gray-800 border-gray-600 rounded cursor-pointer"
                                        />
                                        <span className="text-xs text-gray-300">
                                          {topic}
                                        </span>
                                      </label>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}

                {/* Step 4: Revision & Tests */}
                {currentStep === 4 && (
                  <>
                    <div>
                      <label className="block text-sm font-medium mb-2 text-white">
                        Revision Cycles
                      </label>
                      <select
                        value={formData.revisionCycles}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            revisionCycles: e.target.value,
                          })
                        }
                        className="w-full h-10 rounded-lg bg-gray-800 border-0 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      >
                        <option className="bg-gray-800">3 Cycles (Recommended)</option>
                        <option className="bg-gray-800">2 Cycles</option>
                        <option className="bg-gray-800">4 Cycles</option>
                        <option className="bg-gray-800">5 Cycles</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-3 text-white">
                        Revision Strategy
                      </label>
                      <div className="flex gap-3">
                        <label className="flex items-start gap-3 cursor-pointer p-3 rounded-lg hover:bg-gray-800">
                          <input
                            type="radio"
                            name="revisionStrategy"
                            value="Spaced Repetition"
                            checked={
                              formData.revisionStrategy === "Spaced Repetition"
                            }
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                revisionStrategy: e.target.value,
                              })
                            }
                            className="w-4 h-4 mt-0.5 text-purple-500 bg-gray-800 border-gray-600"
                          />
                          <div>
                            <span className="font-medium text-white">
                              Spaced Repetition
                            </span>
                            <p className="text-xs text-gray-400">
                              Review at 1, 7, 30, 90 days intervals
                            </p>
                          </div>
                        </label>
                        <label className="flex items-start gap-3 cursor-pointer p-3 rounded-lg hover:bg-gray-800">
                          <input
                            type="radio"
                            name="revisionStrategy"
                            value="Continuous Revision"
                            checked={
                              formData.revisionStrategy ===
                              "Continuous Revision"
                            }
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                revisionStrategy: e.target.value,
                              })
                            }
                            className="w-4 h-4 mt-0.5 text-purple-500 bg-gray-800 border-gray-600"
                          />
                          <div>
                            <span className="font-medium text-white">
                              Continuous Revision
                            </span>
                            <p className="text-xs text-gray-400">
                              Daily revision of previous topics
                            </p>
                          </div>
                        </label>
                        <label className="flex items-start gap-3 cursor-pointer p-3 rounded-lg hover:bg-gray-800">
                          <input
                            type="radio"
                            name="revisionStrategy"
                            value="Periodic Revision"
                            checked={
                              formData.revisionStrategy === "Periodic Revision"
                            }
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                revisionStrategy: e.target.value,
                              })
                            }
                            className="w-4 h-4 mt-0.5 text-purple-500 bg-gray-800 border-gray-600"
                          />
                          <div>
                            <span className="font-medium text-white">
                              Periodic Revision
                            </span>
                            <p className="text-xs text-gray-400">
                              Weekly/monthly dedicated revision slots
                            </p>
                          </div>
                        </label>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-2 text-white">
                        Mock Test Frequency
                      </label>
                      <select
                        value={formData.mockTestFrequency}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            mockTestFrequency: e.target.value,
                          })
                        }
                        className="w-full h-10 rounded-lg bg-gray-800 border-0 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      >
                        <option className="bg-gray-800">Weekly (Full-length)</option>
                        <option className="bg-gray-800">Bi-weekly (Full-length)</option>
                        <option className="bg-gray-800">Monthly (Full-length)</option>
                        <option className="bg-gray-800">Weekly (Section-wise)</option>
                      </select>
                    </div>

                    <div className="bg-[#111132] border border-gray-700 rounded-lg p-4">
                      <div className="flex items-center gap-2 mb-3">
                        <CheckSquare className="w-5 h-5 text-purple-400" />
                        <h4 className="font-medium text-white">
                          Test Plan Summary
                        </h4>
                      </div>
                      <ul className="grid grid-cols-2 space-y-1 text-sm text-gray-300">
                        <li>
                          • {formData.revisionCycles.toLowerCase()} complete
                          revision cycles
                        </li>
                        <li>
                          • {formData.revisionStrategy.toLowerCase()} approach
                        </li>
                        <li>
                          • {formData.mockTestFrequency.toLowerCase()} mock
                          tests
                        </li>
                        <li>• Estimated 52 total</li>
                      </ul>
                    </div>
                  </>
                )}

                {/* Step 5: Goals & Resources */}
                {currentStep === 5 && (
                  <>
                    <div>
                      <label className="block text-sm font-medium mb-2 text-white">
                        Prelims Target Score
                      </label>
                      <Input
                        type="text"
                        placeholder="e.g., 120/200"
                        value={formData.prelimsTargetScore}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            prelimsTargetScore: e.target.value,
                          })
                        }
                        className="bg-gray-800 border-0 rounded-lg text-white placeholder:text-gray-400"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-2 text-white">
                        Mains Target Score
                      </label>
                      <Input
                        type="text"
                        placeholder="e.g., 900/1750"
                        value={formData.mainsTargetScore}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            mainsTargetScore: e.target.value,
                          })
                        }
                        className="bg-gray-800 border-0 rounded-lg text-white placeholder:text-gray-400"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-2 text-white">
                        Study Resources
                      </label>
                      <div className="space-y-2">
                        {[
                          "Newspaper (The Hindu/Indian Express)",
                          "Monthly Magazines",
                          "Previous Year Papers",
                          "Online Video Lectures",
                          "Test Series",
                          "Study Group/Coaching",
                        ].map((resource) => (
                          <label
                            key={resource}
                            className="flex items-center gap-2 cursor-pointer text-white"
                          >
                            <input
                              type="checkbox"
                              checked={formData.studyResources.includes(resource)}
                              onChange={() => handleResourceToggle(resource)}
                              className="w-4 h-4 text-white bg-gray-800 border-gray-600 rounded"
                            />
                            <span className="text-sm">{resource}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-2 text-white">
                        Main Goals & Objectives
                      </label>
                      <textarea
                        value={formData.mainGoals}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            mainGoals: e.target.value,
                          })
                        }
                        placeholder="What are your specific goals? (e.g., Clear Prelims in first attempt, Score 400+ in GS, Improve writing"
                        className="w-full h-24 rounded-lg bg-gray-800 border-0 px-3 py-2 text-sm text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-2 text-white">
                        Additional Notes
                      </label>
                      <textarea
                        value={formData.additionalNotes}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            additionalNotes: e.target.value,
                          })
                        }
                        placeholder="Any special considerations, preferences, or constraints..."
                        className="w-full h-24 rounded-lg bg-gray-800 border-0 px-3 py-2 text-sm text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
                      />
                    </div>

                    {/* Plan Overview Summary */}
                    <div className="bg-[#111132] border border-gray-700 rounded-lg p-4">
                      <div className="flex items-center gap-2 mb-4">
                        <BarChart3 className="w-5 h-5 text-white" />
                        <h4 className="font-medium text-white">Plan Overview</h4>
                      </div>
                      <div className="grid grid-cols-2 gap-4 text-sm text-white">
                        <div>
                          <span className="text-gray-400">Duration:</span>{" "}
                          <span className="font-medium">{calculatePlanDuration} days</span>
                        </div>
                        <div>
                          <span className="text-gray-400">Daily Hours:</span>{" "}
                          <span className="font-medium">{formData.dailyStudyHours} hours</span>
                        </div>
                        <div>
                          <span className="text-gray-400">Subjects:</span>{" "}
                          <span className="font-medium">{formData.selectedSubjects.length} subjects</span>
                        </div>
                        <div>
                          <span className="text-gray-400">Topics:</span>{" "}
                          <span className="font-medium">{formData.selectedTopics} topics</span>
                        </div>
                        <div>
                          <span className="text-gray-400">Revisions:</span>{" "}
                          <span className="font-medium">{formData.revisionCycles.toLowerCase()}</span>
                        </div>
                        <div>
                          <span className="text-gray-400">Resources:</span>{" "}
                          <span className="font-medium">{formData.studyResources.length} selected</span>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Footer */}
            <div
              className={`flex p-2 ${
                currentStep === 1
                  ? "justify-end"
                  : "justify-between items-center"
              } border-t border-gray-700`}
            >
              {currentStep !== 1 && (
                <button
                  onClick={handlePrevious}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-pink-500 to-purple-500 text-white hover:bg-gradient-to-r hover:bg-gradient-to-r hover:from-pink-600 hover:to-purple-600"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </button>
              )}
              {currentStep !== 5 ? (
                <div className="flex justify-end gap-3">
                  <button
                    onClick={() => {
                      setIsModalOpen(false);
                      setCurrentStep(1);
                    }}
                    className="px-4 py-2 rounded-lg bg-gray-700 text-white hover:bg-gray-600"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleNext}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-pink-500 to-purple-500 text-white hover:bg-gradient-to-r hover:bg-gradient-to-r hover:from-pink-600 hover:to-purple-600"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="flex justify-end gap-3">
                  <button
                    onClick={() => {
                      setIsModalOpen(false);
                      setCurrentStep(1);
                    }}
                    className="px-4 py-2 rounded-lg bg-gray-700 text-white hover:bg-gray-600"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => {
                      // Handle create plan
                      setIsModalOpen(false);
                      setCurrentStep(1);
                    }}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-pink-500 to-purple-500 text-white hover:bg-gradient-to-r hover:from-pink-600 hover:to-purple-600"
                  >
                    <FileText className="h-4 w-4" />
                    Create Plan
                  </button>
                </div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default StudyRoadmap;
