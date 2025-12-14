import { useAuth } from "@/contexts/AuthContext";
import { apiService } from "@/services/api";
import { notificationService } from "@/services/notificationService";
import { subjectService, type Subject } from "@/services/subjectService";
import {
  Bell,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Plus
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

interface CalendarTask {
  date: string;
  subject: string;
  topic: string;
  duration: string;
  priority: string;
  status?: "completed" | "in-progress" | "pending";
  subjectId?: string;
  type?: "study" | "mcq" | "answer-writing";
  time?: string;
}

const StudyRoadmapCalendar: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"month" | "week">("month");
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [planData, setPlanData] = useState<{
    selectedSubjects?: string[];
    subjectTopics?: Record<string, string[]>;
    subjectPriorities?: Record<string, string>;
    startDate?: string;
    targetExamDate?: string;
    dailyStudyHours?: number;
    weeklyOffDays?: string;
    planName?: string;
    mcqFrequency?: string;
    mcqCount?: number;
    mcqTime?: string;
    mcqDays?: string[];
    answerWritingFrequency?: string;
    answerWritingCount?: number;
    answerWritingTime?: string;
    answerWritingDays?: string[];
    studyHoursStartTime?: string;
    manualTopics?: string;
    studyTimeSlots?: string;
    studyTimeSlotsData?: string;
  } | null>(null);
  const [subjectsMap, setSubjectsMap] = useState<Record<string, Subject>>({});
  const [loading, setLoading] = useState(true);
  const [completedTasks, setCompletedTasks] = useState<Set<string>>(new Set());
  const [subjectDateMapping, setSubjectDateMapping] = useState<Record<string, string[]>>({});
  const [subjectTimeSlotMapping, setSubjectTimeSlotMapping] = useState<Record<string, Array<{date: string, timeSlot: string, topic: string}>>>({});
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);

  // Get subject filter from location state or URL params
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const subject = params.get('subject');
    if (subject) {
      setSelectedSubject(subject);
    }
  }, [location]);

  // Fetch plan data and subjects
  useEffect(() => {
    const fetchPlan = async () => {
      if (!isAuthenticated) return;

      try {
        setLoading(true);
        const activePlan = await apiService.getActiveStudyPlan();
        if (activePlan) {
          const planAny = activePlan as any;
          const normalizedStartDate = activePlan.startDate
            ? new Date(activePlan.startDate).toISOString().split("T")[0]
            : "";
          const normalizedTargetDate = activePlan.targetExamDate
            ? new Date(activePlan.targetExamDate).toISOString().split("T")[0]
            : "";

          const rawSelectedSubjects = Array.isArray(planAny.selectedSubjects)
            ? planAny.selectedSubjects
            : [];

          const subjectDetailsFromPlan: Record<string, Subject> = {};
          const normalizedSelectedSubjects = rawSelectedSubjects
            .map((subjectEntry: any) => {
              if (!subjectEntry) {
                return null;
              }

              if (typeof subjectEntry === "string") {
                return subjectEntry;
              }

              if (typeof subjectEntry === "object") {
                const subjectId =
                  subjectEntry._id ||
                  subjectEntry.id ||
                  subjectEntry.subjectId ||
                  subjectEntry.code;

                if (subjectId) {
                  subjectDetailsFromPlan[subjectId] = {
                    _id: subjectId,
                    name: subjectEntry.name || subjectEntry.title || subjectEntry.code || "Subject",
                    code:
                      subjectEntry.code ||
                      (subjectEntry.name
                        ? subjectEntry.name.substring(0, 8).toUpperCase()
                        : subjectId),
                    description: subjectEntry.description || "",
                    status:
                      (subjectEntry.status as "active" | "inactive") === "inactive"
                        ? "inactive"
                        : "active",
                    questionCount: subjectEntry.questionCount || 0,
                    testCount: subjectEntry.testCount || 0,
                    createdAt:
                      subjectEntry.createdAt || new Date().toISOString(),
                    updatedAt:
                      subjectEntry.updatedAt || new Date().toISOString(),
                  };
                  return subjectId;
                }
              }

              return null;
            })
            .filter((id: string | null | undefined): id is string => Boolean(id));

          const normalizedPlanData = {
            ...activePlan,
            selectedSubjects: normalizedSelectedSubjects,
            startDate: normalizedStartDate,
            targetExamDate: normalizedTargetDate,
            subjectTopics: activePlan.subjectTopics || {},
            subjectPriorities: activePlan.subjectPriorities || {},
            manualTopics: planAny.manualTopics || "",
            studyTimeSlots: planAny.studyTimeSlots || "morning-evening",
          };

          setPlanData(normalizedPlanData);

          if (normalizedSelectedSubjects.length > 0) {
            const createEnumSubject = (id: string, name: string, code: string): Subject => ({
              _id: id,
              name,
              code,
              description: "",
              status: "active",
              questionCount: 0,
              testCount: 0,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            });

            const enumMap: Record<string, Subject> = {
              gs1: createEnumSubject("gs1", "General Studies 1", "GS1"),
              gs2: createEnumSubject("gs2", "General Studies 2", "GS2"),
              gs3: createEnumSubject("gs3", "General Studies 3", "GS3"),
              gs4: createEnumSubject("gs4", "General Studies 4", "GS4"),
              essay: createEnumSubject("essay", "Essay Writing", "ESSAY"),
              csat: createEnumSubject("csat", "CSAT", "CSAT"),
              optional: createEnumSubject("optional", "Optional Subject", "OPTIONAL"),
              current: createEnumSubject("current", "Current Affairs", "CURRENT"),
            };

            try {
              const subjects: Record<string, Subject> = { ...subjectDetailsFromPlan };
              const allSubjects = await subjectService.getActiveSubjects();

              normalizedSelectedSubjects.forEach((subjectId: string) => {
                if (subjects[subjectId]) {
                  return;
                }

                const subject = allSubjects.find((s) => s._id === subjectId);
                if (subject) {
                  subjects[subjectId] = subject;
                  return;
                }

                if (enumMap[subjectId]) {
                  subjects[subjectId] = enumMap[subjectId];
                }
              });

              setSubjectsMap(subjects);
            } catch (error) {
              console.error("Failed to fetch subjects:", error);
              setSubjectsMap(subjectDetailsFromPlan);
            }
          } else {
            setSubjectsMap({});
          }
        } else {
          setPlanData(null);
          setSubjectsMap({});
        }
      } catch (error) {
        console.error("Failed to fetch plan:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchPlan();
  }, [isAuthenticated]);

  // Generate random subject-date mapping on plan load
  useEffect(() => {
    if (!planData || !planData.selectedSubjects || planData.selectedSubjects.length === 0 || !planData.startDate || !planData.targetExamDate) {
      setSubjectDateMapping({});
      return;
    }

    const start = new Date(planData.startDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(planData.targetExamDate);
    end.setHours(0, 0, 0, 0);
    
    // Get all study days (excluding off days)
    const studyDays: string[] = [];
    const currentDate = new Date(start);
    let dayIndex = 0;
    
    while (currentDate <= end) {
      const dayOfWeek = currentDate.getDay();
      const weeklyOffDays = planData.weeklyOffDays || "No off days (7 days/week)";
      const isOffDay = (weeklyOffDays.includes("1 day off") && dayOfWeek === 0) || 
                      (weeklyOffDays.includes("2 days off") && (dayOfWeek === 0 || dayOfWeek === 6));
      
      if (!isOffDay) {
        studyDays.push(currentDate.toISOString().split('T')[0]);
      }
      currentDate.setDate(currentDate.getDate() + 1);
      dayIndex++;
    }

    // Randomly assign subjects to dates
    const mapping: Record<string, string[]> = {};
    planData.selectedSubjects.forEach((subjectId: string) => {
      mapping[subjectId] = [];
    });

    // Distribute subjects randomly across study days
    const shuffledDays = [...studyDays].sort(() => Math.random() - 0.5);
    shuffledDays.forEach((date, index) => {
      if (!planData.selectedSubjects || planData.selectedSubjects.length === 0) return;
      const subjectId = planData.selectedSubjects[index % planData.selectedSubjects.length];
      if (!mapping[subjectId]) {
        mapping[subjectId] = [];
      }
      mapping[subjectId].push(date);
    });

    setSubjectDateMapping(mapping);
    
    // Generate time slot and topic assignments
    const planAny = planData as any;
    const timeSlotCombinations = [
      { id: "morning", slots: [{ time: "06:00", duration: 3 }] },
      { id: "morning-afternoon", slots: [{ time: "06:00", duration: 3 }, { time: "12:00", duration: 3 }] },
      { id: "morning-evening", slots: [{ time: "06:00", duration: 3 }, { time: "18:00", duration: 3 }] },
      { id: "afternoon-evening", slots: [{ time: "12:00", duration: 3 }, { time: "18:00", duration: 3 }] },
      { id: "morning-afternoon-evening", slots: [{ time: "06:00", duration: 2.5 }, { time: "12:00", duration: 2.5 }, { time: "18:00", duration: 3 }] },
      { id: "morning-afternoon-night", slots: [{ time: "06:00", duration: 3 }, { time: "12:00", duration: 3 }, { time: "21:00", duration: 2 }] },
      { id: "morning-evening-night", slots: [{ time: "06:00", duration: 3 }, { time: "18:00", duration: 3 }, { time: "21:00", duration: 2 }] },
      { id: "all-day", slots: [{ time: "06:00", duration: 2 }, { time: "10:00", duration: 2 }, { time: "14:00", duration: 2 }, { time: "18:00", duration: 2 }, { time: "21:00", duration: 2 }] },
      { id: "intensive", slots: [{ time: "05:00", duration: 3 }, { time: "10:00", duration: 3 }, { time: "15:00", duration: 3 }, { time: "19:00", duration: 3 }] },
    ];

    const selectedTimeSlotId = planAny.studyTimeSlots || "morning-evening";
    const selectedTimeSlot = timeSlotCombinations.find(c => c.id === selectedTimeSlotId);
    const fallbackSlots = selectedTimeSlot?.slots?.length
      ? selectedTimeSlot.slots
      : [{ time: planAny.studyHoursStartTime || "09:00", duration: planAny.dailyStudyHours || 2 }];

    // const subjectTopicsMap = (planData.subjectTopics && typeof planData.subjectTopics === "object") ? planData.subjectTopics : {};
    const globalManualTopics = planAny.manualTopics
      ? planAny.manualTopics
          .split(/[\n,]/)
          .map((t: string) => t.trim())
          .filter((t: string) => t.length > 0)
      : [];

    const timeSlotMapping: Record<string, Array<{ date: string; timeSlot: string; topic: string }>> = {};

    planData.selectedSubjects.forEach((subjectId: string) => {
      timeSlotMapping[subjectId] = [];
      const subjectDates = mapping[subjectId] || [];
      const subjectInfo = subjectsMap[subjectId];

      const rawSubjectTopics = planData.subjectTopics?.[subjectId];

const subjectSpecificTopics = Array.isArray(rawSubjectTopics)
  ? rawSubjectTopics
  : typeof rawSubjectTopics === "string"
  ? (rawSubjectTopics as string)
      .split(/[\n,]/)
      .map((t) => t.trim())
      .filter((t) => t.length > 0)
  : [];

      const topicsToUse = subjectSpecificTopics.length > 0 ? subjectSpecificTopics : globalManualTopics;
      let topicIndex = 0;
      const fallbackTopic = subjectInfo?.name ? `Study ${subjectInfo.name}` : "Study Session";

      subjectDates.forEach((date) => {
        fallbackSlots.forEach((slot) => {
          const topic = topicsToUse.length > 0
            ? topicsToUse[topicIndex % topicsToUse.length]
            : fallbackTopic;

          timeSlotMapping[subjectId].push({
            date,
            timeSlot: slot.time,
            topic,
          });

          topicIndex += 1;
        });
      });
    });

    setSubjectTimeSlotMapping(timeSlotMapping);
  }, [
    planData?.selectedSubjects,
    planData?.startDate,
    planData?.targetExamDate,
    planData?.weeklyOffDays,
    planData?.subjectTopics,
    planData?.manualTopics,
    planData?.studyTimeSlots,
    planData?.dailyStudyHours,
    planData?.studyHoursStartTime,
    subjectsMap,
    planData,
  ]);

  // Generate calendar tasks
  const normalizedStartDate = planData?.startDate
    ? planData.startDate.toString().split("T")[0]
    : undefined;
  const normalizedTargetDate = planData?.targetExamDate
    ? planData.targetExamDate.toString().split("T")[0]
    : undefined;

  const calendarTasks = useMemo(() => {
    if (!planData || !planData.selectedSubjects || planData.selectedSubjects.length === 0) {
      return [];
    }

    const tasks: CalendarTask[] = [];
    const startDate = planData.startDate ? new Date(planData.startDate) : new Date();
    const endDate = planData.targetExamDate ? new Date(planData.targetExamDate) : new Date();
    
    const start = new Date(startDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(endDate);
    end.setHours(0, 0, 0, 0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const subjectsMap: Record<string, { name: string; shortName: string; color: string; topics: string[] }> = {
      "gs4": { name: "General Studies 4", shortName: "GS4", color: "bg-purple-500", topics: ["Ethics and Human Interface", "Attitude", "Aptitude and Foundational Values", "Emotional Intelligence", "Public/Civil Service Values", "Probity in Governance"] },
      "essay": { name: "Essay Writing", shortName: "Essay", color: "bg-pink-500", topics: ["Social Issues", "Economic Issues", "Political Issues", "Philosophical Issues", "Environmental Issues", "Science & Technology"] },
      "csat": { name: "CSAT", shortName: "CSAT", color: "bg-blue-500", topics: ["Reading Comprehension", "Interpersonal Skills", "Logical Reasoning", "Analytical Ability", "Decision Making", "Basic Numeracy"] },
      "optional": { name: "Optional Subject", shortName: "Optional", color: "bg-green-500", topics: ["Paper 1 Topics", "Paper 2 Topics", "Core Concepts", "Advanced Topics", "Case Studies", "Current Developments"] },
      "current": { name: "Current Affairs", shortName: "Current", color: "bg-yellow-500", topics: ["National News", "International News", "Economy & Business", "Science & Technology", "Environment & Ecology", "Polity & Governance"] },
    };

    // Map GS subjects
    const gsSubjectsMap: Record<string, { name: string; shortName: string; color: string }> = {
      "gs1": { name: "General Studies 1", shortName: "GS1", color: "bg-blue-500" },
      "gs2": { name: "General Studies 2", shortName: "GS2", color: "bg-pink-500" },
      "gs3": { name: "General Studies 3", shortName: "GS3", color: "bg-orange-500" },
      "gs4": { name: "General Studies 4", shortName: "GS4", color: "bg-purple-500" },
    };

    const allSubjectsMap = { ...subjectsMap, ...gsSubjectsMap };

    const currentDate = new Date(start);
    let dayIndex = 0;

    while (currentDate <= end) {
      const dayOfWeek = currentDate.getDay();
      const weeklyOffDays = planData.weeklyOffDays || "No off days (7 days/week)";
      const isOffDay = (weeklyOffDays.includes("1 day off") && dayOfWeek === 0) || 
                      (weeklyOffDays.includes("2 days off") && (dayOfWeek === 0 || dayOfWeek === 6));

      if (!isOffDay) {
        const dateStr = currentDate.toISOString().split('T')[0];
        
        // Find which subject is assigned to this date
        let assignedSubjectId: string | null = null;
        
        // Check if mapping exists and has data
        if (Object.keys(subjectDateMapping).length > 0) {
          for (const [subjectId, dates] of Object.entries(subjectDateMapping)) {
            if (dates.includes(dateStr)) {
              assignedSubjectId = subjectId;
              break;
            }
          }
        }
        
        // If no mapping exists yet, use round-robin as fallback
        if (!assignedSubjectId && planData.selectedSubjects.length > 0) {
          // Count study days so far for round-robin
          let studyDayCount = 0;
          const tempDate = new Date(start);
          while (tempDate < currentDate) {
            const tempDayOfWeek = tempDate.getDay();
            const weeklyOffDays = planData.weeklyOffDays || "No off days (7 days/week)";
            const isTempOffDay = (weeklyOffDays.includes("1 day off") && tempDayOfWeek === 0) || 
                                (weeklyOffDays.includes("2 days off") && (tempDayOfWeek === 0 || tempDayOfWeek === 6));
            if (!isTempOffDay) {
              studyDayCount++;
            }
            tempDate.setDate(tempDate.getDate() + 1);
          }
          assignedSubjectId = planData.selectedSubjects[studyDayCount % planData.selectedSubjects.length];
        }
        
        const subjectId = assignedSubjectId;
        
        if (!subjectId) {
          currentDate.setDate(currentDate.getDate() + 1);
          dayIndex++;
          continue;
        }
        
        // Get subject info from fetched subjects or enum map
        const fetchedSubject = subjectsMap[subjectId];
        const enumSubjectInfo = allSubjectsMap[subjectId];
        const subjectInfo = fetchedSubject 
          ? { name: fetchedSubject.name, shortName: fetchedSubject.shortName, color: "bg-purple-500" }
          : enumSubjectInfo;
        
        if (subjectInfo && (!selectedSubject || subjectId === selectedSubject)) {
          const planAny = planData as any;
          const subjectPrioritiesMap = (planData.subjectPriorities && typeof planData.subjectPriorities === 'object') ? planData.subjectPriorities : {};
          
          // Get time slots for this plan
          const timeSlotCombinations = [
            { id: "morning", slots: [{ time: "06:00", duration: 3 }] },
            { id: "morning-afternoon", slots: [{ time: "06:00", duration: 3 }, { time: "12:00", duration: 3 }] },
            { id: "morning-evening", slots: [{ time: "06:00", duration: 3 }, { time: "18:00", duration: 3 }] },
            { id: "afternoon-evening", slots: [{ time: "12:00", duration: 3 }, { time: "18:00", duration: 3 }] },
            { id: "morning-afternoon-evening", slots: [{ time: "06:00", duration: 2.5 }, { time: "12:00", duration: 2.5 }, { time: "18:00", duration: 3 }] },
            { id: "morning-afternoon-night", slots: [{ time: "06:00", duration: 3 }, { time: "12:00", duration: 3 }, { time: "21:00", duration: 2 }] },
            { id: "morning-evening-night", slots: [{ time: "06:00", duration: 3 }, { time: "18:00", duration: 3 }, { time: "21:00", duration: 2 }] },
            { id: "all-day", slots: [{ time: "06:00", duration: 2 }, { time: "10:00", duration: 2 }, { time: "14:00", duration: 2 }, { time: "18:00", duration: 2 }, { time: "21:00", duration: 2 }] },
            { id: "intensive", slots: [{ time: "05:00", duration: 3 }, { time: "10:00", duration: 3 }, { time: "15:00", duration: 3 }, { time: "19:00", duration: 3 }] },
          ];
          
          const selectedTimeSlotId = planAny.studyTimeSlots || "morning-evening";
          const selectedTimeSlot = timeSlotCombinations.find(c => c.id === selectedTimeSlotId) || timeSlotCombinations[2];
          
          // Get time slot assignments for this subject and date
          const subjectTimeSlots = subjectTimeSlotMapping[subjectId] || [];
          const dateTimeSlots = subjectTimeSlots.filter(ts => ts.date === dateStr);
          
          // If we have time slot mappings, use them; otherwise create tasks for each time slot
          if (dateTimeSlots.length > 0) {
            dateTimeSlots.forEach((timeSlotAssignment) => {
              const priority = (subjectPrioritiesMap && typeof subjectPrioritiesMap === 'object' && subjectPrioritiesMap[subjectId])
                ? subjectPrioritiesMap[subjectId]
                : "Medium";
              
              const slotInfo = selectedTimeSlot.slots.find(s => s.time === timeSlotAssignment.timeSlot);
              const duration = slotInfo?.duration || 3;
              
              const taskId = `study-${dateStr}-${subjectId}-${timeSlotAssignment.timeSlot}`;
              const isCompleted = completedTasks.has(taskId);
              const taskStatus = isCompleted 
                ? "completed" 
                : (currentDate < today ? "pending" : currentDate.getTime() === today.getTime() ? "in-progress" : "pending");

              tasks.push({
                date: dateStr,
                subject: subjectInfo.name,
                topic: timeSlotAssignment.topic || `Study ${subjectInfo.name}`,
                duration: `${duration} hrs`,
                priority: priority,
                status: taskStatus,
                subjectId: subjectId,
                type: "study",
                time: timeSlotAssignment.timeSlot,
              });
            });
          } else {
            // Fallback: create tasks for each time slot
            selectedTimeSlot.slots.forEach((slot) => {
              const priority = (subjectPrioritiesMap && typeof subjectPrioritiesMap === 'object' && subjectPrioritiesMap[subjectId])
                ? subjectPrioritiesMap[subjectId]
                : "Medium";
              
              const taskId = `study-${dateStr}-${subjectId}-${slot.time}`;
              const isCompleted = completedTasks.has(taskId);
              const taskStatus = isCompleted 
                ? "completed" 
                : (currentDate < today ? "pending" : currentDate.getTime() === today.getTime() ? "in-progress" : "pending");

              tasks.push({
                date: dateStr,
                subject: subjectInfo.name,
                topic: `Study ${subjectInfo.name}`,
                duration: `${slot.duration} hrs`,
                priority: priority,
                status: taskStatus,
                subjectId: subjectId,
                type: "study",
                time: slot.time,
              });
            });
          }
        }
      }

      // Add MCQ Generation tasks
      const planAny = planData as any;
      if (planAny.mcqFrequency && planAny.mcqTime && !isOffDay) {
        const dateStr = currentDate.toISOString().split('T')[0];
        const dayName = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][dayOfWeek];
        const mcqDays = planAny.mcqDays || [];
        const shouldAddMCQ = 
          (planAny.mcqFrequency === "Daily") ||
          (planAny.mcqFrequency === "Alternate Days" && dayIndex % 2 === 0) ||
          (planAny.mcqFrequency === "Weekly" && dayOfWeek === 0) ||
          (planAny.mcqFrequency === "Bi-weekly" && dayIndex % 14 === 0) ||
          (mcqDays.length > 0 && mcqDays.includes(dayName));

        if (shouldAddMCQ) {
          const taskId = `mcq-${dateStr}`;
          const isCompleted = completedTasks.has(taskId);
          const mcqTime = planAny.mcqTime || "14:00";
          const [mcqHour, mcqMin] = mcqTime.split(':').map(Number);
          const taskDateTime = new Date(currentDate);
          taskDateTime.setHours(mcqHour, mcqMin, 0, 0);
          
          const taskStatus = isCompleted 
            ? "completed" 
            : (taskDateTime < new Date() ? "pending" : "pending");

          tasks.push({
            date: dateStr,
            subject: "MCQ Generation",
            topic: `Generate ${planAny.mcqCount || 10} MCQs`,
            duration: "1 hr",
            priority: "High",
            status: taskStatus,
            type: "mcq",
            time: mcqTime,
          });
        }
      }

      // Add Answer Writing tasks
      if (planAny.answerWritingFrequency && planAny.answerWritingTime && !isOffDay) {
        const dateStr = currentDate.toISOString().split('T')[0];
        const dayName = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][dayOfWeek];
        const answerWritingDays = planAny.answerWritingDays || [];
        const shouldAddAnswerWriting = 
          (planAny.answerWritingFrequency === "Daily") ||
          (planAny.answerWritingFrequency === "Alternate Days" && dayIndex % 2 === 0) ||
          (planAny.answerWritingFrequency === "Weekly" && dayOfWeek === 0) ||
          (planAny.answerWritingFrequency === "Bi-weekly" && dayIndex % 14 === 0) ||
          (answerWritingDays.length > 0 && answerWritingDays.includes(dayName));

        if (shouldAddAnswerWriting) {
          const taskId = `answer-${dateStr}`;
          const isCompleted = completedTasks.has(taskId);
          const answerTime = planAny.answerWritingTime || "16:00";
          const [answerHour, answerMin] = answerTime.split(':').map(Number);
          const taskDateTime = new Date(currentDate);
          taskDateTime.setHours(answerHour, answerMin, 0, 0);
          
          const taskStatus = isCompleted 
            ? "completed" 
            : (taskDateTime < new Date() ? "pending" : "pending");

          tasks.push({
            date: dateStr,
            subject: "Answer Writing",
            topic: `Write ${planAny.answerWritingCount || 2} answers`,
            duration: "2 hrs",
            priority: "High",
            status: taskStatus,
            type: "answer-writing",
            time: answerTime,
          });
        }
      }

      currentDate.setDate(currentDate.getDate() + 1);
      dayIndex++;
    }

    return tasks;
  }, [planData, selectedSubject, subjectsMap, subjectDateMapping, subjectTimeSlotMapping, completedTasks]);

  // Schedule notifications when tasks are generated
  useEffect(() => {
    if (notificationsEnabled && calendarTasks.length > 0) {
      const tasksForNotifications = calendarTasks.map(task => ({
        date: task.date,
        time: task.time || "09:00",
        subject: task.subject,
        topic: task.topic,
        type: task.type,
      }));
      notificationService.scheduleStudyReminders(tasksForNotifications);
    }
    
    return () => {
      if (!notificationsEnabled) {
        notificationService.cancelAllNotifications();
      }
    };
  }, [calendarTasks, notificationsEnabled]);

  // Group tasks by date
  const tasksByDate = useMemo(() => {
    const grouped: Record<string, CalendarTask[]> = {};
    calendarTasks.forEach(task => {
      if (!grouped[task.date]) {
        grouped[task.date] = [];
      }
      grouped[task.date].push(task);
    });
    return grouped;
  }, [calendarTasks]);

  // Calculate progress for subjects
  const subjectProgress = useMemo(() => {
    if (!planData || !planData.selectedSubjects) return [];

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return planData.selectedSubjects.map((subjectId) => {
      const subjectTasks = calendarTasks.filter(t => t.subjectId === subjectId);
      const completedTasks = subjectTasks.filter(t => t.status === "completed").length;
      const totalTasks = subjectTasks.length;
      const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

      // Get subject name from fetched subjects or use ID as fallback
      const fetchedSubject = subjectsMap[subjectId];
      const subjectName = fetchedSubject ? fetchedSubject.name : subjectId;

      return {
        id: subjectId,
        name: subjectName,
        progress,
        color: "bg-purple-500",
      };
    });
  }, [calendarTasks, planData, subjectsMap]);

  // Toggle task completion
  const toggleTaskCompletion = (taskId: string) => {
    setCompletedTasks(prev => {
      const newSet = new Set(prev);
      if (newSet.has(taskId)) {
        newSet.delete(taskId);
      } else {
        newSet.add(taskId);
      }
      return newSet;
    });
  };

  // Calculate overall progress
  const overallProgress = useMemo(() => {
    if (calendarTasks.length === 0) return 0;
    const completed = calendarTasks.filter(t => t.status === "completed").length;
    return Math.round((completed / calendarTasks.length) * 100);
  }, [calendarTasks]);

  // Get calendar days for current month
  const getCalendarDays = () => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days: Array<{ date: number; fullDate: string; tasks: CalendarTask[] }> = [];
    
    // Add empty cells for days before the first day of month
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push({ date: 0, fullDate: "", tasks: [] });
    }

    // Add days of the month
    for (let date = 1; date <= daysInMonth; date++) {
      const fullDate = new Date(year, month, date).toISOString().split('T')[0];
      const tasks = tasksByDate[fullDate] || [];
      days.push({ date, fullDate, tasks });
    }

    // Fill remaining cells to complete the grid (7 columns)
    const remainingCells = 42 - days.length; // 6 rows * 7 days
    for (let i = 0; i < remainingCells; i++) {
      days.push({ date: 0, fullDate: "", tasks: [] });
    }

    return days;
  };

  const calendarDays = getCalendarDays();
  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const handlePrevMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));
  };

  if (loading) {
    return (
      <div className="min-h-full w-full bg-[#0B0B23] text-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pink-500"></div>
      </div>
    );
  }

  if (!planData) {
    return (
      <div className="min-h-full w-full bg-[#0B0B23] text-white flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-400 mb-4">No study plan found</p>
          <button
            onClick={() => navigate('/study-roadmap')}
            className="bg-gradient-to-r from-pink-500 to-purple-500 px-4 py-2 rounded-lg"
          >
            Go to Study Roadmap
          </button>
        </div>
      </div>
    );
  }

  const subjectsColorMap: Record<string, { name: string; color: string }> = {
    "gs1": { name: "GS1: History", color: "bg-blue-500" },
    "gs2": { name: "GS2: Polity", color: "bg-pink-500" },
    "gs3": { name: "GS3: Economics", color: "bg-orange-500" },
    "gs4": { name: "GS4", color: "bg-purple-500" },
  };

  return (
    <div className="min-h-full w-full bg-[#0B0B23] text-white">
      <div className="w-[95%] mx-auto py-6">
        {/* Header */}

        {/* Main Title Section */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Your Personalized UPSC Roadmap</h1>
          <p className="text-gray-400 mb-4">Your manual study plan with scheduled tasks</p>
          <button
            onClick={() => navigate('/study-roadmap')}
            className="bg-gradient-to-r from-pink-500 to-purple-500 px-6 py-2 rounded-lg font-medium hover:opacity-90 transition-opacity"
          >
            Edit Plan
          </button>
        </div>

        {/* Two Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Left Column - Study Calendar & Notes */}
          <div className="lg:col-span-3 space-y-6">
            {/* Study Calendar */}
            <div className="bg-[#111132] rounded-xl p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold">Study Calendar</h2>
                <div className="flex items-center gap-2">
                  <button
                    onClick={async () => {
                      const enabled = await notificationService.requestPermission();
                      setNotificationsEnabled(enabled);
                      if (enabled) {
                        const tasksForNotifications = calendarTasks.map(task => ({
                          date: task.date,
                          time: task.time || "09:00",
                          subject: task.subject,
                          topic: task.topic,
                          type: task.type,
                        }));
                        notificationService.scheduleStudyReminders(tasksForNotifications);
                      }
                    }}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${
                      notificationsEnabled
                        ? "bg-green-500/20 text-green-400"
                        : "bg-[#1C1C3C] text-gray-400 hover:bg-[#2C2C4C]"
                    }`}
                    title={notificationsEnabled ? "Notifications enabled" : "Enable study reminders"}
                  >
                    <Bell className="w-4 h-4" />
                    {notificationsEnabled ? "Notifications On" : "Enable Notifications"}
                  </button>
                  <button
                    onClick={() => setViewMode("month")}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                      viewMode === "month"
                        ? "bg-purple-500/20 text-purple-400"
                        : "bg-[#1C1C3C] text-gray-400 hover:bg-[#2C2C4C]"
                    }`}
                  >
                    Month
                  </button>
                  <button
                    onClick={() => setViewMode("week")}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                      viewMode === "week"
                        ? "bg-purple-500/20 text-purple-400"
                        : "bg-[#1C1C3C] text-gray-400 hover:bg-[#2C2C4C]"
                    }`}
                  >
                    Week
                  </button>
                </div>
              </div>

              {viewMode === "month" && (
                <>
                  {/* Month Navigation */}
                  <div className="flex items-center justify-between mb-4">
                    <button
                      onClick={handlePrevMonth}
                      className="p-2 hover:bg-[#1C1C3C] rounded-lg transition-colors"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <h3 className="text-xl font-semibold">
                      {currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                    </h3>
                    <button
                      onClick={handleNextMonth}
                      className="p-2 hover:bg-[#1C1C3C] rounded-lg transition-colors"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Calendar Grid */}
                  <div className="grid grid-cols-7 gap-2">
                    {/* Week day headers */}
                    {weekDays.map((day) => (
                      <div key={day} className="text-center text-sm font-medium text-gray-400 py-2">
                        {day}
                      </div>
                    ))}

                    {/* Calendar days */}
                    {calendarDays.map((day, index) => {
                      if (day.date === 0) {
                        return <div key={`empty-${index}`} className="aspect-square" />;
                      }

                      const todayString = new Date().toISOString().split('T')[0];
                      const isToday = day.fullDate === todayString;
                      const isStartDay = normalizedStartDate && day.fullDate === normalizedStartDate;
                      const isTargetDay = normalizedTargetDate && day.fullDate === normalizedTargetDate;
                      const tasks = day.tasks || [];

                      return (
                        <div
                          key={day.fullDate}
                          className={`min-h-[100px] p-1.5 rounded-lg border transition-all ${
                            isStartDay
                              ? "border-green-500 bg-green-500/10 ring-2 ring-green-500/30"
                              : isTargetDay
                              ? "border-red-500 bg-red-500/15 ring-4 ring-red-500/40 shadow-[0_0_12px_rgba(248,113,113,0.35)]"
                              : isToday
                              ? "border-pink-500 bg-pink-500/10"
                              : "border-gray-700 bg-[#1C1C3C]"
                          }`}
                        >
                          <div className="text-xs font-medium mb-1 flex items-center justify-between">
                            <span>{day.date}</span>
                            {isStartDay && (
                              <span className="text-[8px] text-green-400 font-bold">START</span>
                            )}
                            {isTargetDay && (
                              <span className="text-[8px] text-red-400 font-bold">TARGET</span>
                            )}
                          </div>
                          <div className="space-y-0.5 max-h-[80px] overflow-y-auto">
                            {tasks.length === 0 ? (
                              <div className="text-[9px] text-gray-500">No tasks</div>
                            ) : (
                              <>
                                {tasks.slice(0, 4).map((task, taskIndex) => {
                                  let color = "bg-gray-500";
                                  let label = task.subject;
                                  const taskId = task.type === "mcq" 
                                    ? `mcq-${task.date}` 
                                    : task.type === "answer-writing" 
                                    ? `answer-${task.date}` 
                                    : `study-${task.date}-${task.subjectId}`;
                                  
                                  if (task.type === "mcq") {
                                    color = "bg-blue-500";
                                    label = "MCQ";
                                  } else if (task.type === "answer-writing") {
                                    color = "bg-green-500";
                                    label = "Answer";
                                  } else {
                                    const fetchedSubject = subjectsMap[task.subjectId || ""];
                                    if (fetchedSubject) {
                                      label = fetchedSubject.code || fetchedSubject.name;
                                      color = "bg-purple-500";
                                    } else {
                                      const subjectInfo = subjectsColorMap[task.subjectId || ""] || {
                                        name: task.subject,
                                        color: "bg-gray-500",
                                      };
                                      color = subjectInfo.color;
                                      label = subjectInfo.name.split(':')[0];
                                    }
                                  }
                                  
                                  const isCompleted = completedTasks.has(taskId);
                                  
                                  return (
                                    <div
                                      key={taskIndex}
                                      className={`${color} ${isCompleted ? 'opacity-60 line-through' : ''} text-white text-[9px] px-1 py-0.5 rounded flex items-center gap-0.5 cursor-pointer hover:opacity-80 group relative`}
                                      title={`${task.topic}${task.time ? ` at ${task.time}` : ''}${isCompleted ? ' (Completed)' : ''} - Click to toggle`}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        toggleTaskCompletion(taskId);
                                      }}
                                    >
                                      {isCompleted ? <CheckCircle2 className="w-2.5 h-2.5" /> : <Circle className="w-2.5 h-2.5" />}
                                      <span className="truncate flex-1">{label}</span>
                                      {/* Tooltip on hover */}
                                      <div className="absolute bottom-full left-0 mb-1 hidden group-hover:block z-50 bg-gray-800 text-white text-[10px] px-2 py-1 rounded shadow-lg whitespace-nowrap">
                                        {task.topic}
                                        {task.time && ` @ ${task.time}`}
                                      </div>
                                    </div>
                                  );
                                })}
                                {tasks.length > 4 && (
                                  <div className="text-[9px] text-gray-400 text-center">
                                    +{tasks.length - 4} more
                                  </div>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}

              {viewMode === "week" && (
                <div className="text-center py-12 text-gray-400">
                  Week view coming soon
                </div>
              )}
            </div>

            {/* Notes & Resources */}
            <div className="bg-[#111132] rounded-xl p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold">Notes & Resources</h2>
                <button className="bg-gradient-to-r from-pink-500 to-purple-500 px-4 py-2 rounded-lg text-sm font-medium hover:opacity-90 transition-opacity flex items-center gap-2">
                  <Plus className="w-4 h-4" />
                  Add New
                </button>
              </div>

              <div className="space-y-4">
                {/* Sample Resource */}
                <div className="bg-[#1C1C3C] rounded-lg p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <h3 className="font-semibold mb-2">Indian Polity Notes</h3>
                      <div className="flex flex-wrap gap-2">
                        <span className="text-xs bg-gray-700 px-2 py-1 rounded">Notes</span>
                        <span className="text-xs bg-gray-700 px-2 py-1 rounded">GS2</span>
                        <span className="text-xs bg-gray-700 px-2 py-1 rounded">Polity</span>
                      </div>
                    </div>
                    <span className="text-xs text-gray-400">Today</span>
                  </div>
                </div>

                <div className="bg-[#1C1C3C] rounded-lg p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <h3 className="font-semibold mb-2">Economic Survey 2023</h3>
                      <div className="flex flex-wrap gap-2">
                        <span className="text-xs bg-gray-700 px-2 py-1 rounded">Resource</span>
                        <span className="text-xs bg-gray-700 px-2 py-1 rounded">GS3</span>
                        <span className="text-xs bg-gray-700 px-2 py-1 rounded">Economy</span>
                      </div>
                    </div>
                    <span className="text-xs text-gray-400">Yesterday</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column - Progress Overview */}
          <div className="space-y-6">
            <div className="bg-[#111132] rounded-xl p-6">
              <h2 className="text-2xl font-bold mb-6">Progress Overview</h2>

              {/* Circular Progress */}
              <div className="flex justify-center mb-8">
                <div className="relative w-32 h-32">
                  <svg className="transform -rotate-90 w-32 h-32">
                    <circle
                      cx="64"
                      cy="64"
                      r="56"
                      stroke="#1C1C3C"
                      strokeWidth="12"
                      fill="none"
                    />
                    <circle
                      cx="64"
                      cy="64"
                      r="56"
                      stroke="url(#gradient)"
                      strokeWidth="12"
                      fill="none"
                      strokeDasharray={`${2 * Math.PI * 56}`}
                      strokeDashoffset={`${2 * Math.PI * 56 * (1 - overallProgress / 100)}`}
                      strokeLinecap="round"
                    />
                    <defs>
                      <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#ec4899" />
                        <stop offset="100%" stopColor="#a855f7" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-2xl font-bold">{overallProgress}%</span>
                  </div>
                </div>
              </div>

              {/* Subject Progress Bars */}
              <div className="space-y-4">
                {subjectProgress.map((subject) => (
                  <div key={subject.id}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium">{subject.name}</span>
                      <span className="text-sm text-gray-400">{subject.progress}%</span>
                    </div>
                    <div className="h-2 bg-[#1C1C3C] rounded-full overflow-hidden">
                      <div
                        className={`h-full ${subject.color} rounded-full transition-all`}
                        style={{ width: `${subject.progress}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudyRoadmapCalendar;
