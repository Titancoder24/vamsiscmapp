const AnswerEvaluation = require("../../../models/answerEvaluation.model");
const { uploadFileToS3, getFileFromS3 } = require("../../../utils/s3Upload");
const { extractTextFromPdfBuffer, extractTextFromImageBuffer } = require("./pdfExtractor.service");
const { ApiError } = require("../../../utils/response");
const httpStatus = require("../../../constants/httpStatus");
const { generateAnswerEvaluationPrompt } = require("../../../config/prompts");
const aiService = require("../../../services/ai.service");
const { default: mongoose } = require("mongoose");
const { validateContentLanguage } = require("../../../utils/languageDetection");

class AnswerEvaluationService {
  // Enhanced text-based answer evaluation
  static async evaluateTextAnswer(evaluationData, userId, userRole = 'User') {
    try {
      console.log("🔍 Starting enhanced text answer evaluation:", evaluationData);

      const {
        language,
        questionMarks,
        difficulty,
        question,
        subject,
        answerText
      } = evaluationData;

      if (!subject || !answerText) {
        console.error("❌ Missing required fields:", { subject, answerText });
        throw new ApiError("Paper type, subject, and answer text are required", httpStatus.BAD_REQUEST);
      }

      // Language validation for Hindi evaluation
      if (language === 'Hindi' && answerText.trim().length > 0) {
        const languageValidation = validateContentLanguage(answerText, 'Hindi');
        if (!languageValidation.isValid) {
          console.log('❌ Language validation failed:', languageValidation.message);
          throw new ApiError(languageValidation.message, httpStatus.BAD_REQUEST);
        }
        console.log('✅ Language validation passed for Hindi evaluation');
      }

      // Generate job ID for progress tracking
      const jobId = 'job_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);

      // Create evaluation record
      const evaluation = new AnswerEvaluation({
        language: language || 'English',
        questionMarks,
        difficulty: difficulty || 'hard',
        question: question || null,
        subject,
        topic: 'General',
        answerText,
        answerType: 'Text',
        evaluatedBy: userId,
        evaluatedByModel: userRole === 'Student' ? 'Student' : 'User',
        status: 'Processing',
        progress: {
          jobId,
          status: 'processing',
          progress: 0,
          step: 'Initializing evaluation...'
        }
      });

      await evaluation.save();
      console.log("✅ Enhanced evaluation record created:", evaluation);

      try {
        // Update progress
        evaluation.progress.progress = 25;
        evaluation.progress.step = 'Generating AI evaluation...';
        await evaluation.save();

        // Generate AI evaluation with enhanced prompt
        const prompt = generateAnswerEvaluationPrompt({
          language: language || 'English',
          questionMarks,
          difficulty: difficulty || 'hard',
          question: question || 'No specific question provided',
          subject,
          topic: 'General',
          answerText,
          answerType: 'Text'
        });

        console.log("📡 Sending enhanced prompt to AI service");
        console.log("📝 Prompt length:", prompt.length, "characters");
        const aiResponse = await aiService.generateAIResponse(prompt);
        console.log("📥 AI response received");
        console.log("📏 AI response length:", typeof aiResponse === 'string' ? aiResponse.length : 'Not a string', "characters");
        console.log("📄 Full AI response:", aiResponse);
        console.log("=" .repeat(100));

        // Update progress
        evaluation.progress.progress = 75;
        evaluation.progress.step = 'Processing AI response...';
        await evaluation.save();

        // Try to parse AI response, but save raw response regardless
        let evaluationResult;
        try {
          evaluationResult = this.parseEnhancedAIResponse(aiResponse);
          console.log("✅ Successfully parsed AI response");
          console.log("🔍 Parsed evaluation result keys:", Object.keys(evaluationResult));
        } catch (parseError) {
          console.error("❌ Failed to parse AI response, using raw response");
          console.error("❌ Parse error:", parseError.message);
          // Use raw response as-is
          evaluationResult = {
            rawAIResponse: aiResponse,
            parseError: parseError.message
          };
        }
        
        console.log("🔍 Final evaluation result:", JSON.stringify(evaluationResult, null, 2));

        // Update evaluation with AI response structure
        evaluation.paperSelection = evaluationResult.paperSelection;
        evaluation.fileAnalysis = evaluationResult.fileAnalysis;
        // Validate and fix scorecard scores to ensure they don't exceed maxScore
        if (evaluationResult.scorecard) {
          const scorecard = evaluationResult.scorecard;
          const questionMarks = evaluationData.questionMarks || 20;
          
          // Validate each component score
          Object.keys(scorecard).forEach(key => {
            if (typeof scorecard[key] === 'object' && scorecard[key].score !== undefined && scorecard[key].maxScore !== undefined) {
              // Ensure score doesn't exceed maxScore
              scorecard[key].score = Math.min(scorecard[key].score, scorecard[key].maxScore);
            }
          });
          
          // Ensure total doesn't exceed questionMarks
          if (scorecard.total !== undefined) {
            scorecard.total = Math.min(scorecard.total, questionMarks);
          }
          
          evaluation.scorecard = scorecard;
        } else {
          evaluation.scorecard = evaluationResult.scorecard;
        }
        evaluation.improvementPlan = evaluationResult.improvementPlan;
        evaluation.aiImprovedAnswer = evaluationResult.aiImprovedAnswer;
        evaluation.evaluationMode = evaluationResult.evaluationMode;
        evaluation.language = evaluationResult.language;
        evaluation.enhancedFeatures = evaluationResult.enhancedFeatures;
        
        // Legacy fields for backward compatibility with proper validation
        const totalScore = evaluationResult.scorecard?.total || 0;
        const maxScore = questionMarks || 20;
        
        // Ensure score doesn't exceed maximum
        evaluation.overallScore = Math.min(totalScore, maxScore);
        evaluation.overallScoreMax = maxScore;
        evaluation.feedback = {
          strengths: evaluationResult.scorecard?.body?.strengths || ["Good attempt"],
          improvements: evaluationResult.scorecard?.body?.weaknesses?.map(w => w.deficiency) || ["Add more examples"]
        };
        evaluation.aiSuggestions = evaluationResult.improvementPlan?.immediateActions?.map(a => a.action) || [
          "Add more specific examples",
          "Strengthen your conclusion"
        ];
        // Generate AI Improved Answer from the evaluation result with word count validation
        console.log('🔍 Checking for aiImprovedAnswer in evaluation result...');
        console.log('📊 Evaluation result keys:', Object.keys(evaluationResult || {}));
        console.log('📝 aiImprovedAnswer present?', !!evaluationResult.aiImprovedAnswer);
        
        if (evaluationResult.aiImprovedAnswer && 
            evaluationResult.aiImprovedAnswer.introduction && 
            evaluationResult.aiImprovedAnswer.body && 
            evaluationResult.aiImprovedAnswer.conclusion) {
          
          console.log('✅ AI Improved Answer found with all required fields');
          const fullAnswer = `${evaluationResult.aiImprovedAnswer.introduction}\n\n${evaluationResult.aiImprovedAnswer.body}\n\n${evaluationResult.aiImprovedAnswer.conclusion}`;
          const wordCount = fullAnswer.split(/\s+/).length;
          
          if (wordCount > 250) {
            console.warn(`⚠️ AI Improved Answer exceeds 250 words (${wordCount} words). Truncating...`);
            // Truncate to 250 words
            const words = fullAnswer.split(/\s+/);
            const truncatedAnswer = words.slice(0, 250).join(' ');
            evaluation.modelAnswer = truncatedAnswer + "...";
          } else {
            console.log(`✅ AI Improved Answer word count: ${wordCount} words`);
            evaluation.modelAnswer = fullAnswer;
          }
          
          // Store the complete AI Improved Answer details
          evaluation.aiImprovedAnswer = evaluationResult.aiImprovedAnswer;
        } else {
          console.error('❌ AI Improved Answer not found or incomplete in evaluation result');
          console.error('❌ aiImprovedAnswer structure:', JSON.stringify(evaluationResult.aiImprovedAnswer, null, 2));
          evaluation.modelAnswer = "AI Improved Answer will be available soon.";
          
          // Still save whatever aiImprovedAnswer we have (even if incomplete)
          if (evaluationResult.aiImprovedAnswer) {
            evaluation.aiImprovedAnswer = evaluationResult.aiImprovedAnswer;
          }
        }
        
        // Include complete AI response for detailed evaluation
        evaluation.completeAIResponse = evaluationResult;
        
        // ALWAYS save the raw AI response text for debugging and display
        if (!evaluation.completeAIResponse) {
          evaluation.completeAIResponse = {};
        }
        evaluation.completeAIResponse.rawAIResponseText = aiResponse;
        evaluation.completeAIResponse.responseLength = aiResponse ? aiResponse.length : 0;
        
        evaluation.status = 'Completed';
        evaluation.progress.status = 'completed';
        evaluation.progress.progress = 100;
        evaluation.progress.step = 'Evaluation completed!';
        evaluation.processingTime = Date.now() - evaluation.createdAt.getTime();

        await evaluation.save();
        console.log("✅ Enhanced evaluation updated with AI results:", evaluation);

        return {
          evaluation,
          evaluationResult,
          jobId
        };

      } catch (aiError) {
        console.error("❌ AI evaluation failed:", aiError);
        evaluation.status = 'Failed';
        evaluation.progress.status = 'failed';
        evaluation.progress.step = 'Evaluation failed';
        await evaluation.save();
        throw new ApiError("AI evaluation failed", httpStatus.INTERNAL_SERVER_ERROR);
      }

    } catch (error) {
      console.error("❌ Enhanced text answer evaluation failed:", error);
      throw error;
    }
  }

