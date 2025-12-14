const AnswerEvaluationService = require("../services/answerEvaluation.service");
const { sendSuccess, ApiError } = require("../../../utils/response");
const { SUCCESS } = require("../../../constants/messages");
const httpStatus = require("../../../constants/httpStatus");
const multer = require('multer');

const upload = multer({ 
  storage: multer.memoryStorage(), 
  limits: { fileSize: 30 * 1024 * 1024 } // 30MB
});

exports.upload = upload; // Export for use in routes

// Evaluate text-based answer
exports.evaluateTextAnswer = async (req, res, next) => {
  try {
    console.log('🎯 Enhanced Text Answer Evaluation Request:', {
      user: { id: req.user?.id, email: req.user?.email, role: req.user?.role },
      body: req.body
    });

    const { 
      language, 
      questionMarks, 
      difficulty, 
      question, 
      subject, 
      answerText 
    } = req.body;

    if (!subject || !answerText) {
      throw new ApiError("Subject, and answer text are required", httpStatus.BAD_REQUEST);
    }

    const result = await AnswerEvaluationService.evaluateTextAnswer(
      { 
        language: language || 'English',
        questionMarks, 
        difficulty: difficulty || 'hard',
        question, 
        subject, 
        answerText 
      },
      req.user.id,
      req.user.role
    );

    return sendSuccess(res, "Answer evaluated successfully", {
      evaluation: result.evaluation,
      evaluationResult: result.evaluationResult,
      jobId: result.jobId
    });

  } catch (error) {
    next(error);
  }
};

// Evaluate file-based answer
exports.evaluateFileAnswer = async (req, res, next) => {
  try {
    console.log('🎯 Enhanced File Answer Evaluation Request:', {
      user: { id: req.user?.id, email: req.user?.email, role: req.user?.role },
      body: req.body,
      file: req.file ? { name: req.file.originalname, size: req.file.size } : null
    });

    if (!req.file) {
      throw new ApiError("File is required", httpStatus.BAD_REQUEST);
    }

    const { 
      language,
      questionMarks, 
      difficulty, 
      question, 
      subject 
    } = req.body;

    if (!subject) {
      throw new ApiError("Subject is required", httpStatus.BAD_REQUEST);
    }

    const result = await AnswerEvaluationService.evaluateFileAnswer(
      req.file,
      { 
        language: language || 'English',
        questionMarks: questionMarks ? parseInt(questionMarks) : null, 
        difficulty: difficulty || 'hard',
        question: question || null, 
        subject 
      },
      req.user.id,
      req.user.role
    );

    return sendSuccess(res, "Answer evaluated successfully", {
      evaluation: result.evaluation,
      evaluationResult: result.evaluationResult,
      s3Url: result.s3Url,
      jobId: result.jobId
    });

  } catch (error) {
    next(error);
  }
};

// Get user's evaluation history
exports.getUserEvaluations = async (req, res, next) => {
  try {
    console.log('�� Getting user evaluations:', {
      user: { id: req.user?.id, role: req.user?.role }
    });

    const { subject, topic, status} = req.query;
    
    const filters = {};
    if (subject) filters.subject = subject;
    if (topic) filters.topic = topic;
    if (status) filters.status = status;
    // if (limit) filters.limit = parseInt(limit);

    const evaluations = await AnswerEvaluationService.getUserEvaluations(
      req.user.id,
      req.user.role,
      filters
    );

    return sendSuccess(res, "Evaluations retrieved successfully", {
      evaluations,
      count: evaluations.length
    });

  } catch (error) {
    next(error);
  }
};

// Get specific evaluation
exports.getEvaluationById = async (req, res, next) => {
  try {
    const { evaluationId } = req.params;

    console.log('�� Getting evaluation by ID:', {
      evaluationId,
      user: { id: req.user?.id, role: req.user?.role }
    });

    const evaluation = await AnswerEvaluationService.getEvaluationById(
      evaluationId,
      req.user.id,
      req.user.role
    );

    return sendSuccess(res, "Evaluation retrieved successfully", {
      evaluation
    });

  } catch (error) {
    next(error);
  }
};

