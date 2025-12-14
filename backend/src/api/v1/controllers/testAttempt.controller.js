const Student = require("../../../models/student.model");
const User = require("../../../models/user.model");
const { sendSuccess, ApiError } = require("../../../utils/response");
const { SUCCESS } = require("../../../constants/messages");
const httpStatus = require("../../../constants/httpStatus");
const TestAttempt = require("../../../models/testAttempt.model");
const Test = require("../../../models/test.model");

// Start a new test attempt
exports.startTestAttempt = async (req, res, next) => {
  try {
    const { testId } = req.body;

    if (!testId) {
      throw new ApiError("Test ID is required", httpStatus.BAD_REQUEST);
    }

    // Get test details
    const test = await Test.findById(testId).populate('questions.question');
    if (!test) {
      throw new ApiError("Test not found", httpStatus.NOT_FOUND);
    }

    // Only students can take tests
    if (req.user.role !== 'Student') {
      throw new ApiError("Only students can take tests", httpStatus.FORBIDDEN);
    }

    // Get student details
    const student = await Student.findById(req.user.id);
    if (!student) {
      throw new ApiError("Student not found", httpStatus.NOT_FOUND);
    }

    // Check if student can take the test
    const eligibilityCheck = test.canStudentTakeTest(student);
    if (!eligibilityCheck.canTake) {
      throw new ApiError(eligibilityCheck.reason, httpStatus.FORBIDDEN);
    }

    // Check previous attempts
    const previousAttempts = await TestAttempt.countDocuments({
      test: testId,
      student: req.user.id,
      status: { $in: ['Completed', 'Submitted'] }
    });

    if (previousAttempts >= test.maxAttempts) {
      throw new ApiError("Maximum attempts exceeded", httpStatus.FORBIDDEN);
    }

    // Check for existing in-progress attempt
    const existingAttempt = await TestAttempt.findOne({
      test: testId,
      student: req.user.id,
      status: 'In Progress'
    });

    if (existingAttempt) {
      // Check if attempt is expired
      if (existingAttempt.isExpired(test.duration)) {
        await existingAttempt.autoSubmitIfExpired(test.duration);
        // Continue to create new attempt
      } else {
        return sendSuccess(res, "Resuming existing attempt", existingAttempt);
      }
    }

    // Create new attempt
    const attemptData = {
      test: testId,
      student: req.user.id,
      attemptNumber: previousAttempts + 1,
      startTime: new Date(),
      totalMarksPossible: test.totalMarks,
      status: 'In Progress',
      answers: test.questions.map(q => ({
        question: q.question._id,
        model: q.model,
        selectedOption: null,
        isCorrect: false,
        marksObtained: 0,
        timeSpent: 0,
        isReviewed: false,
        isSkipped: false
      }))
    };

    const attempt = new TestAttempt(attemptData);
    await attempt.save();

    // Update test attempt count
    test.totalAttempts += 1;
    await test.save();

    console.log('🚀 Test attempt started:', {
      mongoId: attempt._id,
      customAttemptId: attempt.attemptId,
      status: attempt.status
    });

    return sendSuccess(res, "Test attempt started successfully", {
      attemptId: attempt.attemptId, // Use custom attemptId, not _id
      startTime: attempt.startTime,
      duration: test.duration,
      totalQuestions: test.totalQuestions
    }, httpStatus.CREATED);
  } catch (error) {
    next(error);
  }
};

