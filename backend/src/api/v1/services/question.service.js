const Question = require("../../../models/question.model");
const QuestionFile = require("../../../models/questionFile.model");
const PdfFile = require("../../../models/pdfFile.model");
const { ApiError } = require("../../../utils/response");
const httpStatus = require("../../../constants/httpStatus");
const { getPrompt } = require("../../../config/prompts");
const aiService = require("../../../services/ai.service");
const { uploadFileToS3, getFileFromS3 } = require("../../../utils/s3Upload");
const { extractMCQsFromPDF, extractMCQsFromImage } = require("./pdfExtractor.service");

class QuestionService {
  // Generate MCQ from text/content
  static async generateMCQFromContent(contentData, userId, userRole = 'User') {
    const {
      // subject,
      topic,
      difficulty = 'Medium',
      numQuestions = 1,
      sourceContent,
      sourceType = 'Text',
      includeCurrentAffairs = false,
      singleCorrectOnly = true,
      avoidDuplicate = true,
      language = 'English'
    } = contentData;

    try {
      let generatedMCQs;

      try {
        // Get the appropriate prompt from centralized config
        // const promptType = includeCurrentAffairs ? 'CURRENT_AFFAIRS' : 'FROM_TEXT';
        const promptType = 'FROM_TEXT';
        const prompt = getPrompt('MCQ_GENERATION', promptType, {
          questionCount: numQuestions,
          // subject,
          difficulty,
          language,
          content: sourceContent,
          timeframe: includeCurrentAffairs ? 'last 6 months' : '',
          topics: includeCurrentAffairs ? 'government policies, international relations, economy' : ''
        });

        // Generate MCQs using AI service with centralized prompt
        const mcqResult = await aiService.generateMCQsWithPrompt(prompt, {
          sourceContent,
          // subject,
          topic,
          difficulty,
          numQuestions,
          includeCurrentAffairs,
          singleCorrectOnly,
          language
        });
        
        // Handle new return structure: { mcqs, tokenUsage }
        generatedMCQs = mcqResult.mcqs || mcqResult;
        const tokenUsage = mcqResult.tokenUsage;
      } catch (aiError) {
        console.error('🚨 AI service failed:', aiError.message);
        console.error('🔍 AI Error details:', {
          name: aiError.name,
          message: aiError.message,
          stack: aiError.stack?.split('\n').slice(0, 3).join('\n')
        });

        // Check if it's a configuration issue
        const aiService = require("../../../services/ai.service");
        if (!aiService.isConfigured()) {
          throw new ApiError(
            "AI service not configured. Please set OPENROUTERAI_API_KEY environment variable to generate MCQs. Mock data generation has been disabled for production quality.",
            httpStatus.SERVICE_UNAVAILABLE
          );
        }

        // Re-throw the original AI error for other issues
        throw new ApiError(
          `MCQ generation failed: ${aiError.message}. Please try again or contact support.`,
          httpStatus.INTERNAL_SERVER_ERROR
        );
      }

      // Generate AI-based topic from the generated questions
      let aiGeneratedTopic = topic;
      try {
        console.log('🤖 Generating AI-based topic from questions...');
        const questionTexts = generatedMCQs.map(q => q.questionText).join('\n\n');
        aiGeneratedTopic = await aiService.generateTestTitleFromQuestions(questionTexts, topic, language);
        console.log(`✅ AI-generated topic: "${aiGeneratedTopic}"`);
      } catch (error) {
        console.error('⚠️ AI topic generation failed, using original topic:', error.message);
        aiGeneratedTopic = topic;
      }

      const questions = [];
      const { saveTokenUsage } = require("../../../utils/tokenUsageTracker");

      for (const mcqData of generatedMCQs) {
        const questionData = {
          questionText: mcqData.questionText,
          type: 'MCQ',
          // subject: mcqData.subject || subject,
          topic: aiGeneratedTopic, // Use AI-generated topic
          difficulty: mcqData.difficulty || difficulty,
          language: mcqData.language || language,
          options: mcqData.options,
          explanation: mcqData.explanation,
          tags: [aiGeneratedTopic, mcqData.difficulty || difficulty],
          sourceType,
          sourceContent,
          generatedBy: userId,
          generatedByModel: userRole === 'Student' ? 'Student' : 'User',
          generationMethod: 'AI',
          isCurrentAffairs: includeCurrentAffairs,
          status: 'Draft'
        };

        const question = new Question(questionData);

        // Validate MCQ structure
        if (!question.validateMCQ()) {
          console.warn(`Skipping invalid MCQ: ${mcqData.questionText}`);
          continue;
        }

        await question.save();
        questions.push(question);
        
        // Save token usage for this question (use per-question token usage if available, otherwise divide total)
        if (tokenUsage && tokenUsage.totalTokens > 0) {
          const perQuestionTokens = {
            promptTokens: Math.floor(tokenUsage.promptTokens / generatedMCQs.length),
            completionTokens: Math.floor(tokenUsage.completionTokens / generatedMCQs.length),
            totalTokens: Math.floor(tokenUsage.totalTokens / generatedMCQs.length),
          };
          
          await saveTokenUsage({
            userId,
            userModel: userRole === 'Student' ? 'Student' : 'User',
            operationType: 'MCQ_GENERATION',
            resourceId: question._id,
            resourceModel: 'Question',
            tokenUsage: perQuestionTokens,
            model: require("../../../services/ai.service").model || 'unknown',
            metadata: {
              topic,
              difficulty,
              sourceType,
              questionIndex: questions.length,
            },
          });
        }
      }

      if (questions.length === 0) {
        throw new ApiError("No valid MCQs could be generated", httpStatus.BAD_REQUEST);
      }
      console.log('✅ Successfully generated questions from text (full):');
      console.dir(questions.map(q => q.toObject()), { depth: null, maxArrayLength: null });

      return questions;

    } catch (error) {
      console.error('AI MCQ generation failed:', error);
      throw error; // Re-throw the error instead of creating fallback
    }
  }

