const express = require("express");
const router = express.Router();
const { authenticateToken, authorizeRoles } = require("../../../middlewares/auth.middleware");
const questionController = require("../controllers/question.controller");

// Test S3 connection
router.get("/test-s3", 
  authenticateToken,
  authorizeRoles("Admin", "Employee"),
  questionController.testS3Connection
);

// Serve PDF file from MongoDB
router.get("/pdf/:testId", 
  authenticateToken,
  authorizeRoles("Admin", "Employee", "Student"),
  questionController.servePdfFile
);

// Download file from S3
router.get("/download", 
  authenticateToken,
  authorizeRoles("Admin", "Employee", "Student"),
  questionController.downloadFile
);

// Generate presigned URL for viewing uploaded files
router.post("/presigned-url", 
  authenticateToken,
  authorizeRoles("Admin", "Employee", "Student"),
  questionController.generatePresignedUrl
);

module.exports = router;
