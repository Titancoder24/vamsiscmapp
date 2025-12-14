const Test = require("../../../models/test.model");
const Question = require("../../../models/question.model");
const QuestionFile = require("../../../models/questionFile.model");
const PdfFile = require("../../../models/pdfFile.model");
const { sendSuccess, ApiError } = require("../../../utils/response");
const { SUCCESS } = require("../../../constants/messages");
const httpStatus = require("../../../constants/httpStatus");
const aiService = require("../../../services/ai.service");

// Create new test
exports.createTest = async (req, res, next) => {
  try {
    const {
      title,
      description,
      // subject,
      topics,
      difficulty,
      questions, // Array of question IDs
      sourceType,
      uploadedFileInfo,
      duration,
      instructions,
      testType = 'Practice',
      isPublic = false,
      maxAttempts = 1,
      showResultImmediately = false,
      allowReview = true,
      allowBacktrack = true
    } = req.body;

    if (!title || !questions || questions.length === 0 || !duration) {
      throw new ApiError("Title, questions, and duration are required", httpStatus.BAD_REQUEST);
    }
    let questionDocs;
    // Verify all questions exist
    if (sourceType === "PDF") {
      questionDocs = await QuestionFile.find({ _id: { $in: questions } });
    } else {
      questionDocs = await Question.find({ _id: { $in: questions } });
    }
    if (questionDocs.length !== questions.length) {
      throw new ApiError("Some questions not found", httpStatus.BAD_REQUEST);
    }

    // Use the title sent from frontend (which is the AI-generated topic from questions)
    const finalTitle = title;

    // Create test questions array with order and marks
    const testQuestions = questions.map((questionId, index) => ({
      question: questionId,
      model: sourceType === "PDF" ? "QuestionFile" : "Question",
      order: index + 1,
      marks: 2 // Default marks per question
    }));


    console.log('🔍 Creating test with file info:', {
      sourceType,
      uploadedFileInfo,
      title: finalTitle
    });
    console.log('🔍 Full request body:', req.body);

    const testData = {
      title: finalTitle, // Use the title from frontend (AI-generated topic)
      description,
      // subject,
      topics: Array.isArray(topics) ? topics : [topics],
      difficulty,
      questions: testQuestions,
      totalQuestions: questions.length,
      totalMarks: questions.length * 2, // 2 marks per question
      duration,
      instructions,
      testType,
      isPublic,
      maxAttempts,
      showResultImmediately,
      allowReview,
      allowBacktrack,
      sourceType: sourceType || 'Text',
      uploadedFileInfo: uploadedFileInfo,
      createdBy: req.user.id,
      createdByModel: req.user.role === 'Student' ? 'Student' : 'User',
      status: req.user.role === 'Student' ? 'Published' : 'Draft' // Auto-publish student tests
    };

    const test = new Test(testData);
    await test.save();

    // Link PDF file to test if pdfFileId is provided
    if (req.body.pdfFileId) {
      console.log('🔗 Linking PDF file to test:', req.body.pdfFileId);
      await PdfFile.findByIdAndUpdate(req.body.pdfFileId, { testId: test._id });
      console.log('✅ PDF file linked to test successfully');
    }

    // Populate questions for response
    await test.populate('questions.question');

    // Return the test data
    const responseData = test.toObject();

    return sendSuccess(res, "Test created successfully", responseData, httpStatus.CREATED);
  } catch (error) {
    next(error);
  }
};

