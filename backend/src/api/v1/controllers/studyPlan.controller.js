const StudyPlanService = require("../services/studyPlan.service");
const { sendSuccess, ApiError } = require("../../../utils/response");
const { SUCCESS, ERROR } = require("../../../constants/messages");
const httpStatus = require("../../../constants/httpStatus");

/**
 * Create a new study plan
 */
exports.createStudyPlan = async (req, res, next) => {
  try {
    const studentId = req.user.id;
    const planData = req.body;

    // Validate required fields
    if (!planData.planName || !planData.startDate || !planData.targetExamDate) {
      throw new ApiError(
        "Plan name, start date, and target exam date are required",
        httpStatus.BAD_REQUEST
      );
    }

    const studyPlan = await StudyPlanService.createStudyPlan(studentId, planData);

    return sendSuccess(
      res,
      "Study plan created successfully",
      studyPlan,
      httpStatus.CREATED
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Get all study plans for the authenticated student
 */
exports.getStudyPlans = async (req, res, next) => {
  try {
    const studentId = req.user.id;
    const { status, isActive } = req.query;

    const filters = {};
    if (status) filters.status = status;
    if (isActive !== undefined) filters.isActive = isActive === "true";

    const studyPlans = await StudyPlanService.getStudyPlansByStudent(
      studentId,
      filters
    );

    return sendSuccess(
      res,
      "Study plans retrieved successfully",
      studyPlans
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Get active study plan for the authenticated student
 */
exports.getActiveStudyPlan = async (req, res, next) => {
  try {
    const studentId = req.user.id;

    const studyPlan = await StudyPlanService.getActiveStudyPlan(studentId);

    if (!studyPlan) {
      return sendSuccess(
        res,
        "No active study plan found",
        null
      );
    }

    return sendSuccess(
      res,
      "Active study plan retrieved successfully",
      studyPlan
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Get study plan by ID
 */
exports.getStudyPlanById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const studentId = req.user.id;

    const studyPlan = await StudyPlanService.getStudyPlanById(id, studentId);

    return sendSuccess(
      res,
      "Study plan retrieved successfully",
      studyPlan
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Update study plan
 */
exports.updateStudyPlan = async (req, res, next) => {
  try {
    const { id } = req.params;
    const studentId = req.user.id;
    const updateData = req.body;

    const studyPlan = await StudyPlanService.updateStudyPlan(
      id,
      studentId,
      updateData
    );

    return sendSuccess(
      res,
      "Study plan updated successfully",
      studyPlan
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Delete study plan (soft delete)
 */
exports.deleteStudyPlan = async (req, res, next) => {
  try {
    const { id } = req.params;
    const studentId = req.user.id;

    await StudyPlanService.deleteStudyPlan(id, studentId);

    return sendSuccess(res, "Study plan deleted successfully");
  } catch (error) {
    next(error);
  }
};

/**
 * Set study plan as active
 */
exports.setActiveStudyPlan = async (req, res, next) => {
  try {
    const { id } = req.params;
    const studentId = req.user.id;

    const studyPlan = await StudyPlanService.setActiveStudyPlan(id, studentId);

    return sendSuccess(
      res,
      "Study plan activated successfully",
      studyPlan
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Generate tasks for study plan (for future AI integration)
 */
exports.generateTasks = async (req, res, next) => {
  try {
    const { id } = req.params;

    const tasks = await StudyPlanService.generateTasks(id);

    return sendSuccess(
      res,
      "Tasks generated successfully",
      tasks
    );
  } catch (error) {
    next(error);
  }
};