  static async generateMCQsFromFile(file, userId, userRole = "User", options = {}) {
    if (!file) {
      throw new ApiError("File is required", httpStatus.BAD_REQUEST);
    }

    const totalStartTime = Date.now();
    console.log(`\n${'='.repeat(60)}`);
    console.log(`🚀 STARTING MCQ GENERATION FROM FILE`);
    console.log(`   File: ${file.originalname}`);
    console.log(`   Size: ${(file.size / 1024 / 1024).toFixed(2)} MB`);
    console.log(`${'='.repeat(60)}\n`);

    try {
      const uploadStartTime = Date.now();
      
      // Step 1: Upload file to S3
      const s3Url = await uploadFileToS3(file);
      
      const uploadEndTime = Date.now();
      console.log(`⏱️  S3 upload time: ${((uploadEndTime - uploadStartTime) / 1000).toFixed(2)}s`);

      // Step 2: Get file buffer from S3
      const downloadStartTime = Date.now();
      const key = s3Url.split(".amazonaws.com/")[1]; // extract object key
      const fileBuffer = await getFileFromS3(key);
      const downloadEndTime = Date.now();
      console.log(`⏱️  S3 download time: ${((downloadEndTime - downloadStartTime) / 1000).toFixed(2)}s`);

      // Step 3: Extract MCQs from file (PDF or Image)
      let mcqs;
      const fileExtension = file.originalname.toLowerCase().split('.').pop();
      const language = options.language || 'English';
      
      const extractionStartTime = Date.now();
      let pageImages = [];
      if (fileExtension === 'pdf') {
        console.log('📄 Processing PDF file...');
        const result = await extractMCQsFromPDF(fileBuffer, { 
          language, 
          originalFileUrl: s3Url,
          userId: userId
        });
        mcqs = result.questions;
        pageImages = result.pageImages || [];
      } else if (['jpg', 'jpeg', 'png', 'gif', 'bmp'].includes(fileExtension)) {
        console.log('🖼️ Processing image file...');
        mcqs = await extractMCQsFromImage(fileBuffer, file.originalname, { language });
      } else {
        throw new ApiError(`Unsupported file type: ${fileExtension}. Please upload PDF or image files (JPG, PNG, GIF, BMP).`, httpStatus.BAD_REQUEST);
      }
      const extractionEndTime = Date.now();
      console.log(`⏱️  Total extraction time: ${((extractionEndTime - extractionStartTime) / 1000).toFixed(2)}s`);

      if (!mcqs || mcqs.length === 0) {
        throw new ApiError("No valid MCQs found in the uploaded file", httpStatus.BAD_REQUEST);
      }
      
      // Step 4: Save PDF file to MongoDB for viewing (only for PDF files)
      let pdfFileId = null;
      if (fileExtension === 'pdf') {
        console.log('💾 Saving PDF file to MongoDB for viewing...');
        const pdfFileContent = `data:application/pdf;base64,${fileBuffer.toString('base64')}`;
        
        const pdfFile = new PdfFile({
          originalName: file.originalname,
          fileContent: pdfFileContent,
          fileSize: fileBuffer.length,
          mimeType: 'application/pdf',
          uploadedBy: userId,
          processingStatus: 'Completed'
        });
        
        await pdfFile.save();
        pdfFileId = pdfFile._id;
        console.log('✅ PDF file saved to MongoDB:', pdfFileId);
      }

      // Step 4: Filter questions by language and validate completeness
      let filteredMCQs = mcqs;
      if (language && language !== 'English') {
        console.log(`🔍 Filtering ${mcqs.length} questions for ${language} language only...`);
        const filteringStartTime = Date.now();
        
        // Filter questions that are already in the target language
        filteredMCQs = mcqs.filter(mcq => {
          const questionLanguage = mcq.language || 'English';
          return questionLanguage === language;
        });
        
        const filteringEndTime = Date.now();
        console.log(`⏱️  Language filtering time: ${((filteringEndTime - filteringStartTime) / 1000).toFixed(2)}s`);
        console.log(`✅ Filtered to ${filteredMCQs.length} questions in ${language} language`);
        console.log(`📊 Filtered out ${mcqs.length - filteredMCQs.length} questions in other languages`);
      }

      // Step 5: Validate question completeness
      console.log(`🔍 Validating question completeness...`);
      const validationStartTime = Date.now();
      
      const validatedMCQs = filteredMCQs.filter(mcq => {
        // Check if question has incomplete statements
        const questionText = mcq.questionText || '';
        const options = mcq.options || [];
        
        // Check for incomplete statement-based questions
        const hasStatementOptions = options.some(opt => 
          opt.text && (
            opt.text.includes('केवल 1') || opt.text.includes('केवल 2') || 
            opt.text.includes('1 और 2') || opt.text.includes('न तो 1') ||
            opt.text.includes('केवल I') || opt.text.includes('केवल II') ||
            opt.text.includes('I और II') || opt.text.includes('न तो I') ||
            opt.text.includes('Only 1') || opt.text.includes('Only 2') ||
            opt.text.includes('Both 1') || opt.text.includes('Neither 1')
          )
        );
        
        if (hasStatementOptions) {
          // Enhanced statement validation for Hindi
          const hasStatement1 = questionText.includes('1.') || questionText.includes('1)') || 
                               questionText.includes('कथन 1') || questionText.includes('कथन I') ||
                               questionText.includes('खाद्य 1') || questionText.includes('खाद्य I');
          const hasStatement2 = questionText.includes('2.') || questionText.includes('2)') ||
                               questionText.includes('कथन 2') || questionText.includes('कथन II') ||
                               questionText.includes('खाद्य 2') || questionText.includes('खाद्य II');
          
          if (!hasStatement1 || !hasStatement2) {
            console.log(`🚫 Skipping incomplete question: Missing statements`);
            console.log(`   Question preview: ${questionText.substring(0, 100)}...`);
            console.log(`   Has statement 1: ${hasStatement1}, Has statement 2: ${hasStatement2}`);
            return false;
          }
        }
        
        return true;
      });
      
      const validationEndTime = Date.now();
      console.log(`⏱️  Validation time: ${((validationEndTime - validationStartTime) / 1000).toFixed(2)}s`);
      console.log(`✅ Validated ${validatedMCQs.length} complete questions`);
      console.log(`📊 Filtered out ${filteredMCQs.length - validatedMCQs.length} incomplete questions`);
      
      filteredMCQs = validatedMCQs;

      const savedQuestions = [];

      // Step 4: Save each MCQ into DB
      const dbSaveStartTime = Date.now();

      for (const mcq of filteredMCQs) {
        if (!Array.isArray(mcq.options) || mcq.options.length !== 4) continue;
        
        // Questions are already filtered by language, so we can save them directly
        const questionData = {
          questionText: mcq.questionText || '',
          type: 'MCQ',
          // subject: mcq.subject || 'General Studies',
          topic: mcq.topic || 'Uncategorized',
          difficulty: mcq.difficulty || 'Medium',
          duration: mcq.duration || 60,
          language: mcq.language || language || 'English',
          options: mcq.options,
          explanation: mcq.explanation || '',
          sourceType: 'PDF',
          sourceContent: file.originalname,
          generatedBy: userId,
          generatedByModel: userRole === 'Student' ? 'Student' : 'User',
          generationMethod: 'AI',
          status: 'Draft',
        };
        const question = new QuestionFile(questionData);
        await question.save();
        savedQuestions.push(question);
      }
      
      const dbSaveEndTime = Date.now();
      console.log(`⏱️  Database save time: ${((dbSaveEndTime - dbSaveStartTime) / 1000).toFixed(2)}s`);
      
      const totalEndTime = Date.now();
      const totalDuration = (totalEndTime - totalStartTime) / 1000;
      
      console.log(`\n${'='.repeat(60)}`);
      console.log(`✅ MCQ EXTRACTION COMPLETED`);
      console.log(`📊 TOTAL TIME BREAKDOWN:`);
      console.log(`   S3 Upload:        ${((uploadEndTime - uploadStartTime) / 1000).toFixed(2)}s`);
      console.log(`   S3 Download:      ${((downloadEndTime - downloadStartTime) / 1000).toFixed(2)}s`);
      console.log(`   Extraction:       ${((extractionEndTime - extractionStartTime) / 1000).toFixed(2)}s`);
      console.log(`   Language Filter:  ${language && language !== 'English' ? 'Applied' : 'Skipped (English)'}`);
      console.log(`   Validation:       Applied (completeness check)`);
      console.log(`   DB Save:          ${((dbSaveEndTime - dbSaveStartTime) / 1000).toFixed(2)}s`);
      console.log(`   ─────────────────────────────────`);
      console.log(`   TOTAL TIME:       ${totalDuration.toFixed(2)}s (${(totalDuration / 60).toFixed(2)} min)`);
      console.log(`   Questions extracted: ${savedQuestions.length} (${language || 'English'} language only, complete)`);
      console.log(`${'='.repeat(60)}\n`);

        return {
          questions: savedQuestions,
          count: savedQuestions.length,
          s3Url,
          pageImages: pageImages,
          pdfFileId: pdfFileId
        };
      } catch (error) {
        console.error("📄 File MCQ generation failed:", error);
        throw new ApiError(`Failed to generate MCQs from file: ${error.message}`, httpStatus.INTERNAL_SERVER_ERROR);
      }
    }
    // Get all questions with filters (from both main and file collections)
    // Get all unique files that have questions
    static async getFilesWithQuestions() {
      try {
        const Test = require("../../../models/test.model");
        const QuestionFile = require("../../../models/questionFile.model");
        
        // Get all tests with uploaded files
        const testsWithFiles = await Test.find({
          uploadedFileInfo: { $exists: true, $ne: null },
          sourceType: { $in: ['PDF', 'Image'] }
        })
          .select('testId title uploadedFileInfo sourceType createdAt')
          .sort({ createdAt: -1 })
          .lean();
        
        // Get unique files from tests
        const fileMap = new Map();
        testsWithFiles.forEach(test => {
          if (test.uploadedFileInfo && test.uploadedFileInfo.url) {
            const fileUrl = test.uploadedFileInfo.url;
            if (!fileMap.has(fileUrl)) {
              fileMap.set(fileUrl, {
                url: fileUrl,
                name: test.uploadedFileInfo.name || 'Unknown File',
                sourceType: test.sourceType,
                testId: test.testId,
                testTitle: test.title,
                createdAt: test.createdAt,
                questionCount: 0
              });
            }
          }
        });
        
        // Also get files from Question model's sourceFile field
        const questionsWithSourceFile = await Question.find({
          sourceFile: { $exists: true, $ne: null, $ne: '' },
          sourceType: { $in: ['PDF', 'Image'] }
        })
          .select('sourceFile sourceType createdAt')
          .lean();
        
        questionsWithSourceFile.forEach(q => {
          if (q.sourceFile && !fileMap.has(q.sourceFile)) {
            fileMap.set(q.sourceFile, {
              url: q.sourceFile,
              name: q.sourceFile.split('/').pop() || 'Unknown File',
              sourceType: q.sourceType,
              testId: null,
              testTitle: null,
              createdAt: q.createdAt,
              questionCount: 0
            });
          }
        });
        
        // Count questions for each file - use exact sourceFile match
        const finalFiles = Array.from(fileMap.values());
        for (const file of finalFiles) {
          // Count questions from Question model where sourceFile exactly matches
          const questionCountFromQuestion = await Question.countDocuments({
            sourceFile: file.url
          });
          
          // For QuestionFile model, only count if sourceContent contains the exact file name
          // This is less accurate but QuestionFile doesn't have sourceFile field
          const fileNameWithoutExt = file.name.replace(/\.[^/.]+$/, ""); // Remove extension
          const questionCountFromQuestionFile = await QuestionFile.countDocuments({
            $and: [
              { sourceType: file.sourceType },
              { 
                $or: [
                  { sourceContent: { $regex: file.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } },
                  { sourceContent: { $regex: fileNameWithoutExt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } }
                ]
              }
            ]
          });
          
          file.questionCount = questionCountFromQuestion + questionCountFromQuestionFile;
        }
        
        // Filter out files with no questions and sort by creation date
        return finalFiles
          .filter(f => f.questionCount > 0)
          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      } catch (error) {
        console.error('Error getting files with questions:', error);
        throw error;
      }
    }

