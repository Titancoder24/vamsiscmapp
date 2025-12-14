const QuestionService = require("../services/question.service");
const { sendSuccess, ApiError } = require("../../../utils/response");
const httpStatus = require("../../../constants/httpStatus");
const multer = require('multer');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 30 * 1024 * 1024 } }); // 30MB


exports.upload = upload; // Export for use in routes

// Generate MCQ from text content
exports.generateMCQFromText = async (req, res, next) => {
  try {
    console.log('🎯 MCQ Generation Request:', {
      user: { id: req.user?.id, email: req.user?.email, role: req.user?.role },
      body: req.body
    });

    const {
      // subject,
      topic,
      difficulty = 'Medium',
      numQuestions = 1,
      sourceContent,
      includeCurrentAffairs = false,
      singleCorrectOnly = true,
      avoidDuplicate = true,
      language = 'English'
    } = req.body;

    if (!topic || !sourceContent) {
      console.log('❌ Missing required fields:', { topic: !!topic, sourceContent: !!sourceContent });
      throw new ApiError("topic, and source content are required", httpStatus.BAD_REQUEST);
    }

    const contentData = {
      // subject,
      topic,
      difficulty,
      numQuestions: parseInt(numQuestions),
      sourceContent,
      sourceType: 'Text',
      includeCurrentAffairs: Boolean(includeCurrentAffairs),
      singleCorrectOnly: Boolean(singleCorrectOnly),
      avoidDuplicate: Boolean(avoidDuplicate),
      language
    };

    const questions = await QuestionService.generateMCQFromContent(contentData, req.user.id, req.user.role);

    // Clean up response data for frontend
    const cleanedQuestions = questions.map(q => ({
      _id: q._id,
      questionId: q.questionId,
      questionText: q.questionText,
      // subject: q.subject,
      topic: q.topic,
      difficulty: q.difficulty,
      options: q.options.map(opt => ({
        text: opt.text,
        isCorrect: opt.isCorrect,
        _id: opt._id
      })),
      explanation: q.explanation,
      marks: q.marks,
      type: q.type
    }));

    return sendSuccess(res, "MCQs generated successfully", {
      questions: cleanedQuestions,
      count: cleanedQuestions.length,
      generatedFrom: 'text'
    });
  } catch (error) {
    next(error);
  }
};


// Get page images for a specific file
exports.getPageImages = async (req, res, next) => {
  try {
    const { s3Url } = req.query;
    const language = req.query.language || 'English';
    
    if (!s3Url) {
      return sendError(res, "S3 URL is required", httpStatus.BAD_REQUEST);
    }

    const PdfPageImage = require('../../../models/pdfPageImage.model');
    
    // Find page images for this file, filtered by language
    const pageImages = await PdfPageImage.find({
      originalFile: s3Url,
      detectedLanguage: language,
      processingStatus: 'Completed'
    }).sort({ pageNumber: 1 });

    return sendSuccess(res, "Page images fetched successfully", {
      pageImages: pageImages.map(img => ({
        pageNumber: img.pageNumber,
        imageUrl: img.imageUrl,
        language: img.detectedLanguage,
        questionsFound: img.questionsFound
      })),
      totalPages: pageImages.length
    });

  } catch (error) {
    console.error('❌ Failed to fetch page images:', error);
    next(error);
  }
};

// Generate presigned URL for viewing uploaded files
exports.generatePresignedUrl = async (req, res, next) => {
  try {
    const { s3Url } = req.body;
    
    console.log('🔗 Generating presigned URL for:', s3Url);
    
    if (!s3Url) {
      return sendError(res, "S3 URL is required", httpStatus.BAD_REQUEST);
    }

    const { getPresignedUrl } = require('../../../utils/s3Upload');
    
    try {
      const presignedUrl = await getPresignedUrl(s3Url, 3600); // 1 hour expiration
      
      console.log('✅ Presigned URL generated successfully');
      return sendSuccess(res, "Presigned URL generated successfully", {
        presignedUrl: presignedUrl
      });
    } catch (error) {
      console.error('❌ Failed to generate presigned URL:', error);
      console.error('❌ Error details:', {
        message: error.message,
        code: error.code,
        statusCode: error.statusCode
      });
      
      // Return error instead of fallback to original URL
      return sendError(res, `Failed to generate presigned URL: ${error.message}`, httpStatus.INTERNAL_SERVER_ERROR);
    }

  } catch (error) {
    console.error('❌ Presigned URL generation error:', error);
    next(error);
  }
};

