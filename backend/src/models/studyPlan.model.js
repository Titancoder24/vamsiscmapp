const mongoose = require("mongoose");

const studyPlanSchema = new mongoose.Schema(
  {
    planId: { type: String, unique: true },
    
    // User reference
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
    },
    
    // Step 1: Basic Information
    planName: {
      type: String,
      required: true,
      trim: true,
    },
    startDate: {
      type: Date,
      required: true,
    },
    targetExamDate: {
      type: Date,
      required: true,
    },
    examType: {
      type: String,
      enum: ["Prelims Only", "Prelims + Mains", "Mains Only (Cleared Prelims)"],
      default: "Prelims + Mains",
    },
    currentStage: {
      type: String,
      enum: [
        "Beginner (Just Starting)",
        "Intermediate (Some Preparation Done)",
        "Advanced (Extensive Preparation)",
      ],
      default: "Beginner (Just Starting)",
    },
    
    // Step 2: Study Schedule
    dailyStudyHours: {
      type: Number,
      required: true,
      min: 1,
      max: 24,
      default: 8,
    },
    morningStudyHours: {
      type: Number,
      default: 0,
      min: 0,
    },
    eveningStudyHours: {
      type: Number,
      default: 0,
      min: 0,
    },
    studyHoursStartTime: {
      type: String,
      default: "09:00",
    },
    studyTimeSlots: {
      type: String,
      default: "morning-evening",
    },
    studyTimeSlotsData: {
      type: String,
      default: "",
    },
    studyPattern: {
      type: String,
      enum: [
        "Consistent Daily (Same hours every day)",
        "Flexible (Variable hours)",
        "Weekend Focused (More hours on weekends)",
      ],
      default: "Consistent Daily (Same hours every day)",
    },
    weeklyOffDays: {
      type: String,
      enum: [
        "No off days (7 days/week)",
        "1 day off (6 days/week)",
        "2 days off (5 days/week)",
      ],
      default: "No off days (7 days/week)",
    },
    // MCQ Generation Schedule
    mcqFrequency: {
      type: String,
      enum: ["Daily", "Alternate Days", "Weekly", "Bi-weekly"],
      default: "Daily",
    },
    mcqCount: {
      type: Number,
      default: 10,
      min: 1,
    },
    mcqTime: {
      type: String,
      default: "14:00",
    },
    mcqDays: [{
      type: String,
      enum: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    }],
    // Answer Writing Schedule
    answerWritingFrequency: {
      type: String,
      enum: ["Daily", "Alternate Days", "Weekly", "Bi-weekly"],
      default: "Weekly",
    },
    answerWritingCount: {
      type: Number,
      default: 2,
      min: 1,
    },
    answerWritingTime: {
      type: String,
      default: "16:00",
    },
    answerWritingDays: [{
      type: String,
      enum: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    }],
    
    // Step 3: Subjects & Topics
    selectedSubjects: [{
      type: String,
      // Accept both enum values for backward compatibility and ObjectIds for new subjects
      // enum: ["gs4", "essay", "csat", "optional", "current"], // Commented out to allow ObjectIds
    }],
    selectedTopics: {
      type: Number,
      default: 0,
      min: 0,
    },
    subjectPriorities: {
      type: Object,
      default: {},
    },
    subjectTopics: {
      type: Object,
      default: {},
    },
    manualTopics: {
      type: String,
      default: "",
    },
    
    // Step 4: Revision & Tests
    revisionCycles: {
      type: String,
      enum: [
        "2 Cycles",
        "3 Cycles (Recommended)",
        "4 Cycles",
        "5 Cycles",
      ],
      default: "3 Cycles (Recommended)",
    },
    revisionStrategy: {
      type: String,
      enum: [
        "Spaced Repetition",
        "Continuous Revision",
        "Periodic Revision",
      ],
      default: "Spaced Repetition",
    },
    mockTestFrequency: {
      type: String,
      enum: [
        "Weekly (Full-length)",
        "Bi-weekly (Full-length)",
        "Monthly (Full-length)",
        "Weekly (Section-wise)",
      ],
      default: "Weekly (Full-length)",
    },
    
    // Step 5: Goals & Resources
    prelimsTargetScore: {
      type: String,
      default: "",
    },
    mainsTargetScore: {
      type: String,
      default: "",
    },
    studyResources: [{
      type: String,
      enum: [
        "Newspaper (The Hindu/Indian Express)",
        "Monthly Magazines",
        "Previous Year Papers",
        "Online Video Lectures",
        "Test Series",
        "Study Group/Coaching",
      ],
    }],
    mainGoals: {
      type: String,
      default: "",
    },
    additionalNotes: {
      type: String,
      default: "",
    },
    
    // Plan status
    status: {
      type: String,
      enum: ["draft", "active", "completed", "archived"],
      default: "draft",
    },
    
    // Calculated fields (can be computed)
    planDuration: {
      type: Number, // in days
    },
    weeklyStudyHours: {
      type: Number,
    },
    
    // AI-generated fields (for future use)
    aiGeneratedTasks: [{
      date: Date,
      subject: String,
      topic: String,
      duration: Number, // in hours
      priority: {
        type: String,
        enum: ["High", "Medium", "Low"],
      },
      status: {
        type: String,
        enum: ["pending", "in-progress", "completed", "skipped"],
        default: "pending",
      },
      completedAt: Date,
    }],
    
    // Metadata
    isActive: {
      type: Boolean,
      default: true,
    },
    archivedAt: Date,
  },
  {
    timestamps: true,
  }
);

// Generate planId before saving
studyPlanSchema.pre("save", async function (next) {
  if (!this.planId) {
    const count = await mongoose.model("StudyPlan").countDocuments();
    this.planId = `PLAN${(count + 1).toString().padStart(6, "0")}`;
  }
  
  // Calculate plan duration
  if (this.startDate && this.targetExamDate) {
    const diffTime = Math.abs(this.targetExamDate.getTime() - this.startDate.getTime());
    this.planDuration = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }
  
  // Calculate weekly study hours
  if (this.dailyStudyHours && this.weeklyOffDays) {
    const daysPerWeek = this.weeklyOffDays.includes("No off days") ? 7 : 
                        this.weeklyOffDays.includes("1 day off") ? 6 : 5;
    this.weeklyStudyHours = this.dailyStudyHours * daysPerWeek;
  }
  
  next();
});

// Indexes for better query performance
studyPlanSchema.index({ student: 1, status: 1 });
studyPlanSchema.index({ student: 1, isActive: 1 });
studyPlanSchema.index({ planId: 1 });
studyPlanSchema.index({ createdAt: -1 });

const StudyPlan = mongoose.model("StudyPlan", studyPlanSchema);

module.exports = StudyPlan;

