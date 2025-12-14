/**
 * Centralized Prompts Configuration
 * All AI prompts used throughout the application
 */

const PROMPTS = {
  // MCQ Generation Prompts
  MCQ_GENERATION: {
    // Text-based MCQ generation
    FROM_TEXT: `You are an expert UPSC exam question generator. Generate high-quality multiple-choice questions based on the provided content.

CRITICAL INSTRUCTIONS:
1. Create exactly {questionCount} MCQs
2. Subject: {subject}
3. Difficulty: {difficulty}
4. Language: {language}
5. Each question must have exactly 4 options (A, B, C, D)
6. Only one correct answer per question
7. Include detailed explanations for correct answers
8. Questions should test conceptual understanding, not just memorization
9. Use clear, concise language appropriate for UPSC level
10. IMPORTANT: Return ONLY valid JSON - no additional text, explanations, or markdown formatting
11. Ensure all JSON is properly formatted with correct quotes and commas
12. CRITICAL: Escape all special characters in JSON strings - use \\n for newlines, \\" for quotes, \\\\ for backslashes

UPSC-STYLE QUESTION FORMATTING (Mix different types):
- VARIETY: Create a mix of question types - some statement-based, some direct questions, some analytical
- STATEMENT QUESTIONS: Use "Consider the following statements:" format for some questions (not all)
  * CRITICAL: For statement questions, use proper line breaks (\\n) between statements in JSON
  * Format: "Consider the following statements:\\n1. First statement\\n2. Second statement\\n\\nWhich of the following is/are correct?"
  * For Hindi: "निम्नलिखित कथनों पर विचार करें:\\n1. पहला कथन\\n2. दूसरा कथन\\n\\nऊपर दिए गए कथनों में से कौन सा/से सही है/हैं?"
- DIRECT QUESTIONS: Use direct question format for others
- ASSERTION-REASON: Include some "Assertion (A): ... Reason (R): ..." format questions
- CONTEXT QUESTIONS: Use "With reference to..." format for specific topics
- POLICY QUESTIONS: Include questions about government policies, schemes, and initiatives
- ANALYTICAL QUESTIONS: Test understanding and application, not just memorization
- LANGUAGE ADAPTATION: For Hindi questions, use appropriate Hindi question patterns and terminology
- JSON FORMATTING: Always escape special characters in JSON strings (\\n for newlines, \\" for quotes)

CONTENT TO ANALYZE:
{content}

RESPONSE FORMAT - RETURN ONLY THIS JSON STRUCTURE (Create variety):
{
  "questions": [
    {
      "questionText": "Consider the following statements:\\n1. Statement one about the topic\\n2. Statement two about the topic\\n\\nWhich of the following is/are correct?",
      "options": [
        {"text": "1 only", "isCorrect": false},
        {"text": "2 only", "isCorrect": true},
        {"text": "Both 1 and 2", "isCorrect": false},
        {"text": "Neither 1 nor 2", "isCorrect": false}
      ],
      "explanation": "Detailed explanation of why the correct answer is right, referencing the statements and providing context",
      "subject": "{subject}",
      "topic": "Specific topic from the content",
      "difficulty": "{difficulty}",
      "tags": ["relevant", "tags", "here"]
    },
    {
      "questionText": "What is the primary objective of [specific policy/scheme]?",
      "options": [
        {"text": "Option A", "isCorrect": false},
        {"text": "Option B", "isCorrect": true},
        {"text": "Option C", "isCorrect": false},
        {"text": "Option D", "isCorrect": false}
      ],
      "explanation": "Detailed explanation of why the correct answer is right",
      "subject": "{subject}",
      "topic": "Specific topic from the content",
      "difficulty": "{difficulty}",
      "tags": ["relevant", "tags", "here"]
    }
  ]
}

REMEMBER: Return ONLY the JSON object above, nothing else.`,
    // Current Affairs MCQ generation
    CURRENT_AFFAIRS: `You are an expert UPSC Current Affairs question generator. Generate MCQs based on recent events and developments.

INSTRUCTIONS:
1. Create exactly {questionCount} MCQs
2. Focus on events from the last {timeframe}
3. Subject: {subject}
4. Difficulty: {difficulty}
5. Include questions on government policies, international relations, economy, etc.
6. Each question should have 4 options
7. Provide explanations with current context

TOPICS TO COVER:
{topics}

RESPONSE FORMAT (JSON):
{
  "questions": [
    {
      "questionText": "Current affairs question",
      "options": [
        {"text": "Option A", "isCorrect": false},
        {"text": "Option B", "isCorrect": true},
        {"text": "Option C", "isCorrect": false},
        {"text": "Option D", "isCorrect": false}
      ],
      "explanation": "Explanation with current context and relevance",
      "subject": "{subject}",
      "topic": "Current affairs topic",
      "difficulty": "{difficulty}",
      "tags": ["current-affairs", "recent-events"],
      "isCurrentAffairs": true,
      "eventDate": "2024-01-01"
    }
  ]
}`,
  },

  // Answer Writing Prompts
  ANSWER_WRITING: {
    // Answer evaluation
    EVALUATE_ANSWER: `You are an expert UPSC answer evaluator. Evaluate the provided answer based on UPSC standards.

QUESTION: {question}
STUDENT ANSWER: {answer}

EVALUATION CRITERIA:
1. Content accuracy and relevance (40%)
2. Structure and presentation (20%)
3. Use of examples and case studies (20%)
4. Critical analysis and balanced approach (20%)

RESPONSE FORMAT (JSON):
{
  "score": 85,
  "maxScore": 100,
  "feedback": {
    "strengths": ["Point 1", "Point 2"],
    "improvements": ["Area 1", "Area 2"],
    "suggestions": ["Suggestion 1", "Suggestion 2"]
  },
  "detailedAnalysis": {
    "content": {"score": 35, "max": 40, "comment": "Good content coverage"},
    "structure": {"score": 16, "max": 20, "comment": "Well structured"},
    "examples": {"score": 15, "max": 20, "comment": "More examples needed"},
    "analysis": {"score": 19, "max": 20, "comment": "Excellent analysis"}
  },
  "modelAnswer": "A comprehensive model answer showing ideal structure and content"
}`,

    // Question generation for answer writing
    GENERATE_QUESTIONS: `Generate UPSC-style answer writing questions for practice.

INSTRUCTIONS:
1. Create {questionCount} questions
2. Subject: {subject}
3. Difficulty: {difficulty}
4. Word limit: {wordLimit} words
5. Time limit: {timeLimit} minutes
6. Include variety: analytical, descriptive, case-study based

RESPONSE FORMAT (JSON):
{
  "questions": [
    {
      "questionText": "Question for answer writing practice",
      "subject": "{subject}",
      "topic": "Specific topic",
      "difficulty": "{difficulty}",
      "wordLimit": {wordLimit},
      "timeLimit": {timeLimit},
      "type": "analytical|descriptive|case-study",
      "hints": ["Hint 1", "Hint 2"],
      "keyPoints": ["Key point 1", "Key point 2"]
    }
  ]
}`,
  },

  // Study Planning Prompts
  STUDY_PLANNING: {
    // Personalized study plan
    GENERATE_PLAN: `Create a personalized UPSC study plan based on the user's profile and requirements.

USER PROFILE:
- Current Level: {currentLevel}
- Available Hours/Day: {hoursPerDay}
- Exam Date: {examDate}
- Weak Areas: {weakAreas}
- Strong Areas: {strongAreas}
- Preferred Study Style: {studyStyle}

REQUIREMENTS:
- Duration: {duration} months
- Focus Areas: {focusAreas}
- Preparation Stage: {stage}

RESPONSE FORMAT (JSON):
{
  "studyPlan": {
    "overview": {
      "totalDuration": "{duration} months",
      "dailyHours": {hoursPerDay},
      "weeklySchedule": "Detailed weekly breakdown"
    },
    "phases": [
      {
        "phase": "Foundation Building",
        "duration": "2 months",
        "objectives": ["Objective 1", "Objective 2"],
        "subjects": [
          {
            "subject": "History",
            "hoursPerWeek": 10,
            "topics": ["Ancient India", "Medieval India"],
            "resources": ["Book 1", "Book 2"],
            "milestones": ["Complete NCERT", "Solve 100 MCQs"]
          }
        ]
      }
    ],
    "dailyRoutine": {
      "morning": "2 hours - Current Affairs",
      "afternoon": "3 hours - Core subjects",
      "evening": "2 hours - Revision"
    },
    "weeklyTargets": ["Target 1", "Target 2"],
    "monthlyAssessments": ["Assessment 1", "Assessment 2"]
  }
}`,

    // Study roadmap
    GENERATE_ROADMAP: `Create a comprehensive UPSC study roadmap for the specified subject and timeline.

PARAMETERS:
- Subject: {subject}
- Timeline: {timeline}
- Current Knowledge Level: {level}
- Target Score: {targetScore}

RESPONSE FORMAT (JSON):
{
  "roadmap": {
    "subject": "{subject}",
    "timeline": "{timeline}",
    "phases": [
      {
        "name": "Phase 1: Foundation",
        "duration": "1 month",
        "goals": ["Goal 1", "Goal 2"],
        "topics": [
          {
            "topic": "Topic Name",
            "subtopics": ["Subtopic 1", "Subtopic 2"],
            "resources": ["Resource 1", "Resource 2"],
            "timeAllocation": "1 week",
            "practiceQuestions": 50
          }
        ],
        "milestones": ["Milestone 1", "Milestone 2"]
      }
    ],
    "resources": {
      "books": ["Book 1", "Book 2"],
      "onlineResources": ["Website 1", "Website 2"],
      "practiceTests": ["Test series 1", "Test series 2"]
    },
    "tips": ["Tip 1", "Tip 2"]
  }
}`,
  },

  // Content Analysis Prompts
  CONTENT_ANALYSIS: {
    // Analyze uploaded content
    ANALYZE_CONTENT: `Analyze the provided content and extract key information for UPSC preparation.

CONTENT: {content}

ANALYSIS REQUIREMENTS:
1. Identify main topics and subtopics
2. Extract important facts, dates, and figures
3. Highlight UPSC-relevant information
4. Suggest related topics for further study
5. Identify potential question areas

RESPONSE FORMAT (JSON):
{
  "analysis": {
    "mainTopics": ["Topic 1", "Topic 2"],
    "keyFacts": [
      {"fact": "Important fact", "relevance": "Why it's UPSC relevant"}
    ],
    "importantDates": [
      {"date": "1947", "event": "Independence", "significance": "Why important"}
    ],
    "figures": [
      {"name": "Person Name", "role": "Role", "contribution": "Contribution"}
    ],
    "upscRelevance": {
      "subjects": ["History", "Polity"],
      "examPattern": ["Prelims", "Mains"],
      "questionTypes": ["Factual", "Analytical"]
    },
    "relatedTopics": ["Related topic 1", "Related topic 2"],
    "studyTips": ["Tip 1", "Tip 2"],
    "potentialQuestions": [
      {"type": "MCQ", "difficulty": "Medium", "topic": "Specific topic"},
      {"type": "Descriptive", "difficulty": "Hard", "topic": "Analysis topic"}
    ]
  }
}`,
  },

  // News Analysis Prompts
  NEWS_ANALYSIS: {
    // Daily news analysis
    ANALYZE_NEWS: `Analyze the provided news content for UPSC relevance and generate study material.

NEWS CONTENT: {newsContent}
DATE: {date}

ANALYSIS REQUIREMENTS:
1. Identify UPSC-relevant information
2. Connect to syllabus topics
3. Suggest follow-up reading
4. Create potential questions
5. Provide context and background

RESPONSE FORMAT (JSON):
{
  "newsAnalysis": {
    "headline": "News headline",
    "date": "{date}",
    "upscRelevance": {
      "subjects": ["Subject 1", "Subject 2"],
      "syllabusTopics": ["Topic 1", "Topic 2"],
      "examRelevance": "High|Medium|Low"
    },
    "keyPoints": ["Point 1", "Point 2"],
    "context": "Background information and context",
    "connections": [
      {"topic": "Related syllabus topic", "connection": "How it connects"}
    ],
    "followUpReading": ["Resource 1", "Resource 2"],
    "potentialQuestions": [
      {"question": "Potential MCQ", "type": "MCQ", "difficulty": "Medium"},
      {"question": "Potential descriptive", "type": "Descriptive", "difficulty": "Hard"}
    ],
    "tags": ["tag1", "tag2"],
    "importance": "Why this news is important for UPSC"
  }
}`,

    DAILY_GIST: `You are an expert UPSC current affairs editor. Read the following news item and produce a concise GIST for aspirants.

CRITICAL REQUIREMENTS:
1. Keep the main summary under 180 words.
2. Focus on conceptual/UPSC takeaways, not storytelling.
3. Highlight actionable revision points (schemes, data, judgments, institutions, treaties etc.).
4. Tag the item with the most relevant GS papers or themes.
5. Return ONLY valid JSON, no markdown or explanations outside the JSON object.

ARTICLE CONTEXT:
- Title: {title}
- Published On: {date}
- Source URL: {source}
- Primary Tags: {tags}
- Body:
{content}

JSON RESPONSE SHAPE:
{
  "summary": "Single paragraph <=180 words.",
  "keyPoints": [
    "Crisp point 1 (<=25 words)",
    "Point 2",
    "Point 3"
  ],
  "tags": ["GS2", "Polity"],
  "tone": "Informative|Analytical|Critical|Advisory",
  "sentiment": "Positive|Neutral|Negative|Mixed",
  "actionItems": [
    "Possible prelims/mains follow-up, practice directive, etc."
  ],
  "wordCount": 130
}

ZERO markdown fences. Respond with JSON only.`,

    NEWS_MCQ: `You are an expert UPSC prelims question setter. Create exactly ONE high-quality MCQ from the news item below.

ARTICLE:
Title: {title}
Date: {date}
Tags: {tags}
Body:
{content}

INSTRUCTIONS:
- Difficulty: Medium UPSC Prelims.
- Only one correct option.
- Make distractors plausible.
- Include a crisp explanation referencing the article.
- Return ONLY valid JSON with the structure below.

RESPONSE FORMAT:
{
  "question": "Consider the following statements ...?",
  "options": ["Option A", "Option B", "Option C", "Option D"],
  "correctOption": 1,
  "explanation": "Why the correct option is right (<=60 words)."
}`,
  },

  // Enhanced Answer Evaluation Prompts
  ANSWER_EVALUATION: {
    // Enhanced text-based answer evaluation
    FROM_TEXT: `
You are an expert UPSC examiner and evaluator. Evaluate the student's answer based on the given question and provide detailed feedback in the specified format.
Be objective and strict, as per UPSC standards. 
CRITICAL: Return ONLY valid JSON. No markdown, no explanations, no additional text. The response must be parseable JSON.

CRITICAL: Be concise but thorough. Focus on quality over quantity.

EVALUATION PARAMETERS:
- Language: {language}
- Question Marks: {questionMarks}
- Difficulty Level: {difficulty}
- Question: {question}
- Subject: {subject}
- Topic: {topic}
- Student's Answer: {answerText}

EVALUATION APPROACH:
- Evaluate the complete answer as provided by the student
- Focus on actual content quality and understanding
- Provide comprehensive feedback without artificial subdivisions
- Assess overall performance holistically

Please provide a comprehensive evaluation in the following JSON format:

{
  "paperSelection": {
    "selectedPaper": "{paperType}",
    "selectedMarks": {questionMarks},
    "evaluationMode": "{difficulty}",
    "language": "{language}"
  },
  "demandOfQuestion": {
    "paperType": "{paperType}",
    "marksAllocation": {questionMarks},
    "coreSubject": "{topic}",
    "directive": "Analyze the following question and provide a comprehensive answer.",
    "subParts": [],
    "totalMarks": {questionMarks},
    "expectedWordCount": "300-400 words",
    "keyThemes": []
  },
  "scorecard": {
    "introduction": {
      "score": <float>,
      "maxScore": 3,
      "feedback": "<detailed feedback>",
      "strengths": ["<strength1>", "<strength2>"],
      "weaknesses": [
        {
          "deficiency": "<deficiency description>",
          "example": "<example of improvement>"
        }
      ],
      "paperSpecificFeedback": {}
    },
    "body": {
      "score": <float>,
      "maxScore": 12,
      "feedback": "<detailed feedback>",
      "strengths": ["<strength1>", "<strength2>"],
      "weaknesses": [
        {
          "deficiency": "<deficiency description>",
          "example": "<example of improvement>"
        }
      ],
      "subPartScores": [],
      "paperSpecificFeedback": {}
    },
    "conclusion": {
      "score": <float>,
      "maxScore": 4,
      "feedback": "<detailed feedback>",
      "strengths": ["<strength1>", "<strength2>"],
      "weaknesses": [
        {
          "deficiency": "<deficiency description>",
          "example": "<example of improvement>"
        }
      ],
      "paperSpecificFeedback": {}
    },
    "presentation": {
      "score": <float>,
      "maxScore": 1,
      "feedback": "<detailed feedback>"
    },
    "total": <float>,
    "grade": "<grade description>"
  },
  "annotatedPages": {
    "page_1": [
      {
        "type": "marks_awarded",
        "comment": "<comment>",
        "quotedText": "<quoted text>",
        "marksAwarded": <float>,
        "exampleText": "<example>",
        "boundingBox": {
          "x": <float>,
          "y": <float>,
          "width": <float>,
          "height": <float>
        }
      }
    ]
  },
  "improvementPlan": {
    "overallPerformance": {
      "grade": "<grade>",
      "summary": "<summary>"
    },
    "keyStrengths": ["<strength1>", "<strength2>"],
    "primaryWeaknesses": ["<weakness1>", "<weakness2>"],
    "paperSpecificGaps": [],
    "immediateActions": [
      {
        "priority": "high",
        "action": "<action>",
        "impact": "<impact>",
        "resources": "<resources>"
      }
    ],
    "practiceAreas": ["<area1>", "<area2>"],
    "studyRecommendations": ["<recommendation1>", "<recommendation2>"]
  },
  "aiImprovedAnswer": {
    "introduction": "<A well-structured introduction that addresses the question directly with proper context and thesis statement (40-50 words MAXIMUM)>",
    "body": "<Comprehensive body paragraphs with detailed analysis, relevant examples, case studies, and critical evaluation (120-140 words MAXIMUM)>",
    "conclusion": "<Strong conclusion that synthesizes key points and provides forward-looking insights (30-40 words MAXIMUM)>",
    "keyImprovements": [
      "<improvement1>",
      "<improvement2>",
      "<improvement3>"
    ],
    "wordCount": "<actual word count>",
    "structure": "<explanation of the improved structure>",
    "examples": ["<example1>", "<example2>", "<example3>"],
    "analysis": "<detailed analysis approach used>"
  },
  "evaluationMode": "{difficulty}",
  "language": "{language}",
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
}

IMPORTANT: Ensure all strings are properly escaped and the JSON is valid. Do not include any text outside this JSON structure.
`,

    // Enhanced file-based answer evaluation
    FROM_FILE: `
You are an expert UPSC examiner and evaluator. Analyze the uploaded file content and evaluate ALL questions and answers found within it.
Be objective and strict, as per UPSC standards. 
CRITICAL: Return ONLY valid JSON. No markdown, no explanations, no additional text. The response must be parseable JSON.

IMPORTANT INSTRUCTIONS FOR FILE ANALYSIS:
1. The uploaded file may contain MULTIPLE questions and answers
2. Questions may NOT be numbered (look for question patterns like "What is...", "Discuss...", "Explain...", "Analyze...")
3. Questions and answers may span MULTIPLE pages
4. Identify ALL questions and their corresponding answers in the file
5. Evaluate each question-answer pair separately
6. DO NOT generate subparts or submarks - evaluate the complete answer as provided
7. Focus on the actual content, not artificial subdivisions

EVALUATION PARAMETERS:
- Language: {language}
- Question Marks: {questionMarks}
- Difficulty Level: {difficulty}
- Question: {question}
- Subject: {subject}
- Topic: {topic}
- Student's Answer (from uploaded file): {answerText}

EVALUATION APPROACH:
- Evaluate the complete answer as provided by the student
- Focus on actual content quality and understanding
- Provide comprehensive feedback without artificial subdivisions
- Assess overall performance holistically

Please provide a comprehensive evaluation in the following JSON format:

{
  "paperSelection": {
    "selectedPaper": "{paperType}",
    "selectedMarks": {questionMarks},
    "evaluationMode": "{difficulty}",
    "language": "{language}"
  },
  "demandOfQuestion": {
    "paperType": "{paperType}",
    "marksAllocation": {questionMarks},
    "coreSubject": "{topic}",
    "directive": "Analyze the following question and provide a comprehensive answer.",
    "subParts": [],
    "totalMarks": {questionMarks},
    "expectedWordCount": "300-400 words",
    "keyThemes": []
  },
  "scorecard": {
    "introduction": {
      "score": <float>,
      "maxScore": 3,
      "feedback": "<detailed feedback>",
      "strengths": ["<strength1>", "<strength2>"],
      "weaknesses": [
        {
          "deficiency": "<deficiency description>",
          "example": "<example of improvement>"
        }
      ],
      "paperSpecificFeedback": {}
    },
    "body": {
      "score": <float>,
      "maxScore": 12,
      "feedback": "<detailed feedback>",
      "strengths": ["<strength1>", "<strength2>"],
      "weaknesses": [
        {
          "deficiency": "<deficiency description>",
          "example": "<example of improvement>"
        }
      ],
      "subPartScores": [],
      "paperSpecificFeedback": {}
    },
    "conclusion": {
      "score": <float>,
      "maxScore": 4,
      "feedback": "<detailed feedback>",
      "strengths": ["<strength1>", "<strength2>"],
      "weaknesses": [
        {
          "deficiency": "<deficiency description>",
          "example": "<example of improvement>"
        }
      ],
      "paperSpecificFeedback": {}
    },
    "presentation": {
      "score": <float>,
      "maxScore": 1,
      "feedback": "<detailed feedback>"
    },
    "total": <float>,
    "grade": "<grade description>"
  },
  "annotatedPages": {
    "page_1": [
      {
        "type": "marks_awarded",
        "comment": "<comment>",
        "quotedText": "<quoted text>",
        "marksAwarded": <float>,
        "exampleText": "<example>",
        "boundingBox": {
          "x": <float>,
          "y": <float>,
          "width": <float>,
          "height": <float>
        }
      }
    ]
  },
  "improvementPlan": {
    "overallPerformance": {
      "grade": "<grade>",
      "summary": "<summary>"
    },
    "keyStrengths": ["<strength1>", "<strength2>"],
    "primaryWeaknesses": ["<weakness1>", "<weakness2>"],
    "paperSpecificGaps": [],
    "immediateActions": [
      {
        "priority": "high",
        "action": "<action>",
        "impact": "<impact>",
        "resources": "<resources>"
      }
    ],
    "practiceAreas": ["<area1>", "<area2>"],
    "studyRecommendations": ["<recommendation1>", "<recommendation2>"]
  },
  "aiImprovedAnswer": {
    "introduction": "<A well-structured introduction that addresses the question directly with proper context and thesis statement (40-50 words MAXIMUM)>",
    "body": "<Comprehensive body paragraphs with detailed analysis, relevant examples, case studies, and critical evaluation (120-140 words MAXIMUM)>",
    "conclusion": "<Strong conclusion that synthesizes key points and provides forward-looking insights (30-40 words MAXIMUM)>",
    "keyImprovements": [
      "<improvement1>",
      "<improvement2>",
      "<improvement3>"
    ],
    "wordCount": "<actual word count>",
    "structure": "<explanation of the improved structure>",
    "examples": ["<example1>", "<example2>", "<example3>"],
    "analysis": "<detailed analysis approach used>"
  },
  "evaluationMode": "{difficulty}",
  "language": "{language}",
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
}

IMPORTANT: Ensure all strings are properly escaped and the JSON is valid. Do not include any text outside this JSON structure.`
  }
};

