const express = require("express");
const router = express.Router();
const testController = require("../controllers/test.controller");
const { authenticateToken, authorizeRoles } = require("../../../middlewares/auth.middleware");
const { validate, validateParams } = require("../../../middlewares/validate.middleware");

// Create new test
router.post("/", 
  authenticateToken,
  authorizeRoles("Admin", "Employee", "Student"),
  testController.createTest
);

// Get all tests (admin/recruiter/student)
router.get("/", 
  authenticateToken,
  authorizeRoles("Admin", "Employee", "Student"),
  testController.getTests
);

// Get tests created by current user
router.get("/my-tests", 
  authenticateToken,
  authorizeRoles("Admin", "Employee", "Student"),
  testController.getMyTests
);

// Get test by ID
router.get("/:id", 
  authenticateToken,
  testController.getTestById
);

// Update test
router.put("/:id", 
  authenticateToken,
  authorizeRoles("Admin", "Employee", "Student"),
  testController.updateTest
);

// Delete test
router.delete("/:id", 
  authenticateToken,
  authorizeRoles("Admin", "Employee", "Student"),
  testController.deleteTest
);

// Publish test (make it available to students)
router.patch("/:id/publish", 
  authenticateToken,
  authorizeRoles("Admin", "Employee", "Student"),
  testController.publishTest
);

// Get available tests for students
router.get("/available/student", 
  authenticateToken,
  authorizeRoles("Student"),
  testController.getAvailableTests
);

module.exports = router;