// Serve PDF file from MongoDB
exports.servePdfFile = async (req, res, next) => {
  try {
    const { testId } = req.params;
    
    console.log('📄 Serving PDF file for test:', testId);
    
    if (!testId) {
      return sendError(res, "Test ID is required", httpStatus.BAD_REQUEST);
    }

    const PdfFile = require('../../../models/pdfFile.model');
    
    try {
      // Find PDF file by test ID
      const pdfFile = await PdfFile.findOne({ testId: testId });
      
      if (!pdfFile) {
        return sendError(res, "PDF file not found for this test", httpStatus.NOT_FOUND);
      }
      
      console.log('📄 PDF file found:', pdfFile.originalName);
      console.log('📄 File size:', pdfFile.fileSize, 'bytes');
      
      // Extract base64 content from data URI
      const base64Data = pdfFile.fileContent.split(',')[1];
      const fileBuffer = Buffer.from(base64Data, 'base64');
      
      // Set appropriate headers for PDF viewing
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `inline; filename="${pdfFile.originalName}"`);
      res.setHeader('Content-Length', fileBuffer.length);
      res.setHeader('Cache-Control', 'public, max-age=3600'); // Cache for 1 hour
      
      console.log('✅ PDF file served successfully');
      
      // Send the file
      res.send(fileBuffer);
      
    } catch (error) {
      console.error('❌ Failed to serve PDF file:', error);
      return sendError(res, `Failed to serve PDF file: ${error.message}`, httpStatus.INTERNAL_SERVER_ERROR);
    }

  } catch (error) {
    console.error('❌ PDF serve error:', error);
    next(error);
  }
};

// Download file from S3
exports.downloadFile = async (req, res, next) => {
  try {
    const { s3Url } = req.query;
    
    console.log('📥 Download request for:', s3Url);
    
    if (!s3Url) {
      return sendError(res, "S3 URL is required", httpStatus.BAD_REQUEST);
    }

    const { getFileFromS3 } = require('../../../utils/s3Upload');
    
    try {
      // Extract key from S3 URL
      const url = new URL(s3Url);
      const key = url.pathname.substring(1); // Remove leading slash
      
      console.log('🔑 Extracting file from S3 key:', key);
      
      // Get file from S3
      const fileBuffer = await getFileFromS3(key);
      
      // Validate file buffer
      if (!fileBuffer || fileBuffer.length === 0) {
        throw new Error('File buffer is empty or invalid');
      }
      
      console.log('📄 File buffer validation passed, size:', fileBuffer.length, 'bytes');
      
      // Extract filename from the key
      const filename = key.split('/').pop() || 'downloaded-file';
      
      // Determine content type based on file extension
      const fileExtension = filename.split('.').pop()?.toLowerCase();
      let contentType = 'application/octet-stream';
      
      switch (fileExtension) {
        case 'pdf':
          contentType = 'application/pdf';
          break;
        case 'jpg':
        case 'jpeg':
          contentType = 'image/jpeg';
          break;
        case 'png':
          contentType = 'image/png';
          break;
        case 'doc':
          contentType = 'application/msword';
          break;
        case 'docx':
          contentType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
          break;
        case 'txt':
          contentType = 'text/plain';
          break;
        default:
          contentType = 'application/octet-stream';
      }
      
      console.log('📄 File type detected:', contentType);
      console.log('📄 File size:', fileBuffer.length, 'bytes');
      
      // Set appropriate headers for file download
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', fileBuffer.length);
      
      console.log('✅ File downloaded successfully, size:', fileBuffer.length, 'bytes');
      
      // Send the file
      res.send(fileBuffer);
      
    } catch (error) {
      console.error('❌ Failed to download file:', error);
      console.error('❌ Error details:', {
        message: error.message,
        code: error.code,
        statusCode: error.statusCode
      });
      
      return sendError(res, `Failed to download file: ${error.message}`, httpStatus.INTERNAL_SERVER_ERROR);
    }

  } catch (error) {
    console.error('❌ File download error:', error);
    next(error);
  }
};