// Save test attempt progress
exports.saveTestAttempt = async (req, res, next) => {
  try {
    const { attemptId } = req.params;
    const { answers, markedForReview } = req.body;

    console.log('💾 Saving test attempt progress:', {
      attemptId,
      userId: req.user.id,
      answersCount: answers ? Object.keys(answers).length : 0
    });

    const attempt = await TestAttempt.findOne({ attemptId: attemptId });
    if (!attempt) {
      console.log('❌ Test attempt not found in database:', {
        searchedAttemptId: attemptId,
        userId: req.user.id
      });

      // Debug: Let's see what attempts exist for this user
      const userAttempts = await TestAttempt.find({ student: req.user.id }).select('attemptId status createdAt');
      console.log('🔍 User attempts in database:', userAttempts);

      throw new ApiError("Test attempt not found", httpStatus.NOT_FOUND);
    }

    // Verify ownership
    if (attempt.student.toString() !== req.user.id) {
      throw new ApiError("Not authorized", httpStatus.FORBIDDEN);
    }

    // Check if attempt is still active
    if (attempt.status !== 'In Progress') {
      throw new ApiError("Test attempt is no longer active", httpStatus.BAD_REQUEST);
    }

    // Get test to check time limit
    const test = await Test.findById(attempt.test);
    if (attempt.isExpired(test.duration)) {
      await attempt.autoSubmitIfExpired(test.duration);
      throw new ApiError("Test time has expired", httpStatus.BAD_REQUEST);
    }

    // Update answers
    if (answers) {
      Object.keys(answers).forEach(questionIndex => {
        const index = parseInt(questionIndex);
        if (attempt.answers[index]) {
          attempt.answers[index].selectedOption = answers[questionIndex];
          attempt.answers[index].answeredAt = new Date();
        }
      });
    }

    // Update marked for review
    if (markedForReview) {
      markedForReview.forEach(index => {
        if (attempt.answers[index]) {
          attempt.answers[index].isReviewed = true;
        }
      });
    }

    attempt.lastAutoSave = new Date();
    await attempt.save();

    return sendSuccess(res, "Progress saved successfully");
  } catch (error) {
    next(error);
  }
};