    static async getQuestions(filters = {}) {
    const baseQuery = {};

    // if (filters.subject) baseQuery.subject = filters.subject;
    if (filters.topic) baseQuery.topic = { $regex: filters.topic, $options: 'i' };
    if (filters.difficulty) baseQuery.difficulty = filters.difficulty;
    if (filters.type) baseQuery.type = filters.type;
    if (filters.sourceType) baseQuery.sourceType = filters.sourceType;
    if (filters.status) baseQuery.status = filters.status;
    if (filters.language) baseQuery.language = filters.language; // Language filter
    if (filters.generatedBy) baseQuery.generatedBy = filters.generatedBy;
    if (filters.generatedByModel) baseQuery.generatedByModel = filters.generatedByModel;
    if (filters.sourceFile) baseQuery.sourceFile = filters.sourceFile;

    // Build query for main Question collection
    const questionQuery = { ...baseQuery };
    if (filters.isValidated !== undefined) questionQuery.isValidated = filters.isValidated;

    if (filters.tags) {
      // Support exact match on tag string; if multiple tags are provided comma-separated, match any
      const tagsFilter = Array.isArray(filters.tags) ? filters.tags : String(filters.tags);
      const tagsArray = Array.isArray(tagsFilter) ? tagsFilter : tagsFilter.split(',').map(t => t.trim()).filter(Boolean);
      if (tagsArray.length === 1) {
        questionQuery.tags = { $in: [tagsArray[0]] };
      } else if (tagsArray.length > 1) {
        questionQuery.tags = { $in: tagsArray };
      }
    }

    if (filters.search) {
      questionQuery.$or = [
        { questionText: { $regex: filters.search, $options: 'i' } },
        { tags: { $in: [new RegExp(filters.search, 'i')] } }
      ];
    }

    // Build query for QuestionFile collection (fields overlap only)
    const fileQuery = { ...baseQuery };
    if (filters.search) {
      fileQuery.$or = [
        { questionText: { $regex: filters.search, $options: 'i' } }
      ];
    }

    const includeFileResults = !(filters.tags && !filters.topic);

    const [mainQuestions, fileQuestions] = await Promise.all([
      Question.find(questionQuery)
        .populate({ path: 'generatedBy', select: 'fullName email role' })
        .lean(),
      includeFileResults
        ? QuestionFile.find(fileQuery)
          .populate({ path: 'generatedBy', select: 'fullName email role' })
          .lean()
        : Promise.resolve([])
    ]);

    const combined = [...mainQuestions, ...fileQuestions]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return combined;
  }

