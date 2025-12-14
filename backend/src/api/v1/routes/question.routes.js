const express = require("express");
const router = express.Router();
const { authenticateToken, authorizeRoles } = require("../../../middlewares/auth.middleware");
// Update the import to get the upload middleware
const questionController  = require("../controllers/question.controller");


// Test endpoint to verify authentication
router.get("/auth-test", 
  authenticateToken,
  (req, res) => {
    res.json({
      success: true,
      message: "Authentication working",
      user: {
        id: req.user.id,
        email: req.user.email,
        role: req.user.role
      }
    });
  }
);

// Generate MCQ from text content
router.post("/generate/text", 
  authenticateToken,
  authorizeRoles("Admin", "Employee", "Student"),
  questionController.generateMCQFromText
);

// File-based MCQ generation
router.post(
  "/generate/file",
  authenticateToken,
  authorizeRoles("Admin", "Employee", "Student"),
  questionController.upload.single("file"),
  questionController.generateMCQFromFile
);

// Get page images for a specific file
router.get("/page-images", 
  authenticateToken,
  authorizeRoles("Admin", "Employee", "Student"),
  questionController.getPageImages
);

// Get all questions with filters (Admin/Employee can see all, Students see only their own)
router.get("/", 
  authenticateToken,
  authorizeRoles("Admin", "Employee", "Student"),
  questionController.getQuestions
);

// Get questions created by current user
router.get("/my-questions", 
  authenticateToken,
  authorizeRoles("Admin", "Employee", "Student"),
  questionController.getMyQuestions
);

// Get all questions for admin (including student-generated ones)
router.get("/admin/all", 
  authenticateToken,
  authorizeRoles("Admin", "Employee"),
  questionController.getAllQuestionsForAdmin
);

// Get question statistics
router.get("/stats", 
  authenticateToken,
  authorizeRoles("Admin", "Employee"),
  questionController.getQuestionStats
);

// Get all files that have questions
router.get("/files", 
  authenticateToken,
  authorizeRoles("Admin", "Employee"),
  questionController.getFilesWithQuestions
);

// Get questions for test creation
router.post("/for-test", 
  authenticateToken,
  authorizeRoles("Admin", "Employee"),
  questionController.getQuestionsForTest
);

// Get question by ID
router.get("/:id", 
  authenticateToken,
  authorizeRoles("Admin", "Employee"),
  questionController.getQuestionById
);

// Create manual question
router.post("/", 
  authenticateToken,
  authorizeRoles("Admin", "Employee"),
  questionController.createQuestion
);

// Update question
router.put("/:id", 
  authenticateToken,
  authorizeRoles("Admin", "Employee"),
  questionController.updateQuestion
);

// Delete question
router.delete("/:id", 
  authenticateToken,
  authorizeRoles("Admin", "Employee"),
  questionController.deleteQuestion
);

// Validate question (Admin only)
router.patch("/:id/validate", 
  authenticateToken,
  authorizeRoles("Admin"),
  questionController.validateQuestion
);

// Bulk update questions
router.patch("/bulk-update", 
  authenticateToken,
  authorizeRoles("Admin", "Employee"),
  questionController.bulkUpdateQuestions
);

module.exports = router;