// Test AWS S3 connection and permissions
exports.testS3Connection = async (req, res, next) => {
  try {
    const AWS = require('aws-sdk');
    
    console.log('🔍 Testing AWS S3 connection...');
    console.log('📋 AWS Region:', process.env.AWS_REGION);
    console.log('📋 S3 Bucket:', process.env.S3_BUCKET_NAME);
    console.log('📋 Access Key ID:', process.env.AWS_ACCESS_KEY_ID ? 'Set' : 'Not Set');
    console.log('📋 Secret Key:', process.env.AWS_SECRET_ACCESS_KEY ? 'Set' : 'Not Set');
    
    const s3 = new AWS.S3({
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      region: process.env.AWS_REGION,
    });
    
    // Test bucket access
    const bucketParams = {
      Bucket: process.env.S3_BUCKET_NAME,
      MaxKeys: 1
    };
    
    try {
      const result = await s3.listObjectsV2(bucketParams).promise();
      console.log('✅ S3 bucket access successful');
      
      return sendSuccess(res, "S3 connection test successful", {
        bucketName: process.env.S3_BUCKET_NAME,
        region: process.env.AWS_REGION,
        objectCount: result.KeyCount,
        hasCredentials: !!(process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY)
      });
    } catch (error) {
      console.error('❌ S3 bucket access failed:', error);
      
      return sendError(res, `S3 bucket access failed: ${error.message}`, httpStatus.INTERNAL_SERVER_ERROR);
    }
    
  } catch (error) {
    console.error('❌ S3 connection test error:', error);
    next(error);
  }
};

exports.generateMCQFromFile = async (req, res, next) => {
  try {
    if (!req.file) {
      return sendError(res, "No file uploaded", httpStatus.BAD_REQUEST);
    }

    console.log('🔄 Starting file processing for:', req.file.originalname);
    
    // Extract language from form data
    const language = req.body.language || 'English';
    
    const { questions, count, s3Url, pageImages, pdfFileId } = await QuestionService.generateMCQsFromFile(
      req.file,
      req.user.id,
      req.user.role,
      { language }
    );

    console.log('✅ File processing completed successfully');
    return sendSuccess(res, "Questions generated successfully", {
      questions: questions,
      count: questions.length,
      s3Url: s3Url,
      pageImages: pageImages || [],
      pdfFileId: pdfFileId
    });

  } catch (error) {
    console.error('❌ File processing failed:', error);
    next(error);
  }
};

exports.getQuestions = async (req, res, next) => {
  try {
    const filters = {
      // subject: req.query.subject,
      topic: req.query.topic,
      difficulty: req.query.difficulty,
      type: req.query.type,
      status: req.query.status,
      language: req.query.language, // Add language filter
      search: req.query.search,
      tags: req.query.tags,
      generatedBy: req.query.generatedBy,
      isValidated: req.query.isValidated === 'true' ? true : req.query.isValidated === 'false' ? false : undefined
    };

    // Students can only see their own questions unless they're accessing public/validated questions
    if (req.user.role === 'Student') {
      // If no specific generatedBy filter is provided, default to user's own questions
      if (!filters.generatedBy) {
        filters.generatedBy = req.user.id;
      }
      // Students can only access their own questions or validated public questions
      else if (filters.generatedBy !== req.user.id) {
        filters.isValidated = true; // Only allow access to validated questions from others
        filters.status = 'Published'; // Only published questions
      }
    }

    // Remove undefined values
    Object.keys(filters).forEach(key => filters[key] === undefined && delete filters[key]);

    console.log(`🔍 Question filters for ${req.user.role}:`, filters);

    const questions = await QuestionService.getQuestions(filters);

    return sendSuccess(res, "Questions fetched successfully", {
      questions,
      count: questions.length,
      filters: filters,
      userRole: req.user.role
    });
  } catch (error) {
    next(error);
  }
};