  // Create manual question

  static async getQuestionById(id) {
    let question = await Question.findById(id)
      .populate('generatedBy', 'fullName email')
      .populate('validatedBy', 'fullName email');

    if (!question) {
      const fileQuestion = await QuestionFile.findById(id)
        .populate('generatedBy', 'fullName email');
      if (!fileQuestion) {
        throw new ApiError("Question not found", httpStatus.NOT_FOUND);
      }
      return fileQuestion;
    }

    return question;
  }

  static async createQuestion(questionData, userId, userRole = 'User') {
    const question = new Question({
      ...questionData,
      generatedBy: userId,
      generatedByModel: userRole === 'Student' ? 'Student' : 'User',
      generationMethod: 'Manual'
    });

    // Validate MCQ structure if it's an MCQ
    if (question.type === 'MCQ' && !question.validateMCQ()) {
      throw new ApiError("Invalid MCQ structure", httpStatus.BAD_REQUEST);
    }

    await question.save();
    return question;
  }

  // Update question
  static async updateQuestion(id, updateData, userId) {
    const question = await Question.findById(id);

    if (!question) {
      throw new ApiError("Question not found", httpStatus.NOT_FOUND);
    }

    // Check if user can update (owner or admin)
    if (!question.generatedBy.equals(userId)) {
      // TODO: Check if user is admin
      throw new ApiError("Not authorized to update this question", httpStatus.FORBIDDEN);
    }

    Object.assign(question, updateData);

    // Validate MCQ structure if it's an MCQ
    if (question.type === 'MCQ' && !question.validateMCQ()) {
      throw new ApiError("Invalid MCQ structure", httpStatus.BAD_REQUEST);
    }

    await question.save();
    return question;
  }

