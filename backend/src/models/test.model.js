const mongoose = require("mongoose");

const testSchema = new mongoose.Schema(
  {
    testId: { type: String, unique: true },
    title: { type: String, required: true },
    description: { type: String },

    // Test configuration
    // subject: {
    //   type: String,
    //   required: true,
    //   validate: {
    //     validator: function(v) {
    //       return v && v.trim().length > 0;
    //     },
    //     message: 'Subject is required and cannot be empty'
    //   }
    // },
    topics: [String], // Multiple topics can be covered
    difficulty: {
      type: String,
      enum: ['Easy', 'Medium', 'Hard', 'Mixed'],
      default: 'Medium'
    },

    // Test structure
    questions: [{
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
      order: { type: Number, required: true },
      marks: { type: Number, default: 2 }
    }],
    totalQuestions: { type: Number, required: true },
    totalMarks: { type: Number, required: true },

    // Timing
    duration: { type: Number, required: true }, // in minutes
    timePerQuestion: { type: Number }, // optional time limit per question

    // Test settings
    isNegativeMarking: { type: Boolean, default: true },
    negativeMarkingRatio: { type: Number, default: 0.33 }, // 1/3 marks deducted

    shuffleQuestions: { type: Boolean, default: true },
    shuffleOptions: { type: Boolean, default: true },

    showResultImmediately: { type: Boolean, default: false },
    allowReview: { type: Boolean, default: true },
    allowBacktrack: { type: Boolean, default: true },

    // Access control
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      refPath: 'createdByModel'
    },
    createdByModel: {
      type: String,
      required: true,
      enum: ['User', 'Student']
    },
    // targetBatch: [String], // Which batches can take this test - REMOVED
    // targetCourse: [String], // Which courses this test is for - REMOVED

    // Scheduling
    startDate: { type: Date },
    endDate: { type: Date },
    maxAttempts: { type: Number, default: 1 },

    // File upload info
    sourceType: { 
      type: String, 
      enum: ['Text', 'PDF', 'Image'], 
      default: 'Text' 
    },
    uploadedFileInfo: {
      name: String,
      url: String
    },

    // Status and visibility
    status: {
      type: String,
      enum: ['Draft', 'Published', 'Active', 'Completed', 'Archived'],
      default: 'Draft'
    },
    isPublic: { type: Boolean, default: false },

    // Analytics
    totalAttempts: { type: Number, default: 0 },
    averageScore: { type: Number, default: 0 },
    averageTime: { type: Number, default: 0 }, // in minutes

    // Instructions
    instructions: { type: String },

    // Tags for categorization
    tags: [String],

    // Test type
    testType: {
      type: String,
      enum: ['Practice', 'Mock', 'Assessment', 'Quiz', 'Full Length'],
      default: 'Practice'
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: true },
  }
);

// Indexes
// testSchema.index({ subject: 1, status: 1 });
testSchema.index({status: 1 });
testSchema.index({ createdBy: 1 });
testSchema.index({ startDate: 1, endDate: 1 });
testSchema.index({ tags: 1 });

// Virtual for active status
testSchema.virtual('isActive').get(function () {
  const now = new Date();
  return (this.status === 'Active' || this.status === 'Published') &&
    (!this.startDate || this.startDate <= now) &&
    (!this.endDate || this.endDate >= now);
});

// Pre-save middleware to generate testId
testSchema.pre('save', function (next) {
  if (!this.testId) {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.random().toString(36).substring(2, 5).toUpperCase();
    this.testId = `T${timestamp}${random}`;
  }
  next();
});

// Method to calculate total marks
testSchema.methods.calculateTotalMarks = function () {
  this.totalMarks = this.questions.reduce((total, q) => total + (q.marks || 2), 0);
  return this.totalMarks;
};

// Method to add question to test
testSchema.methods.addQuestion = function (questionId, marks = 2) {
  const order = this.questions.length + 1;
  this.questions.push({
    question: questionId,
    order: order,
    marks: marks
  });
  this.totalQuestions = this.questions.length;
  this.calculateTotalMarks();
  return this.save();
};

// Method to remove question from test
testSchema.methods.removeQuestion = function (questionId) {
  this.questions = this.questions.filter(q => !q.question.equals(questionId));
  // Reorder questions
  this.questions.forEach((q, index) => {
    q.order = index + 1;
  });
  this.totalQuestions = this.questions.length;
  this.calculateTotalMarks();
  return this.save();
};

// Method to check if student can take test
testSchema.methods.canStudentTakeTest = function (student) {
  const now = new Date();

  // Check if test is active
  if (!this.isActive) return { canTake: false, reason: 'Test is not active' };

  // Check date range
  if (this.startDate && this.startDate > now) {
    return { canTake: false, reason: 'Test has not started yet' };
  }
  if (this.endDate && this.endDate < now) {
    return { canTake: false, reason: 'Test has ended' };
  }

  // Batch and course eligibility checks removed - all students can take any test

  return { canTake: true };
};

module.exports = mongoose.model("Test", testSchema);
