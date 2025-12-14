const mongoose = require("mongoose");

const questionSchemaFile = new mongoose.Schema(
  {
    questionId: { type: String, unique: true },
    questionText: { type: String },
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
    duration: { type: Number, default: 60 },
    // MCQ specific fields
    options: [{
       text: { type: String, required: true },
      isCorrect: { type: Boolean, default: false }
    }],

    // Answer and explanation
    // correctAnswer: { type: String }, // For descriptive questions
    explanation: { type: String },

    // Tags and categorization
    // tags: [String],
    // yearAsked: { type: Number }, // UPSC year when asked


    // Source information
    sourceType: {
      type: String,
      enum: ['Text', 'PDF', 'Image', 'Manual'],
      default: 'PDF'
    },
    sourceContent: { type: String }, // Original text/content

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
      default: 'Manual'
    },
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



// Method to generate question ID
questionSchemaFile.pre('save', function (next) {
  if (!this.questionId) {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.random().toString(36).substring(2, 5).toUpperCase();
    this.questionId = `Q${timestamp}${random}`;
  }
  next();
});

// Also generate questionId before validation
questionSchemaFile.pre('validate', function (next) {
  if (!this.questionId) {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.random().toString(36).substring(2, 5).toUpperCase();
    this.questionId = `Q${timestamp}${random}`;
  }
  next();
});


module.exports = mongoose.model("QuestionFile", questionSchemaFile);
