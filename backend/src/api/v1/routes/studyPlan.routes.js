const express = require("express");
const router = express.Router();
const studyPlanController = require("../controllers/studyPlan.controller");
const { authenticateToken, authorizeRoles } = require("../../../middlewares/auth.middleware");

// Create new study plan
router.post(
  "/",
  authenticateToken,
  authorizeRoles("Student"),
  studyPlanController.createStudyPlan
);

// Get all study plans for authenticated student
router.get(
  "/",
  authenticateToken,
  authorizeRoles("Student"),
  studyPlanController.getStudyPlans
);

// Get active study plan
router.get(
  "/active",
  authenticateToken,
  authorizeRoles("Student"),
  studyPlanController.getActiveStudyPlan
);

// Get study plan by ID
router.get(
  "/:id",
  authenticateToken,
  authorizeRoles("Student"),
  studyPlanController.getStudyPlanById
);

// Update study plan
router.put(
  "/:id",
  authenticateToken,
  authorizeRoles("Student"),
  studyPlanController.updateStudyPlan
);

// Delete study plan (soft delete)
router.delete(
  "/:id",
  authenticateToken,
  authorizeRoles("Student"),
  studyPlanController.deleteStudyPlan
);

// Set study plan as active
router.patch(
  "/:id/activate",
  authenticateToken,
  authorizeRoles("Student"),
  studyPlanController.setActiveStudyPlan
);

// Generate tasks for study plan (for future AI integration)
router.post(
  "/:id/generate-tasks",
  authenticateToken,
  authorizeRoles("Student"),
  studyPlanController.generateTasks
);

module.exports = router;

