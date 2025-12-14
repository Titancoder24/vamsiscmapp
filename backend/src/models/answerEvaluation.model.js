const mongoose = require("mongoose");

const answerEvaluationSchema = new mongoose.Schema(
  {
    evaluationId: { type: String, unique: true },
    
    // New fields for enhanced evaluation
    language: { 
      type: String, 
      enum: ['English', 'Hindi'], 
      default: 'English',
      required: true 
    },
    questionMarks: { type: Number, required: false },
    difficulty: { 
      type: String, 
      enum: ['hard', 'easy'], 
      default: 'hard',
      required: true 
    },
    
    // Question details (now optional)
    question: { type: String, required: false },
    subject: {
      type: String,
      required: true,
      validate: {
        validator: function(v) {
          return v && v.trim().length > 0;
        },
        message: 'Subject is required and cannot be empty'
      }
    },
    topic: { type: String, required: false, default: 'General' },
    
    // Answer content
    answerText: { type: String }, // For text-based answers
    answerFile: { 
      type: String, // S3 URL for uploaded files
      validate: {
        validator: function(v) {
          // Either answerText or answerFile should be present
          return this.answerText || this.answerFile;
        },
        message: 'Either answer text or answer file must be provided'
      }
    },
    answerType: {
      type: String,
      enum: ['Text', 'File'],
      required: true
    },
    
    // AI Response Structure - Exact Match
    paperSelection: {
      selectedPaper: { type: String },
      selectedMarks: { type: Number },
      evaluationMode: { type: String },
      language: { type: String }
    },
    
    fileAnalysis: {
      totalQuestionsFound: { type: Number },
      questionsIdentified: [{
        questionNumber: { type: Number },
        questionText: { type: String },
        answerText: { type: String },
        pageReference: { type: String },
        isNumbered: { type: Boolean }
      }],
      evaluationMode: { type: String }
    },
    
    scorecard: {
      introduction: {
        score: { type: Number },
        maxScore: { type: Number },
        feedback: { type: String },
        strengths: [{ type: String }],
        weaknesses: [{ 
          deficiency: { type: String },
          example: { type: String }
        }],
        questionSpecificFeedback: { type: String }
      },
      body: {
        score: { type: Number },
        maxScore: { type: Number },
        feedback: { type: String },
        strengths: [{ type: String }],
        weaknesses: [{ 
          deficiency: { type: String },
          example: { type: String }
        }],
        questionSpecificFeedback: { type: String }
      },
      conclusion: {
        score: { type: Number },
        maxScore: { type: Number },
        feedback: { type: String },
        strengths: [{ type: String }],
        weaknesses: [{ 
          deficiency: { type: String },
          example: { type: String }
        }],
        questionSpecificFeedback: { type: String }
      },
      presentation: {
        score: { type: Number },
        maxScore: { type: Number },
        feedback: { type: String }
      },
      total: { type: Number },
      grade: { type: String }
    },
    
    improvementPlan: {
      overallPerformance: {
        grade: { type: String },
        summary: { type: String }
      },
      keyStrengths: [{ type: String }],
      primaryWeaknesses: [{ type: String }],
      immediateActions: [{
        priority: { type: String },
        action: { type: String },
        impact: { type: String },
        resources: { type: String }
      }],
      practiceAreas: [{ type: String }],
      studyRecommendations: [{ type: String }]
    },
    
    aiImprovedAnswer: {
      introduction: { type: String },
      body: { type: String },
      conclusion: { type: String },
      keyImprovements: [{ type: String }],
      wordCount: { type: String },
      structure: { type: String },
      examples: [{ type: String }],
      analysis: { type: String }
    },
    
    evaluationMode: { type: String },
    language: { type: String },
    
    enhancedFeatures: {
      frontendPaperSelection: { type: Boolean },
      paperSpecificEvaluation: { type: Boolean },
      randomizedApiRotation: { type: Boolean },
      enhancedValidation: { type: Boolean },
      paperSpecificFeedback: { type: Boolean },
      pointBasedAnnotations: { type: Boolean },
      exampleTextSupport: { type: Boolean },
      multilingualSupport: { type: Boolean },
      multiQuestionSupport: { type: Boolean },
      nonNumberedQuestionSupport: { type: Boolean }
    },
    
    // Legacy fields for backward compatibility (will be removed)
    overallScore: { type: Number, min: 0 },
    overallScoreMax: { type: Number, default: 10 },
    feedback: {
      strengths: [{ type: String }],
      improvements: [{ type: String }]
    },
    aiSuggestions: [{ type: String }],
    modelAnswer: { type: String },
    
    // File processing (if applicable)
    fileProcessing: {
      originalFileName: { type: String },
      fileSize: { type: Number },
      extractedText: { type: String },
      processingStatus: { 
        type: String, 
        enum: ['Pending', 'Processing', 'Completed', 'Failed'],
        default: 'Pending'
      },
      // Store image previews for PDFs
      imagePreviews: [{ type: String }] // S3 URLs of converted images
    },
    
    // Progress tracking
    progress: {
      jobId: { type: String },
      status: { 
        type: String, 
        enum: ['pending', 'processing', 'completed', 'failed'],
        default: 'pending'
      },
      progress: { type: Number, min: 0, max: 100, default: 0 },
      step: { type: String, default: 'Initializing...' }
    },
    
    // Complete AI response for detailed evaluation
    completeAIResponse: { type: Object },
    
    // Evaluation metadata
    status: { 
      type: String, 
      enum: ['Processing', 'Completed', 'Failed'],
      default: 'Processing'
    },
    processingTime: { type: Number }, // in milliseconds
    
    // User information
    evaluatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      refPath: 'evaluatedByModel'
    },
    evaluatedByModel: {
      type: String,
      required: true,
      enum: ['User', 'Student']
    },
    
    // Timestamps
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Generate unique evaluation ID
answerEvaluationSchema.pre('save', function(next) {
  if (!this.evaluationId) {
    this.evaluationId = 'AE' + Date.now() + Math.random().toString(36).substr(2, 5).toUpperCase();
  }
  next();
});

// Update the updatedAt field
answerEvaluationSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

module.exports = mongoose.model('AnswerEvaluation', answerEvaluationSchema);