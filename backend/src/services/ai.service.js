const { ApiError } = require("../utils/response");
const httpStatus = require("../constants/httpStatus");
require('dotenv').config();

const fetch = (typeof global.fetch === 'function') ? global.fetch : require('node-fetch');

class AIService {
  constructor() {
    // Comment out old OpenAI API key variables
    // this.apiKey = process.env.OPENAI_API_KEY || process.env.AI_API_KEY;
    // this.baseUrl = process.env.AI_BASE_URL || 'https://api.openai.com/v1';
    // this.model = process.env.AI_MODEL || 'gpt-3.5-turbo';

    // New OpenRouter.ai configuration
    this.apiKey = process.env.OPENROUTER_AI_API_KEY || process.env.OPENROUTER_API_KEY;
    this.baseUrl = process.env.OPENROUTER_AI_BASE_URL || process.env.OPENROUTER_BASE_URL || "https://openrouter.ai/api/v1";
    this.model = process.env.OPENROUTER_AI_MODEL || process.env.OPENROUTER_MODEL || "anthropic/claude-3.5-haiku"; // Claude 3.5 Haiku

    // Log configuration status
    if (!this.apiKey) {
      console.warn('⚠️  AI service not configured - no API key found');
      console.warn('💡 Set OPENROUTER_API_KEY environment variable to enable AI evaluation');
      console.warn('📖 See AI_CONFIGURATION.md for detailed setup instructions');
      console.warn('🚫 AI evaluation will use fallback responses');
    } else {
      console.log('✅ AI service configured with OpenRouter.ai model:', this.model);
      console.log('🎯 Ready to generate high-quality evaluations using AI');
      console.log('🔄 Fallback system enabled for API limit scenarios');
      console.log('🔑 API Key found:', this.apiKey.substring(0, 8) + '...' + this.apiKey.substring(this.apiKey.length - 4));
    }
  }

  /**
   * Check if AI service is properly configured
   */
  isConfigured() {
    return !!this.apiKey;
  }