// Get questions created by current user
exports.getMyQuestions = async (req, res, next) => {
  try {
    const filters = {
      ...req.query,
      generatedBy: req.user.id
    };

    console.log(`🔍 Fetching questions for user ${req.user.id} (${req.user.role}):`, filters);

    const questions = await QuestionService.getQuestions(filters);

    // Clean up response data for frontend
    const cleanedQuestions = questions.map(q => ({
      _id: q._id,
      questionId: q.questionId,
      questionText: q.questionText,
      // subject: q.subject,
      topic: q.topic,
      difficulty: q.difficulty,
      options: q.options.map(opt => ({
        text: opt.text,
        isCorrect: opt.isCorrect,
        _id: opt._id
      })),
      explanation: q.explanation,
      marks: q.marks,
      type: q.type,
      sourceType: q.sourceType, // Include sourceType for filtering Daily News MCQs
      sourceContent: q.sourceContent, // Include sourceContent for filtering
      createdAt: q.createdAt // Include createdAt for sorting
    }));

    return sendSuccess(res, "Your questions fetched successfully", {
      questions: cleanedQuestions,
      count: cleanedQuestions.length
    });
  } catch (error) {
    next(error);
  }
};

// Get all questions for admin (including student-generated ones)
exports.getAllQuestionsForAdmin = async (req, res, next) => {
  try {
    const filters = {
      // subject: req.query.subject,
      topic: req.query.topic,
      difficulty: req.query.difficulty,
      type: req.query.type,
      status: req.query.status,
      language: req.query.language, // Add language filter
      search: req.query.search,
      tags: req.query.tags,
      generatedBy: req.query.generatedBy,
      isValidated: req.query.isValidated === 'true' ? true : req.query.isValidated === 'false' ? false : undefined,
      generatedByModel: req.query.generatedByModel, // Filter by Student or User
      sourceFile: req.query.sourceFile // Filter by file URL
    };

    // Remove undefined values
    Object.keys(filters).forEach(key => filters[key] === undefined && delete filters[key]);

    console.log(`🔍 Admin fetching all questions with filters:`, filters);

    const questions = await QuestionService.getQuestions(filters);

    // Group questions by source for better admin overview
    const questionsBySource = {
      studentGenerated: questions.filter(q => q.generatedByModel === 'Student'),
      adminGenerated: questions.filter(q => q.generatedByModel === 'User'),
      total: questions.length
    };

    // Group questions by language
    const questionsByLanguage = {
      English: questions.filter(q => q.language === 'English').length,
      Hindi: questions.filter(q => q.language === 'Hindi').length,
      Bilingual: questions.filter(q => q.language === 'Bilingual').length,
      Other: questions.filter(q => q.language === 'Other' || !q.language).length
    };

    return sendSuccess(res, "All questions fetched successfully", {
      questions,
      count: questions.length,
      breakdown: {
        studentGenerated: questionsBySource.studentGenerated.length,
        adminGenerated: questionsBySource.adminGenerated.length,
        total: questionsBySource.total,
        byLanguage: questionsByLanguage // Add language breakdown
      },
      filters: filters
    });
  } catch (error) {
    next(error);
  }
};

// Get all files that have questions
exports.getFilesWithQuestions = async (req, res, next) => {
  try {
    const files = await QuestionService.getFilesWithQuestions();
    return sendSuccess(res, "Files with questions retrieved successfully", { files });
  } catch (error) {
    console.error('Error getting files with questions:', error);
    next(error);
  }
};

