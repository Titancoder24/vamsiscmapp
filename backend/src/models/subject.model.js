const mongoose = require("mongoose");

const subjectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Subject name is required"],
      unique: true,
      trim: true,
      minlength: [2, "Subject name must be at least 2 characters"],
      maxlength: [100, "Subject name cannot exceed 100 characters"]
    },
    code: {
      type: String,
      required: [true, "Subject code is required"],
      unique: true,
      trim: true,
      uppercase: true,
      minlength: [2, "Subject code must be at least 2 characters"],
      maxlength: [10, "Subject code cannot exceed 10 characters"],
      match: [/^[A-Z0-9]+$/, "Subject code must contain only uppercase letters and numbers"]
    },
    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active"
    },
    // Metadata
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: true }
  }
);

// Indexes for better performance
subjectSchema.index({ name: 1 });
subjectSchema.index({ code: 1 });
subjectSchema.index({ status: 1 });
subjectSchema.index({ createdBy: 1 });

// Virtual for getting formatted name
subjectSchema.virtual('displayName').get(function () {
  return `${this.name} (${this.code})`;
});

// Method to check if subject can be deleted
subjectSchema.methods.canBeDeleted = function () {
  return this.questionCount === 0 && this.testCount === 0;
};

// Method to get usage statistics
subjectSchema.methods.getUsageStats = function () {
  return {
    questionCount: this.questionCount,
    testCount: this.testCount,
    totalUsage: this.questionCount + this.testCount
  };
};

// Pre-save middleware to ensure code is uppercase
subjectSchema.pre('save', function (next) {
  if (this.code) {
    this.code = this.code.toUpperCase();
  }
  next();
});

// Static method to find active subjects
subjectSchema.statics.findActive = function () {
  return this.find({ status: "active" }).sort({ name: 1 });
};

// Static method to find by name or code
subjectSchema.statics.findByNameOrCode = function (query) {
  return this.find({
    $or: [
      { name: { $regex: query, $options: 'i' } },
      { code: { $regex: query, $options: 'i' } }
    ]
  });
};

module.exports = mongoose.model("Subject", subjectSchema);
