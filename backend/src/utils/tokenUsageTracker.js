const TokenUsage = require("../models/tokenUsage.model");

/**
 * Save token usage for an operation
 * @param {Object} params
 * @param {string} params.userId - User ID
 * @param {string} params.userModel - User model type ('User' or 'Student')
 * @param {string} params.operationType - Type of operation (MCQ_GENERATION, ANSWER_WRITING, etc.)
 * @param {string} params.resourceId - ID of the resource (question, evaluation, etc.)
 * @param {string} params.resourceModel - Model name of the resource
 * @param {Object} params.tokenUsage - Token usage object with promptTokens, completionTokens, totalTokens
 * @param {string} params.model - AI model used
 * @param {Object} params.metadata - Additional metadata
 */
async function saveTokenUsage({
  userId,
  userModel,
  operationType,
  resourceId,
  resourceModel,
  tokenUsage,
  model,
  metadata = {},
}) {
  try {
    if (!tokenUsage || !tokenUsage.totalTokens) {
      console.warn("⚠️ No token usage data provided, skipping save");
      return null;
    }

    const tokenUsageDoc = new TokenUsage({
      userId,
      userModel,
      operationType,
      resourceId,
      resourceModel,
      promptTokens: tokenUsage.promptTokens || 0,
      completionTokens: tokenUsage.completionTokens || 0,
      totalTokens: tokenUsage.totalTokens || 0,
      model: model || "unknown",
      metadata,
    });

    await tokenUsageDoc.save();
    console.log(`✅ Token usage saved: ${operationType} - ${tokenUsage.totalTokens} tokens`);
    return tokenUsageDoc;
  } catch (error) {
    console.error("❌ Error saving token usage:", error);
    // Don't throw - token tracking shouldn't break the main operation
    return null;
  }
}

/**
 * Get token usage stats for a user
 * @param {string} userId - User ID
 * @param {Object} filters - Optional filters (operationType, dateFrom, dateTo)
 */
async function getUserTokenStats(userId, filters = {}) {
  try {
    const query = { userId };
    
    if (filters.operationType) {
      query.operationType = filters.operationType;
    }
    
    if (filters.dateFrom || filters.dateTo) {
      query.createdAt = {};
      if (filters.dateFrom) {
        query.createdAt.$gte = new Date(filters.dateFrom);
      }
      if (filters.dateTo) {
        query.createdAt.$lte = new Date(filters.dateTo);
      }
    }

    const stats = await TokenUsage.aggregate([
      { $match: query },
      {
        $group: {
          _id: "$operationType",
          totalTokens: { $sum: "$totalTokens" },
          promptTokens: { $sum: "$promptTokens" },
          completionTokens: { $sum: "$completionTokens" },
          count: { $sum: 1 },
        },
      },
      {
        $project: {
          operationType: "$_id",
          totalTokens: 1,
          promptTokens: 1,
          completionTokens: 1,
          count: 1,
          _id: 0,
        },
      },
    ]);

    const totalStats = await TokenUsage.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          totalTokens: { $sum: "$totalTokens" },
          promptTokens: { $sum: "$promptTokens" },
          completionTokens: { $sum: "$completionTokens" },
          count: { $sum: 1 },
        },
      },
    ]);

    return {
      byOperation: stats,
      total: totalStats[0] || {
        totalTokens: 0,
        promptTokens: 0,
        completionTokens: 0,
        count: 0,
      },
    };
  } catch (error) {
    console.error("❌ Error fetching token stats:", error);
    throw error;
  }
}

module.exports = {
  saveTokenUsage,
  getUserTokenStats,
};