// Get all tests (admin/recruiter)
exports.getTests = async (req, res, next) => {
  try {
    const {
      // subject,
      difficulty,
      status,
      testType,
      search,
      page = 1,
      limit = 10
    } = req.query;

    const filters = {};

    // Students can only see their own tests
    if (req.user.role === 'Student') {
      filters.createdBy = req.user.id;
    }

    // if (subject) filters.subject = subject;
    if (difficulty) filters.difficulty = difficulty;
    if (status) filters.status = status;
    if (testType) filters.testType = testType;

    if (search) {
      filters.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    const tests = await Test.find(filters)
      .populate('createdBy', 'fullName email')
      .populate('questions.question', 'questionText difficulty')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Test.countDocuments(filters);

    return sendSuccess(res, "Tests fetched successfully", {
      tests,
      pagination: {
        current: page,
        pages: Math.ceil(total / limit),
        total,
        limit
      }
    });
  } catch (error) {
    next(error);
  }
};

// Get tests created by current user
exports.getMyTests = async (req, res, next) => {
  try {
    const tests = await Test.find({ createdBy: req.user.id })
      .populate('questions.question', 'questionText difficulty')
      .sort({ createdAt: -1 });

    console.log('🔍 Returning tests with file info:', tests.map(t => ({
      id: t._id,
      title: t.title,
      sourceType: t.sourceType,
      uploadedFileInfo: t.uploadedFileInfo
    })));

    return sendSuccess(res, "Your tests fetched successfully", tests);
  } catch (error) {
    next(error);
  }
};

// Get test by ID
exports.getTestById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const test = await Test.findById(id)
      .populate('createdBy', 'fullName email')
      .populate({
        path: 'questions.question',
        select: 'questionText options difficulty explanation'
      });

    if (!test) {
      throw new ApiError("Test not found", httpStatus.NOT_FOUND);
    }

    // Check access permissions
    if (req.user.role === 'Student') {
      // Students can access their own tests (any status) or published tests
      const isOwnTest = test.createdBy && test.createdBy.toString() === req.user.id;
      const isPublishedTest = test.status === 'Published' || test.status === 'Active';

      if (!isOwnTest && !isPublishedTest) {
        throw new ApiError("Test not available", httpStatus.FORBIDDEN);
      }

      // Don't send correct answers to students
      test.questions.forEach(q => {
        if (q.question && q.question.options) {
          // console.log(q.question.options,"qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq");
          q.question.options = q.question.options.map(opt => ({
            text: opt.text,
            // Don't include isCorrect field
          }));
        }
      });
    }

    return sendSuccess(res, "Test fetched successfully", test);
  } catch (error) {
    next(error);
  }
};

// Update test
exports.updateTest = async (req, res, next) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const test = await Test.findById(id);
    if (!test) {
      throw new ApiError("Test not found", httpStatus.NOT_FOUND);
    }

    // Check if user owns the test or is admin
    if (test.createdBy.toString() !== req.user.id && req.user.role !== 'Admin') {
      throw new ApiError("Not authorized to update this test", httpStatus.FORBIDDEN);
    }

    // Don't allow updating if test has attempts
    if (test.totalAttempts > 0 && test.status !== 'Draft') {
      throw new ApiError("Cannot update test that has been attempted", httpStatus.BAD_REQUEST);
    }

    Object.assign(test, updateData);
    await test.save();

    await test.populate('questions.question');

    return sendSuccess(res, "Test updated successfully", test);
  } catch (error) {
    next(error);
  }
};

// Delete test
exports.deleteTest = async (req, res, next) => {
  try {
    const { id } = req.params;

    const test = await Test.findById(id);
    if (!test) {
      throw new ApiError("Test not found", httpStatus.NOT_FOUND);
    }

    // Check if user owns the test or is admin
    if (test.createdBy.toString() !== req.user.id && req.user.role !== 'Admin') {
      throw new ApiError("Not authorized to delete this test", httpStatus.FORBIDDEN);
    }

    // Don't allow deleting if test has attempts
    if (test.totalAttempts > 0) {
      throw new ApiError("Cannot delete test that has been attempted", httpStatus.BAD_REQUEST);
    }

    await Test.findByIdAndDelete(id);

    return sendSuccess(res, "Test deleted successfully");
  } catch (error) {
    next(error);
  }
};

// Publish test
exports.publishTest = async (req, res, next) => {
  try {
    const { id } = req.params;

    const test = await Test.findById(id);
    if (!test) {
      throw new ApiError("Test not found", httpStatus.NOT_FOUND);
    }

    // Check if user owns the test or is admin
    if (test.createdBy.toString() !== req.user.id && req.user.role !== 'Admin') {
      throw new ApiError("Not authorized to publish this test", httpStatus.FORBIDDEN);
    }

    test.status = 'Published';
    await test.save();

    return sendSuccess(res, "Test published successfully", test);
  } catch (error) {
    next(error);
  }
};

// Get available tests for students
exports.getAvailableTests = async (req, res, next) => {
  try {
    const { difficulty, testType } = req.query;

    const filters = {
      status: { $in: ['Published', 'Active'] },
      $or: [
        { isPublic: true },
        { targetBatch: { $in: [req.user.batch] } },
        { targetCourse: { $in: [req.user.course] } }
      ]
    };

    // if (subject) filters.subject = subject;
    if (difficulty) filters.difficulty = difficulty;
    if (testType) filters.testType = testType;

    // Check date constraints
    const now = new Date();
    filters.$and = [
      { $or: [{ startDate: { $exists: false } }, { startDate: { $lte: now } }] },
      { $or: [{ endDate: { $exists: false } }, { endDate: { $gte: now } }] }
    ];

    const tests = await Test.find(filters)
      .select('title description difficulty duration totalQuestions testType createdAt')
      .sort({ createdAt: -1 });

    return sendSuccess(res, "Available tests fetched successfully", tests);
  } catch (error) {
    next(error);
  }
};
