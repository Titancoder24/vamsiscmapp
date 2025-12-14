const mongoose = require('mongoose');

const pdfFileSchema = new mongoose.Schema({
  // Original file information
  originalName: {
    type: String,
    required: true
  },
  
  // File content stored as base64 data URI
  fileContent: {
    type: String, // data:application/pdf;base64,<base64-content>
    required: true
  },
  
  // File metadata
  fileSize: {
    type: Number,
    required: true
  },
  
  mimeType: {
    type: String,
    default: 'application/pdf'
  },
  
  // Upload information
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  // Processing status
  processingStatus: {
    type: String,
    enum: ['Processing', 'Completed', 'Failed'],
    default: 'Completed'
  },
  
  // Error information if processing failed
  errorMessage: {
    type: String,
    default: null
  },
  
  // Reference to the test this file belongs to
  testId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Test',
    required: false // Made optional for MCQ generation from files
  }
}, {
  timestamps: true
});

// Indexes for efficient queries
pdfFileSchema.index({ uploadedBy: 1, createdAt: -1 });
pdfFileSchema.index({ testId: 1 });

const PdfFile = mongoose.model('PdfFile', pdfFileSchema);

module.exports = PdfFile;
