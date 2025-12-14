import SubjectSelector from "@/components/SubjectSelector";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { apiService, type StudyPlan } from "@/services/api";
import { subjectService, type Subject } from "@/services/subjectService";
import {
  BarChart3,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Edit,
  FileText,
  ListChecks,
  PenTool,
  Plus,
  Target,
  X
} from "lucide-react";
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

const StudyRoadmap: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);

  // Get today's date in YYYY-MM-DD format for date input min attribute
  const getTodayDate = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Map subject codes to backend enum values
  // Backend expects: ["gs4", "essay", "csat", "optional", "current"]
  const mapSubjectCodeToEnum = (code: string): string | null => {
    const codeLower = code.toLowerCase();
    // Direct matches
    if (["gs4", "essay", "csat", "optional", "current"].includes(codeLower)) {
      return codeLower;
    }
    // Try to match common variations
    if (codeLower.includes("gs4") || codeLower.includes("general studies 4") || codeLower.includes("ethics")) {
      return "gs4";
    }
    if (codeLower.includes("essay") || codeLower.includes("essay writing")) {
      return "essay";
    }
    if (codeLower.includes("csat") || codeLower.includes("aptitude")) {
      return "csat";
    }
    if (codeLower.includes("optional")) {
      return "optional";
    }
    if (codeLower.includes("current") || codeLower.includes("affairs")) {
      return "current";
    }
    // If no match, return null (will be filtered out)
    return null;
  };

  const handleNext = () => {
    if (currentStep < 6) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };
  const [planCreated, setPlanCreated] = useState(false);
  const [savedPlanData, setSavedPlanData] = useState<typeof formData | null>(null);
  const [currentPlanId, setCurrentPlanId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"subject" | "timeline" | "milestones">("subject");
  const [allPlans, setAllPlans] = useState<Array<{ _id: string; planName: string; isActive: boolean; status: string }>>([]);
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [subjectsMap, setSubjectsMap] = useState<Record<string, Subject>>({});
  const [completedTopics, setCompletedTopics] = useState<Set<string>>(new Set());
  const [completedSubjects, setCompletedSubjects] = useState<Set<string>>(new Set());
  
  // Time slot combinations
  const timeSlotCombinations = [
    {
      id: "morning",
      name: "Morning Only",
      slots: [{ time: "06:00", duration: 3, label: "Morning (6-9 AM)" }],
      totalHours: 3,
    },
    {
      id: "morning-afternoon",
      name: "Morning + Afternoon",
      slots: [
        { time: "06:00", duration: 3, label: "Morning (6-9 AM)" },
        { time: "12:00", duration: 3, label: "Afternoon (12-3 PM)" },
      ],
      totalHours: 6,
    },
    {
      id: "morning-evening",
      name: "Morning + Evening",
      slots: [
        { time: "06:00", duration: 3, label: "Morning (6-9 AM)" },
        { time: "18:00", duration: 3, label: "Evening (6-9 PM)" },
      ],
      totalHours: 6,
    },
    {
      id: "afternoon-evening",
      name: "Afternoon + Evening",
      slots: [
        { time: "12:00", duration: 3, label: "Afternoon (12-3 PM)" },
        { time: "18:00", duration: 3, label: "Evening (6-9 PM)" },
      ],
      totalHours: 6,
    },
    {
      id: "morning-afternoon-evening",
      name: "Morning + Afternoon + Evening",
      slots: [
        { time: "06:00", duration: 2.5, label: "Morning (6-8:30 AM)" },
        { time: "12:00", duration: 2.5, label: "Afternoon (12-2:30 PM)" },
        { time: "18:00", duration: 3, label: "Evening (6-9 PM)" },
      ],
      totalHours: 8,
    },
    {
      id: "morning-afternoon-night",
      name: "Morning + Afternoon + Night",
      slots: [
        { time: "06:00", duration: 3, label: "Morning (6-9 AM)" },
        { time: "12:00", duration: 3, label: "Afternoon (12-3 PM)" },
        { time: "21:00", duration: 2, label: "Night (9-11 PM)" },
      ],
      totalHours: 8,
    },
    {
      id: "morning-evening-night",
      name: "Morning + Evening + Night",
      slots: [
        { time: "06:00", duration: 3, label: "Morning (6-9 AM)" },
        { time: "18:00", duration: 3, label: "Evening (6-9 PM)" },
        { time: "21:00", duration: 2, label: "Night (9-11 PM)" },
      ],
      totalHours: 8,
    },
    {
      id: "all-day",
      name: "All Day (Morning + Afternoon + Evening + Night)",
      slots: [
        { time: "06:00", duration: 2, label: "Morning (6-8 AM)" },
        { time: "10:00", duration: 2, label: "Late Morning (10-12 PM)" },
        { time: "14:00", duration: 2, label: "Afternoon (2-4 PM)" },
        { time: "18:00", duration: 2, label: "Evening (6-8 PM)" },
        { time: "21:00", duration: 2, label: "Night (9-11 PM)" },
      ],
      totalHours: 10,
    },
    {
      id: "intensive",
      name: "Intensive (Extended Hours)",
      slots: [
        { time: "05:00", duration: 3, label: "Early Morning (5-8 AM)" },
        { time: "10:00", duration: 3, label: "Late Morning (10-1 PM)" },
        { time: "15:00", duration: 3, label: "Afternoon (3-6 PM)" },
        { time: "19:00", duration: 3, label: "Evening (7-10 PM)" },
      ],
      totalHours: 12,
    },
  ];

  const [formData, setFormData] = useState({
    // Step 1
    planName: "",
    startDate: "",
    targetExamDate: "",
    examType: "Prelims + Mains",
    currentStage: "Beginner (Just Starting)",
    // Step 2
    dailyStudyHours: 8,
    studyTimeSlots: "morning-evening", // Selected time slot combination ID
    studyHoursStartTime: "09:00", // Keep for backward compatibility
    studyPattern: "Consistent Daily (Same hours every day)",
    weeklyOffDays: "No off days (7 days/week)",
    // MCQ Generation Schedule
    mcqFrequency: "Daily",
    mcqCount: 10,
    mcqTime: "14:00",
    mcqDays: [] as string[], // Days of week for MCQ
    // Answer Writing Schedule
    answerWritingFrequency: "Weekly",
    answerWritingCount: 2,
    answerWritingTime: "16:00",
    answerWritingDays: [] as string[], // Days of week for answer writing
    // Step 3
    selectedSubjects: [] as Subject[],
    selectedSubjectIds: [] as string[],
    manualTopics: "", // Manual topics input
    subjectPriorities: {} as Record<string, string>,
    subjectTopics: {} as Record<string, string[]>,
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
  type FormDataState = typeof formData;
  type ExtendedPlanData = FormDataState & {
    calendarTasks?: CalendarTask[];
    generatedTasks?: CalendarTask[];
  };

  const stepTitles = [
    "Basic Information",
    "Study Schedule",
    "Subjects & Topics",
    "Revision & Tests",
    "Goals & Resources",
    "Plan Overview",
  ];

  const stepIcons = [
    <div className="w-8 h-8 bg-white rounded flex items-center justify-center text-[#0B0B23] font-bold text-sm">
      W
    </div>,
    <Calendar className="w-8 h-8 text-white" />,
    <BookOpen className="w-8 h-8 text-white" />,
    <Target className="w-8 h-8 text-white" />,
    <BarChart3 className="w-8 h-8 text-white" />,
    <FileText className="w-8 h-8 text-white" />,
  ];


  const calculatePlanDuration = useMemo(() => {
    const planData = savedPlanData || formData;
    if (planData.startDate && planData.targetExamDate) {
      const start = new Date(planData.startDate);
      const end = new Date(planData.targetExamDate);
      const diffTime = Math.abs(end.getTime() - start.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays;
    }
    return 365;
  }, [savedPlanData, formData]);

  type CalendarTask = {
    id?: string;
    subjectId?: string;
    type?: string;
    status?: string;
  };

  const calendarTasks = useMemo<CalendarTask[]>(() => {
    const plan = (savedPlanData || formData) as ExtendedPlanData;

    if (Array.isArray(plan.calendarTasks)) {
      return plan.calendarTasks;
    }

    if (Array.isArray(plan.generatedTasks)) {
      return plan.generatedTasks;
    }

    return [];
  }, [savedPlanData, formData]);

  // Calculate overall metrics
  const overallMetrics = useMemo(() => {
    const planData = savedPlanData || formData;
    if (!planData.startDate || !planData.targetExamDate || !planCreated) {
      return null;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const startDate = new Date(planData.startDate);
    startDate.setHours(0, 0, 0, 0);
    const targetDate = new Date(planData.targetExamDate);
    targetDate.setHours(0, 0, 0, 0);
    
    const daysRemaining = Math.max(0, Math.ceil((targetDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)));
    
    // Calculate overall progress (based on days elapsed)
    const totalDays = calculatePlanDuration;
    const daysElapsed = Math.max(0, Math.ceil((today.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)));
    const overallProgress = totalDays > 0 ? Math.min(100, Math.round((daysElapsed / totalDays) * 100)) : 0;
    
    // Calculate topics completed (from manual topics)
    const topicsCompleted = planData.manualTopics 
      ? planData.manualTopics.split(/[,\n]/).filter(t => t.trim().length > 0).length 
      : 0;

    return {
      daysRemaining,
      overallProgress,
      topicsCompleted,
      targetDate: targetDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    };
  }, [savedPlanData, formData, calculatePlanDuration, planCreated]);

  // Calculate subject progress
  const subjectProgress = useMemo(() => {
    if (!savedPlanData && !formData.selectedSubjects.length) return [];
 
    const plan = savedPlanData || formData;
    return plan.selectedSubjects.map((subject: Subject) => {
      const subjectId = subject._id;
      const subjectName = subject ? subject.name : (typeof subject === "string" ? subject : "Subject");
      const priority = plan.subjectPriorities[subjectId] || "Medium";
      
      const subjectTasks = calendarTasks.filter((task) => task.subjectId === subjectId && task.type === "study");
      const completedTaskCount = subjectTasks.filter((task) => task.status === "completed").length;
      const totalTaskCount = subjectTasks.length || 1;
      const isSubjectCompleted = completedSubjects.has(subjectId);
      
      const progress = isSubjectCompleted
        ? 100
        : Math.round((completedTaskCount / totalTaskCount) * 100);
      
      return {
        id: subjectId,
        name: subjectName,
        completedTopics: 0,
        totalTopics: 0,
        progress,
        priority,
        topics: [],
        allTopics: [],
      };
    });
  }, [savedPlanData, formData, calendarTasks, subjectsMap, completedSubjects]);

  // Helper function to convert plan data to formData format
  const convertPlanToFormData = (plan: StudyPlan) => {
    const planAny = plan as any;
    return {
      planName: plan.planName || "",
      startDate: plan.startDate ? new Date(plan.startDate).toISOString().split('T')[0] : "",
      targetExamDate: plan.targetExamDate ? new Date(plan.targetExamDate).toISOString().split('T')[0] : "",
      examType: plan.examType || "Prelims + Mains",
      currentStage: plan.currentStage || "Beginner (Just Starting)",
      dailyStudyHours: plan.dailyStudyHours || 8,
      studyTimeSlots: planAny.studyTimeSlots || "morning-evening",
      studyHoursStartTime: planAny.studyHoursStartTime || "09:00",
      studyPattern: plan.studyPattern || "Consistent Daily (Same hours every day)",
      weeklyOffDays: plan.weeklyOffDays || "No off days (7 days/week)",
      mcqFrequency: planAny.mcqFrequency || "Daily",
      mcqCount: planAny.mcqCount || 10,
      mcqTime: planAny.mcqTime || "14:00",
      mcqDays: planAny.mcqDays || [],
      answerWritingFrequency: planAny.answerWritingFrequency || "Weekly",
      answerWritingCount: planAny.answerWritingCount || 2,
      answerWritingTime: planAny.answerWritingTime || "16:00",
      answerWritingDays: planAny.answerWritingDays || [],
      selectedSubjects: [] as Subject[],
      selectedSubjectIds: plan.selectedSubjects || [],
      subjectTopics: plan.subjectTopics || {},
      manualTopics: planAny.manualTopics || "",
      subjectPriorities: plan.subjectPriorities || {},
      revisionCycles: plan.revisionCycles || "3 Cycles (Recommended)",
      revisionStrategy: plan.revisionStrategy || "Spaced Repetition",
      mockTestFrequency: plan.mockTestFrequency || "Weekly (Full-length)",
      prelimsTargetScore: plan.prelimsTargetScore || "",
      mainsTargetScore: plan.mainsTargetScore || "",
      studyResources: plan.studyResources || [],
      mainGoals: plan.mainGoals || "",
      additionalNotes: plan.additionalNotes || "",
    };
  };

  // Load subject details for plan
  const loadSubjectsForPlan = async (subjectIds: string[]) => {
    try {
      const allSubjects = await subjectService.getActiveSubjects();
      const subjects: Record<string, Subject> = {};
      
      subjectIds.forEach((subjectId) => {
        const subject = allSubjects.find(s => s._id === subjectId);
        if (subject) {
          subjects[subjectId] = subject;
        }
      });
      
      setSubjectsMap(subjects);
      
      // Update savedPlanData with actual subject objects
      setSavedPlanData((prev) => {
        if (!prev) return prev;
        const updatedSubjects = subjectIds
          .map(id => subjects[id])
          .filter((s): s is Subject => s !== undefined);
        
        return {
          ...prev,
          selectedSubjects: updatedSubjects,
        };
      });
    } catch (error) {
      console.error("Failed to load subjects:", error);
    }
  };

  // Fetch all study plans on mount
  useEffect(() => {
    const fetchAllPlans = async () => {
      if (!isAuthenticated) return;

      try {
        setLoading(true);
        // Fetch all plans (not just active ones) - remove status filter to get all plans
        const plans = await apiService.getStudyPlans();
        
        if (plans && plans.length > 0) {
          // Map all plans to display in tabs
          setAllPlans(plans.map(p => ({
            _id: p._id,
            planName: p.planName,
            isActive: p.isActive,
            status: p.status,
          })));

          // Find active plan first, otherwise use the most recent plan (first in list)
          const activePlan = plans.find(p => p.isActive) || plans[0];
          
          if (activePlan) {
            const formDataFromPlan = convertPlanToFormData(activePlan);
            setSavedPlanData(formDataFromPlan);
            setCurrentPlanId(activePlan._id);
            setSelectedPlanId(activePlan._id);
            setPlanCreated(true);
            
            // Load subject details for selected subjects
            if (formDataFromPlan.selectedSubjectIds && formDataFromPlan.selectedSubjectIds.length > 0) {
              await loadSubjectsForPlan(formDataFromPlan.selectedSubjectIds);
            }
          }
        }
      } catch (error: unknown) {
        console.error("Failed to fetch study plans:", error);
        const errorMessage = error instanceof Error ? error.message : "Unknown error";
        if (errorMessage && !errorMessage.includes("No active")) {
          toast({
            title: "Error",
            description: "Failed to load study plans",
            variant: "destructive",
            duration: 3000,
          });
        }
      } finally {
        setLoading(false);
      }
    };

    fetchAllPlans();
  }, [isAuthenticated, toast]);

  // Handle plan selection from tabs
  const handlePlanSelect = async (planId: string) => {
    try {
      setLoading(true);
      const plan = await apiService.getStudyPlanById(planId);
      
      if (plan) {
        const formDataFromPlan = convertPlanToFormData(plan);
        setSavedPlanData(formDataFromPlan);
        setCurrentPlanId(plan._id);
        setSelectedPlanId(plan._id);
        setPlanCreated(true);
        
        // Load subject details
        if (formDataFromPlan.selectedSubjectIds && formDataFromPlan.selectedSubjectIds.length > 0) {
          loadSubjectsForPlan(formDataFromPlan.selectedSubjectIds);
        }
      }
    } catch (error: unknown) {
      console.error("Failed to fetch study plan:", error);
      toast({
        title: "Error",
        description: "Failed to load study plan",
        variant: "destructive",
        duration: 3000,
      });
    } finally {
      setLoading(false);
    }
  };

  // Handle plan creation
  const handleCreatePlan = async () => {
    if (!isAuthenticated) {
      toast({
        title: "Authentication Required",
        description: "Please login to create a study plan",
        variant: "destructive",
        duration: 3000,
      });
      return;
    }

    try {
      setLoading(true);
      
      // Map selected subjects - try to use enum codes for backward compatibility, otherwise use ObjectIds
      const mappedSubjects: string[] = [];
      const mappedPriorities: Record<string, string> = {};

      formData.selectedSubjects.forEach(subject => {
        // Try to map to enum code first (for backward compatibility)
        const enumCode = mapSubjectCodeToEnum(subject.code);
        const subjectKey = enumCode || subject._id; // Use enum code if available, otherwise use ObjectId
        
        mappedSubjects.push(subjectKey);
        
        // Map priorities from subject._id to the key (enum code or ObjectId)
        const priority = formData.subjectPriorities[subject._id];
        if (priority) {
          mappedPriorities[subjectKey] = priority;
        }
      });

      // Get selected time slot combination
      const selectedTimeSlots = timeSlotCombinations.find(c => c.id === formData.studyTimeSlots);
      
      const planData: any = {
        planName: formData.planName,
        startDate: formData.startDate,
        targetExamDate: formData.targetExamDate,
        examType: formData.examType,
        currentStage: formData.currentStage,
        dailyStudyHours: formData.dailyStudyHours,
        morningStudyHours: 0, // Keep for backward compatibility
        eveningStudyHours: 0, // Keep for backward compatibility
        studyTimeSlots: formData.studyTimeSlots,
        studyTimeSlotsData: selectedTimeSlots ? JSON.stringify(selectedTimeSlots.slots) : "",
        studyHoursStartTime: formData.studyHoursStartTime,
        studyPattern: formData.studyPattern,
        weeklyOffDays: formData.weeklyOffDays,
        mcqFrequency: formData.mcqFrequency,
        mcqCount: formData.mcqCount,
        mcqTime: formData.mcqTime,
        mcqDays: formData.mcqDays,
        answerWritingFrequency: formData.answerWritingFrequency,
        answerWritingCount: formData.answerWritingCount,
        answerWritingTime: formData.answerWritingTime,
        answerWritingDays: formData.answerWritingDays,
        selectedSubjects: mappedSubjects, // Use mapped enum values instead of IDs
        selectedTopics: 0, // Keep for backward compatibility
        subjectPriorities: mappedPriorities, // Use enum codes as keys
        subjectTopics: {}, // Keep for backward compatibility
        manualTopics: formData.manualTopics,
        revisionCycles: formData.revisionCycles,
        revisionStrategy: formData.revisionStrategy,
        mockTestFrequency: formData.mockTestFrequency,
        prelimsTargetScore: formData.prelimsTargetScore,
        mainsTargetScore: formData.mainsTargetScore,
        studyResources: formData.studyResources,
        mainGoals: formData.mainGoals,
        additionalNotes: formData.additionalNotes,
      };

      let savedPlan;
      if (currentPlanId) {
        savedPlan = await apiService.updateStudyPlan(currentPlanId, planData);
        toast({
          title: "Plan Updated",
          description: "Your study plan has been updated successfully",
          variant: "success",
          duration: 3000,
        });
      } else {
        savedPlan = await apiService.createStudyPlan(planData);
        setCurrentPlanId(savedPlan._id);
        toast({
          title: "Plan Created",
          description: "Your study plan has been created successfully",
          variant: "success",
          duration: 3000,
        });
      }

      setSavedPlanData({ ...formData });
      setPlanCreated(true);
      setIsModalOpen(false);
      setCurrentStep(1);
      
      // Refresh plans list - fetch all plans
      const plans = await apiService.getStudyPlans();
      if (plans && plans.length > 0) {
        setAllPlans(plans.map(p => ({
          _id: p._id,
          planName: p.planName,
          isActive: p.isActive,
          status: p.status,
        })));
        setSelectedPlanId(savedPlan._id);
      }
      
      setFormData({
        planName: "",
        startDate: "",
        targetExamDate: "",
        examType: "Prelims + Mains",
        currentStage: "Beginner (Just Starting)",
        dailyStudyHours: 8,
        studyHoursStartTime: "09:00",
        studyPattern: "Consistent Daily (Same hours every day)",
        weeklyOffDays: "No off days (7 days/week)",
        mcqFrequency: "Daily",
        mcqCount: 10,
        mcqTime: "14:00",
        mcqDays: [],
        answerWritingFrequency: "Weekly",
        answerWritingCount: 2,
        answerWritingTime: "16:00",
        answerWritingDays: [],
        selectedSubjects: [],
        selectedSubjectIds: [],
        manualTopics: "",
        subjectPriorities: {},
        subjectTopics: {},
        revisionCycles: "3 Cycles (Recommended)",
        revisionStrategy: "Spaced Repetition",
        mockTestFrequency: "Weekly (Full-length)",
        prelimsTargetScore: "",
        mainsTargetScore: "",
        studyResources: [],
        mainGoals: "",
        additionalNotes: "",
        studyTimeSlots: "morning-evening",
      });
    } catch (error: unknown) {
      console.error("Failed to save study plan:", error);
      const errorMessage = error instanceof Error ? error.message : "Failed to save study plan. Please try again.";
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
        duration: 3000,
      });
    } finally {
      setLoading(false);
    }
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

  const toggleSubjectCompletion = (subjectId: string, topics: string[]) => {
    setCompletedSubjects((prev) => {
      const newSet = new Set(prev);
      const isCompleted = newSet.has(subjectId);

      if (isCompleted) {
        newSet.delete(subjectId);
        setCompletedTopics((prevTopics) => {
          const updated = new Set(prevTopics);
          topics.forEach((_, idx) => {
            updated.delete(`topic-${subjectId}-${idx}`);
          });
          return updated;
        });
      } else {
        newSet.add(subjectId);
        setCompletedTopics((prevTopics) => {
          const updated = new Set(prevTopics);
          topics.forEach((_, idx) => {
            updated.add(`topic-${subjectId}-${idx}`);
          });
          return updated;
        });
      }

      return newSet;
    });
  };

  const planData = savedPlanData || formData;

  return (
    <div className="min-h-full w-full bg-[#0B0B23] text-white flex flex-col items-center gap-8 py-8">
      <div className="w-[90%] max-w-7xl flex flex-col justify-center">
        {/* Header */}
        <div className="mb-6">
          <div className="flex justify-between items-center mb-1">
            <div>
              <h1 className="text-3xl font-bold mb-1">Study Roadmap</h1>
              <p className="text-gray-400">
                {"Your personalized UPSC preparation plan"}
              </p>
            </div>
            <button
              onClick={() => {
                setFormData({
                  planName: "",
                  startDate: "",
                  targetExamDate: "",
                  examType: "Prelims + Mains",
                  currentStage: "Beginner (Just Starting)",
                  dailyStudyHours: 8,
                  studyTimeSlots: "morning-evening",
                  studyHoursStartTime: "09:00",
                  studyPattern: "Consistent Daily (Same hours every day)",
                  weeklyOffDays: "No off days (7 days/week)",
                  mcqFrequency: "Daily",
                  mcqCount: 10,
                  mcqTime: "14:00",
                  mcqDays: [],
                  answerWritingFrequency: "Weekly",
                  answerWritingCount: 2,
                  answerWritingTime: "16:00",
                  answerWritingDays: [],
                  selectedSubjects: [],
                  selectedSubjectIds: [],
                  manualTopics: "",
                  subjectPriorities: {},
                  subjectTopics: {},
                  revisionCycles: "3 Cycles (Recommended)",
                  revisionStrategy: "Spaced Repetition",
                  mockTestFrequency: "Weekly (Full-length)",
                  prelimsTargetScore: "",
                  mainsTargetScore: "",
                  studyResources: [],
                  mainGoals: "",
                  additionalNotes: "",
                });
                setCurrentPlanId(null);
                setCurrentStep(1);
                setIsModalOpen(true);
              }}
              className="bg-gradient-to-r from-pink-500 to-purple-500 px-4 py-2 rounded-lg font-medium flex items-center gap-2 hover:opacity-90 transition-opacity"
            >
              <Plus className="w-4 h-4" />
              {planCreated ? "Create New Plan" : "Generate Plan"}
            </button>
          </div>

          {/* Plan Tabs */}
          {allPlans.length > 0 && (
            <div className="flex gap-2 overflow-x-auto pb-2 mt-2 scrollbar-hide">
              {allPlans.map((plan) => (
                <button
                  key={plan._id}
                  onClick={() => handlePlanSelect(plan._id)}
                  className={`px-4 py-2 rounded-lg font-medium transition-all whitespace-nowrap flex items-center gap-2 ${
                    selectedPlanId === plan._id
                      ? "bg-gradient-to-r from-pink-500 to-purple-500 text-white shadow-lg"
                      : "bg-[#1C1C3C] text-gray-300 hover:bg-[#2C2C4C]"
                  }`}
                  title={plan.isActive ? "Active Plan" : plan.status}
                >
                  <span>{plan.planName || `Plan ${plan._id.slice(-6)}`}</span>
                  {plan.isActive && (
                    <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" title="Active Plan"></span>
                  )}
                  {plan.status !== "active" && (
                    <span className="text-xs opacity-70">({plan.status})</span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {loading && !planCreated ? (
          <div className="bg-[#111132] rounded-xl p-12 text-center">
            <div className="max-w-md mx-auto">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pink-500 mx-auto mb-4"></div>
              <p className="text-gray-400">Loading your study plan...</p>
            </div>
          </div>
        ) : !planCreated ? (
          <div className="bg-[#111132] rounded-xl p-12 text-center">
            <div className="max-w-md mx-auto">
              <BarChart3 className="w-16 h-16 mx-auto mb-4 text-gray-500" />
              <h2 className="text-2xl font-bold mb-2">No Study Plan Yet</h2>
              <p className="text-gray-400 mb-6">
                Create a personalized study plan to get started with your UPSC preparation journey.
              </p>
              <button
                onClick={() => {
                  setCurrentStep(1);
                  setIsModalOpen(true);
                }}
                className="bg-gradient-to-r from-pink-500 to-purple-500 px-6 py-3 rounded-lg font-medium"
              >
                Create Your First Plan
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Overall Progress Section */}
            {overallMetrics && (
              <div className="bg-[#111132] rounded-xl p-6 mb-6 border border-gray-700">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-purple-400" />
                    <h2 className="text-xl font-bold">Overall Progress</h2>
                  </div>
                  <button
                    onClick={() => {
                      if (savedPlanData) {
                        setFormData(savedPlanData);
                      }
                      setCurrentStep(1);
                      setIsModalOpen(true);
                    }}
                    className="flex items-center gap-2 bg-[#1C1C3C] px-4 py-2 rounded-lg font-medium text-purple-400 hover:bg-[#2C2C4C] transition-colors"
                  >
                    <Edit className="w-4 h-4" />
                    Edit Plan
                  </button>
                </div>

                {/* Key Metrics */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-6">
                  <div>
                    <div className="text-4xl font-bold text-white mb-1">{overallMetrics.daysRemaining}</div>
                    <div className="text-sm text-gray-400">Days Remaining</div>
                  </div>
                  <div>
                    <div className="text-4xl font-bold text-green-400 mb-1">{overallMetrics.overallProgress}%</div>
                    <div className="text-sm text-gray-400">Overall Progress</div>
                  </div>
                  <div>
                    <div className="text-4xl font-bold text-blue-400 mb-1">{overallMetrics.topicsCompleted}</div>
                    <div className="text-sm text-gray-400">Topics Completed</div>
                  </div>
                  <div>
                    <div className="text-4xl font-bold text-purple-400 mb-1">{overallMetrics.targetDate}</div>
                    <div className="text-sm text-gray-400">Target Date</div>
                  </div>
                </div>

                {/* Overall Completion Bar */}
                <div className="mb-6">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium">Overall Completion</span>
                    <span className="text-sm font-medium">{overallMetrics.overallProgress}%</span>
                  </div>
                  <div className="h-3 bg-[#1C1C3C] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-pink-500 to-purple-500 transition-all"
                      style={{ width: `${overallMetrics.overallProgress}%` }}
                    />
                  </div>
                </div>

                {/* Navigation Tabs */}
                <div className="flex gap-4 border-b border-gray-700">
                  <button
                    onClick={() => setActiveTab("subject")}
                    className={`pb-3 px-2 font-medium transition-all ${
                      activeTab === "subject"
                        ? "text-white border-b-2 border-purple-400"
                        : "text-gray-400 hover:text-gray-300"
                    }`}
                  >
                    Subject Progress
                  </button>
                  <button
                    onClick={() => setActiveTab("timeline")}
                    className={`pb-3 px-2 font-medium transition-all ${
                      activeTab === "timeline"
                        ? "text-white border-b-2 border-purple-400"
                        : "text-gray-400 hover:text-gray-300"
                    }`}
                  >
                    Timeline View
                  </button>
                  <button
                    onClick={() => setActiveTab("milestones")}
                    className={`pb-3 px-2 font-medium transition-all ${
                      activeTab === "milestones"
                        ? "text-white border-b-2 border-purple-400"
                        : "text-gray-400 hover:text-gray-300"
                    }`}
                  >
                    Milestones
                  </button>
                </div>
              </div>
            )}

            {/* Subject Progress Cards */}
            {activeTab === "subject" && subjectProgress.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                {subjectProgress.map((sub) => {
                  const planData = savedPlanData || formData;
                  const manualTopicsList = planData.manualTopics 
                    ? planData.manualTopics.split(/[\n,]/).map((t: string) => t.trim()).filter((t: string) => t.length > 0)
                    : [];
                    const subjectSpecificTopicsRaw = planData.subjectTopics?.[sub.id];

                    const subjectSpecificTopics =
                      Array.isArray(subjectSpecificTopicsRaw)
                        ? subjectSpecificTopicsRaw
                        : typeof subjectSpecificTopicsRaw === "string"
                        ? (subjectSpecificTopicsRaw as string)
                            .split(/[\n,]/)
                            .map((t) => t.trim())
                            .filter((t) => t.length > 0)
                        : [];

                  const topics = subjectSpecificTopics.length > 0 ? subjectSpecificTopics : manualTopicsList;

                  const subjectCompletedTopics = new Set(
                    Array.from(completedTopics).filter((id) => id.startsWith(`topic-${sub.id}-`))
                  );
                  const completedCount = subjectCompletedTopics.size;
                  const isSubjectCompleted = completedSubjects.has(sub.id);
                   
                  return (
                    <div
                      key={sub.id}
                      className="bg-[#111132] rounded-xl p-6 border border-gray-700 hover:border-purple-500 transition-all"
                    >
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <h3 className="text-xl font-bold mb-1">{sub.name}</h3>
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-gray-400">
                              {completedCount}/{topics.length || 0} topics completed
                            </span>
                            <span className="text-sm font-bold text-purple-400">{sub.progress}%</span>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <span className={`text-xs px-2 py-1 rounded-full ${
                            planData.subjectPriorities[sub.id] === "High"
                              ? "bg-red-500/20 text-red-400"
                              : planData.subjectPriorities[sub.id] === "Medium"
                              ? "bg-yellow-500/20 text-yellow-400"
                              : "bg-blue-500/20 text-blue-400"
                          }`}>
                            {planData.subjectPriorities[sub.id] || "Medium"}
                          </span>
                          <span className={`text-[10px] uppercase tracking-wide ${
                            isSubjectCompleted ? "text-green-400" : "text-gray-500"
                          }`}>
                            {isSubjectCompleted ? "Subject Completed" : "In Progress"}
                          </span>
                        </div>
                      </div>

                      {/* Progress Bar */}
                      <div className="mb-4">
                        <div className="h-2 bg-[#1C1C3C] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-pink-500 to-purple-500 transition-all"
                            style={{ width: `${sub.progress}%` }}
                          />
                        </div>
                      </div>

                      {/* Topics List with Completion */}
                      {topics.length > 0 && (
                        <div className="mb-4 space-y-2 max-h-40 overflow-y-auto">
                          <h4 className="text-sm font-semibold text-gray-300">Topics:</h4>
                          {topics.map((topic: string, idx: number) => {
                            const topicId = `topic-${sub.id}-${idx}`;
                            const isTopicCompleted = completedTopics.has(topicId);
                            const handleTopicToggle = () => {
                              setCompletedTopics((prev) => {
                                const updated = new Set(prev);
                                if (updated.has(topicId)) {
                                  updated.delete(topicId);
                                } else {
                                  updated.add(topicId);
                                }
                                return updated;
                              });
                              setCompletedSubjects((prev) => {
                                const updated = new Set(prev);
                                if (updated.has(sub.id) && isTopicCompleted) {
                                  updated.delete(sub.id);
                                }
                                return updated;
                              });
                            };
                            
                            return (
                              <div
                                key={idx}
                                className="flex items-center gap-2 bg-[#1C1C3C] rounded-lg p-2 border border-transparent hover:border-purple-400 transition-all"
                              >
                                {isTopicCompleted ? (
                                  <CheckCircle2 className="w-4 h-4 text-green-400 flex-shrink-0" />
                                ) : (
                                  <Circle className="w-4 h-4 text-gray-400 flex-shrink-0" />
                                )}
                                <span className={`text-sm flex-1 ${isTopicCompleted ? 'line-through text-gray-500' : 'text-white'}`}>
                                  {topic.trim()}
                                </span>
                                <button
                                  type="button"
                                  onClick={handleTopicToggle}
                                  className={`text-xs px-3 py-1 rounded-full border transition-all ${
                                    isTopicCompleted
                                      ? "border-green-500 text-green-400 hover:bg-green-500/10"
                                      : "border-purple-500 text-purple-400 hover:bg-purple-500/10"
                                  }`}
                                >
                                  {isTopicCompleted ? "Completed" : "Mark Done"}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Subject Info */}
                      <div className="space-y-2">
                        <div className="flex gap-2">
                          <button
                            onClick={() => navigate(`/study-roadmap/calendar?subject=${sub.id}`)}
                            className="flex-1 bg-purple-500/20 hover:bg-purple-500/30 text-purple-400 px-4 py-2 rounded-lg text-sm font-medium transition-all"
                          >
                            View Calendar
                          </button>
                          <button
                            onClick={() => toggleSubjectCompletion(sub.id, topics)}
                            className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                              isSubjectCompleted
                                ? "bg-green-500/20 text-green-400 hover:bg-green-500/30"
                                : "bg-blue-500/20 text-blue-400 hover:bg-blue-500/30"
                            }`}
                          >
                            {isSubjectCompleted ? "Mark Subject Incomplete" : "Mark Subject Complete"}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Plan Summary */}
            <div className="bg-[#111132] rounded-xl p-6 border border-gray-700 mb-6">
              <h3 className="font-medium mb-4 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-purple-400" />
                Plan Summary
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <p className="text-gray-400 mb-1">Duration</p>
                  <p className="font-semibold">{calculatePlanDuration} days</p>
                </div>
                <div>
                  <p className="text-gray-400 mb-1">Daily Hours</p>
                  <p className="font-semibold">{planData.dailyStudyHours} hrs/day</p>
                </div>
                <div>
                  <p className="text-gray-400 mb-1">Subjects</p>
                  <p className="font-semibold">{planData.selectedSubjects?.length || 0} subjects</p>
                </div>
                <div>
                  <p className="text-gray-400 mb-1">Topics</p>
                  <p className="font-semibold">
                    {planData.manualTopics 
                      ? planData.manualTopics.split(/[,\n]/).filter((t: string) => t.trim().length > 0).length 
                      : 0} topics
                  </p>
                </div>
                <div>
                  <p className="text-gray-400 mb-1">Revision Strategy</p>
                  <p className="font-semibold text-xs">{planData.revisionStrategy}</p>
                </div>
                <div>
                  <p className="text-gray-400 mb-1">Mock Tests</p>
                  <p className="font-semibold text-xs">{planData.mockTestFrequency}</p>
                </div>
                <div>
                  <p className="text-gray-400 mb-1">Resources</p>
                  <p className="font-semibold">{planData.studyResources?.length || 0} selected</p>
                </div>
                {planData.prelimsTargetScore && (
                  <div>
                    <p className="text-gray-400 mb-1">Prelims Target</p>
                    <p className="font-semibold">{planData.prelimsTargetScore}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Timeline View */}
            {activeTab === "timeline" && (
              <div className="bg-[#111132] rounded-xl p-6 border border-gray-700 mb-6">
                <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                  <Calendar className="w-6 h-6 text-purple-400" />
                  Study Timeline
                </h3>
                
                <div className="relative">
                  {/* Timeline Line */}
                  <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-gradient-to-b from-pink-500 via-purple-500 to-blue-500"></div>
                  
                  <div className="space-y-8">
                    {/* Start Date */}
                    {planData.startDate && (
                      <div className="relative flex items-start gap-6">
                        <div className="relative z-10 w-16 h-16 bg-gradient-to-br from-pink-500 to-purple-500 rounded-full flex items-center justify-center flex-shrink-0">
                          <Calendar className="w-8 h-8 text-white" />
                        </div>
                        <div className="flex-1 pt-2">
                          <h4 className="text-lg font-semibold text-white mb-2">Plan Start</h4>
                          <p className="text-gray-300">
                            {new Date(planData.startDate).toLocaleDateString('en-US', { 
                              year: 'numeric', 
                              month: 'long', 
                              day: 'numeric',
                              weekday: 'long'
                            })}
                          </p>
                          <div className="mt-3 space-y-2 text-sm">
                            <div className="flex items-center gap-2">
                              <span className="text-gray-400">Daily Hours:</span>
                              <span className="text-white font-medium">{planData.dailyStudyHours} hours</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-gray-400">Start Time:</span>
                              <span className="text-white font-medium">{(planData as any).studyHoursStartTime || "09:00"}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-gray-400">Study Pattern:</span>
                              <span className="text-white font-medium">{planData.studyPattern}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Mid-point Milestones */}
                    {planData.startDate && planData.targetExamDate && (
                      <>
                        {(() => {
                          const start = new Date(planData.startDate);
                          const duration = calculatePlanDuration;
                          const milestones = [];
                          
                          // Add milestones at 25%, 50%, 75%
                          for (let i = 1; i <= 3; i++) {
                            const milestoneDate = new Date(start);
                            milestoneDate.setDate(milestoneDate.getDate() + Math.floor((duration * i) / 4));
                            milestones.push({
                              date: milestoneDate,
                              percentage: (i * 25),
                              label: i === 1 ? "First Quarter" : i === 2 ? "Mid-Point" : "Three Quarters"
                            });
                          }
                          
                          return milestones.map((milestone, idx) => (
                            <div key={idx} className="relative flex items-start gap-6">
                              <div className="relative z-10 w-16 h-16 bg-[#1C1C3C] border-2 border-purple-500 rounded-full flex items-center justify-center flex-shrink-0">
                                <Target className="w-8 h-8 text-purple-400" />
                              </div>
                              <div className="flex-1 pt-2">
                                <h4 className="text-lg font-semibold text-white mb-2">{milestone.label} - {milestone.percentage}%</h4>
                                <p className="text-gray-300">
                                  {milestone.date.toLocaleDateString('en-US', { 
                                    year: 'numeric', 
                                    month: 'long', 
                                    day: 'numeric'
                                  })}
                                </p>
                                <p className="text-sm text-gray-400 mt-1">
                                  Revision cycle checkpoint
                                </p>
                              </div>
                            </div>
                          ));
                        })()}
                      </>
                    )}

                    {/* Daily Tasks Schedule */}
                    {(planData as any).mcqFrequency || (planData as any).answerWritingFrequency ? (
                      <div className="relative flex items-start gap-6">
                        <div className="relative z-10 w-16 h-16 bg-[#1C1C3C] border-2 border-blue-500 rounded-full flex items-center justify-center flex-shrink-0">
                          <ListChecks className="w-8 h-8 text-blue-400" />
                        </div>
                        <div className="flex-1 pt-2">
                          <h4 className="text-lg font-semibold text-white mb-2">Daily Tasks Schedule</h4>
                          <div className="mt-3 space-y-3">
                            {(planData as any).mcqFrequency && (
                              <div className="bg-[#1C1C3C] rounded-lg p-3">
                                <div className="flex items-center justify-between mb-2">
                                  <div className="flex items-center gap-2">
                                    <ListChecks className="w-4 h-4 text-blue-400" />
                                    <span className="text-white font-medium">MCQ Generation</span>
                                  </div>
                                  <span className="text-xs text-gray-400">{(planData as any).mcqFrequency}</span>
                                </div>
                                <div className="text-sm text-gray-300 space-y-1">
                                  <div>Time: {(planData as any).mcqTime || "14:00"}</div>
                                  <div>Count: {(planData as any).mcqCount || 10} MCQs</div>
                                  {(planData as any).mcqDays && (planData as any).mcqDays.length > 0 && (
                                    <div>Days: {(planData as any).mcqDays.join(", ")}</div>
                                  )}
                                </div>
                              </div>
                            )}
                            {(planData as any).answerWritingFrequency && (
                              <div className="bg-[#1C1C3C] rounded-lg p-3">
                                <div className="flex items-center justify-between mb-2">
                                  <div className="flex items-center gap-2">
                                    <PenTool className="w-4 h-4 text-green-400" />
                                    <span className="text-white font-medium">Answer Writing</span>
                                  </div>
                                  <span className="text-xs text-gray-400">{(planData as any).answerWritingFrequency}</span>
                                </div>
                                <div className="text-sm text-gray-300 space-y-1">
                                  <div>Time: {(planData as any).answerWritingTime || "16:00"}</div>
                                  <div>Count: {(planData as any).answerWritingCount || 2} answers</div>
                                  {(planData as any).answerWritingDays && (planData as any).answerWritingDays.length > 0 && (
                                    <div>Days: {(planData as any).answerWritingDays.join(", ")}</div>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ) : null}

                    {/* Target Exam Date */}
                    {planData.targetExamDate && (
                      <div className="relative flex items-start gap-6">
                        <div className="relative z-10 w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full flex items-center justify-center flex-shrink-0">
                          <Target className="w-8 h-8 text-white" />
                        </div>
                        <div className="flex-1 pt-2">
                          <h4 className="text-lg font-semibold text-white mb-2">Target Exam Date</h4>
                          <p className="text-gray-300">
                            {new Date(planData.targetExamDate).toLocaleDateString('en-US', { 
                              year: 'numeric', 
                              month: 'long', 
                              day: 'numeric',
                              weekday: 'long'
                            })}
                          </p>
                          <div className="mt-3 space-y-2 text-sm">
                            <div className="flex items-center gap-2">
                              <span className="text-gray-400">Exam Type:</span>
                              <span className="text-white font-medium">{planData.examType}</span>
                            </div>
                            {planData.prelimsTargetScore && (
                              <div className="flex items-center gap-2">
                                <span className="text-gray-400">Prelims Target:</span>
                                <span className="text-white font-medium">{planData.prelimsTargetScore}</span>
                              </div>
                            )}
                            {planData.mainsTargetScore && (
                              <div className="flex items-center gap-2">
                                <span className="text-gray-400">Mains Target:</span>
                                <span className="text-white font-medium">{planData.mainsTargetScore}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Milestones View */}
            {activeTab === "milestones" && (
              <div className="space-y-6">
                {/* Plan Overview in Milestones */}
                <div className="bg-[#111132] rounded-xl p-6 border border-gray-700">
                  <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                    <FileText className="w-6 h-6 text-purple-400" />
                    Plan Overview
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Left Column */}
                    <div className="space-y-4">
                      <div>
                        <h4 className="text-sm font-semibold text-gray-400 mb-2">BASIC INFORMATION</h4>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-gray-400">Plan Name:</span>
                            <span className="text-white font-medium">{planData.planName || "Not set"}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-400">Duration:</span>
                            <span className="text-white font-medium">{calculatePlanDuration} days</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-400">Exam Type:</span>
                            <span className="text-white font-medium">{planData.examType}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-400">Current Stage:</span>
                            <span className="text-white font-medium">{planData.currentStage}</span>
                          </div>
                        </div>
                      </div>

                      <div>
                        <h4 className="text-sm font-semibold text-gray-400 mb-2">STUDY SCHEDULE</h4>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-gray-400">Daily Hours:</span>
                            <span className="text-white font-medium">{planData.dailyStudyHours} hrs</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-400">Start Time:</span>
                            <span className="text-white font-medium">{(planData as any).studyHoursStartTime || "09:00"}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-400">Pattern:</span>
                            <span className="text-white font-medium text-xs">{planData.studyPattern}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-400">Off Days:</span>
                            <span className="text-white font-medium text-xs">{planData.weeklyOffDays}</span>
                          </div>
                        </div>
                      </div>

                      {(planData as any).mcqFrequency && (
                        <div>
                          <h4 className="text-sm font-semibold text-gray-400 mb-2 flex items-center gap-2">
                            <ListChecks className="w-4 h-4 text-blue-400" />
                            MCQ SCHEDULE
                          </h4>
                          <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                              <span className="text-gray-400">Frequency:</span>
                              <span className="text-white font-medium">{(planData as any).mcqFrequency}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-400">Count:</span>
                              <span className="text-white font-medium">{(planData as any).mcqCount || 10}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-400">Time:</span>
                              <span className="text-white font-medium">{(planData as any).mcqTime || "14:00"}</span>
                            </div>
                          </div>
                        </div>
                      )}

                      {(planData as any).answerWritingFrequency && (
                        <div>
                          <h4 className="text-sm font-semibold text-gray-400 mb-2 flex items-center gap-2">
                            <PenTool className="w-4 h-4 text-green-400" />
                            ANSWER WRITING
                          </h4>
                          <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                              <span className="text-gray-400">Frequency:</span>
                              <span className="text-white font-medium">{(planData as any).answerWritingFrequency}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-400">Count:</span>
                              <span className="text-white font-medium">{(planData as any).answerWritingCount || 2}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-400">Time:</span>
                              <span className="text-white font-medium">{(planData as any).answerWritingTime || "16:00"}</span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Right Column */}
                    <div className="space-y-4">
                      {planData.selectedSubjects && planData.selectedSubjects.length > 0 && (
                        <div>
                          <h4 className="text-sm font-semibold text-gray-400 mb-2">SELECTED SUBJECTS</h4>
                          <div className="space-y-2">
                            {planData.selectedSubjects.map((subject: Subject) => (
                              <div key={subject._id} className="flex items-center justify-between bg-[#1C1C3C] rounded-lg p-2 text-sm">
                                <span className="text-white">{subject.name}</span>
                                <span className={`text-xs px-2 py-1 rounded-full ${
                                  planData.subjectPriorities[subject._id] === "High"
                                    ? "bg-red-500/20 text-red-400"
                                    : planData.subjectPriorities[subject._id] === "Medium"
                                    ? "bg-yellow-500/20 text-yellow-400"
                                    : "bg-blue-500/20 text-blue-400"
                                }`}>
                                  {planData.subjectPriorities[subject._id] || "Medium"}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      <div>
                        <h4 className="text-sm font-semibold text-gray-400 mb-2">REVISION & TESTS</h4>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-gray-400">Revision Cycles:</span>
                            <span className="text-white font-medium">{planData.revisionCycles}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-400">Strategy:</span>
                            <span className="text-white font-medium">{planData.revisionStrategy}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-400">Mock Tests:</span>
                            <span className="text-white font-medium">{planData.mockTestFrequency}</span>
                          </div>
                        </div>
                      </div>

                      {planData.studyResources && planData.studyResources.length > 0 && (
                        <div>
                          <h4 className="text-sm font-semibold text-gray-400 mb-2">STUDY RESOURCES</h4>
                          <div className="flex flex-wrap gap-2">
                            {planData.studyResources.map((resource) => (
                              <span
                                key={resource}
                                className="px-2 py-1 bg-[#1C1C3C] rounded text-xs text-white"
                              >
                                {resource}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {planData.mainGoals && (
                        <div>
                          <h4 className="text-sm font-semibold text-gray-400 mb-2">GOALS & OBJECTIVES</h4>
                          <div className="bg-[#1C1C3C] rounded-lg p-3">
                            <p className="text-sm text-gray-300 whitespace-pre-wrap">{planData.mainGoals}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Key Milestones */}
                <div className="bg-[#111132] rounded-xl p-6 border border-gray-700">
                  <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                    <Target className="w-6 h-6 text-purple-400" />
                    Key Milestones
                  </h3>
                  
                  <div className="space-y-4">
                    {planData.startDate && planData.targetExamDate && (() => {
                      const start = new Date(planData.startDate);
                      const end = new Date(planData.targetExamDate);
                      const duration = calculatePlanDuration;
                      const milestones = [
                        { date: start, label: "Plan Start", type: "start" },
                        ...(duration > 30 ? [{ 
                          date: new Date(start.getTime() + (duration * 0.25 * 24 * 60 * 60 * 1000)), 
                          label: "25% Complete", 
                          type: "quarter" 
                        }] : []),
                        ...(duration > 60 ? [{ 
                          date: new Date(start.getTime() + (duration * 0.5 * 24 * 60 * 60 * 1000)), 
                          label: "50% Complete - Mid Point", 
                          type: "mid" 
                        }] : []),
                        ...(duration > 90 ? [{ 
                          date: new Date(start.getTime() + (duration * 0.75 * 24 * 60 * 60 * 1000)), 
                          label: "75% Complete", 
                          type: "quarter" 
                        }] : []),
                        { date: end, label: "Target Exam Date", type: "end" }
                      ];
                      
                      return milestones.map((milestone, idx) => (
                        <div key={idx} className="flex items-center gap-4 bg-[#1C1C3C] rounded-lg p-4">
                          <div className={`w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 ${
                            milestone.type === "start" ? "bg-gradient-to-br from-pink-500 to-purple-500" :
                            milestone.type === "end" ? "bg-gradient-to-br from-blue-500 to-purple-500" :
                            "bg-purple-500/20 border-2 border-purple-500"
                          }`}>
                            <Target className={`w-6 h-6 ${
                              milestone.type === "start" || milestone.type === "end" ? "text-white" : "text-purple-400"
                            }`} />
                          </div>
                          <div className="flex-1">
                            <h4 className="font-semibold text-white">{milestone.label}</h4>
                            <p className="text-sm text-gray-400">
                              {milestone.date.toLocaleDateString('en-US', { 
                                year: 'numeric', 
                                month: 'long', 
                                day: 'numeric',
                                weekday: 'long'
                              })}
                            </p>
                          </div>
                        </div>
                      ));
                    })()}
                  </div>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            {/* <div className="flex flex-col sm:flex-row gap-4 mt-6">
              <button
                onClick={() => {
                  if (savedPlanData) {
                    setFormData(savedPlanData);
                  }
                  setCurrentStep(1);
                  setIsModalOpen(true);
                }}
                className="bg-[#1C1C3C] px-4 py-2 rounded-lg font-medium text-purple-400 hover:bg-[#2C2C4C] flex items-center justify-center gap-2"
              >
                🔄 Regenerate Plan
              </button>
              <button className="bg-[#1C1C3C] px-4 py-2 rounded-lg font-medium text-purple-400 hover:bg-[#2C2C4C] flex items-center justify-center gap-2">
                ➕ Add Custom Task
              </button>
              <button
                onClick={() => navigate('/study-roadmap/calendar')}
                className="bg-gradient-to-r from-pink-500 to-purple-500 px-4 py-2 rounded-lg font-medium flex items-center justify-center gap-2"
              >
                📅 View Full Calendar
              </button>
            </div> */}
          </>
        )}

        {/* Create Detailed Study Plan Modal */}
        <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
          <DialogContent
            className="bg-[#0B0B23] text-white w-[90vw] h-[90vh] p-0 rounded-lg [&>button]:hidden overflow-hidden"
            style={{
              position: "fixed",
              left: "50%",
              top: "50%",
              transform: "translate(-50%, -50%)",
              maxHeight: "calc(100vh - 2rem)",
              maxWidth: "calc(100vw - 2rem)",
            }}
          >
            <div className="flex flex-col h-full relative overflow-hidden">
              {/* Header */}
              <div className="sticky top-0 z-10 bg-[#0B0B23] border-b border-gray-700">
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
                  {[1, 2, 3, 4, 5, 6].map((step) => (
                    <div
                      key={step}
                      onClick={() => setCurrentStep(step)}
                      className={`h-2 w-full rounded cursor-pointer transition-all ${
                        step <= currentStep
                          ? "bg-gradient-to-r from-pink-500 to-purple-500 hover:opacity-80"
                          : "bg-gray-700 hover:bg-gray-600"
                      }`}
                      title={`Go to Step ${step}`}
                    />
                  ))}
                </div>
          </div>

              {/* Form Content */}
              <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
                <style>{`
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
                            min={getTodayDate()}
                            onChange={(e) => {
                              const selectedDate = e.target.value;
                              // If target date is before new start date, clear it
                              if (formData.targetExamDate && selectedDate && formData.targetExamDate < selectedDate) {
                                setFormData({
                                  ...formData,
                                  startDate: selectedDate,
                                  targetExamDate: "",
                                });
                              } else {
                                setFormData({
                                  ...formData,
                                  startDate: selectedDate,
                                });
                              }
                            }}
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
                            min={formData.startDate || getTodayDate()}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                targetExamDate: e.target.value,
                              })
                            }
                            className="bg-gray-800 border-0 rounded-lg text-white"
                          />
                          {formData.startDate && (
                            <p className="text-xs text-gray-400 mt-1">
                              Must be after start date ({new Date(formData.startDate).toLocaleDateString()})
                            </p>
                          )}
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium mb-3 text-white">
                          Exam Type
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {["Prelims Only", "Prelims + Mains", "Mains Only (Cleared Prelims)"].map((type) => (
                            <button
                              key={type}
                              type="button"
                              onClick={() =>
                                setFormData({ ...formData, examType: type })
                              }
                              className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                                formData.examType === type
                                  ? "bg-gradient-to-r from-pink-500 to-purple-500 text-white"
                                  : "bg-gray-800 text-gray-300 hover:bg-gray-700"
                              }`}
                            >
                              {type}
          </button>
                          ))}
                        </div>
        </div>

        <div>
                        <label className="block text-sm font-medium mb-2 text-white">
                          Current Preparation Stage
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {["Beginner (Just Starting)", "Intermediate (Some Preparation Done)", "Advanced (Extensive Preparation)"].map((stage) => (
                            <button
                              key={stage}
                              type="button"
                              onClick={() =>
                                setFormData({ ...formData, currentStage: stage })
                              }
                              className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                                formData.currentStage === stage
                                  ? "bg-gradient-to-r from-pink-500 to-purple-500 text-white"
                                  : "bg-gray-800 text-gray-300 hover:bg-gray-700"
                              }`}
                            >
                              {stage}
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  )}

                  {/* Step 2: Study Schedule */}
                  {currentStep === 2 && (
                    <>
                      <div>
                        <label className="block text-sm font-medium mb-4 text-white">
                          Select Study Time Slots
                        </label>
                        <p className="text-xs text-gray-400 mb-4">
                          Choose your preferred study time combination. Subjects and topics will be randomly distributed across these time slots.
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-96 overflow-y-auto">
                          {timeSlotCombinations.map((combination) => {
                            const selected = formData.studyTimeSlots === combination.id;
                            return (
                              <button
                                key={combination.id}
                                type="button"
                                onClick={() => {
                                  setFormData({
                                    ...formData,
                                    studyTimeSlots: combination.id,
                                    dailyStudyHours: combination.totalHours,
                                  });
                                }}
                                className={`p-4 rounded-lg border-2 transition-all text-left ${
                                  selected
                                    ? "border-purple-500 bg-purple-500/10"
                                    : "border-gray-700 bg-gray-800/50 hover:border-gray-600"
                                }`}
                              >
                                <div className="flex items-center justify-between mb-2">
                                  <span className="font-semibold text-white">{combination.name}</span>
                                  <span className="text-sm text-purple-400 font-medium">
                                    {combination.totalHours} hrs/day
                                  </span>
                                </div>
                                <div className="space-y-1">
                                  {combination.slots.map((slot, idx) => (
                                    <div key={idx} className="text-xs text-gray-300 flex items-center gap-2">
                                      <span className="w-2 h-2 rounded-full bg-purple-400"></span>
                                      <span>{slot.label} ({slot.duration} hrs)</span>
                                    </div>
                                  ))}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                        {formData.studyTimeSlots && (
                          <div className="mt-4 p-3 bg-purple-500/10 rounded-lg border border-purple-500/30">
                            <p className="text-sm text-white font-medium mb-1">Selected Schedule:</p>
                            <p className="text-xs text-gray-300">
                              {timeSlotCombinations.find(c => c.id === formData.studyTimeSlots)?.slots
                                .map(s => s.label)
                                .join(", ")}
                            </p>
                          </div>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium mb-2 text-white">
                          Study Pattern
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {["Consistent Daily (Same hours every day)", "Flexible (Variable hours)", "Weekend Focused (More hours on weekends)"].map((pattern) => (
                            <button
                              key={pattern}
                              type="button"
                              onClick={() =>
                                setFormData({ ...formData, studyPattern: pattern })
                              }
                              className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                                formData.studyPattern === pattern
                                  ? "bg-gradient-to-r from-pink-500 to-purple-500 text-white"
                                  : "bg-gray-800 text-gray-300 hover:bg-gray-700"
                              }`}
                            >
                              {pattern}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium mb-2 text-white">
                          Weekly Off Days
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {["No off days (7 days/week)", "1 day off (6 days/week)", "2 days off (5 days/week)"].map((offDays) => (
                            <button
                              key={offDays}
                              type="button"
                              onClick={() =>
                                setFormData({ ...formData, weeklyOffDays: offDays })
                              }
                              className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                                formData.weeklyOffDays === offDays
                                  ? "bg-gradient-to-r from-pink-500 to-purple-500 text-white"
                                  : "bg-gray-800 text-gray-300 hover:bg-gray-700"
                              }`}
                            >
                              {offDays}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* MCQ Generation Schedule */}
                      <div className="border-t border-gray-700 pt-4 mt-4">
                        <div className="flex items-center gap-2 mb-4">
                          <ListChecks className="w-5 h-5 text-purple-400" />
                          <h3 className="text-lg font-semibold text-white">MCQ Generation Schedule</h3>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4 mb-4">
                          <div>
                            <label className="block text-sm font-medium mb-2 text-white">
                              Frequency
                            </label>
                            <select
                              value={formData.mcqFrequency}
                              onChange={(e) =>
                                setFormData({ ...formData, mcqFrequency: e.target.value })
                              }
                              className="w-full h-10 rounded-lg bg-gray-800 border-0 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                            >
                              <option value="Daily">Daily</option>
                              <option value="Alternate Days">Alternate Days</option>
                              <option value="Weekly">Weekly</option>
                              <option value="Bi-weekly">Bi-weekly</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-sm font-medium mb-2 text-white">
                              Number of MCQs
                            </label>
                            <Input
                              type="number"
                              min="1"
                              value={formData.mcqCount}
                              onChange={(e) =>
                                setFormData({
                                  ...formData,
                                  mcqCount: parseInt(e.target.value) || 0,
                                })
                              }
                              className="bg-gray-800 border-0 rounded-lg text-white"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4 mb-4">
                          <div>
                            <label className="block text-sm font-medium mb-2 text-white">
                              Time (24-hour format)
                            </label>
                            <Input
                              type="time"
                              value={formData.mcqTime}
                              onChange={(e) =>
                                setFormData({ ...formData, mcqTime: e.target.value })
                              }
                              className="bg-gray-800 border-0 rounded-lg text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium mb-2 text-white">
                              Days of Week
                            </label>
                            <div className="flex flex-wrap gap-2">
                              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
                                <button
                                  key={day}
                                  type="button"
                                  onClick={() => {
                                    const days = formData.mcqDays.includes(day)
                                      ? formData.mcqDays.filter(d => d !== day)
                                      : [...formData.mcqDays, day];
                                    setFormData({ ...formData, mcqDays: days });
                                  }}
                                  className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
                                    formData.mcqDays.includes(day)
                                      ? "bg-gradient-to-r from-pink-500 to-purple-500 text-white"
                                      : "bg-gray-800 text-gray-300 hover:bg-gray-700"
                                  }`}
                                >
                                  {day}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Answer Writing Schedule */}
                      <div className="border-t border-gray-700 pt-4 mt-4">
                        <div className="flex items-center gap-2 mb-4">
                          <PenTool className="w-5 h-5 text-purple-400" />
                          <h3 className="text-lg font-semibold text-white">Answer Writing Schedule</h3>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4 mb-4">
                          <div>
                            <label className="block text-sm font-medium mb-2 text-white">
                              Frequency
                            </label>
                            <select
                              value={formData.answerWritingFrequency}
                              onChange={(e) =>
                                setFormData({ ...formData, answerWritingFrequency: e.target.value })
                              }
                              className="w-full h-10 rounded-lg bg-gray-800 border-0 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                            >
                              <option value="Daily">Daily</option>
                              <option value="Alternate Days">Alternate Days</option>
                              <option value="Weekly">Weekly</option>
                              <option value="Bi-weekly">Bi-weekly</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-sm font-medium mb-2 text-white">
                              Number of Answers
                            </label>
                            <Input
                              type="number"
                              min="1"
                              value={formData.answerWritingCount}
                              onChange={(e) =>
                                setFormData({
                                  ...formData,
                                  answerWritingCount: parseInt(e.target.value) || 0,
                                })
                              }
                              className="bg-gray-800 border-0 rounded-lg text-white"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium mb-2 text-white">
                              Time (24-hour format)
                            </label>
                            <Input
                              type="time"
                              value={formData.answerWritingTime}
                              onChange={(e) =>
                                setFormData({ ...formData, answerWritingTime: e.target.value })
                              }
                              className="bg-gray-800 border-0 rounded-lg text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium mb-2 text-white">
                              Days of Week
                            </label>
                            <div className="flex flex-wrap gap-2">
                              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
                                <button
                                  key={day}
                                  type="button"
                                  onClick={() => {
                                    const days = formData.answerWritingDays.includes(day)
                                      ? formData.answerWritingDays.filter(d => d !== day)
                                      : [...formData.answerWritingDays, day];
                                    setFormData({ ...formData, answerWritingDays: days });
                                  }}
                                  className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
                                    formData.answerWritingDays.includes(day)
                                      ? "bg-gradient-to-r from-pink-500 to-purple-500 text-white"
                                      : "bg-gray-800 text-gray-300 hover:bg-gray-700"
                                  }`}
                                >
                                  {day}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    </>
                  )}

                  {/* Step 3: Subjects & Topics */}
                  {currentStep === 3 && (
                    <>
                      <div>
                        <p className="text-sm font-medium mb-4 text-white">
                          Select subjects you want to study. Topics can be added manually below.
                        </p>
                        <div className="inline-block bg-gray-800 px-3 py-1 rounded-full text-xs font-medium text-white mb-4">
                          {formData.selectedSubjects.length} subject{formData.selectedSubjects.length !== 1 ? 's' : ''} selected
                        </div>
                      </div>

                      {/* Subject Selection */}
                      <div className="space-y-4 mb-6">
                        <div>
                          <label className="block text-sm font-medium mb-2 text-white">
                            Select Subjects <span className="text-red-400">*</span>
                          </label>
                          <div className="space-y-2">
                            {formData.selectedSubjects.map((subject) => (
                              <div
                                key={subject._id}
                                className="bg-[#111132] rounded-lg border border-gray-700 p-4 flex items-center justify-between"
                              >
                                <div className="flex-1">
                                  <h4 className="font-medium text-sm text-white">
                                    {subject.name}
                                  </h4>
                                  <p className="text-xs text-gray-400">
                                    {subject.code} {subject.description && `- ${subject.description}`}
                                  </p>
                                </div>
                                <div className="flex items-center gap-3">
                                  <select
                                    value={formData.subjectPriorities[subject._id] || "Medium"}
                                    onChange={(e) =>
                                      handlePriorityChange(subject._id, e.target.value)
                                    }
                                    className="bg-gray-800 border border-gray-600 rounded-lg px-3 py-1 text-xs text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                                  >
                                    <option value="High">High Priority</option>
                                    <option value="Medium">Medium Priority</option>
                                    <option value="Low">Low Priority</option>
                                  </select>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const newSubjects = formData.selectedSubjects.filter(s => s._id !== subject._id);
                                      const newIds = formData.selectedSubjectIds.filter(id => id !== subject._id);
                                      const newPriorities = { ...formData.subjectPriorities };
                                      delete newPriorities[subject._id];
                                      setFormData({
                                        ...formData,
                                        selectedSubjects: newSubjects,
                                        selectedSubjectIds: newIds,
                                        subjectPriorities: newPriorities,
                                      });
                                    }}
                                    className="text-red-400 hover:text-red-300"
                                  >
                                    <X className="w-5 h-5" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                          <div className="mt-4">
                            <SubjectSelector
                              onSubjectSelect={(subject) => {
                                if (!formData.selectedSubjectIds.includes(subject._id)) {
                                  setFormData({
                                    ...formData,
                                    selectedSubjects: [...formData.selectedSubjects, subject],
                                    selectedSubjectIds: [...formData.selectedSubjectIds, subject._id],
                                    subjectPriorities: {
                                      ...formData.subjectPriorities,
                                      [subject._id]: formData.subjectPriorities[subject._id] || "Medium",
                                    },
                                  });
                                }
                              }}
                              selectedSubject={null}
                              placeholder="Add a subject..."
                              className="w-full"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Manual Topics Input */}
                      <div>
                        <label className="block text-sm font-medium mb-2 text-white">
                          Topics to Cover (Manual Entry)
                        </label>
                        <textarea
                          value={formData.manualTopics}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              manualTopics: e.target.value,
                            })
                          }
                          placeholder="Enter topics you want to cover, one per line or separated by commas.&#10;Example:&#10;Indian Polity and Constitution&#10;History of India&#10;Geography of India&#10;Economics and Social Development"
                          className="w-full h-40 rounded-lg bg-gray-800 border-0 px-3 py-2 text-sm text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
                        />
                        <p className="text-xs text-gray-400 mt-1">
                          List all topics you want to cover in your study plan. You can add one topic per line or separate them by commas.
                        </p>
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
                        <div className="flex flex-col gap-3">
                          {[
                            { value: "Spaced Repetition", desc: "Review at 1, 7, 30, 90 days intervals" },
                            { value: "Continuous Revision", desc: "Daily revision of previous topics" },
                            { value: "Periodic Revision", desc: "Weekly/monthly dedicated revision slots" },
                          ].map((strategy) => (
                            <label key={strategy.value} className="flex items-start gap-3 cursor-pointer p-3 rounded-lg hover:bg-gray-800">
                              <input
                                type="radio"
                                name="revisionStrategy"
                                value={strategy.value}
                                checked={formData.revisionStrategy === strategy.value}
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
                                  {strategy.value}
                                </span>
                                <p className="text-xs text-gray-400">{strategy.desc}</p>
                              </div>
                            </label>
                          ))}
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
                          placeholder="What are your specific goals?"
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
                    </>
                  )}

                  {/* Step 6: Plan Overview */}
                  {currentStep === 6 && (
                    <div className="space-y-6">
                      <div className="bg-[#111132] rounded-lg p-6 border border-gray-700">
                        <h3 className="text-xl font-bold mb-4 text-white">Plan Overview</h3>
                        
                        <div className="space-y-4">
                          {/* Basic Information */}
                          <div>
                            <h4 className="font-semibold text-white mb-2">Basic Information</h4>
                            <div className="grid grid-cols-2 gap-4 text-sm">
                              <div>
                                <span className="text-gray-400">Plan Name:</span>
                                <span className="text-white ml-2">{formData.planName || "Not set"}</span>
                              </div>
                              <div>
                                <span className="text-gray-400">Start Date:</span>
                                <span className="text-white ml-2">{formData.startDate || "Not set"}</span>
                              </div>
                              <div>
                                <span className="text-gray-400">Target Date:</span>
                                <span className="text-white ml-2">{formData.targetExamDate || "Not set"}</span>
                              </div>
                              <div>
                                <span className="text-gray-400">Exam Type:</span>
                                <span className="text-white ml-2">{formData.examType}</span>
                              </div>
                              <div>
                                <span className="text-gray-400">Current Stage:</span>
                                <span className="text-white ml-2">{formData.currentStage}</span>
                              </div>
                            </div>
                          </div>

                          {/* Study Schedule */}
                          <div className="border-t border-gray-700 pt-4">
                            <h4 className="font-semibold text-white mb-2">Study Schedule</h4>
                            <div className="grid grid-cols-2 gap-4 text-sm">
                              <div>
                                <span className="text-gray-400">Daily Hours:</span>
                                <span className="text-white ml-2">{formData.dailyStudyHours} hours</span>
                              </div>
                              <div>
                                <span className="text-gray-400">Start Time:</span>
                                <span className="text-white ml-2">{formData.studyHoursStartTime}</span>
                              </div>
                              <div>
                                <span className="text-gray-400">Study Pattern:</span>
                                <span className="text-white ml-2">{formData.studyPattern}</span>
                              </div>
                              <div>
                                <span className="text-gray-400">Weekly Off Days:</span>
                                <span className="text-white ml-2">{formData.weeklyOffDays}</span>
                              </div>
                            </div>
                          </div>

                          {/* MCQ Schedule */}
                          <div className="border-t border-gray-700 pt-4">
                            <h4 className="font-semibold text-white mb-2">MCQ Generation Schedule</h4>
                            <div className="grid grid-cols-2 gap-4 text-sm">
                              <div>
                                <span className="text-gray-400">Frequency:</span>
                                <span className="text-white ml-2">{formData.mcqFrequency}</span>
                              </div>
                              <div>
                                <span className="text-gray-400">Count:</span>
                                <span className="text-white ml-2">{formData.mcqCount} MCQs</span>
                              </div>
                              <div>
                                <span className="text-gray-400">Time:</span>
                                <span className="text-white ml-2">{formData.mcqTime}</span>
                              </div>
                              <div>
                                <span className="text-gray-400">Days:</span>
                                <span className="text-white ml-2">
                                  {formData.mcqDays.length > 0 ? formData.mcqDays.join(", ") : "Not set"}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Answer Writing Schedule */}
                          <div className="border-t border-gray-700 pt-4">
                            <h4 className="font-semibold text-white mb-2">Answer Writing Schedule</h4>
                            <div className="grid grid-cols-2 gap-4 text-sm">
                              <div>
                                <span className="text-gray-400">Frequency:</span>
                                <span className="text-white ml-2">{formData.answerWritingFrequency}</span>
                              </div>
                              <div>
                                <span className="text-gray-400">Count:</span>
                                <span className="text-white ml-2">{formData.answerWritingCount} answers</span>
                              </div>
                              <div>
                                <span className="text-gray-400">Time:</span>
                                <span className="text-white ml-2">{formData.answerWritingTime}</span>
                              </div>
                              <div>
                                <span className="text-gray-400">Days:</span>
                                <span className="text-white ml-2">
                                  {formData.answerWritingDays.length > 0 ? formData.answerWritingDays.join(", ") : "Not set"}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Subjects */}
                          <div className="border-t border-gray-700 pt-4">
                            <h4 className="font-semibold text-white mb-2">Selected Subjects</h4>
                            <div className="space-y-2">
                              {formData.selectedSubjects.length > 0 ? (
                                formData.selectedSubjects.map((subject) => (
                                  <div key={subject._id} className="text-sm">
                                    <span className="text-white">{subject.name}</span>
                                    <span className="text-gray-400 ml-2">
                                      ({formData.subjectPriorities[subject._id] || "Medium"} Priority)
                                    </span>
                                  </div>
                                ))
                              ) : (
                                <span className="text-gray-400 text-sm">No subjects selected</span>
                              )}
                            </div>
                          </div>

                          {/* Topics */}
                          {formData.manualTopics && (
                            <div className="border-t border-gray-700 pt-4">
                              <h4 className="font-semibold text-white mb-2">Topics to Cover</h4>
                              <p className="text-sm text-gray-300 whitespace-pre-wrap">{formData.manualTopics}</p>
                            </div>
                          )}

                          {/* Revision & Tests */}
                          <div className="border-t border-gray-700 pt-4">
                            <h4 className="font-semibold text-white mb-2">Revision & Tests</h4>
                            <div className="grid grid-cols-2 gap-4 text-sm">
                              <div>
                                <span className="text-gray-400">Revision Cycles:</span>
                                <span className="text-white ml-2">{formData.revisionCycles}</span>
                              </div>
                              <div>
                                <span className="text-gray-400">Revision Strategy:</span>
                                <span className="text-white ml-2">{formData.revisionStrategy}</span>
                              </div>
                              <div>
                                <span className="text-gray-400">Mock Test Frequency:</span>
                                <span className="text-white ml-2">{formData.mockTestFrequency}</span>
                              </div>
                            </div>
                          </div>

                          {/* Goals */}
                          <div className="border-t border-gray-700 pt-4">
                            <h4 className="font-semibold text-white mb-2">Target Scores</h4>
                            <div className="grid grid-cols-2 gap-4 text-sm">
                              {formData.prelimsTargetScore && (
                                <div>
                                  <span className="text-gray-400">Prelims Target:</span>
                                  <span className="text-white ml-2">{formData.prelimsTargetScore}</span>
                                </div>
                              )}
                              {formData.mainsTargetScore && (
                                <div>
                                  <span className="text-gray-400">Mains Target:</span>
                                  <span className="text-white ml-2">{formData.mainsTargetScore}</span>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Resources */}
                          {formData.studyResources.length > 0 && (
                            <div className="border-t border-gray-700 pt-4">
                              <h4 className="font-semibold text-white mb-2">Study Resources</h4>
                              <div className="flex flex-wrap gap-2">
                                {formData.studyResources.map((resource) => (
                                  <span
                                    key={resource}
                                    className="px-2 py-1 bg-gray-800 rounded text-xs text-white"
                                  >
                                    {resource}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Goals & Notes */}
                          {formData.mainGoals && (
                            <div className="border-t border-gray-700 pt-4">
                              <h4 className="font-semibold text-white mb-2">Main Goals & Objectives</h4>
                              <p className="text-sm text-gray-300 whitespace-pre-wrap">{formData.mainGoals}</p>
                            </div>
                          )}

                          {formData.additionalNotes && (
                            <div className="border-t border-gray-700 pt-4">
                              <h4 className="font-semibold text-white mb-2">Additional Notes</h4>
                              <p className="text-sm text-gray-300 whitespace-pre-wrap">{formData.additionalNotes}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Footer */}
              <div
                className={`flex p-4 border-t border-gray-700 ${
                  currentStep === 1
                    ? "justify-end"
                    : "justify-between items-center"
                }`}
              >
                {currentStep !== 1 && (
                  <button
                    onClick={handlePrevious}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-pink-500 to-purple-500 text-white hover:from-pink-600 hover:to-purple-600"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </button>
                )}
                {currentStep !== 6 ? (
                  <div className="flex justify-end gap-3 ml-auto">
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
                      className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-pink-500 to-purple-500 text-white hover:from-pink-600 hover:to-purple-600"
                    >
                      Next
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <div className="flex justify-end gap-3 ml-auto">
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
                      onClick={handleCreatePlan}
                      disabled={loading}
                      className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-pink-500 to-purple-500 text-white hover:from-pink-600 hover:to-purple-600 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <FileText className="h-4 w-4" />
                      {loading ? "Saving..." : currentPlanId ? "Update Plan" : "Create Plan"}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default StudyRoadmap;