  // Enhanced file-based answer evaluation
  static async evaluateFileAnswer(file, evaluationData, userId, userRole = 'User') {
    try {
      const { 
        language,
        questionMarks, 
        difficulty, 
        question, 
        subject 
      } = evaluationData;

      if (!subject) {
        throw new ApiError("Subject is required", httpStatus.BAD_REQUEST);
      }

      if (!file) {
        throw new ApiError("File is required", httpStatus.BAD_REQUEST);
      }

      // Generate job ID for progress tracking
      const jobId = 'job_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);

      // Upload file to S3
      const s3Url = await uploadFileToS3(file);

      // Create evaluation record
      const evaluation = new AnswerEvaluation({
        language: language || 'English',
        questionMarks,
        difficulty: difficulty || 'hard',
        question: question || null,
        subject,
        topic: 'General',
        answerFile: s3Url,
        answerType: 'File',
        evaluatedBy: userId,
        evaluatedByModel: userRole === 'Student' ? 'Student' : 'User',
        status: 'Processing',
        progress: {
          jobId,
          status: 'processing',
          progress: 0,
          step: 'Processing uploaded file...'
        },
        fileProcessing: {
          originalFileName: file.originalname,
          fileSize: file.size,
          processingStatus: 'Processing'
        }
      });

      await evaluation.save();

      try {
        // Update progress
        evaluation.progress.progress = 20;
        evaluation.progress.step = 'Extracting text from file...';
        await evaluation.save();

        // Extract text from file based on file type
        const key = s3Url.split(".amazonaws.com/")[1];
        console.log('🔑 S3 key for file retrieval:', key);
        const fileBuffer = await getFileFromS3(key);
        console.log('📦 File buffer size:', fileBuffer.length, 'bytes');
        
        // Determine file type and use appropriate extraction method
        const fileExtension = file.originalname.toLowerCase().split('.').pop();
        let extractedText = '';
        let imagePreviews = [];
        
        if (fileExtension === 'pdf') {
          console.log('📄 Extracting text from PDF using AI vision...');
          extractedText = await extractTextFromPdfBuffer(fileBuffer);
        console.log('📝 Extracted text length:', extractedText.length);
        console.log('📝 Extracted text preview:', extractedText.substring(0, 200) + '...');
        
        if (extractedText.trim().length === 0) {
          console.log('⚠️ WARNING: No text extracted from PDF!');
          console.log('💡 This could be due to:');
          console.log('   - PDF is image-based (scanned document)');
          console.log('   - PDF is corrupted or unreadable');
          console.log('   - AI vision extraction failed');
          console.log('   - PDF contains only images without text');
        }
          imagePreviews = [];
        } else if (['jpg', 'jpeg', 'png', 'gif', 'bmp'].includes(fileExtension)) {
          console.log('🖼️ Extracting text from image using AI vision...');
          extractedText = await extractTextFromImageBuffer(fileBuffer, file.originalname);
        } else {
          throw new ApiError("Unsupported file type. Please upload PDF or image files.", httpStatus.BAD_REQUEST);
        }

        // Language validation for Hindi evaluation
        if (language === 'Hindi' && extractedText.trim().length > 0) {
          const languageValidation = validateContentLanguage(extractedText, 'Hindi');
          if (!languageValidation.isValid) {
            console.log('❌ Language validation failed:', languageValidation.message);
            
            // Update evaluation status to failed
            evaluation.status = 'Failed';
            evaluation.progress.status = 'failed';
            evaluation.progress.step = 'Language validation failed';
            evaluation.fileProcessing.processingStatus = 'Failed';
            evaluation.fileProcessing.errorMessage = languageValidation.message;
            await evaluation.save();
            
            throw new ApiError(languageValidation.message, httpStatus.BAD_REQUEST);
          }
          console.log('✅ Language validation passed for Hindi evaluation');
        }

        // Update evaluation with extracted text and image previews
        evaluation.fileProcessing.extractedText = extractedText;
        evaluation.fileProcessing.imagePreviews = imagePreviews;
        evaluation.fileProcessing.processingStatus = 'Completed';
        
        // Update progress
        evaluation.progress.progress = 50;
        evaluation.progress.step = 'Generating AI evaluation...';
        await evaluation.save();

        // Generate AI evaluation with enhanced prompt
        const prompt = generateAnswerEvaluationPrompt({
          language: language || 'English',
          questionMarks,
          difficulty: difficulty || 'hard',
          question: question || 'No specific question provided',
          subject,
          topic: 'General',
          answerText: extractedText,
          answerType: 'File'
        });

        console.log("📡 Generating enhanced AI evaluation for file answer...");
        console.log("📝 Prompt length:", prompt.length, "characters");
        console.log("📋 Question provided by user:", question || 'None');
        console.log("📝 Extracted text length:", extractedText.length, "characters");
        console.log("📝 Extracted text preview:", extractedText.substring(0, 500) + "...");
        const aiResponse = await aiService.generateAIResponse(prompt);
        console.log("📥 AI response received");
        console.log("📏 AI response length:", typeof aiResponse === 'string' ? aiResponse.length : 'Not a string', "characters");
        console.log("📄 Full AI response:", aiResponse);
        console.log("=".repeat(100));

        // Update progress
        evaluation.progress.progress = 75;
        evaluation.progress.step = 'Processing AI response...';
        await evaluation.save();

        // Try to parse AI response, but save raw response regardless
        let evaluationResult;
        try {
          evaluationResult = this.parseEnhancedAIResponse(aiResponse);
          console.log("✅ Successfully parsed AI response");
          console.log("🔍 Parsed evaluation result keys:", Object.keys(evaluationResult));
        } catch (parseError) {
          console.error("❌ Failed to parse AI response, using raw response");
          console.error("❌ Parse error:", parseError.message);
          // Use raw response as-is
          evaluationResult = {
            rawAIResponse: aiResponse,
            parseError: parseError.message
          };
        }
        
        console.log("🔍 Final evaluation result:", JSON.stringify(evaluationResult, null, 2));

        // Update evaluation with AI response structure
        evaluation.paperSelection = evaluationResult.paperSelection;
        evaluation.fileAnalysis = evaluationResult.fileAnalysis;
        // Validate and fix scorecard scores to ensure they don't exceed maxScore
        if (evaluationResult.scorecard) {
          const scorecard = evaluationResult.scorecard;
          const questionMarks = evaluationData.questionMarks || 20;
          
          // Validate each component score
          Object.keys(scorecard).forEach(key => {
            if (typeof scorecard[key] === 'object' && scorecard[key].score !== undefined && scorecard[key].maxScore !== undefined) {
              // Ensure score doesn't exceed maxScore
              scorecard[key].score = Math.min(scorecard[key].score, scorecard[key].maxScore);
            }
          });
          
          // Ensure total doesn't exceed questionMarks
          if (scorecard.total !== undefined) {
            scorecard.total = Math.min(scorecard.total, questionMarks);
          }
          
          evaluation.scorecard = scorecard;
        } else {
          evaluation.scorecard = evaluationResult.scorecard;
        }
        evaluation.improvementPlan = evaluationResult.improvementPlan;
        evaluation.aiImprovedAnswer = evaluationResult.aiImprovedAnswer;
        evaluation.evaluationMode = evaluationResult.evaluationMode;
        evaluation.language = evaluationResult.language;
        evaluation.enhancedFeatures = evaluationResult.enhancedFeatures;
        
        // Legacy fields for backward compatibility with proper validation
        const totalScore = evaluationResult.scorecard?.total || 0;
        const maxScore = questionMarks || 20;
        
        // Ensure score doesn't exceed maximum
        evaluation.overallScore = Math.min(totalScore, maxScore);
        evaluation.overallScoreMax = maxScore;
        evaluation.feedback = {
          strengths: evaluationResult.scorecard?.body?.strengths || ["Good attempt"],
          improvements: evaluationResult.scorecard?.body?.weaknesses?.map(w => w.deficiency) || ["Add more examples"]
        };
        evaluation.aiSuggestions = evaluationResult.improvementPlan?.immediateActions?.map(a => a.action) || [
          "Add more specific examples",
          "Strengthen your conclusion"
        ];
        // Generate AI Improved Answer from the evaluation result with word count validation
        console.log('🔍 Checking for aiImprovedAnswer in evaluation result...');
        console.log('📊 Evaluation result keys:', Object.keys(evaluationResult || {}));
        console.log('📝 aiImprovedAnswer present?', !!evaluationResult.aiImprovedAnswer);
        
        if (evaluationResult.aiImprovedAnswer && 
            evaluationResult.aiImprovedAnswer.introduction && 
            evaluationResult.aiImprovedAnswer.body && 
            evaluationResult.aiImprovedAnswer.conclusion) {
          
          console.log('✅ AI Improved Answer found with all required fields');
          const fullAnswer = `${evaluationResult.aiImprovedAnswer.introduction}\n\n${evaluationResult.aiImprovedAnswer.body}\n\n${evaluationResult.aiImprovedAnswer.conclusion}`;
          const wordCount = fullAnswer.split(/\s+/).length;
          
          if (wordCount > 250) {
            console.warn(`⚠️ AI Improved Answer exceeds 250 words (${wordCount} words). Truncating...`);
            // Truncate to 250 words
            const words = fullAnswer.split(/\s+/);
            const truncatedAnswer = words.slice(0, 250).join(' ');
            evaluation.modelAnswer = truncatedAnswer + "...";
          } else {
            console.log(`✅ AI Improved Answer word count: ${wordCount} words`);
            evaluation.modelAnswer = fullAnswer;
          }
          
          // Store the complete AI Improved Answer details
          evaluation.aiImprovedAnswer = evaluationResult.aiImprovedAnswer;
        } else {
          console.error('❌ AI Improved Answer not found or incomplete in evaluation result');
          console.error('❌ aiImprovedAnswer structure:', JSON.stringify(evaluationResult.aiImprovedAnswer, null, 2));
          evaluation.modelAnswer = "AI Improved Answer will be available soon.";
          
          // Still save whatever aiImprovedAnswer we have (even if incomplete)
          if (evaluationResult.aiImprovedAnswer) {
            evaluation.aiImprovedAnswer = evaluationResult.aiImprovedAnswer;
          }
        }
        
        // Include complete AI response for detailed evaluation
        evaluation.completeAIResponse = evaluationResult;
        
        // ALWAYS save the raw AI response text for debugging and display
        if (!evaluation.completeAIResponse) {
          evaluation.completeAIResponse = {};
        }
        evaluation.completeAIResponse.rawAIResponseText = aiResponse;
        evaluation.completeAIResponse.responseLength = aiResponse ? aiResponse.length : 0;
        
        evaluation.status = 'Completed';
        evaluation.progress.status = 'completed';
        evaluation.progress.progress = 100;
        evaluation.progress.step = 'Evaluation completed!';
        evaluation.processingTime = Date.now() - evaluation.createdAt.getTime();

        await evaluation.save();

        return {
          evaluation,
          evaluationResult,
          s3Url,
          jobId
        };

      } catch (processingError) {
        console.error("❌ File processing failed:", processingError);
        evaluation.status = 'Failed';
        evaluation.progress.status = 'failed';
        evaluation.progress.step = processingError.message || 'File processing failed';
        evaluation.fileProcessing.processingStatus = 'Failed';
        evaluation.fileProcessing.errorMessage = processingError.message || 'File processing failed';
        await evaluation.save();
        
        // Re-throw the original error to preserve the specific error message
        throw processingError;
      }

    } catch (error) {
      console.error("❌ Enhanced file answer evaluation failed:", error);
      throw error;
    }
  }