// Get question by ID
exports.getQuestionById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const question = await QuestionService.getQuestionById(id);

    return sendSuccess(res, "Question fetched successfully", question);
  } catch (error) {
    next(error);
  }
};

// Create manual question
exports.createQuestion = async (req, res, next) => {
  try {
    console.log('🎯 Create Question Request:', {
      user: req.user,
      bodyKeys: Object.keys(req.body)
    });

    const questionData = req.body;
    const question = await QuestionService.createQuestion(questionData, req.user.id, req.user.role);

    return sendSuccess(res, "Question created successfully", question, httpStatus.CREATED);
  } catch (error) {
    console.error('❌ Create question error:', error.message);
    next(error);
  }
};

// Update question
exports.updateQuestion = async (req, res, next) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const question = await QuestionService.updateQuestion(id, updateData, req.user.id);

    return sendSuccess(res, "Question updated successfully", question);
  } catch (error) {
    next(error);
  }
};

// Delete question
exports.deleteQuestion = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await QuestionService.deleteQuestion(id, req.user.id);

    return sendSuccess(res, "Question deleted successfully", result);
  } catch (error) {
    next(error);
  }
};

// Validate question (Admin/Teacher only)
exports.validateQuestion = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isValid, notes = '' } = req.body;

    if (typeof isValid !== 'boolean') {
      throw new ApiError("isValid must be a boolean", httpStatus.BAD_REQUEST);
    }

    const question = await QuestionService.validateQuestion(id, req.user.id, isValid, notes);

    return sendSuccess(res, `Question ${isValid ? 'validated' : 'rejected'} successfully`, question);
  } catch (error) {
    next(error);
  }
};

// Get questions for test creation
exports.getQuestionsForTest = async (req, res, next) => {
  try {
    const {
      // subject,
      topics,
      difficulty,
      count = 10,
      excludeQuestions = []
    } = req.body;

    // if (!subject) {
    //   throw new ApiError("Subject is required", httpStatus.BAD_REQUEST);
    // }

    const criteria = {
      // subject,
      topics: topics ? (Array.isArray(topics) ? topics : [topics]) : [],
      difficulty,
      count: parseInt(count),
      excludeQuestions: Array.isArray(excludeQuestions) ? excludeQuestions : []
    };

    const questions = await QuestionService.getQuestionsForTest(criteria);

    return sendSuccess(res, "Questions for test fetched successfully", {
      questions,
      count: questions.length,
      criteria
    });
  } catch (error) {
    next(error);
  }
};

// Bulk update questions
exports.bulkUpdateQuestions = async (req, res, next) => {
  try {
    const { questionIds, updateData } = req.body;

    if (!Array.isArray(questionIds) || questionIds.length === 0) {
      throw new ApiError("questionIds must be a non-empty array", httpStatus.BAD_REQUEST);
    }

    const result = await QuestionService.bulkUpdateQuestions(questionIds, updateData, req.user.id);

    return sendSuccess(res, "Questions updated successfully", result);
  } catch (error) {
    next(error);
  }
};

// Get question statistics
exports.getQuestionStats = async (req, res, next) => {
  try {
    const { userId } = req.query;

    // Determine which userId to use for stats
    let targetUserId;

    if (req.user.role === 'Admin' || req.user.role === 'Employee') {
      // Admin/Employee can see all stats (null) or specific user stats if userId provided
      targetUserId = userId || null; // null means all questions
    } else {
      // Students can only see their own stats
      targetUserId = req.user.id;
    }

    console.log(`📊 Fetching stats for: ${targetUserId || 'ALL USERS'} (requested by ${req.user.role})`);

    const stats = await QuestionService.getQuestionStats(targetUserId);

    return sendSuccess(res, "Question statistics fetched successfully", stats);
  } catch (error) {
    next(error);
  }
};
