const express = require("express");
const router = express.Router();
const answerEvaluationController = require("../controllers/answerEvaluation.controller");
const { authenticateToken } = require("../../../middlewares/auth.middleware");
const { authorizeRoles } = require("../../../middlewares/auth.middleware");

// Text-based answer evaluation
router.post(
  "/evaluate/text",
  authenticateToken,
  authorizeRoles("Admin", "Employee", "Student"),
  answerEvaluationController.evaluateTextAnswer
);

// File-based answer evaluation
router.post(
  "/evaluate/file",
  authenticateToken,
  authorizeRoles("Admin", "Employee", "Student"),
  answerEvaluationController.upload.single("file"),
  answerEvaluationController.evaluateFileAnswer
);

// Get user's evaluation history
router.get(
  "/my-evaluations",
  authenticateToken,
  authorizeRoles("Admin", "Employee", "Student"),
  answerEvaluationController.getUserEvaluations
);

// Get specific evaluation
router.get(
  "/:evaluationId",
  authenticateToken,
  authorizeRoles("Admin", "Employee", "Student"),
  answerEvaluationController.getEvaluationById
);

// Delete evaluation
router.delete(
  "/:evaluationId",
  authenticateToken,
  authorizeRoles("Admin", "Employee", "Student"),
  answerEvaluationController.deleteEvaluation
);

// Get evaluation statistics
router.get(
  "/stats/overview",
  authenticateToken,
  authorizeRoles("Admin", "Employee", "Student"),
  answerEvaluationController.getEvaluationStats
);

// ========== ADMIN ROUTES ==========

// Admin: Get all evaluations with filters + pagination
router.get(
  "/admin/all",
  authenticateToken,
  authorizeRoles("Admin", "Employee"),
  answerEvaluationController.adminGetAllEvaluations
);

// Admin: Get any evaluation by id
router.get(
  "/admin/by-id/:evaluationId",
  authenticateToken,
  authorizeRoles("Admin", "Employee"),
  answerEvaluationController.adminGetEvaluationById
);

// Admin: Stats across all evaluations
router.get(
  "/admin/stats/overview",
  authenticateToken,
  authorizeRoles("Admin", "Employee"),
  answerEvaluationController.adminGetEvaluationStats
);

// Get evaluation progress
router.get(
  "/progress/:jobId",
  authenticateToken,
  authorizeRoles("Admin", "Employee", "Student"),
  answerEvaluationController.getEvaluationProgress
);

// Download evaluation PDF
router.get(
  "/:evaluationId/download",
  authenticateToken,
  authorizeRoles("Admin", "Employee", "Student"),
  answerEvaluationController.downloadEvaluationPDF
);


module.exports = router;