// Submit test attempt
exports.submitTestAttempt = async (req, res, next) => {
  try {
    const { attemptId } = req.params;
    const {
      answers,
      markedForReview,
      timeTaken,
      detailedResults,
      totalQuestions,
      correctAnswers,
      incorrectAnswers,
      unattempted,
      percentage
    } = req.body;

    const attempt = await TestAttempt.findOne({ attemptId: attemptId });

    if (!attempt) {
      throw new ApiError("Test attempt not found", httpStatus.NOT_FOUND);
    }

    // Verify ownership
    if (attempt.student.toString() !== req.user.id) {
      throw new ApiError("Not authorized", httpStatus.FORBIDDEN);
    }

    // Check if already submitted
    if (attempt.status !== 'In Progress') {
      throw new ApiError("Test already submitted", httpStatus.BAD_REQUEST);
    }

    // Get the test to determine the source type
    const test = await Test.findById(attempt.test);
    if (!test) {
      throw new ApiError("Test not found", httpStatus.NOT_FOUND);
    }

    // Determine which model to use based on the test's questions
    const isFileUploadTest = test.questions.some(q => q.model === 'QuestionFile');

    // Populate questions based on the test type
    if (isFileUploadTest) {
      // For file upload tests, populate from QuestionFile model
      const QuestionFile = require("../../../models/questionFile.model");
      
      for (let i = 0; i < attempt.answers.length; i++) {
        const answer = attempt.answers[i];
        const question = await QuestionFile.findById(answer.question);
        answer.question = question;
      }
    } else {
      // For regular tests, populate from Question model
      const Question = require("../../../models/question.model");
      
      for (let i = 0; i < attempt.answers.length; i++) {
        const answer = attempt.answers[i];
        const question = await Question.findById(answer.question);
        answer.question = question;
      }
    }

    // Update final answers
    if (answers) {
      Object.keys(answers).forEach(questionIndex => {
        const index = parseInt(questionIndex);
        if (attempt.answers[index]) {
          const answer = attempt.answers[index];
          answer.selectedOption = answers[questionIndex];
          answer.answeredAt = new Date();

          // Check if answer is correct
          const question = answer.question;
          if (question && question.options) {
            const selectedOptionIndex = parseInt(answers[questionIndex]);
            const correctOption = question.options.find(opt => opt.isCorrect);
            const selectedOption = question.options[selectedOptionIndex];

            if (selectedOption && correctOption && selectedOption._id.equals(correctOption._id)) {
              answer.isCorrect = true;
              answer.marksObtained = question.marks || 2;
            } else {
              answer.isCorrect = false;
              answer.marksObtained = -0.33 * (question.marks || 2); // Negative marking
            }
          }
        }
      });
    }

    // Update marked for review
    if (markedForReview) {
      markedForReview.forEach(index => {
        if (attempt.answers[index]) {
          attempt.answers[index].isReviewed = true;
        }
      });
    }

    // Set timing
    attempt.totalTimeSpent = timeTaken || Math.floor((new Date() - attempt.startTime) / 1000);

    // Ensure all answers have isCorrect set before submitting
    // Recalculate correctness for all answers to ensure accuracy
    attempt.answers.forEach((answer, index) => {
      if (answer.question && answer.question.options && answer.selectedOption !== undefined && answer.selectedOption !== null) {
        const selectedOptionIndex = parseInt(answer.selectedOption);
        const correctOption = answer.question.options.find(opt => opt.isCorrect);
        const selectedOption = answer.question.options[selectedOptionIndex];
        
        if (selectedOption && correctOption) {
          // Compare by index position if IDs don't match (for QuestionFile model)
          if (selectedOption._id && correctOption._id && selectedOption._id.equals(correctOption._id)) {
            answer.isCorrect = true;
            answer.marksObtained = answer.question.marks || 2;
          } else if (selectedOptionIndex === answer.question.options.findIndex(opt => opt.isCorrect)) {
            // Fallback: compare by index position
            answer.isCorrect = true;
            answer.marksObtained = answer.question.marks || 2;
          } else {
            answer.isCorrect = false;
            answer.marksObtained = -0.33 * (answer.question.marks || 2);
          }
        } else {
          answer.isCorrect = false;
          answer.marksObtained = 0;
        }
      } else {
        // No answer selected or question not found
        answer.isCorrect = false;
        answer.marksObtained = 0;
        answer.isSkipped = true;
      }
    });

    // Submit the attempt (this will call calculateScore internally)
    await attempt.submit();

    // Calculate subject-wise and difficulty-wise scores
    // await attempt.calculateSubjectWiseScore();

    console.log('✅ Test submitted successfully:', {
      attemptId: attempt.attemptId,
      status: attempt.status,
      totalAnswers: attempt.answers.length,
      correctAnswers: attempt.correctAnswers,
      percentage: attempt.percentage
    });

    // Prepare result data
    const result = {
      id: attempt._id,
      attemptId: attempt.attemptId,
      testId: attempt.test,
      userId: attempt.student,
      score: attempt.correctAnswers,
      percentage: attempt.percentage,
      totalQuestions: attempt.answers.length,
      correctAnswers: attempt.correctAnswers,
      incorrectAnswers: attempt.incorrectAnswers,
      unattempted: attempt.skippedQuestions,
      timeTaken: attempt.totalTimeSpent,
      detailedResults: attempt.answers.map((answer, index) => {
        // Debug: Log question data in submitTestAttempt
        console.log(`🔍 Submit Question ${index} data:`, {
          questionId: answer.question?._id,
          questionText: answer.question?.questionText,
          topic: answer.question?.topic,
          difficulty: answer.question?.difficulty,
          hasOptions: !!answer.question?.options,
          optionsCount: answer.question?.options?.length
        });

        return {
          questionIndex: index,
          question: answer.question?.questionText || "Question not found",
          userAnswer: answer.selectedOption ? parseInt(answer.selectedOption) : undefined,
          correctAnswer: answer.question?.options?.findIndex(opt => opt.isCorrect) ?? -1,
          isCorrect: answer.isCorrect,
          options: answer.question?.options?.map(opt => ({
            text: opt.text,
            isCorrect: opt.isCorrect
          })) || [],
          // subject: answer.question?.subject || "Unknown",
          topic: answer.question?.topic || "Unknown",
          difficulty: answer.question?.difficulty || "Unknown",
          explanation: answer.question?.explanation || ""
        };
      }),
      completedAt: attempt.submittedAt,
      // subjectWiseScore: attempt.subjectWiseScore,
      difficultyWiseScore: attempt.difficultyWiseScore
    };

    return sendSuccess(res, "Test submitted successfully", result);
  } catch (error) {
    next(error);
  }
};

// Get student's test attempts
exports.getMyTestAttempts = async (req, res, next) => {
  try {
    const attempts = await TestAttempt.find({ student: req.user.id })
      .populate('test', 'title difficulty')
      .select('attemptId status startTime endTime totalMarksObtained percentage correctAnswers incorrectAnswers')
      .sort({ createdAt: -1 });

    return sendSuccess(res, "Test attempts fetched successfully", attempts);
  } catch (error) {
    next(error);
  }
};

