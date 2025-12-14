const express = require("express");
const router = express.Router();
const testAttemptController = require("../controllers/testAttempt.controller");
const { authenticateToken, authorizeRoles } = require("../../../middlewares/auth.middleware");

// Start a new test attempt
router.post("/start", 
  authenticateToken,
  authorizeRoles("Student"),
  testAttemptController.startTestAttempt
);

// Save test attempt progress (auto-save)
router.put("/:attemptId", 
  authenticateToken,
  authorizeRoles("Student"),
  testAttemptController.saveTestAttempt
);

// Submit test attempt
router.post("/:attemptId/submit", 
  authenticateToken,
  authorizeRoles("Student"),
  testAttemptController.submitTestAttempt
);

// Get student's test attempts
router.get("/my-attempts", 
  authenticateToken,
  authorizeRoles("Student"),
  testAttemptController.getMyTestAttempts
);

// Get specific test attempt details
router.get("/:attemptId", 
  authenticateToken,
  testAttemptController.getTestAttemptById
);

// Get test results for a specific attempt
router.get("/:attemptId/result", 
  authenticateToken,
  testAttemptController.getTestResult
);

// Debug: Get all attempts for current student
router.get("/debug/all-my-attempts", 
  authenticateToken,
  authorizeRoles("Student"),
  testAttemptController.getAllMyAttempts
);

// Get all test results for current student
router.get("/results/my-results", 
  authenticateToken,
  authorizeRoles("Student"),
  testAttemptController.getMyTestResults
);

// Get test attempt history for a specific test
router.get("/test/:testId/history", 
  authenticateToken,
  authorizeRoles("Student"),
  testAttemptController.getTestAttemptHistory
);

// Admin/Employee routes for monitoring
router.get("/admin/all-attempts", 
  authenticateToken,
  authorizeRoles("Admin", "Employee"),
  testAttemptController.getAllTestAttempts
);

router.get("/admin/test/:testId/attempts", 
  authenticateToken,
  authorizeRoles("Admin", "Employee"),
  testAttemptController.getTestAttemptsByTest
);

module.exports = router;
