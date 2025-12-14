const mongoose = require("mongoose");

const tokenUsageSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      refPath: "userModel",
      index: true,
    },
    userModel: {
      type: String,
      required: true,
      enum: ["User", "Student"],
    },
    operationType: {
      type: String,
      required: true,
      enum: [
        "MCQ_GENERATION",
        "ANSWER_WRITING",
        "GIST_SUMMARY",
        "GIST_MCQ",
        "STUDY_ROADMAP",
      ],
      index: true,
    },
    // Reference to the specific resource (question, evaluation, etc.)
    resourceId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      refPath: "resourceModel",
    },
    resourceModel: {
      type: String,
      required: true,
      enum: ["Question", "AnswerEvaluation", "RSSFeedItem", "StudyPlan"],
    },
    // Token usage details
    promptTokens: {
      type: Number,
      required: true,
      default: 0,
    },
    completionTokens: {
      type: Number,
      required: true,
      default: 0,
    },
    totalTokens: {
      type: Number,
      required: true,
      default: 0,
    },
    // AI model used
    model: {
      type: String,
      required: true,
    },
    // Additional metadata
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for efficient queries
tokenUsageSchema.index({ userId: 1, operationType: 1 });
tokenUsageSchema.index({ userId: 1, createdAt: -1 });
tokenUsageSchema.index({ operationType: 1, createdAt: -1 });
tokenUsageSchema.index({ resourceId: 1, resourceModel: 1 });

module.exports = mongoose.model("TokenUsage", tokenUsageSchema);

