const StudyPlan = require("../../../models/studyPlan.model");
const { ApiError } = require("../../../utils/response");
const httpStatus = require("../../../constants/httpStatus");

class StudyPlanService {
  /**
   * Create a new study plan
   */
  static async createStudyPlan(studentId, planData) {
    try {
      const studyPlan = new StudyPlan({
        ...planData,
        student: studentId,
        status: "active", // Set as active when created
      });

      await studyPlan.save();
      return studyPlan;
    } catch (error) {
      if (error.code === 11000) {
        throw new ApiError("Plan ID already exists", httpStatus.CONFLICT);
      }
      throw new ApiError(
        error.message || "Failed to create study plan",
        httpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Get study plan by ID
   */
  static async getStudyPlanById(planId, studentId) {
    const studyPlan = await StudyPlan.findOne({
      _id: planId,
      student: studentId,
    }).populate("student", "fullName email studentId");

    if (!studyPlan) {
      throw new ApiError("Study plan not found", httpStatus.NOT_FOUND);
    }

    return studyPlan;
  }

  /**
   * Get all study plans for a student
   */
  static async getStudyPlansByStudent(studentId, filters = {}) {
    const query = { student: studentId };

    if (filters.status) {
      query.status = filters.status;
    }

    if (filters.isActive !== undefined) {
      query.isActive = filters.isActive;
    }

    const studyPlans = await StudyPlan.find(query)
      .populate("student", "fullName email studentId")
      .sort({ createdAt: -1 });

    return studyPlans;
  }

  /**
   * Get active study plan for a student
   */
  static async getActiveStudyPlan(studentId) {
    const studyPlan = await StudyPlan.findOne({
      student: studentId,
      isActive: true,
      status: "active",
    }).populate("student", "fullName email studentId");

    return studyPlan;
  }

  /**
   * Update study plan
   */
  static async updateStudyPlan(planId, studentId, updateData) {
    const studyPlan = await StudyPlan.findOne({
      _id: planId,
      student: studentId,
    });

    if (!studyPlan) {
      throw new ApiError("Study plan not found", httpStatus.NOT_FOUND);
    }

    // Update fields
    Object.keys(updateData).forEach((key) => {
      if (updateData[key] !== undefined) {
        studyPlan[key] = updateData[key];
      }
    });

    await studyPlan.save();
    return studyPlan;
  }

  /**
   * Delete study plan (soft delete)
   */
  static async deleteStudyPlan(planId, studentId) {
    const studyPlan = await StudyPlan.findOne({
      _id: planId,
      student: studentId,
    });

    if (!studyPlan) {
      throw new ApiError("Study plan not found", httpStatus.NOT_FOUND);
    }

    studyPlan.isActive = false;
    studyPlan.status = "archived";
    studyPlan.archivedAt = new Date();
    await studyPlan.save();

    return studyPlan;
  }

  /**
   * Set study plan as active (deactivate others)
   */
  static async setActiveStudyPlan(planId, studentId) {
    // Deactivate all other plans
    await StudyPlan.updateMany(
      { student: studentId, _id: { $ne: planId } },
      { isActive: false }
    );

    // Activate this plan
    const studyPlan = await StudyPlan.findOneAndUpdate(
      { _id: planId, student: studentId },
      { isActive: true, status: "active" },
      { new: true }
    );

    if (!studyPlan) {
      throw new ApiError("Study plan not found", httpStatus.NOT_FOUND);
    }

    return studyPlan;
  }

  /**
   * Generate tasks for study plan (for future AI integration)
   */
  static async generateTasks(planId) {
    const studyPlan = await StudyPlan.findById(planId);
    
    if (!studyPlan) {
      throw new ApiError("Study plan not found", httpStatus.NOT_FOUND);
    }

    // TODO: Implement AI task generation logic here
    // For now, return empty array
    return [];
  }
}

module.exports = StudyPlanService;