// Get specific test attempt details
exports.getTestAttemptById = async (req, res, next) => {
  try {
    const { attemptId } = req.params;

    const attempt = await TestAttempt.findOne({ attemptId: attemptId })
      .populate('test', 'title difficulty');

    if (!attempt) {
      throw new ApiError("Test attempt not found", httpStatus.NOT_FOUND);
    }

    // Check access permissions
    if (req.user.role === 'Student' && attempt.student._id.toString() !== req.user.id) {
      throw new ApiError("Not authorized", httpStatus.FORBIDDEN);
    }

    return sendSuccess(res, "Test attempt fetched successfully", attempt);
  } catch (error) {
    next(error);
  }
};

// Get test results for a specific attempt
exports.getTestResult = async (req, res, next) => {
  try {
    const { attemptId } = req.params;

    const attempt = await TestAttempt.findOne({ attemptId: attemptId })
      .populate('test', 'title difficulty');

    if (!attempt) {
      throw new ApiError("Test attempt not found", httpStatus.NOT_FOUND);
    }

    // Check access permissions
    if (req.user.role === 'Student' && attempt.student.toString() !== req.user.id) {
      throw new ApiError("Not authorized", httpStatus.FORBIDDEN);
    }

    // Get the test to determine the source type
    const test = await Test.findById(attempt.test);
    if (!test) {
      throw new ApiError("Test not found", httpStatus.NOT_FOUND);
    }

    // Determine which model to use based on the test's questions
    const isFileUploadTest = test.questions.some(q => q.model === 'QuestionFile');

    let detailedResults = [];

    if (isFileUploadTest) {
      // For file upload tests, populate from QuestionFile model
      const QuestionFile = require("../../../models/questionFile.model");

      for (let i = 0; i < attempt.answers.length; i++) {
        const answer = attempt.answers[i];
        const question = await QuestionFile.findById(answer.question);

        // Debug: Log question data to see what's available
        console.log(`🔍 File Question ${i} data:`, {
          questionId: question?._id,
          questionText: question?.questionText,
          topic: question?.topic,
          difficulty: question?.difficulty,
          hasOptions: !!question?.options,
          optionsCount: question?.options?.length
        });

        detailedResults.push({
          questionIndex: i,
          question: question?.questionText || "Question not found",
          userAnswer: answer.selectedOption ? parseInt(answer.selectedOption) : undefined,
          correctAnswer: question?.options?.findIndex(opt => opt.isCorrect) ?? -1,
          isCorrect: answer.isCorrect,
          options: question?.options?.map(opt => ({
            text: opt.text,
            isCorrect: opt.isCorrect
          })) || [],
          // subject: question?.subject || "Unknown",
          topic: question?.topic || "Unknown",
          difficulty: question?.difficulty || "Unknown",
          explanation: question?.explanation || ""
        });
      }
    } else {
      // For regular tests, populate from Question model
      const Question = require("../../../models/question.model");

      for (let i = 0; i < attempt.answers.length; i++) {
        const answer = attempt.answers[i];
        const question = await Question.findById(answer.question);

        // Debug: Log question data to see what's available
        console.log(`🔍 Regular Question ${i} data:`, {
          questionId: question?._id,
          questionText: question?.questionText,
          topic: question?.topic,
          difficulty: question?.difficulty,
          hasOptions: !!question?.options,
          optionsCount: question?.options?.length
        });

        detailedResults.push({
          questionIndex: i,
          question: question?.questionText || "Question not found",
          userAnswer: answer.selectedOption ? parseInt(answer.selectedOption) : undefined,
          correctAnswer: question?.options?.findIndex(opt => opt.isCorrect) ?? -1,
          isCorrect: answer.isCorrect,
          options: question?.options?.map(opt => ({
            text: opt.text,
            isCorrect: opt.isCorrect
          })) || [],
          // subject: question?.subject || "Unknown",
          topic: question?.topic || "Unknown",
          difficulty: question?.difficulty || "Unknown",
          explanation: question?.explanation || ""
        });
      }
    }

    const result = {
      id: attempt._id,
      attemptId: attempt.attemptId,
      testId: attempt.test._id,
      testTitle: attempt.test.title,
      userId: attempt.student,
      score: attempt.correctAnswers,
      percentage: attempt.percentage,
      totalQuestions: attempt.answers.length,
      correctAnswers: attempt.correctAnswers,
      incorrectAnswers: attempt.incorrectAnswers,
      unattempted: attempt.skippedQuestions,
      timeTaken: attempt.totalTimeSpent,
      detailedResults,
      completedAt: attempt.submittedAt,
      // subjectWiseScore: attempt.subjectWiseScore,
      difficultyWiseScore: attempt.difficultyWiseScore
    };

    return sendSuccess(res, "Test result fetched successfully", result);
  } catch (error) {
    next(error);
  }
};

