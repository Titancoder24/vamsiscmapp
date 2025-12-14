const express = require("express");
const router = express.Router();

const userRoutes = require("./user.routes");
const authRoutes = require("./auth.routes");
const studentRoutes = require("./student.routes");
const studentAuthRoutes = require("./studentAuth.routes");
const questionRoutes = require("./question.routes");
const testRoutes = require("./test.routes");
const testAttemptRoutes = require("./testAttempt.routes");
const answerEvaluationRoutes = require("./answerEvaluation.routes");
const subjectRoutes = require("./subject.routes");
const filesRoutes = require("./files.routes");
const studyPlanRoutes = require("./studyPlan.routes");
const rssFeedRoutes = require("./rssFeed.routes");
const rssWidgetRoutes = require("./rssWidget.routes");
const bookmarkRoutes = require("./bookmark.routes");

// Health check endpoint
router.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "API is running",
    timestamp: new Date().toISOString(),
    version: "1.0.0"
  });
});

// Authentication routes
router.use("/auth", authRoutes);
router.use("/student-auth", studentAuthRoutes);

// Resource routes
router.use("/users", userRoutes); // For employees (Admin/Recruiter)
router.use("/students", studentRoutes); // For students
router.use("/questions", questionRoutes); // For MCQ generation and question management
router.use("/tests", testRoutes);
router.use("/test-attempts", testAttemptRoutes);
router.use("/answer-evaluations", answerEvaluationRoutes);
router.use("/subjects", subjectRoutes); // For subject management
router.use("/files", filesRoutes); // For file operations (presigned URLs, etc.)
router.use("/study-plans", studyPlanRoutes); // For study plan management
router.use("/rss-feeds", rssFeedRoutes); // For RSS feed management
router.use("/rss-widgets", rssWidgetRoutes); // For RSS widget management
router.use("/bookmarks", bookmarkRoutes); // For bookmark management

module.exports = router;