// Delete evaluation
exports.deleteEvaluation = async (req, res, next) => {
  try {
    const { evaluationId } = req.params;

    console.log('🗑️ Deleting evaluation:', {
      evaluationId,
      user: { id: req.user?.id, role: req.user?.role }
    });

    const evaluation = await AnswerEvaluationService.deleteEvaluation(
      evaluationId,
      req.user.id,
      req.user.role
    );

    return sendSuccess(res, "Evaluation deleted successfully", {
      deletedEvaluation: evaluation
    });

  } catch (error) {
    next(error);
  }
};

// Get evaluation statistics
exports.getEvaluationStats = async (req, res, next) => {
  try {
    console.log('📊 Getting evaluation statistics:', {
      user: { id: req.user?.id, role: req.user?.role }
    });

    const evaluations = await AnswerEvaluationService.getUserEvaluations(
      req.user.id,
      req.user.role,
      { status: 'Completed' }
    );

    const stats = {
      totalEvaluations: evaluations.length,
      averageScore: 0,
      subjectBreakdown: {},
      topicBreakdown: {},
      recentEvaluations: evaluations.slice(0, 5)
    };

    if (evaluations.length > 0) {
      const totalScore = evaluations.reduce((sum, eval) => sum + eval.overallScore, 0);
      stats.averageScore = Math.round((totalScore / evaluations.length) * 10) / 10;

      // Subject breakdown
      evaluations.forEach(eval => {
        stats.subjectBreakdown[eval.subject] = (stats.subjectBreakdown[eval.subject] || 0) + 1;
        stats.topicBreakdown[eval.topic] = (stats.topicBreakdown[eval.topic] || 0) + 1;
      });
    }

    return sendSuccess(res, "Statistics retrieved successfully", {
      stats
    });

  } catch (error) {
    next(error);
  }
};

// Get evaluation progress
exports.getEvaluationProgress = async (req, res, next) => {
  try {
    const { jobId } = req.params;

    const progress = await AnswerEvaluationService.getEvaluationProgress(jobId);

    return sendSuccess(res, "Progress retrieved successfully", progress);

  } catch (error) {
    next(error);
  }
};

// Download evaluation PDF
exports.downloadEvaluationPDF = async (req, res, next) => {
  try {
    const { evaluationId } = req.params;

    const downloadUrl = await AnswerEvaluationService.generateEvaluationPDF(evaluationId);

    return sendSuccess(res, "PDF download URL generated", {
      downloadUrl
    });

  } catch (error) {
    next(error);
  }
};

// ADMIN: Get all evaluations
exports.adminGetAllEvaluations = async (req, res, next) => {
  try {
    const {
      subject, topic, status, answerType, evaluatedByModel,
      q, minScore, maxScore, startDate, endDate,
      page, limit, sortBy, sortOrder,
    } = req.query;

    const result = await AnswerEvaluationService.getAllEvaluations(
      { subject, topic, status, answerType, evaluatedByModel, q, minScore, maxScore, startDate, endDate },
      { page, limit, sortBy, sortOrder }
    );

    return sendSuccess(res, "Evaluations retrieved successfully", result);
  } catch (error) {
    next(error);
  }
};

// ADMIN: Get any evaluation by id
exports.adminGetEvaluationById = async (req, res, next) => {
  try {
    const { evaluationId } = req.params;
    const evaluation = await AnswerEvaluationService.getAnyEvaluationById(evaluationId);
    return sendSuccess(res, "Evaluation retrieved successfully", { evaluation });
  } catch (error) {
    next(error);
  }
};

// ADMIN: Get overall stats
exports.adminGetEvaluationStats = async (req, res, next) => {
  try {
    const { status } = req.query;
    const stats = await AnswerEvaluationService.getAllStats({ status });
    return sendSuccess(res, "Statistics retrieved successfully", { stats });
  } catch (error) {
    next(error);
  }
};