  // Delete question
  static async deleteQuestion(id, userId) {
    const question = await Question.findById(id);

    if (!question) {
      throw new ApiError("Question not found", httpStatus.NOT_FOUND);
    }

    // Check if user can delete (owner or admin)
    if (!question.generatedBy.equals(userId)) {
      // TODO: Check if user is admin
      throw new ApiError("Not authorized to delete this question", httpStatus.FORBIDDEN);
    }

    await Question.findByIdAndDelete(id);
    return { deletedQuestionId: id, deletedQuestionText: question.questionText };
  }

  // Validate question
  static async validateQuestion(id, userId, isValid, notes = '') {
    const question = await Question.findById(id);

    if (!question) {
      throw new ApiError("Question not found", httpStatus.NOT_FOUND);
    }

    question.isValidated = isValid;
    question.validatedBy = userId;
    question.validationNotes = notes;
    question.status = isValid ? 'Active' : 'Draft';

    await question.save();
    return question;
  }

  // Get questions by subject and topic for test creation
  static async getQuestionsForTest(criteria) {
    const {
      // subject,
      topics = [],
      difficulty,
      count = 10,
      excludeQuestions = []
    } = criteria;

    const query = {
      // subject,
      status: 'Active',
      isValidated: true,
      _id: { $nin: excludeQuestions }
    };

    if (topics.length > 0) {
      query.topic = { $in: topics };
    }

    if (difficulty && difficulty !== 'Mixed') {
      query.difficulty = difficulty;
    }

    const questions = await Question.find(query)
      .limit(count * 2) // Get more questions than needed for random selection
      .sort({ timesUsed: 1, createdAt: -1 }); // Prefer less used questions

    // Randomly select the required number of questions
    const selectedQuestions = questions
      .sort(() => Math.random() - 0.5)
      .slice(0, count);

    return selectedQuestions;
  }

