const mongoose = require("mongoose");

const testAttemptSchema = new mongoose.Schema(
  {
    attemptId: { type: String, unique: true },
    
    // Test and student references
    test: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'Test',
      required: true 
    },
    student: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'Student',
      required: true 
    },
    
    // Attempt details
    attemptNumber: { type: Number, default: 1 },
    startTime: { type: Date, required: true },
    endTime: { type: Date },
    submittedAt: { type: Date },
    
    // Status
    status: { 
      type: String, 
      enum: ['In Progress', 'Completed', 'Submitted', 'Timeout', 'Abandoned'], 
      default: 'In Progress' 
    },
    
    // Answers
    answers: [{
      question: {
        type: mongoose.Schema.Types.ObjectId,
        refPath: 'questions.model',
        required: true
      },
      model: {                       // 👈 store which model to use
        type: String,
        required: true,
        enum: ['Question', 'QuestionFile']
      },
      selectedOption: { type: String }, // For MCQs
      textAnswer: { type: String }, // For descriptive
      isCorrect: { type: Boolean },
      marksObtained: { type: Number, default: 0 },
      timeSpent: { type: Number, default: 0 }, // seconds spent on this question
      isReviewed: { type: Boolean, default: false },
      isSkipped: { type: Boolean, default: false },
      answeredAt: { type: Date }
    }],
    
    // Scoring
    totalMarksObtained: { type: Number, default: 0 },
    totalMarksPossible: { type: Number, required: true },
    percentage: { type: Number, default: 0 },
    
    // Detailed scoring
    correctAnswers: { type: Number, default: 0 },
    incorrectAnswers: { type: Number, default: 0 },
    skippedQuestions: { type: Number, default: 0 },
    reviewedQuestions: { type: Number, default: 0 },
    
    // Timing analysis
    totalTimeSpent: { type: Number, default: 0 }, // in seconds
    averageTimePerQuestion: { type: Number, default: 0 },
    
    // Subject-wise performance
    // subjectWiseScore: [{
    //   subject: { 
    //     type: String, 
    //     required: true,
    //     // Remove any enum constraints if they exist
    //     validate: {
    //       validator: function(v) {
    //         return v && v.trim().length > 0;
    //       },
    //       message: 'Subject is required and cannot be empty'
    //     }
    //   },
    //   totalQuestions: { type: Number, default: 0 },
    //   correctAnswers: { type: Number, default: 0 },
    //   marksObtained: { type: Number, default: 0 },
    //   marksPossible: { type: Number, default: 0 },
    //   percentage: { type: Number, default: 0 }
    // }],
    
    // Difficulty-wise performance
    difficultyWiseScore: [{
      difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], required: true },
      totalQuestions: { type: Number, default: 0 },
      correctAnswers: { type: Number, default: 0 },
      percentage: { type: Number, default: 0 }
    }],
    
    // Rank and percentile (calculated after all submissions)
    rank: { type: Number },
    percentile: { type: Number },
    
    // Browser and device info
    deviceInfo: {
      browser: { type: String },
      os: { type: String },
      device: { type: String },
      ip: { type: String }
    },
    
    // Flags for monitoring
    switchedTabs: { type: Number, default: 0 },
    warningCount: { type: Number, default: 0 },
    suspiciousActivity: [String], // Array of suspicious activities
    
    // Auto-save data
    lastAutoSave: { type: Date },
    
    // Feedback
    feedback: { type: String },
    rating: { type: Number, min: 1, max: 5 },
  },
  {
    timestamps: { createdAt: true, updatedAt: true },
  }
);

// Compound indexes for performance optimization
testAttemptSchema.index({ test: 1, student: 1 });
testAttemptSchema.index({ student: 1, status: 1 });
testAttemptSchema.index({ test: 1, status: 1 });
testAttemptSchema.index({ submittedAt: -1 });
// Additional indexes for scalability
testAttemptSchema.index({ student: 1, createdAt: -1 });
testAttemptSchema.index({ test: 1, totalMarksObtained: -1 });
testAttemptSchema.index({ status: 1, startTime: 1 });
// Note: attemptId already has unique index from schema definition