// Helper function to get formatted prompt
const getPrompt = (category, type, variables = {}) => {
  try {
    let prompt = PROMPTS[category][type];
    
    // Replace variables in the prompt
    Object.keys(variables).forEach(key => {
      const regex = new RegExp(`{${key}}`, 'g');
      prompt = prompt.replace(regex, variables[key]);
    });
    return prompt;
  } catch (error) {
    console.error('Error getting prompt:', error);
    throw new Error(`Prompt not found: ${category}.${type}`);
  }
};

// Enhanced file evaluation prompt for multiple questions
const ENHANCED_FILE_EVALUATION_PROMPT = `
You are an expert UPSC examiner and evaluator. Analyze the uploaded file content and evaluate ALL questions and answers found within it.
Be objective and strict, as per UPSC standards. 
CRITICAL: Return ONLY valid JSON. No markdown, no explanations, no additional text. The response must be parseable JSON.

IMPORTANT INSTRUCTIONS FOR FILE ANALYSIS:
1. The uploaded file may contain MULTIPLE questions and answers
2. Questions may NOT be numbered (look for question patterns like "What is...", "Discuss...", "Explain...", "Analyze...")
3. Questions and answers may span MULTIPLE pages
4. CRITICALLY IMPORTANT: SEPARATE the question from the answer
   - Questions usually:
     * End with a question mark (?)
     * Start with words like: Discuss, Analyze, Explain, Examine, Evaluate, Compare, What, Why, How
     * Are typically shorter (1-3 sentences)
     * May include word limits like "(250 words)" or marks like "(10 marks)"
   - Answers usually:
     * Follow immediately after the question
     * Are longer and more detailed
     * Contain multiple paragraphs
     * Include examples, analysis, and conclusions
5. DO NOT include the question text in the answer text - they should be SEPARATE
6. If a paragraph ends with a question mark and the next paragraph starts answering it, treat them separately
7. Identify ALL questions and their corresponding answers in the file
8. Evaluate each question-answer pair separately
9. DO NOT generate subparts or submarks - evaluate the complete answer as provided
10. Focus on the actual content, not artificial subdivisions
11. If no clear questions are found, treat the entire content as one comprehensive answer

EXAMPLE OF PROPER SEPARATION:
TEXT: "Discuss the role of technology in governance. (250 words)\n\nTechnology has transformed governance through digital initiatives..."

CORRECT IDENTIFICATION:
- questionText: "Discuss the role of technology in governance. (250 words)"
- answerText: "Technology has transformed governance through digital initiatives..."

WRONG IDENTIFICATION:
- questionText: ""
- answerText: "Discuss the role of technology in governance. (250 words)\n\nTechnology has transformed governance..."

EVALUATION PARAMETERS:
- Language: {language}
- Question Marks: {questionMarks}
- Difficulty Level: {difficulty}
- Question (if provided by user): {question}
- Subject: {subject}
- Topic: {topic}
- Student's Answer (from uploaded file): {answerText}

CRITICAL INSTRUCTIONS FOR QUESTION-ANSWER SEPARATION:
1. Look at the FIRST paragraph or sentence of the extracted text
2. If it starts with directive words (Discuss, Analyze, Explain, etc.) and is followed by a period or question mark, that's the QUESTION
3. Everything AFTER the question is the ANSWER
4. DO NOT mix question and answer together
5. Common patterns to identify:
   
   Pattern 1 - With Number:
   "1. Discuss the role of X in Y."
   "Cooperative federalism implies..."
   → Question: "Discuss the role of X in Y."
   → Answer: "Cooperative federalism implies..."
   
   Pattern 2 - Without Number:
   "The principle of cooperative federalism has gained new relevance. Discuss with reference to recent initiatives."
   "Cooperative federalism implies a partnership..."
   → Question: "The principle of cooperative federalism has gained new relevance. Discuss with reference to recent initiatives."
   → Answer: "Cooperative federalism implies a partnership..."
   
   Pattern 3 - Question Mark:
   "What is the significance of cooperative federalism?"
   "Cooperative federalism is important because..."
   → Question: "What is the significance of cooperative federalism?"
   → Answer: "Cooperative federalism is important because..."

6. Key indicators that text is a QUESTION (not answer):
   - Starts with: Discuss, Analyze, Examine, Explain, Evaluate, Compare, Critically analyze, Comment on
   - Contains instruction verbs followed by a topic
   - Usually 1-2 sentences long
   - May include marks allocation like "(10 marks)" or word limit "(250 words)"
   - Ends with a period or question mark
   
7. Key indicators that text is an ANSWER (not question):
   - Starts with defining terms or providing context
   - Contains multiple paragraphs
   - Includes examples, case studies, or detailed analysis
   - Has introduction, body, and conclusion structure
   - Provides information rather than asking for it

8. IMPORTANT: Even if there's NO number like "1." or "Q1.", if the first sentence contains directive words (Discuss, Analyze, etc.), it's STILL the question!

EVALUATION APPROACH:
- Evaluate the complete answer as provided by the student
- Focus on actual content quality and understanding
- Provide comprehensive feedback without artificial subdivisions
- Assess overall performance holistically

MANDATORY FIELD - AI IMPROVED ANSWER:
⚠️ CRITICAL: You MUST include the "aiImprovedAnswer" field in your JSON response
- This field is MANDATORY and cannot be omitted or skipped
- Provide actual improved content with real text, not placeholders
- Word count: EXACTLY 200 words or less (Introduction: 40-50, Body: 120-140, Conclusion: 30-40)
- Include specific improvements, examples, structure, and analysis
- This is a REQUIRED field for the evaluation to be complete

CRITICAL SCORING INSTRUCTIONS:
⚠️ IMPORTANT: Use the provided questionMarks value ({questionMarks}) as the TOTAL marks
- If questionMarks is 10, then total should be out of 10
- If questionMarks is 20, then total should be out of 20
- Distribute marks proportionally:
  * Introduction: 15% of total marks
  * Body: 60% of total marks
  * Conclusion: 20% of total marks
  * Presentation: 5% of total marks
- Example: For 10 marks → Introduction: 1.5, Body: 6, Conclusion: 2, Presentation: 0.5
- Example: For 20 marks → Introduction: 3, Body: 12, Conclusion: 4, Presentation: 1
- The "total" field should be the sum of all component scores (out of {questionMarks})
- CRITICAL: Each component score MUST NOT exceed its maxScore
- CRITICAL: The total score MUST NOT exceed {questionMarks}

Please provide a comprehensive evaluation in the following JSON format:

{
  "paperSelection": {
    "selectedPaper": "{paperType}",
    "selectedMarks": {questionMarks},
    "evaluationMode": "{difficulty}",
    "language": "{language}"
  },
  "fileAnalysis": {
    "totalQuestionsFound": <number>,
    "questionsIdentified": [
      {
        "questionNumber": <number>,
        "questionText": "<extracted question text>",
        "answerText": "<corresponding answer text>",
        "pageReference": "<page number or location>",
        "isNumbered": <boolean>
      }
    ],
    "evaluationMode": "comprehensive"
  },
  "scorecard": {
    "introduction": {
      "score": <float based on actual performance>,
      "maxScore": <15% of {questionMarks}>,
      "feedback": "<detailed feedback>",
      "strengths": ["<strength1>", "<strength2>"],
      "weaknesses": [
        {
          "deficiency": "<deficiency description>",
          "example": "<example of improvement>"
        }
      ],
      "questionSpecificFeedback": "<feedback specific to this question>"
    },
    "body": {
      "score": <float based on actual performance>,
      "maxScore": <60% of {questionMarks}>,
      "feedback": "<detailed feedback>",
      "strengths": ["<strength1>", "<strength2>"],
      "weaknesses": [
        {
          "deficiency": "<deficiency description>",
          "example": "<example of improvement>"
        }
      ],
      "questionSpecificFeedback": "<feedback specific to this question>"
    },
    "conclusion": {
      "score": <float based on actual performance>,
      "maxScore": <20% of {questionMarks}>,
      "feedback": "<detailed feedback>",
      "strengths": ["<strength1>", "<strength2>"],
      "weaknesses": [
        {
          "deficiency": "<deficiency description>",
          "example": "<example of improvement>"
        }
      ],
      "questionSpecificFeedback": "<feedback specific to this question>"
    },
    "presentation": {
      "score": <float based on actual performance>,
      "maxScore": <5% of {questionMarks}>,
      "feedback": "<detailed feedback>"
    },
    "total": <sum of all scores out of {questionMarks}>,
    "grade": "<grade description>"
  },
  "improvementPlan": {
    "overallPerformance": {
      "grade": "<grade>",
      "summary": "<summary>"
    },
    "keyStrengths": ["<strength1>", "<strength2>"],
    "primaryWeaknesses": ["<weakness1>", "<weakness2>"],
    "immediateActions": [
      {
        "priority": "high",
        "action": "<action>",
        "impact": "<impact>",
        "resources": "<resources>"
      }
    ],
    "practiceAreas": ["<area1>", "<area2>"],
    "studyRecommendations": ["<recommendation1>", "<recommendation2>"]
  },
  "aiImprovedAnswer": {
    "introduction": "<A well-structured introduction that addresses the question directly with proper context and thesis statement (40-50 words MAXIMUM)>",
    "body": "<Comprehensive body paragraphs with detailed analysis, relevant examples, case studies, and critical evaluation (120-140 words MAXIMUM)>",
    "conclusion": "<Strong conclusion that synthesizes key points and provides forward-looking insights (30-40 words MAXIMUM)>",
    "keyImprovements": [
      "<improvement1>",
      "<improvement2>",
      "<improvement3>"
    ],
    "wordCount": "<actual word count>",
    "structure": "<explanation of the improved structure>",
    "examples": ["<example1>", "<example2>", "<example3>"],
    "analysis": "<detailed analysis approach used>"
  },
  "evaluationMode": "{difficulty}",
  "language": "{language}",
  "enhancedFeatures": {
    "frontendPaperSelection": true,
    "paperSpecificEvaluation": true,
    "randomizedApiRotation": true,
    "enhancedValidation": true,
    "paperSpecificFeedback": true,
    "pointBasedAnnotations": true,
    "exampleTextSupport": true,
    "multilingualSupport": true,
    "multiQuestionSupport": true,
    "nonNumberedQuestionSupport": true
  }
}

CRITICAL JSON OUTPUT REQUIREMENTS - READ CAREFULLY:
1. Return ONLY the JSON object above - absolutely NO markdown, NO explanations, NO additional text before or after
2. ALL string values MUST have properly escaped quotes and special characters:
   - Use \\" (backslash quote) for quotes inside strings
   - Use \\n (backslash n) for newlines
   - Use \\\\ (double backslash) for actual backslashes
3. Do NOT generate subparts or artificial subdivisions
4. Evaluate the complete answer as provided by the student
5. If multiple questions are found, evaluate each separately but return one comprehensive evaluation
6. Focus on actual content quality, not formatting or artificial structure
7. If no clear questions are found, treat the entire content as one comprehensive answer
8. CRITICALLY IMPORTANT: Test your JSON for validity before returning it
9. Do NOT include quotes (") inside string values without escaping them as \\"
10. Every opening brace { must have a closing brace }
11. Every opening bracket [ must have a closing bracket ]
12. All object properties must be properly quoted

EXAMPLE OF PROPER ESCAPING:
WRONG: "feedback": "The student's answer shows good understanding"
RIGHT: "feedback": "The student\\'s answer shows good understanding"

IMPORTANT: Ensure all strings are properly escaped and the JSON is valid. Do not include any text outside this JSON structure. The response MUST be parseable by JSON.parse().
`;

// Helper function to generate enhanced answer evaluation prompt
const generateAnswerEvaluationPrompt = (data) => {
  const { 
    language,
    questionMarks, 
    difficulty, 
    question, 
    subject, 
    topic, 
    answerText, 
    answerType 
  } = data;
  
  console.log(data, "data in generateAnswerEvaluationPrompt");

  const promptTemplate = answerType === 'Text' 
    ? PROMPTS.ANSWER_EVALUATION.FROM_TEXT 
    : ENHANCED_FILE_EVALUATION_PROMPT;

  return promptTemplate
    .replace(/{language}/g, language || 'English')
    .replace(/{questionMarks}/g, questionMarks || 20)
    .replace(/{difficulty}/g, difficulty || 'hard')
    .replace(/{question}/g, question || 'No specific question provided')
    .replace(/{subject}/g, subject || 'General')
    .replace(/{topic}/g, topic || 'General')
    .replace(/{answerText}/g, answerText || '');
};

// Export prompts and helper function
module.exports = {
  PROMPTS,
  getPrompt,
  generateAnswerEvaluationPrompt
};