// Debug: Get all test attempts (including in-progress) for current student
exports.getAllMyAttempts = async (req, res, next) => {
  try {
    const allAttempts = await TestAttempt.find({ student: req.user.id })
      .populate('test', 'title difficulty')
      .sort({ createdAt: -1 });

    console.log('🔍 All attempts for user:', {
      userId: req.user.id,
      totalAttempts: allAttempts.length,
      attempts: allAttempts.map(a => ({
        attemptId: a.attemptId,
        testTitle: a.test?.title,
        status: a.status,
        submittedAt: a.submittedAt,
        createdAt: a.createdAt
      }))
    });

    return sendSuccess(res, "All attempts fetched successfully", allAttempts);
  } catch (error) {
    next(error);
  }
};

// Get all test results for current student
exports.getMyTestResults = async (req, res, next) => {
  try {
    const attempts = await TestAttempt.find({
      student: req.user.id,
      status: { $in: ['Completed', 'Submitted'] }, // Only return completed/submitted attempts
      submittedAt: { $exists: true, $ne: null } // Ensure submittedAt exists
    })
      .populate('test', 'title difficulty')
      .select('attemptId test totalMarksObtained percentage correctAnswers incorrectAnswers skippedQuestions totalTimeSpent submittedAt answers')
      .sort({ submittedAt: -1 });

    console.log('📊 Retrieved test results (initial):', {
      userId: req.user.id,
      totalAttempts: attempts.length,
      attempts: attempts.map(a => ({
        attemptId: a.attemptId,
        testTitle: a.test?.title,
        status: a.status,
        percentage: a.percentage,
        correctAnswers: a.correctAnswers,
        incorrectAnswers: a.incorrectAnswers,
        skippedQuestions: a.skippedQuestions,
        totalAnswers: a.answers?.length || 0
      }))
    });

    // Recalculate scores for attempts that have incorrect calculations (all zeros but have answers)
    for (const attempt of attempts) {
      const hasAnswers = attempt.answers && attempt.answers.length > 0;
      const allZeros = attempt.correctAnswers === 0 && attempt.incorrectAnswers === 0 && attempt.skippedQuestions === 0;
      
      if (hasAnswers && allZeros && attempt.status === 'Submitted') {
        console.log(`⚠️ Found attempt ${attempt.attemptId} with incorrect calculations, recalculating...`);
        try {
          // Populate questions and recalculate
          const Question = require("../../../models/question.model");
          const QuestionFile = require("../../../models/questionFile.model");
          
          for (let i = 0; i < attempt.answers.length; i++) {
            const answer = attempt.answers[i];
            if (answer.model === 'QuestionFile') {
              const question = await QuestionFile.findById(answer.question);
              if (question) answer.question = question;
            } else {
              const question = await Question.findById(answer.question);
              if (question) answer.question = question;
            }
          }
          
          // Recalculate scores using the same logic as submit
          attempt.answers.forEach((answer) => {
            if (answer.question && answer.question.options && answer.selectedOption !== undefined && answer.selectedOption !== null) {
              const selectedOptionIndex = parseInt(answer.selectedOption);
              const correctOptionIndex = answer.question.options.findIndex(opt => opt.isCorrect);
              
              if (selectedOptionIndex === correctOptionIndex) {
                answer.isCorrect = true;
                answer.marksObtained = answer.question.marks || 2;
              } else {
                answer.isCorrect = false;
                answer.marksObtained = -0.33 * (answer.question.marks || 2);
              }
            } else {
              answer.isCorrect = false;
              answer.marksObtained = 0;
              answer.isSkipped = true;
            }
          });
          
          await attempt.calculateScore();
          console.log(`✅ Recalculated scores for attempt ${attempt.attemptId}`);
        } catch (recalcError) {
          console.error(`❌ Failed to recalculate attempt ${attempt.attemptId}:`, recalcError);
        }
      }
    }

    // Refresh attempts after recalculation
    const refreshedAttempts = await TestAttempt.find({
      student: req.user.id,
      status: { $in: ['Completed', 'Submitted'] },
      submittedAt: { $exists: true, $ne: null }
    })
      .populate('test', 'title difficulty')
      .select('attemptId test totalMarksObtained percentage correctAnswers incorrectAnswers skippedQuestions totalTimeSpent submittedAt answers')
      .sort({ submittedAt: -1 });

    console.log('📊 Retrieved test results:', {
      userId: req.user.id,
      totalAttempts: refreshedAttempts.length,
      attempts: refreshedAttempts.map(a => ({
        attemptId: a.attemptId,
        testTitle: a.test?.title,
        status: a.status,
        percentage: a.percentage,
        correctAnswers: a.correctAnswers,
        incorrectAnswers: a.incorrectAnswers,
        skippedQuestions: a.skippedQuestions,
        totalAnswers: a.answers?.length || 0
      }))
    });

    const results = refreshedAttempts.map(attempt => {
      // Calculate total questions from answers array if counts are 0
      const totalAnswers = attempt.answers?.length || 0;
      const calculatedCorrect = attempt.correctAnswers || 0;
      const calculatedIncorrect = attempt.incorrectAnswers || 0;
      const calculatedSkipped = attempt.skippedQuestions || 0;
      
      // If all counts are 0 but we have answers, use answers length
      let totalQuestions = calculatedCorrect + calculatedIncorrect + calculatedSkipped;
      if (totalQuestions === 0 && totalAnswers > 0) {
        totalQuestions = totalAnswers;
      }
      
      return {
        id: attempt._id,
        attemptId: attempt.attemptId,
        testId: attempt.test?._id,
        testTitle: attempt.test?.title,
        userId: attempt.student,
        score: calculatedCorrect,
        percentage: attempt.percentage || 0,
        totalQuestions: totalQuestions || totalAnswers,
        correctAnswers: calculatedCorrect,
        incorrectAnswers: calculatedIncorrect,
        unattempted: calculatedSkipped,
        timeTaken: attempt.totalTimeSpent || 0,
        completedAt: attempt.submittedAt
      };
    });

    return sendSuccess(res, "Test results fetched successfully", results);
  } catch (error) {
    next(error);
  }
};