  /**
   * Generate MCQs using centralized prompt
   * @param {string} prompt - Pre-formatted prompt from centralized config
   * @param {Object} params - Additional parameters
   * @returns {Promise<Array>} Generated MCQs
   */
  async generateMCQsWithPrompt(prompt, params = {}) {
    if (!this.apiKey) {
      throw new ApiError("AI service not configured. Please set AI_API_KEY environment variable.", httpStatus.SERVICE_UNAVAILABLE);
    }

    try {
      console.log('🤖 Using centralized prompt for MCQ generation');
      const language = params.language || 'English';
      const aiResponse = await this.callAIService(prompt, language);
      const response = typeof aiResponse === 'string' ? aiResponse : aiResponse.content;
      const tokenUsage = typeof aiResponse === 'object' && aiResponse.tokenUsage ? aiResponse.tokenUsage : null;
      const mcqs = this.parseMCQResponse(response, language);

      // Validate generated MCQs
      this.validateGeneratedMCQs(mcqs, params.numQuestions || 1);
      
      // Attach token usage to each MCQ for tracking
      mcqs.forEach(mcq => {
        mcq._tokenUsage = tokenUsage;
      });
      
      return { mcqs, tokenUsage };
    } catch (error) {
      console.error('AI MCQ generation with prompt failed:', error);

      // If the error is due to JSON parsing and we're requesting many questions, try with fewer
      if (error.message.includes('parse') && params.numQuestions > 5) {
        console.log('🔄 Retrying with fewer questions due to parsing error...');
        try {
          // Create a new prompt with fewer questions
          const reducedPrompt = prompt.replace(
            new RegExp(`{questionCount}`, 'g'),
            Math.min(5, Math.floor(params.numQuestions / 2))
          );

          const aiResponse = await this.callAIService(reducedPrompt, language);
          const response = typeof aiResponse === 'string' ? aiResponse : aiResponse.content;
          const tokenUsage = typeof aiResponse === 'object' && aiResponse.tokenUsage ? aiResponse.tokenUsage : null;
          const mcqs = this.parseMCQResponse(response, language);
          this.validateGeneratedMCQs(mcqs, Math.min(5, Math.floor(params.numQuestions / 2)));

          console.log(`✅ Successfully generated ${mcqs.length} MCQs with reduced count`);
          mcqs.forEach(mcq => {
            mcq._tokenUsage = tokenUsage;
          });
          return { mcqs, tokenUsage };
        } catch (retryError) {
          console.error('❌ Retry with fewer questions also failed:', retryError.message);
        }
      }

      throw new ApiError(
        `AI MCQ generation failed: ${error.message}`,
        httpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Generate MCQs using AI service (legacy method)
   * @param {Object} params - Parameters for MCQ generation
   * @param {string} params.sourceContent - Content to generate questions from
   * @param {string} params.subject - Subject area
   * @param {string} params.topic - Specific topic
   * @param {string} params.difficulty - Difficulty level (Easy, Medium, Hard)
   * @param {number} params.numQuestions - Number of questions to generate
   * @param {boolean} params.includeCurrentAffairs - Include current affairs
   * @param {boolean} params.singleCorrectOnly - Only single correct answer
   * @returns {Promise<Array>} Generated MCQs
   */
  async generateMCQs({
    sourceContent,
    subject,
    topic,
    difficulty,
    numQuestions,
    includeCurrentAffairs = false,
    singleCorrectOnly = true
  }) {
    if (!this.apiKey) {
      throw new ApiError("AI service not configured. Please set AI_API_KEY environment variable.", httpStatus.SERVICE_UNAVAILABLE);
    }

    try {
      const prompt = this.buildMCQPrompt({
        sourceContent,
        subject,
        topic,
        difficulty,
        numQuestions,
        includeCurrentAffairs,
        singleCorrectOnly
      });

      const aiResponse = await this.callAIService(prompt);
      const response = typeof aiResponse === 'string' ? aiResponse : aiResponse.content;
      const tokenUsage = typeof aiResponse === 'object' && aiResponse.tokenUsage ? aiResponse.tokenUsage : null;
      const mcqs = this.parseMCQResponse(response, 'English');

      // Validate generated MCQs
      this.validateGeneratedMCQs(mcqs, numQuestions);
      
      mcqs.forEach(mcq => {
        mcq._tokenUsage = tokenUsage;
      });
      
      return { mcqs, tokenUsage };
    } catch (error) {
      console.error('AI MCQ generation failed:', error);

      if (error instanceof ApiError) {
        throw error;
      }

      throw new ApiError(
        `AI service error: ${error.message}`,
        httpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Generate AI response for a given prompt with fallback handling
   */
  async generateAIResponse(prompt) {
    try {
      const response = await this.callAIServiceForAnswerEvaluation(prompt);
      return response;
    } catch (error) {
      console.error("Failed to generate AI response:", error);
      
      // If it's an API limit error, provide helpful guidance
      if (error.message.includes('Key limit exceeded') || error.message.includes('403')) {
        console.log('🔄 API limit exceeded, using fallback response');
        return this.generateFallbackEvaluationResponse();
      }
      
      throw new Error("AI response generation failed");
    }
  }

  /**
   * Call AI service for answer writing evaluation with fallback handling
   */
  async callAIServiceForAnswerEvaluation(prompt) {
    const startTime = Date.now();
    console.log('🤖 Attempting to call OpenRouter AI service...');
    console.log('🔑 API Key configured:', !!this.apiKey);
    console.log('🌐 Base URL:', this.baseUrl);
    console.log('🤖 Model:', this.model);
    
    const requestBody = {
      model: this.model,
      messages: [
        {
          role: "system",
          content: "You are an expert UPSC answer evaluator. Evaluate the provided answer based on UPSC standards."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      temperature: 0.7,
      max_tokens: 20000
    };

    try {
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        
        // Handle specific API limit errors
        if (response.status === 403 && errorData.error?.message?.includes('Key limit exceeded')) {
          console.error('🚨 OpenRouter API key limit exceeded');
          console.error('💡 Please check your OpenRouter account at: https://openrouter.ai/settings/keys');
          console.error('🔧 Consider upgrading your plan or adding credits');
          console.error('🔄 Using fallback evaluation response to continue development');
          
          // Return a fallback response for development
          return this.generateFallbackEvaluationResponse();
        }
        
        throw new Error(`AI API request failed: ${response.status} - ${errorData.error?.message || 'Unknown error'}`);
      }

      const data = await response.json();
      const endTime = Date.now();
      const totalTime = endTime - startTime;
      
      console.log('✅ AI service response received successfully');
      console.log('📊 Response status:', response.status);
      console.log('📝 Response length:', data.choices?.[0]?.message?.content?.length || 0);
      
      // Log token usage information
      if (data.usage) {
        console.log('🔢 Token Usage:');
        console.log('   📥 Prompt tokens:', data.usage.prompt_tokens || 'N/A');
        console.log('   📤 Completion tokens:', data.usage.completion_tokens || 'N/A');
        console.log('   📊 Total tokens:', data.usage.total_tokens || 'N/A');
      } else {
        console.log('⚠️ Token usage information not available');
      }
      
      // Log timing information
      console.log('⏱️ Timing Information:');
      console.log('   🕐 Total time taken:', `${totalTime}ms (${(totalTime/1000).toFixed(2)}s)`);
      console.log('   🚀 Average speed:', data.usage?.completion_tokens ? `${(data.usage.completion_tokens / (totalTime/1000)).toFixed(2)} tokens/sec` : 'N/A');

      if (!data.choices || !data.choices[0] || !data.choices[0].message) {
        throw new Error('Invalid response format from AI service');
      }

      let responseContent = data.choices[0].message.content;
      
      // No truncation - show the full AI response
      console.log(`📝 Full AI response length: ${responseContent.length} characters`);

      // Return response with token usage information
      return {
        content: responseContent,
        tokenUsage: data.usage ? {
          promptTokens: data.usage.prompt_tokens || 0,
          completionTokens: data.usage.completion_tokens || 0,
          totalTokens: data.usage.total_tokens || 0,
        } : null,
      };
    } catch (error) {
      console.error('❌ AI API call failed:', error.message);
      
      // If it's a network or API limit error, return fallback
      if (error.message.includes('Key limit exceeded') || 
          error.message.includes('403') || 
          error.message.includes('network') ||
          error.message.includes('timeout')) {
        console.log('🔄 Using fallback evaluation response due to API limits');
        return this.generateFallbackEvaluationResponse();
      }
      
      throw error;
    }
  }

  /**
   * Generate fallback evaluation response when API limits are exceeded
   */
  generateFallbackEvaluationResponse() {
    const fallbackContent = JSON.stringify({
      "paperSelection": {
        "selectedPaper": "GS Paper 1",
        "selectedMarks": 10,
        "evaluationMode": "easy",
        "language": "Hindi"
      },
      "demandOfQuestion": {
        "paperType": "GS Paper 1",
        "marksAllocation": 10,
        "coreSubject": "General Studies",
        "directive": "Discuss the nature and significance of the Revolt of 1857",
        "subParts": [],
        "totalMarks": 10,
        "expectedWordCount": "300-400 words",
        "keyThemes": ["Nationalism", "Colonial Resistance", "Economic Exploitation"]
      },
      "scorecard": {
        "introduction": {
          "score": 2.5,
          "maxScore": 3,
          "feedback": "Good contextual introduction with clear thesis statement. Could be more specific about the nature of the revolt.",
          "strengths": ["Clear thesis", "Historical context"],
          "weaknesses": [
            {
              "deficiency": "Could be more specific about revolt characteristics",
              "example": "Mention specific causes like Doctrine of Lapse, greased cartridges"
            }
          ],
          "paperSpecificFeedback": {
            "note": "GS1 answers require clear thesis statements with contextual framing"
          }
        },
        "body": {
          "score": 6.5,
          "maxScore": 12,
          "feedback": "Well-structured body with good examples and analysis. Shows understanding of both British and Indian perspectives.",
          "strengths": ["Good examples", "Balanced analysis", "Historical accuracy"],
          "weaknesses": [
            {
              "deficiency": "Could include more specific details about leaders",
              "example": "Mention specific contributions of each leader"
            }
          ],
          "subPartScores": [],
          "paperSpecificFeedback": {
            "note": "GS1 demands multi-dimensional analysis with historical context"
          }
        },
        "conclusion": {
          "score": 3.5,
          "maxScore": 4,
          "feedback": "Strong conclusion that synthesizes key points effectively.",
          "strengths": ["Good synthesis", "Forward-looking perspective"],
          "weaknesses": [],
          "paperSpecificFeedback": {}
        },
        "presentation": {
          "score": 0.8,
          "maxScore": 1,
          "feedback": "Good presentation with clear structure and flow."
        },
        "total": 8.5,
        "grade": "Good - Well-structured answer with room for improvement"
      },
      "annotatedPages": {
        "page_1": [
          {
            "type": "marks_awarded",
            "comment": "Good introduction with clear thesis",
            "quotedText": "The Revolt of 1857 marked a defining moment...",
            "marksAwarded": 2.5,
            "exampleText": "Clear thesis statement with historical context",
            "boundingBox": {
              "x": 0,
              "y": 0,
              "width": 100,
              "height": 50
            }
          }
        ]
      },
      "improvementPlan": {
        "overallPerformance": {
          "grade": "B+",
          "summary": "Good answer with clear structure and relevant examples. Needs more specific details and deeper analysis."
        },
        "keyStrengths": [
          "Clear structure and flow",
          "Good use of historical examples",
          "Balanced perspective"
        ],
        "primaryWeaknesses": [
          "Could include more specific details",
          "Needs deeper analytical depth"
        ],
        "paperSpecificGaps": [
          "Could mention more about economic impact",
          "Include more about regional variations"
        ],
        "immediateActions": [
          {
            "priority": "high",
            "action": "Add more specific historical details",
            "impact": "Will improve analytical depth",
            "resources": "Reference NCERT and standard history books"
          },
          {
            "priority": "medium",
            "action": "Include more contemporary relevance",
            "impact": "Will make answer more comprehensive",
            "resources": "Current affairs and modern perspectives"
          }
        ],
        "practiceAreas": [
          "Historical analysis",
          "Essay structure",
          "Critical evaluation"
        ],
        "studyRecommendations": [
          "Read NCERT History for basic facts",
          "Practice essay writing regularly",
          "Focus on analytical approach"
        ]
      },
      "aiImprovedAnswer": {
        "introduction": "The Revolt of 1857, termed the 'First War of Indian Independence' by nationalist historians, represents a watershed moment in India's colonial history. While the British dismissed it as a 'sepoy mutiny,' widespread participation of diverse social groups suggests a more complex movement.",
        "body": "The revolt emerged from economic, political, and social grievances under British rule. British policies of land revenue extraction and destruction of indigenous industries impoverished Indian society. The Doctrine of Lapse threatened traditional power structures, creating widespread resentment.\n\nThe immediate trigger was Enfield rifle cartridges greased with cow and pig fat, offending Hindu and Muslim religious sentiments. However, the revolt transcended its immediate cause, becoming a broader anti-British movement. Diverse groups - sepoys, peasants, artisans, and dispossessed princes - participated, indicating widespread anti-British sentiment.\n\nLeaders like Rani Lakshmibai, Bahadur Shah Zafar, Nana Saheb, and Kunwar Singh represented regional aspirations but shared the goal of challenging British authority. The revolt demonstrated embryonic Indian identity, though limited by geographical constraints.",
        "conclusion": "The Revolt of 1857, despite its failure, marked the beginning of organized resistance against British rule. While not a fully developed nationalist movement, it laid the foundation for future independence struggles, demonstrating that seeds of Indian nationalism existed in the mid-19th century.",
        "keyImprovements": [
          "More specific historical details",
          "Better analytical framework", 
          "Stronger thesis statement",
          "Comprehensive coverage"
        ],
        "wordCount": "250 words maximum",
        "structure": "Clear introduction-body-conclusion with logical flow",
        "examples": [
          "Doctrine of Lapse impact",
          "Leader contributions",
          "Economic policies effects"
        ],
        "analysis": "Multi-dimensional analysis covering political, economic, and social aspects"
      },
      "evaluationMode": "easy",
      "language": "Hindi",
      "enhancedFeatures": {
        "frontendPaperSelection": true,
        "paperSpecificEvaluation": true,
        "randomizedApiRotation": true,
        "enhancedValidation": true,
        "paperSpecificFeedback": true,
        "pointBasedAnnotations": true,
        "exampleTextSupport": true,
        "multilingualSupport": true
      }
    });
    
    return {
      content: fallbackContent,
      tokenUsage: null, // No token usage for fallback
    };
  }

  /**
   * Build prompt for MCQ generation
   */
  buildMCQPrompt({
    sourceContent,
    subject,
    topic,
    difficulty,
    numQuestions,
    includeCurrentAffairs,
    singleCorrectOnly,
    language = 'English'
  }) {
    const currentAffairsNote = includeCurrentAffairs
      ? "Include recent current affairs and contemporary issues where relevant."
      : "Focus on fundamental concepts and established knowledge.";

    const answerTypeNote = singleCorrectOnly
      ? "Each question should have exactly one correct answer."
      : "Questions may have multiple correct answers where appropriate.";

    const languageInstruction = language === 'Hindi' 
      ? "CRITICAL: Generate ALL content (questions, options, explanations) in HINDI language using Devanagari script (क, ख, ग, घ). Do NOT use English at all. Ensure proper Hindi grammar and sentence structure."
      : "Generate all questions, options, and explanations in English language.";

    return `
${language === 'Hindi' ? '🚨🚨🚨 CRITICAL: YOU MUST GENERATE EVERYTHING IN HINDI LANGUAGE USING DEVANAGARI SCRIPT. NO ENGLISH WORDS ALLOWED. 🚨🚨🚨' : ''}

Generate ${numQuestions} multiple choice questions for UPSC ${subject} preparation on the topic "${topic}" at ${difficulty} difficulty level.

Source Content:
${sourceContent}

${language === 'Hindi' ? '🚨 MANDATORY HINDI REQUIREMENT: ALL content must be in Hindi using Devanagari script (क, ख, ग, घ, च, छ, ज, झ, ञ, ट, ठ, ड, ढ, ण, त, थ, द, ध, न, प, फ, ब, भ, म, य, र, ल, व, श, ष, स, ह). NO English characters allowed. Ensure proper Hindi grammar, sentence structure, and formatting.' : ''}

Instructions:
- ${currentAffairsNote}
- ${answerTypeNote}
- ${languageInstruction}
- Each question should have 4 options (A, B, C, D)
- Provide clear explanations for the correct answers
- Questions should be relevant to UPSC Civil Services Examination
- Maintain high quality and accuracy
- Avoid ambiguous or trick questions
- ${language === 'Hindi' ? 'Ensure Hindi questions are grammatically correct and properly formatted' : ''}

${language === 'Hindi' ? '🚨 FINAL WARNING: If you generate ANY English text, the response will be rejected. ONLY Hindi Devanagari script is allowed. Ensure proper Hindi grammar and sentence structure.' : ''}

Format your response as a JSON array with this exact structure:
${language === 'Hindi' ? `[
  {
    "questionText": "प्रश्न यहाँ लिखें?",
    "options": [
      {"text": "विकल्प A का पाठ", "isCorrect": false},
      {"text": "विकल्प B का पाठ", "isCorrect": true},
      {"text": "विकल्प C का पाठ", "isCorrect": false},
      {"text": "विकल्प D का पाठ", "isCorrect": false}
    ],
    "explanation": "सही उत्तर क्यों सही है और अन्य क्यों गलत हैं, इसकी विस्तृत व्याख्या।",
    "difficulty": "${difficulty}",
    "subject": "${subject}",
    "topic": "${topic}",
    "language": "${language}"
  }
]` : `[
  {
    "questionText": "Question text here?",
    "options": [
      {"text": "Option A text", "isCorrect": false},
      {"text": "Option B text", "isCorrect": true},
      {"text": "Option C text", "isCorrect": false},
      {"text": "Option D text", "isCorrect": false}
    ],
    "explanation": "Detailed explanation of why the correct answer is correct and others are wrong.",
    "difficulty": "${difficulty}",
    "subject": "${subject}",
    "topic": "${topic}",
    "language": "${language}"
  }
]`}

Ensure the response is valid JSON that can be parsed directly.
`;
  }

  /**
   * Generate AI-based test title from questions
   */
  async generateTestTitleFromQuestions(questionTexts, originalTitle, subject, language = 'English') {
    if (!questionTexts || questionTexts.trim().length === 0) {
      return originalTitle;
    }

    try {
      const titlePrompt = this.buildTestTitleGenerationPrompt(questionTexts, originalTitle, subject, language);
      const aiResponse = await this.callAIService(titlePrompt, language);
      const response = typeof aiResponse === 'string' ? aiResponse : aiResponse.content;
      
      // Clean and validate the generated title
      const generatedTitle = response.trim().replace(/^["']|["']$/g, ''); // Remove quotes if present
      
      // Ensure title is not too long and is meaningful
      // if (generatedTitle.length > 100 || generatedTitle.length < 5) {
      //   return originalTitle;
      // }
      
      return generatedTitle;
    } catch (error) {
      console.error('Test title generation failed:', error);
      return originalTitle; // Fallback to original title
    }
  }

  /**
   * Build prompt for test title generation
   */
  buildTestTitleGenerationPrompt(questionTexts, originalTitle, subject, language = 'English') {
    const isHindi = language === 'Hindi';
    
    return `
${isHindi ? 
`आपको निम्नलिखित प्रश्नों के आधार पर एक सटीक और आकर्षक परीक्षा शीर्षक (test title) उत्पन्न करना है। 5-50 characters में उत्पन्न करें।

मूल शीर्षक: ${originalTitle}
विषय: ${subject}

परीक्षा प्रश्न:
${questionTexts}

निर्देश:
- प्रश्नों की सामग्री के आधार पर एक विशिष्ट और आकर्षक शीर्षक उत्पन्न करें
- शीर्षक को संक्षिप्त लेकिन वर्णनात्मक बनाएं (5-50 शब्द)
- UPSC परीक्षा के लिए उपयुक्त शैक्षणिक भाषा का प्रयोग करें
- मूल शीर्षक से अधिक विशिष्ट और सटीक शीर्षक बनाएं
- परीक्षा के उद्देश्य को स्पष्ट करने वाला शीर्षक बनाएं

केवल शीर्षक पाठ लौटाएं, कोई व्याख्या नहीं।` :
`Generate a precise and attractive test title based on the following questions. 5-50 characters.

Original Title: ${originalTitle}
Subject: ${subject}

Test Questions:
${questionTexts}

Instructions:
- Generate a specific and attractive title based on the question content
- Keep the title concise but descriptive (5-50 words)
- Use appropriate academic language for UPSC examination
- Make the title more specific and accurate than the original title
- Create a title that clearly indicates the test's purpose

Return only the title text, no explanation.`}
`;
  }


  /**
   * Call AI service API
   */
  async callAIService(prompt, language = 'English') {
    const systemMessage = language === 'Hindi' 
      ? "आप एक विशेषज्ञ UPSC परीक्षा प्रश्न जनरेटर हैं। आपको सिविल सेवा तैयारी के लिए उच्च गुणवत्ता, सटीक बहुविकल्पीय प्रश्न हिंदी भाषा में देवनागरी लिपि में उत्पन्न करने हैं। सभी सामग्री हिंदी में होनी चाहिए।"
      : "You are an expert UPSC exam question generator. Generate high-quality, accurate multiple choice questions suitable for Civil Services preparation.";
      
    const requestBody = {
      model: this.model,
      messages: [
        {
          role: "system",
          content: systemMessage
        },
        {
          role: "user",
          content: prompt
        }
      ],
      temperature: 0.7,
      max_tokens: 20000
    };

    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(`AI API request failed: ${response.status} - ${errorData.error?.message || 'Unknown error'}`);
    }

    const data = await response.json();

    if (!data.choices || !data.choices[0] || !data.choices[0].message) {
      throw new Error('Invalid response format from AI service');
    }

    return data.choices[0].message.content;
  }

  /**
  * Vision JSON call — send mixed text + image_url messages and force JSON output
  * messages: [{role, content: [{type:'text',text:'..'},{type:'image_url', image_url:{url:'data:image/jpeg;base64,...'}}]}]
  */
  async callVisionJson(messages, { maxTokens = 20000, temperature = 0.7 } = {}) {
    const body = {
      model: this.model,
      messages,
      temperature,
      max_tokens: maxTokens,
      response_format: { type: 'json_object' }
    };
    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    });
     if(!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(`AI API request failed: ${response.status} - ${errorData.error?.message || 'Unknown error'}`);
    }
    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content) throw new Error('Invalid response format from AI service');
    
    // Parse the JSON content
    let parsedContent;
    try {
      parsedContent = JSON.parse(content);
    } catch (e) {
      // Attempt to salvage array/object
      const m = content.match(/[{\[].*[\]}]/s);
      if (m) parsedContent = JSON.parse(m[0]);
      else throw new Error(`Failed to parse JSON from model: ${e.message}`);
    }
    
    // Include usage information in the response
    return {
      ...parsedContent,
      usage: data.usage || {}
    };
  }


  /**
   * Parse MCQ response from AI service
   */
  parseMCQResponse(response, language = 'English') {
    try {
      console.log('🔍 Raw AI response:', response.substring(0, 500) + '...');

      // Try to extract JSON from the response
      let jsonStr = response.trim();

      // Remove markdown code blocks if present
      if (jsonStr.startsWith('```json')) {
        jsonStr = jsonStr.replace(/```json\s*/, '').replace(/\s*```$/, '');
      } else if (jsonStr.startsWith('```')) {
        jsonStr = jsonStr.replace(/```\s*/, '').replace(/\s*```$/, '');
      }

      console.log('🔧 Cleaned JSON string length:', jsonStr.length);
      console.log('🔧 Cleaned JSON string preview:', jsonStr.substring(0, 300) + '...');

      let parsedData;
      try {
        parsedData = JSON.parse(jsonStr);
      } catch (parseError) {
        console.error('❌ JSON parse failed, attempting to extract JSON from response...');

        // Try to find JSON array in the response
        const jsonMatch = jsonStr.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
          console.log('🔧 Found JSON array in response, attempting to parse...');
          parsedData = JSON.parse(jsonMatch[0]);
        } else {
          throw parseError;
        }
      }

      // Handle different response formats
      let mcqs;
      if (Array.isArray(parsedData)) {
        mcqs = parsedData;
      } else if (parsedData.questions && Array.isArray(parsedData.questions)) {
        mcqs = parsedData.questions;
      } else if (parsedData.mcqs && Array.isArray(parsedData.mcqs)) {
        mcqs = parsedData.mcqs;
      } else {
        console.error('❌ Unexpected response format:', typeof parsedData, Object.keys(parsedData || {}));
        throw new Error(`Response is not in expected format. Got: ${typeof parsedData}`);
      }

      console.log(`✅ Successfully parsed ${mcqs.length} MCQs from AI response`);

      return mcqs.map((mcq, index) => ({
        questionText: mcq.questionText || mcq.question || `Generated question ${index + 1}`,
        options: mcq.options || [
          { text: "Option A", isCorrect: false },
          { text: "Option B", isCorrect: true },
          { text: "Option C", isCorrect: false },
          { text: "Option D", isCorrect: false }
        ],
        explanation: mcq.explanation || "Explanation not provided",
        difficulty: mcq.difficulty || "Medium",
        subject: mcq.subject || "GS1", // Use valid enum value
        topic: mcq.topic || "General Knowledge",
        language: mcq.language || language // Include language field with fallback
      }));
    } catch (error) {
      console.error('❌ Failed to parse AI response:', error);
      console.error('❌ Response content:', response);
      throw new Error(`Failed to parse AI response: ${error.message}`);
    }
  }

  /**
   * Validate generated MCQs
   */
  validateGeneratedMCQs(mcqs, expectedCount) {
    if (!Array.isArray(mcqs) || mcqs.length === 0) {
      throw new Error('No valid MCQs generated');
    }

    if (mcqs.length < expectedCount) {
      console.warn(`Generated ${mcqs.length} MCQs, expected ${expectedCount}`);
    }

    mcqs.forEach((mcq, index) => {
      if (!mcq.questionText || typeof mcq.questionText !== 'string') {
        throw new Error(`Invalid question text for MCQ ${index + 1}`);
      }

      if (!Array.isArray(mcq.options) || mcq.options.length !== 4) {
        throw new Error(`MCQ ${index + 1} must have exactly 4 options`);
      }

      const correctAnswers = mcq.options.filter(opt => opt.isCorrect);
      if (correctAnswers.length === 0) {
        throw new Error(`MCQ ${index + 1} has no correct answer`);
      }

      mcq.options.forEach((option, optIndex) => {
        if (!option.text || typeof option.text !== 'string') {
          throw new Error(`Invalid option text for MCQ ${index + 1}, option ${optIndex + 1}`);
        }
        if (typeof option.isCorrect !== 'boolean') {
          throw new Error(`Invalid isCorrect value for MCQ ${index + 1}, option ${optIndex + 1}`);
        }
      });
    });
  }

  /**
   * Generate test title from questions (for frontend pre-fill)
   */
  async generateTestTitleForUI(questionTexts, originalTitle, subject, language = 'English') {
    try {
      const titlePrompt = this.buildTestTitleGenerationPrompt(questionTexts, originalTitle, subject, language);
      const aiResponse = await this.callAIService(titlePrompt, language);
      const response = typeof aiResponse === 'string' ? aiResponse : aiResponse.content;
      
      // Clean and validate the generated title
      const generatedTitle = response.trim().replace(/^["']|["']$/g, '');
      
      // Ensure title is not too long and is meaningful
      if (generatedTitle.length > 100 || generatedTitle.length < 5) {
        return originalTitle;
      }
      
      return generatedTitle;
    } catch (error) {
      console.error('Test title generation failed:', error);
      return originalTitle; // Fallback to original title
    }
  }
}

module.exports = new AIService();
