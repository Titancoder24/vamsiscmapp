const mongoose = require('mongoose');

const pdfPageImageSchema = new mongoose.Schema({
  // Reference to the original file upload
  originalFile: {
    type: String, // S3 URL of the original PDF
    required: true
  },
  
  // Page information
  pageNumber: {
    type: Number,
    required: true
  },
  
  // Image data
  imageUrl: {
    type: String, // Data URI or S3 URL of the page image
    required: true
  },
  
  // Language detection for this page
  detectedLanguage: {
    type: String,
    enum: ['English', 'Hindi', 'Bilingual', 'Other'],
    default: 'English'
  },
  
  // Questions found on this page
  questionsFound: {
    type: Number,
    default: 0
  },
  
  // Language-specific questions count
  englishQuestions: {
    type: Number,
    default: 0
  },
  
  hindiQuestions: {
    type: Number,
    default: 0
  },
  
  // Metadata
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  createdAt: {
    type: Date,
    default: Date.now
  },
  
  // Processing status
  processingStatus: {
    type: String,
    enum: ['Processing', 'Completed', 'Failed'],
    default: 'Processing'
  },
  
  // Error information if processing failed
  errorMessage: {
    type: String,
    default: null
  }
});

// Index for efficient queries
pdfPageImageSchema.index({ originalFile: 1, pageNumber: 1 });
pdfPageImageSchema.index({ uploadedBy: 1, createdAt: -1 });
pdfPageImageSchema.index({ detectedLanguage: 1 });

module.exports = mongoose.model('PdfPageImage', pdfPageImageSchema);