// Pre-save middleware to generate attemptId
testAttemptSchema.pre('save', function(next) {
  if (!this.attemptId) {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.random().toString(36).substring(2, 5).toUpperCase();
    this.attemptId = `A${timestamp}${random}`;
  }
  next();
});

// Method to calculate score
testAttemptSchema.methods.calculateScore = function() {
  let totalMarks = 0;
  let correct = 0;
  let incorrect = 0;
  let skipped = 0;
  let reviewed = 0;
  
  this.answers.forEach(answer => {
    // Count questions marked for review
    if (answer.isReviewed) {
      reviewed++;
    }
    
    // Determine if question is skipped based on criteria:
    // 1. Explicitly marked as skipped
    // 2. No answer submitted (selectedOption is null/undefined)
    // Note: Questions marked for review are NOT considered skipped if they have an answer
    const isSkipped = answer.isSkipped || 
                      !answer.selectedOption || 
                      answer.selectedOption === null || 
                      answer.selectedOption === undefined;
    
    if (isSkipped) {
      skipped++;
    } else if (answer.isCorrect) {
      correct++;
      totalMarks += answer.marksObtained;
    } else {
      incorrect++;
      totalMarks += answer.marksObtained; // Can be negative for wrong answers
    }
  });
  
  this.totalMarksObtained = Math.max(0, totalMarks); // Ensure non-negative
  this.correctAnswers = correct;
  this.incorrectAnswers = incorrect;
  this.skippedQuestions = skipped;
  this.reviewedQuestions = reviewed;
  this.percentage = (this.totalMarksObtained / this.totalMarksPossible) * 100;
  
  return this.save();
};

// Method to calculate subject-wise performance
// testAttemptSchema.methods.calculateSubjectWiseScore = function() {
//   const subjectStats = {};
  
//   this.answers.forEach(answer => {
//     // This would need to be populated with question data
//     // For now, we'll assume it's populated
//     if (answer.question && answer.question.subject) {
//       const subject = answer.question.subject;
      
//       if (!subjectStats[subject]) {
//         subjectStats[subject] = {
//           subject: subject,
//           totalQuestions: 0,
//           correctAnswers: 0,
//           marksObtained: 0,
//           marksPossible: 0
//         };
//       }
      
//       subjectStats[subject].totalQuestions++;
//       subjectStats[subject].marksPossible += answer.question.marks || 2;
      
//       if (answer.isCorrect) {
//         subjectStats[subject].correctAnswers++;
//         subjectStats[subject].marksObtained += answer.marksObtained;
//       }
//     }
//   });
  
//   // Convert to array and calculate percentages
//   this.subjectWiseScore = Object.values(subjectStats).map(stat => ({
//     ...stat,
//     percentage: (stat.marksObtained / stat.marksPossible) * 100
//   }));
  
//   return this.save();
// };

// Method to submit attempt
testAttemptSchema.methods.submit = function() {
  this.status = 'Submitted';
  this.submittedAt = new Date();
  this.endTime = new Date();
  
  // Calculate total time spent
  this.totalTimeSpent = Math.floor((this.endTime - this.startTime) / 1000);
  this.averageTimePerQuestion = this.totalTimeSpent / this.answers.length;
  
  return this.calculateScore();
};

// Method to check if attempt is expired
testAttemptSchema.methods.isExpired = function(testDuration) {
  if (this.status !== 'In Progress') return false;
  
  const now = new Date();
  const maxEndTime = new Date(this.startTime.getTime() + (testDuration * 60 * 1000));
  
  return now > maxEndTime;
};

// Method to auto-submit expired attempts
testAttemptSchema.methods.autoSubmitIfExpired = function(testDuration) {
  if (this.isExpired(testDuration)) {
    this.status = 'Timeout';
    this.endTime = new Date();
    this.submittedAt = new Date();
    return this.calculateScore();
  }
  return Promise.resolve(this);
};

module.exports = mongoose.model("TestAttempt", testAttemptSchema);