// Get test attempt history for a specific test
exports.getTestAttemptHistory = async (req, res, next) => {
  try {
    const { testId } = req.params;

    const attempts = await TestAttempt.find({
      test: testId,
      student: req.user.id,
      status: { $in: ['Completed', 'Submitted'] }
    })
      .select('attemptId attemptNumber totalMarksObtained percentage correctAnswers incorrectAnswers totalTimeSpent submittedAt')
      .sort({ attemptNumber: -1 });

    return sendSuccess(res, "Test attempt history fetched successfully", attempts);
  } catch (error) {
    next(error);
  }
};

// Admin: Get all test attempts
exports.getAllTestAttempts = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, status, testId } = req.query;

    const filters = {};
    if (status) filters.status = status;
    if (testId) filters.test = testId;

    const attempts = await TestAttempt.find(filters)
      .populate('test', 'title difficulty')
      .populate('student', 'fullName email studentId')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await TestAttempt.countDocuments(filters);

    return sendSuccess(res, "Test attempts fetched successfully", {
      attempts,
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

// Admin: Get test attempts by test
exports.getTestAttemptsByTest = async (req, res, next) => {
  try {
    const { testId } = req.params;

    const attempts = await TestAttempt.find({ test: testId })
      .populate('student', 'fullName email studentId batch course')
      .select('attemptId attemptNumber status startTime endTime totalMarksObtained percentage correctAnswers incorrectAnswers')
      .sort({ totalMarksObtained: -1 });

    return sendSuccess(res, "Test attempts fetched successfully", attempts);
  } catch (error) {
    next(error);
  }
};
