const mongoose = require("mongoose");

const questionSchema = new mongoose.Schema(
  {
    questionId: { type: String, unique: true },
    questionText: { type: String, required: true },
    type: {
      type: String,
      enum: ['MCQ', 'Descriptive', 'True/False'],
      default: 'MCQ',
      required: true
    },

    // subject: {
    //   type: String,
    //   required: true,
    //   // Remove enum constraint to make it dynamic
    //   // enum: ['GS1', 'GS2', 'GS3', 'GS4', 'Essay', 'CSAT'],
    //   validate: {
    //     validator: function(v) {
    //       // Optional: Add custom validation if needed
    //       return v && v.trim().length > 0;
    //     },
    //     message: 'Subject is required and cannot be empty'
    //   }
    // },
    topic: { type: String, required: true },
    subtopic: { type: String },

    // Language
    language: {
      type: String,
      enum: ['English', 'Hindi', 'Bilingual', 'Other'],
      default: 'English'
    },

    // Difficulty and metadata
    difficulty: {
      type: String,
      enum: ['Easy', 'Medium', 'Hard'],
      default: 'Medium'
    },
    marks: { type: Number, default: 2 },
    timeLimit: { type: Number, default: 120 }, // seconds

    // MCQ specific fields
    options: [{
      text: { type: String, required: true },
      isCorrect: { type: Boolean, default: false }
    }],

    // Answer and explanation
    correctAnswer: { type: String }, // For descriptive questions
    explanation: { type: String },

    // Tags and categorization
    tags: [String],
    yearAsked: { type: Number }, // UPSC year when asked
    examType: {
      type: String,
      enum: ['Prelims', 'Mains', 'Mock', 'Practice'],
      default: 'Practice'
    },

    // Current Affairs
    isCurrentAffairs: { type: Boolean, default: false },
    currentAffairsYear: { type: Number },

    // Source information
    sourceType: {
      type: String,
      enum: ['Text', 'PDF', 'Image', 'Manual'],
      default: 'Text'
    },
    sourceContent: { type: String }, // Original text/content
    sourceFile: { type: String }, // File path if uploaded

    // Generation metadata
    generatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      refPath: 'generatedByModel'
    },
    generatedByModel: {
      type: String,
      required: true,
      enum: ['User', 'Student']
    },
    generationMethod: {
      type: String,
      enum: ['AI', 'Manual', 'Import'],
      default: 'AI'
    },

    // Quality and validation
    isValidated: { type: Boolean, default: false },
    validatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    validationNotes: { type: String },

    // Usage statistics
    timesUsed: { type: Number, default: 0 },
    averageScore: { type: Number, default: 0 },

    // Status
    status: {
      type: String,
      enum: ['Draft', 'Active', 'Inactive', 'Archived'],
      default: 'Draft'
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: true },
  }
);

// Indexes for better performance
// questionSchema.index({ subject: 1, topic: 1 });
questionSchema.index({ topic: 1 });
questionSchema.index({ difficulty: 1});
questionSchema.index({ language: 1 }); // Index for language filtering
questionSchema.index({ language: 1}); // Compound index for language + subject
questionSchema.index({ tags: 1 });
questionSchema.index({ generatedBy: 1 });
questionSchema.index({ status: 1, isValidated: 1 });

// Virtual for getting correct option for MCQs
questionSchema.virtual('correctOption').get(function () {
  if (this.type === 'MCQ' && this.options) {
    return this.options.find(option => option.isCorrect);
  }
  return null;
});

// Method to validate MCQ structure
questionSchema.methods.validateMCQ = function () {
  if (this.type !== 'MCQ') return true;

  if (!this.options || this.options.length < 2) {
    return false; // Need at least 2 options
  }

  const correctOptions = this.options.filter(option => option.isCorrect);
  if (correctOptions.length !== 1) {
    return false; // Exactly one correct option required
  }

  return true;
};

// Method to generate question ID
questionSchema.pre('save', function (next) {
  if (!this.questionId) {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.random().toString(36).substring(2, 5).toUpperCase();
    this.questionId = `Q${timestamp}${random}`;
  }
  next();
});

// Also generate questionId before validation
questionSchema.pre('validate', function (next) {
  if (!this.questionId) {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.random().toString(36).substring(2, 5).toUpperCase();
    this.questionId = `Q${timestamp}${random}`;
  }
  next();
});

// Method to increment usage count
questionSchema.methods.incrementUsage = function () {
  this.timesUsed += 1;
  return this.save();
};


module.exports = mongoose.model("Question", questionSchema);