  // Bulk operations
  static async bulkUpdateQuestions(questionIds, updateData, userId) {
    const result = await Question.updateMany(
      {
        _id: { $in: questionIds },
        generatedBy: userId // Only allow updating own questions
      },
      updateData
    );

    return {
      matchedCount: result.matchedCount,
      modifiedCount: result.modifiedCount
    };
  }

  // Mock MCQ generation has been removed to ensure production quality
  // All MCQs must be generated using AI service with proper OpenAI API key

  // Get question statistics
  static async getQuestionStats(userId = null) {
    const matchStage = userId ? { generatedBy: userId } : {};

    // Get stats from main Question collection
    const [questionStats] = await Question.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          validated: { $sum: { $cond: ['$isValidated', 1, 0] } },
          unvalidated: { $sum: { $cond: [{ $eq: ['$isValidated', false] }, 1, 0] } },
          byStatus: {
            $push: '$status'
          },
          byDifficulty: {
            $push: '$difficulty'
          },
          // bySubject: {
          //   $push: '$subject'
          // }
        }
      }
    ]);

    // Get stats from QuestionFile collection (these don't have isValidated field)
    const [fileStats] = await QuestionFile.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          byStatus: {
            $push: '$status'
          },
          byDifficulty: {
            $push: '$difficulty'
          },
          // bySubject: {
          //   $push: '$subject'
          // }
        }
      }
    ]);

    // Helper function to count array values
    const countValues = (arr) => {
      return arr.reduce((acc, val) => {
        acc[val] = (acc[val] || 0) + 1;
        return acc;
      }, {});
    };

    // Merge both stats
    const totalQuestions = (questionStats?.total || 0) + (fileStats?.total || 0);
    const validated = questionStats?.validated || 0;
    const unvalidated = (questionStats?.unvalidated || 0) + (fileStats?.total || 0); // All file questions are unvalidated

    // Merge status counts
    const allStatuses = [
      ...(questionStats?.byStatus || []),
      ...(fileStats?.byStatus || [])
    ];
    const statusCounts = countValues(allStatuses);

    // Merge difficulty counts
    const allDifficulties = [
      ...(questionStats?.byDifficulty || []),
      ...(fileStats?.byDifficulty || [])
    ];
    const difficultyCounts = countValues(allDifficulties);

    // Merge subject counts
    // const allSubjects = [
    //   ...(questionStats?.bySubject || []),
    //   ...(fileStats?.bySubject || [])
    // ];
    // const subjectCounts = countValues(allSubjects);

    // Map status to frontend expectations (Published = Active + Published)
    const published = (statusCounts.Active || 0) + (statusCounts.Published || 0);

    return {
      total: totalQuestions,
      validated: validated,
      unvalidated: unvalidated,
      byStatus: {
        Draft: statusCounts.Draft || 0,
        Published: published,
        Active: statusCounts.Active || 0,
        Archived: statusCounts.Archived || 0,
        Inactive: statusCounts.Inactive || 0
      },
      byDifficulty: {
        Easy: difficultyCounts.Easy || 0,
        Medium: difficultyCounts.Medium || 0,
        Hard: difficultyCounts.Hard || 0
      },
      // bySubject: subjectCounts
    };
  }
}

module.exports = QuestionService;