  // Parse enhanced AI response
  static parseEnhancedAIResponse(aiResponse) {
    try {
      if (typeof aiResponse === 'string') {
        // Try to extract JSON from the response
        let jsonString = aiResponse;
        
        // Look for JSON block markers first
        const jsonBlockMatch = aiResponse.match(/```json\s*([\s\S]*?)\s*```/);
        if (jsonBlockMatch) {
          jsonString = jsonBlockMatch[1];
        } else {
          // Look for JSON object boundaries
          const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            jsonString = jsonMatch[0];
          }
        }
        
        // Clean up common JSON issues
        jsonString = this.cleanJsonString(jsonString);
        
        try {
          return JSON.parse(jsonString);
        } catch (parseError) {
          console.error('❌ JSON Parse Error:', parseError.message);
          console.error('❌ Problematic JSON length:', jsonString.length);
          console.error('❌ Problematic JSON preview:', jsonString.substring(0, 500) + '...');
          
          // Try to fix common JSON issues
          const fixedJson = this.fixCommonJsonIssues(jsonString);
          try {
            return JSON.parse(fixedJson);
          } catch (secondError) {
            console.error('❌ Second JSON Parse Error:', secondError.message);
            console.error('❌ Fixed JSON preview:', fixedJson.substring(0, 500) + '...');
            
            // Try a more aggressive repair approach
            const repairedJson = this.aggressiveJsonRepair(jsonString);
            try {
              return JSON.parse(repairedJson);
            } catch (thirdError) {
              console.error('❌ Third JSON Parse Error:', thirdError.message);
              console.error('❌ Repaired JSON preview:', repairedJson.substring(0, 500) + '...');
              throw thirdError;
            }
          }
        }
      }

      // If not JSON, return default structure
      return this.getDefaultEvaluationStructure();
    } catch (error) {
      console.error('❌ Failed to parse enhanced AI response:', error);
      console.error('❌ Original response length:', typeof aiResponse === 'string' ? aiResponse.length : 'Not a string');
      console.error('❌ Original response preview:', typeof aiResponse === 'string' ? aiResponse.substring(0, 1000) : aiResponse);
      return this.getDefaultEvaluationStructure();
    }
  }

  static cleanJsonString(jsonString) {
    // Remove any text before the first {
    const firstBrace = jsonString.indexOf('{');
    if (firstBrace > 0) {
      jsonString = jsonString.substring(firstBrace);
    }
    
    // Remove any text after the last }
    const lastBrace = jsonString.lastIndexOf('}');
    if (lastBrace > 0 && lastBrace < jsonString.length - 1) {
      jsonString = jsonString.substring(0, lastBrace + 1);
    }
    
    // Remove control characters that can break JSON parsing
    jsonString = jsonString.replace(/[\x00-\x1F\x7F]/g, '');
    
    // Remove any markdown code block markers
    jsonString = jsonString.replace(/^```json\s*/, '').replace(/\s*```$/, '');
    
    // Fix double-escaped quotes that AI sometimes generates
    jsonString = jsonString.replace(/\\\\/g, '\\');
    
    // Fix improperly escaped quotes in values (not keys)
    // This regex finds quoted values and fixes their internal quotes
    jsonString = jsonString.replace(/:\s*"([^"]*(?:\\"[^"]*)*)"/g, (match, content) => {
      // Replace any unescaped quotes inside the content
      const fixed = content.replace(/(?<!\\)"/g, '\\"');
      return `: "${fixed}"`;
    });
    
    return jsonString;
  }

  static fixCommonJsonIssues(jsonString) {
    // Fix common JSON issues
    let fixed = jsonString;
    
    // Remove any remaining control characters
    fixed = fixed.replace(/[\x00-\x1F\x7F]/g, ' ');
    
    // Fix trailing commas
    fixed = fixed.replace(/,(\s*[}\]])/g, '$1');
    
    // Fix missing quotes around keys
    fixed = fixed.replace(/([{,]\s*)([a-zA-Z_][a-zA-Z0-9_]*)\s*:/g, '$1"$2":');
    
    // More robust approach to fix unescaped quotes in string values
    // Parse character by character and properly escape quotes within strings
    try {
      let result = '';
      let inString = false;
      let afterColon = false;
      let escapeNext = false;
      
      for (let i = 0; i < fixed.length; i++) {
        const char = fixed[i];
        const prevChar = i > 0 ? fixed[i - 1] : '';
        
        if (escapeNext) {
          result += char;
          escapeNext = false;
          continue;
        }
        
        if (char === '\\') {
          result += char;
          escapeNext = true;
          continue;
        }
        
        if (char === ':' && !inString) {
          afterColon = true;
          result += char;
          continue;
        }
        
        if (char === '"') {
          if (!inString && afterColon) {
            // Starting a string value
            inString = true;
            result += char;
          } else if (inString && prevChar !== '\\') {
            // Check if this is actually the end of the string or a quote inside
            // Look ahead to see if there's a comma, brace, or bracket
            let nextNonSpace = i + 1;
            while (nextNonSpace < fixed.length && /\s/.test(fixed[nextNonSpace])) {
              nextNonSpace++;
            }
            const nextChar = nextNonSpace < fixed.length ? fixed[nextNonSpace] : '';
            
            if (nextChar === ',' || nextChar === '}' || nextChar === ']') {
              // This is the end of the string
              inString = false;
              afterColon = false;
              result += char;
            } else if (nextChar === '"') {
              // This is a quote inside the string
              result += '\\"';
            } else {
              // Unclear, but likely a quote inside the string
              result += '\\"';
            }
          } else {
            result += char;
          }
        } else {
          result += char;
        }
      }
      
      fixed = result;
    } catch (error) {
      console.error('❌ Error in string parsing:', error);
      // If string parsing fails, continue with simpler fixes
    }
    
    // Fix newlines in strings
    fixed = fixed.replace(/"([^"]*)\n([^"]*)":/g, '"$1\\n$2":');
    
    // Fix tabs in strings
    fixed = fixed.replace(/"([^"]*)\t([^"]*)":/g, '"$1\\t$2":');
    
    return fixed;
  }

  static aggressiveJsonRepair(jsonString) {
    let repaired = jsonString;
    
    // Remove all control characters more aggressively
    repaired = repaired.replace(/[\x00-\x1F\x7F-\x9F]/g, '');
    
    // Fix malformed escape sequences
    repaired = repaired.replace(/\\"/g, '\\"');
    repaired = repaired.replace(/\\'/g, "\\'");
    repaired = repaired.replace(/\\\\/g, '\\\\');
    
    // Fix incomplete strings by finding and closing them
    const stringRegex = /"([^"]*?)(?:"|$)/g;
    let match;
    while ((match = stringRegex.exec(repaired)) !== null) {
      if (!match[0].endsWith('"')) {
        const start = match.index;
        const end = match.index + match[0].length;
        const content = match[1];
        repaired = repaired.substring(0, start) + '"' + content + '"' + repaired.substring(end);
      }
    }
    
    // Fix malformed object/array structures
    repaired = repaired.replace(/,(\s*[}\]])/g, '$1'); // Remove trailing commas
    repaired = repaired.replace(/([{,]\s*)([a-zA-Z_][a-zA-Z0-9_]*)\s*:/g, '$1"$2":'); // Quote keys
    
    // Try to balance braces and brackets
    const openBraces = (repaired.match(/\{/g) || []).length;
    const closeBraces = (repaired.match(/\}/g) || []).length;
    const openBrackets = (repaired.match(/\[/g) || []).length;
    const closeBrackets = (repaired.match(/\]/g) || []).length;
    
    // Add missing closing braces
    for (let i = 0; i < openBraces - closeBraces; i++) {
      repaired += '}';
    }
    
    // Add missing closing brackets
    for (let i = 0; i < openBrackets - closeBrackets; i++) {
      repaired += ']';
    }
    
    // Remove any text after the last valid closing brace
    const lastValidBrace = repaired.lastIndexOf('}');
    if (lastValidBrace > 0) {
      repaired = repaired.substring(0, lastValidBrace + 1);
    }
    
    return repaired;
  }

  static getDefaultEvaluationStructure() {
    return {
      paperSelection: {
        selectedPaper: "gs1",
        selectedMarks: 10,
        evaluationMode: "hard",
        language: "English"
      },
      scorecard: {
        introduction: { score: 2, maxScore: 3, feedback: "Good introduction" },
        body: { score: 8, maxScore: 12, feedback: "Good body content" },
        conclusion: { score: 3, maxScore: 4, feedback: "Good conclusion" },
        presentation: { score: 0.5, maxScore: 1, feedback: "Good presentation" },
        total: 7.5,
        grade: "Good"
      },
      improvementPlan: {
        overallPerformance: { grade: "Good", summary: "Good attempt" },
        keyStrengths: ["Good understanding"],
        primaryWeaknesses: ["Add more examples"],
        immediateActions: [{ priority: "high", action: "Add more examples", impact: "Better score", resources: "Study materials" }]
      }
    };
  }


  // Get user's evaluation history
  static async getUserEvaluations(userId, userRole = 'User', filters = {}) {
    try {
      const query = {
        evaluatedBy: new mongoose.Types.ObjectId(userId),
        evaluatedByModel: userRole === 'Student' ? 'Student' : 'User',
        ...filters
      };
      console.log("query for user evaluations", query);

      const evaluations = await AnswerEvaluation.find(query)
        .sort({ createdAt: -1 })
      // .limit(filters.limit || 50);

      return evaluations;
    } catch (error) {
      console.error("❌ Failed to get user evaluations:", error);
      throw error;
    }
  }

  // Get specific evaluation
  static async getEvaluationById(evaluationId, userId, userRole = 'User') {
    try {
      const query = {
        evaluationId,
        evaluatedBy: new mongoose.Types.ObjectId(userId),
        evaluatedByModel: userRole === 'Student' ? 'Student' : 'User',
      };
      console.log("query for user evaluations by id", query);
      const evaluation = await AnswerEvaluation.findOne(query);
      console.log("evaluation", evaluation);

      if (!evaluation) {
        throw new ApiError("Evaluation not found", httpStatus.NOT_FOUND);
      }

      return evaluation;
    } catch (error) {
      console.error("❌ Failed to get evaluation:", error);
      throw error;
    }
  }

  // Delete evaluation
  static async deleteEvaluation(evaluationId, userId, userRole = 'User') {
    try {
      const evaluation = await AnswerEvaluation.findOneAndDelete({
        evaluationId,
        evaluatedBy: userId,
        evaluatedByModel: userRole === 'Student' ? 'Student' : 'User'
      });

      if (!evaluation) {
        throw new ApiError("Evaluation not found", httpStatus.NOT_FOUND);
      }

      return evaluation;
    } catch (error) {
      console.error("❌ Failed to delete evaluation:", error);
      throw error;
    }
  }

  // ADMIN: Get all evaluations across users/students with filters + pagination
  static async getAllEvaluations(filters = {}, options = {}) {
    const {
      subject,
      topic,
      status,
      answerType,
      evaluatedByModel,
      q, // search on question/topic
      minScore,
      maxScore,
      startDate,
      endDate,
    } = filters;

    const page = Math.max(1, parseInt(options.page || 1, 10));
    const limit = Math.min(100, Math.max(1, parseInt(options.limit || 20, 10)));
    const sortBy = options.sortBy || 'createdAt';
    const sortOrder = options.sortOrder === 'asc' ? 1 : -1;

    const query = {};
    if (subject) query.subject = subject;
    if (topic) query.topic = topic;
    if (status) query.status = status;
    if (answerType) query.answerType = answerType;
    if (evaluatedByModel) query.evaluatedByModel = evaluatedByModel;
    if (typeof minScore !== 'undefined' || typeof maxScore !== 'undefined') {
      query.overallScore = {};
      if (typeof minScore !== 'undefined') query.overallScore.$gte = Number(minScore);
      if (typeof maxScore !== 'undefined') query.overallScore.$lte = Number(maxScore);
    }
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }
    if (q) {
      query.$or = [
        { question: { $regex: q, $options: 'i' } },
        { topic: { $regex: q, $options: 'i' } },
      ];
    }

    const total = await AnswerEvaluation.countDocuments(query);
    const docs = await AnswerEvaluation.find(query)
      .sort({ [sortBy]: sortOrder })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate({
        path: 'evaluatedBy',
        // refPath auto-resolves; select common fields on both User/Student
        select: 'fullName email userId studentId role',
      });

    return {
      evaluations: docs,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  // ADMIN: Get any evaluation by ID (no owner restriction)
  static async getAnyEvaluationById(evaluationId) {
    const evaluation = await AnswerEvaluation.findOne({ evaluationId })
      .populate({
        path: 'evaluatedBy',
        select: 'fullName email userId studentId role',
      });

    if (!evaluation) {
      throw new ApiError("Evaluation not found", httpStatus.NOT_FOUND);
    }
    return evaluation;
  }

  // ADMIN: Stats across all evaluations
  static async getAllStats(filters = {}) {
    const base = {};
    if (filters.status) base.status = filters.status;
    const completedOnly = { ...base, status: 'Completed' };

    const evaluations = await AnswerEvaluation.find(base).select('overallScore subject topic status createdAt');
    const completed = await AnswerEvaluation.find(completedOnly).select('overallScore subject topic status createdAt');

    const stats = {
      totalEvaluations: evaluations.length,
      completedEvaluations: completed.length,
      averageScore: completed.length
        ? Math.round((completed.reduce((s, e) => s + (e.overallScore || 0), 0) / completed.length) * 10) / 10
        : 0,
      subjectBreakdown: {},
      topicBreakdown: {},
      statusBreakdown: {},
      recentEvaluations: evaluations.sort((a, b) => b.createdAt - a.createdAt).slice(0, 5),
    };

    evaluations.forEach((e) => {
      stats.statusBreakdown[e.status] = (stats.statusBreakdown[e.status] || 0) + 1;
      stats.subjectBreakdown[e.subject] = (stats.subjectBreakdown[e.subject] || 0) + 1;
      stats.topicBreakdown[e.topic] = (stats.topicBreakdown[e.topic] || 0) + 1;
    });

    return stats;
  }

  // Get evaluation progress
  static async getEvaluationProgress(jobId) {
    try {
      const evaluation = await AnswerEvaluation.findOne({ 'progress.jobId': jobId });

      if (!evaluation) {
        throw new ApiError("Evaluation not found", httpStatus.NOT_FOUND);
      }

      return {
        jobId: evaluation.progress.jobId,
        status: evaluation.progress.status,
        progress: evaluation.progress.progress,
        step: evaluation.progress.step,
        result: evaluation.status === 'Completed' ? evaluation : null,
        error: evaluation.status === 'Failed' ? 'Evaluation failed' : null
      };
    } catch (error) {
      console.error("❌ Failed to get evaluation progress:", error);
      throw error;
    }
  }

  // Generate evaluation PDF
  static async generateEvaluationPDF(evaluationId) {
    try {
      const evaluation = await AnswerEvaluation.findOne({ evaluationId });

      if (!evaluation) {
        throw new ApiError("Evaluation not found", httpStatus.NOT_FOUND);
      }

      // Generate PDF using a PDF generation library
      // This is a placeholder - you'll need to implement actual PDF generation
      const pdfUrl = `https://your-domain.com/evaluations/${evaluationId}/download.pdf`;

      return pdfUrl;
    } catch (error) {
      console.error("❌ Failed to generate evaluation PDF:", error);
      throw error;
    }
  }
}

module.exports = AnswerEvaluationService;

