import {
  Brain,
  CheckCircle,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Star,
  Target,
  TrendingUp,
} from "lucide-react";
import React from "react";

interface Feedback {
  strengths: string[];
  improvements: string[];
}

interface EvaluationData {
  question: string;
  subject: string;
  topic: string;
  submittedAnswer: string;
  fileProcessing?: {
    originalFileName?: string;
    fileSize?: number;
    extractedText?: string;
    processingStatus?: "Pending" | "Processing" | "Completed" | "Failed";
    imagePreviews?: string[];
  };
  overallScore: number;
  overallScoreMax: number;
  feedback: Feedback;
  aiSuggestions: string[];
  modelAnswer?: string;

  // New AI Response Structure - Exact Match
  paperSelection?: {
    selectedPaper: string;
    selectedMarks: number;
    evaluationMode: string;
    language: string;
  };

  completeAIResponse?: {
    paperSelection?: {
      selectedPaper: string;
      selectedMarks: number;
      evaluationMode: string;
      language: string;
    };
    scorecard?: {
      [key: string]: {
        score: number;
        maxScore: number;
        feedback: string;
        strengths?: string[];
        weaknesses?: Array<{ deficiency: string; example: string }> | string[];
        suggestedApproach?: string;
        areasToImprove?: Array<{
          issue: string;
          suggestedApproach: string;
        }>;
      };
    };
    improvementPlan?: {
      overallPerformance?: {
        grade: string;
        summary: string;
      };
      primaryWeaknesses?: string[];
      immediateActions?: Array<{
        priority: string;
        action: string;
        impact: string;
        resources: string;
      }>;
      studyRecommendations?: string[];
      practiceAreas?: string[];
    };
    criticalNote?: string;
    subPartAnalysis?: Array<{
      statement: string;
      score: number;
      maxScore: number;
      pageNumber?: number;
      detailedFeedback?: string;
    }>;
    performanceSummary?: string;
    criticalWeaknesses?: string[];
    aiImprovedAnswer?: {
      introduction: string;
      body: string;
      conclusion: string;
      keyImprovements: string[];
      wordCount: string;
      structure: string;
      examples: string[];
      analysis: string;
    };
  };

  fileAnalysis?: {
    totalQuestionsFound: number;
    questionsIdentified: Array<{
      questionNumber: number;
      questionText: string;
      answerText: string;
      pageReference: string;
      isNumbered: boolean;
    }>;
    evaluationMode: string;
  };

  scorecard?: {
    introduction: {
      score: number;
      maxScore: number;
      feedback: string;
      strengths: string[];
      weaknesses: Array<{ deficiency: string; example: string }>;
      questionSpecificFeedback: string;
    };
    body: {
      score: number;
      maxScore: number;
      feedback: string;
      strengths: string[];
      weaknesses: Array<{ deficiency: string; example: string }>;
      questionSpecificFeedback: string;
    };
    conclusion: {
      score: number;
      maxScore: number;
      feedback: string;
      strengths: string[];
      weaknesses: Array<{ deficiency: string; example: string }>;
      questionSpecificFeedback: string;
    };
    presentation: {
      score: number;
      maxScore: number;
      feedback: string;
    };
    total: number;
    grade: string;
  };

  improvementPlan?: {
    overallPerformance: {
      grade: string;
      summary: string;
    };
    keyStrengths: string[];
    primaryWeaknesses: string[];
    immediateActions: Array<{
      priority: string;
      action: string;
      impact: string;
      resources: string;
    }>;
    practiceAreas: string[];
    studyRecommendations: string[];
  };

  aiImprovedAnswer?: {
    introduction: string;
    body: string;
    conclusion: string;
    keyImprovements: string[];
    wordCount: string;
    structure: string;
    examples: string[];
    analysis: string;
  };

  evaluationMode?: string;
  language?: string;

  enhancedFeatures?: {
    frontendPaperSelection: boolean;
    paperSpecificEvaluation: boolean;
    randomizedApiRotation: boolean;
    enhancedValidation: boolean;
    paperSpecificFeedback: boolean;
    pointBasedAnnotations: boolean;
    exampleTextSupport: boolean;
    multilingualSupport: boolean;
    multiQuestionSupport: boolean;
    nonNumberedQuestionSupport: boolean;
  };

  // Legacy fields for backward compatibility
  rawAIResponseText?: string;
  responseLength?: number;
}

interface AIEvaluationFeedbackProps {
  evaluationData?: EvaluationData;
}

// Dummy data to demonstrate the UI structure and data rendering.
// This data will be used as fallback when evaluation data is not provided.
const dummyEvaluationData: EvaluationData = {
  question: `Analyze the role of technology in improving governance and service delivery in India. Cite relevant examples and discuss both opportunities and challenges. (250 words)`,
  subject: "GS 2",
  topic: "Governance",
  submittedAnswer: `Technology has revolutionized governance in India through various digital initiatives that have improved service delivery and citizen engagement. The Digital India program, launched in 2015, serves as the cornerstone of this transformation.

One of the most prominent examples is the successful implementation of the Aadhaar system, which has enabled direct benefit transfers (DBT) worth over ₹2.5 lakh crores, reducing leakages and corruption. Similarly, the Unified Payment Interface (UPI) has brought financial inclusion to millions of previously unbanked citizens.

E-governance platforms like MyGov have enhanced citizen participation in policy-making, while initiatives like Digilocker have simplified access to government documents and verification. The Common Service Centers (CSCs) have extended digital services to rural areas, bridging the urban-rural divide.

However, challenges persist. The digital divide remains significant, with rural and elderly populations struggling to access these services. Data privacy is also a growing concern, with increased digitization, as evidenced by various data breaches. Privacy issues surrounding data collection and usage need to be addressed urgently.

The COVID-19 pandemic highlighted both the strengths and limitations of digital governance. While platforms like Aarogya Setu enabled contact tracing, they also raised questions about mass surveillance. Therefore, balancing innovation and security is key to a robust digital governance framework.`,
  overallScore: 7.8,
  overallScoreMax: 10,
  feedback: {
    strengths: [
      "Excellent use of specific examples like JAM trinity and Aadhaar system",
      "Good balance between opportunities and challenges as asked in the question",
      "Strong conclusion with forward-looking perspective",
    ],
    improvements: [
      "Consider adding more recent examples like PM-WANI or Account Aggregator framework",
      "Language could be more concise in some areas to improve flow",
      "Add more quantitative data to strengthen arguments where possible",
    ],
  },
  scorecard: {
    introduction: {
      score: 2.5,
      maxScore: 3,
      feedback: "Good introduction with clear context",
      strengths: ["Clear thesis statement", "Good context setting"],
      weaknesses: [
        {
          deficiency: "Could be more specific",
          example: "Add specific examples",
        },
      ],
      questionSpecificFeedback:
        "Introduction effectively sets the context for technology in governance",
    },
    body: {
      score: 8.5,
      maxScore: 12,
      feedback: "Strong body with good examples and analysis",
      strengths: [
        "Excellent examples like Aadhaar and UPI",
        "Good balance of opportunities and challenges",
      ],
      weaknesses: [
        {
          deficiency: "Could add more recent examples",
          example: "Include PM-WANI or Account Aggregator",
        },
      ],
      questionSpecificFeedback:
        "Body effectively addresses both opportunities and challenges as asked",
    },
    conclusion: {
      score: 3.5,
      maxScore: 4,
      feedback: "Strong conclusion with forward-looking perspective",
      strengths: ["Good synthesis", "Forward-looking insights"],
      weaknesses: [
        {
          deficiency: "Could be more specific",
          example: "Add specific recommendations",
        },
      ],
      questionSpecificFeedback: "Conclusion effectively synthesizes key points",
    },
    presentation: {
      score: 0.8,
      maxScore: 1,
      feedback: "Good presentation and structure",
    },
    total: 7.8,
    grade: "Good",
  },
  aiSuggestions: [
    "Improve topic sentences for better clarity",
    "Add more specific examples to support points",
    "Consider expanding on the economic implications",
  ],
};

const AIEvaluationFeedback: React.FC<AIEvaluationFeedbackProps> = ({
  evaluationData,
}) => {
  // Use provided evaluation data or fallback to dummy data
  const data = evaluationData || dummyEvaluationData;

  // Debug logging removed

  // State for tabs (introduction, body, conclusion, presentation)
  const [activeTab, setActiveTab] = React.useState<string>("introduction");

  // State for strengths/weaknesses tab
  const [strengthsWeaknessesTab, setStrengthsWeaknessesTab] =
    React.useState<string>("strengths");

  // State for improvement plan tabs (immediate actions, study recommendations, practice areas)
  const [improvementPlanTab, setImprovementPlanTab] =
    React.useState<string>("immediateActions");

  // State for AI Improved Answer Details tabs
  const [aiImprovedAnswerTab, setAiImprovedAnswerTab] =
    React.useState<string>("structure");

  // Set initial tab based on available data
  React.useEffect(() => {
    if (data.scorecard) {
      if (data.scorecard.introduction) {
        setActiveTab("introduction");
      } else if (data.scorecard.body) {
        setActiveTab("body");
      } else if (data.scorecard.conclusion) {
        setActiveTab("conclusion");
      } else if (data.scorecard.presentation) {
        setActiveTab("presentation");
      }
    }

    // Set initial strengths/weaknesses tab
    if (
      (data.completeAIResponse?.improvementPlan as any)?.keyStrengths?.length >
      0
    ) {
      setStrengthsWeaknessesTab("strengths");
    } else if (
      data.completeAIResponse?.improvementPlan?.primaryWeaknesses &&
      data.completeAIResponse.improvementPlan.primaryWeaknesses.length > 0
    ) {
      setStrengthsWeaknessesTab("weaknesses");
    }

    // Set initial improvement plan tab
    if (
      data.improvementPlan?.immediateActions &&
      data.improvementPlan.immediateActions.length > 0
    ) {
      setImprovementPlanTab("immediateActions");
    } else if (
      data.improvementPlan?.studyRecommendations &&
      data.improvementPlan.studyRecommendations.length > 0
    ) {
      setImprovementPlanTab("studyRecommendations");
    } else if (
      data.completeAIResponse?.improvementPlan?.practiceAreas &&
      data.completeAIResponse.improvementPlan.practiceAreas.length > 0
    ) {
      setImprovementPlanTab("practiceAreas");
    }

    // Set initial AI Improved Answer tab
    if (data.completeAIResponse?.aiImprovedAnswer?.structure) {
      setAiImprovedAnswerTab("structure");
    } else if (
      data.completeAIResponse?.aiImprovedAnswer?.examples &&
      data.completeAIResponse.aiImprovedAnswer.examples.length > 0
    ) {
      setAiImprovedAnswerTab("examples");
    } else if (data.completeAIResponse?.aiImprovedAnswer?.analysis) {
      setAiImprovedAnswerTab("analysis");
    }
  }, [data]);

  // State for collapsible sections
  const [collapsedSections, setCollapsedSections] = React.useState<{
    [key: string]: boolean;
  }>({
    strengths: false,
    improvements: false,
    introStrengths: false,
    introImprovements: false,
    bodyStrengths: false,
    bodyImprovements: false,
    conclusionStrengths: false,
    conclusionImprovements: false,
  });

  // Toggle collapsible section
  const toggleCollapse = (sectionKey: string) => {
    setCollapsedSections((prev) => ({
      ...prev,
      [sectionKey]: !prev[sectionKey],
    }));
  };

  // Get the question to display - use file analysis question if no question provided
  const getDisplayQuestion = () => {
    if (data.question && data.question.trim() !== "") {
      return data.question;
    }

    // If no question provided, try to get it from file analysis
    if (
      data.fileAnalysis &&
      data.fileAnalysis.questionsIdentified &&
      data.fileAnalysis.questionsIdentified.length > 0
    ) {
      return data.fileAnalysis.questionsIdentified[0].questionText;
    }

    return null;
  };

  const displayQuestion = getDisplayQuestion();

  // Get the answer text from file analysis (excluding question text)
  const getAnswerFromFileAnalysis = () => {
    if (
      data.fileAnalysis &&
      data.fileAnalysis.questionsIdentified &&
      data.fileAnalysis.questionsIdentified.length > 0
    ) {
      // Return the answer text from the first identified question
      return data.fileAnalysis.questionsIdentified[0].answerText;
    }
    return null;
  };

  const answerFromFileAnalysis = getAnswerFromFileAnalysis();

  const renderScorecardBreakdown = () => {
    if (!data.scorecard) return null;

    return (
      <div className="space-y-4">
        {Object.entries(data.scorecard).map(([key, section]) => {
          if (key === "total" || key === "grade") return null;
          if (typeof section !== "object" || !section.score) return null;

          const scorePercentage = (section.score / section.maxScore) * 100;
          const getScoreColor = (percentage: number) => {
            if (percentage >= 80) return "bg-green-500";
            if (percentage >= 60) return "bg-yellow-500";
            return "bg-red-500";
          };

          return (
            <div
              key={key}
              className="flex justify-between items-center text-sm"
            >
              <span className="font-medium text-gray-700 capitalize">
                {key}
              </span>
              <div className="flex items-center space-x-2">
                <div className="w-24 h-2 bg-gray-200 rounded-full">
                  <div
                    className={`h-full rounded-full ${getScoreColor(
                      scorePercentage
                    )}`}
                    style={{ width: `${Math.min(scorePercentage, 100)}%` }}
                  />
                </div>
                <span className="text-gray-500">
                  {section.score}/{section.maxScore}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="w-full px-2 sm:px-4 lg:px-6 py-2 space-y-6">
      {/* Header */}
      <div className="flex items-center space-x-4">
        <div className="bg-gradient-to-r from-pink-500 to-purple-500 p-3 rounded-full">
          <Brain size={28} className="text-white" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-white">
            AI Evaluation & Feedback
          </h1>
          <p className="text-white">
            Detailed analysis of your answer submission
          </p>
        </div>
      </div>

      {/* Main Content - Full Width Layout with Flex Cards */}
      <div className="w-full space-y-6">
        <div className="flex gap-6">
          <div className="flex flex-col gap-4 w-9/12">
            {displayQuestion && (
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h2 className="text-lg font-bold text-gray-900 mb-2">
                  Question
                </h2>
                <p className="text-gray-700 leading-relaxed">
                  {displayQuestion}
                </p>
                <div className="flex flex-wrap gap-2 mt-4 text-xs">
                  {data.subject && (
                    <span className="bg-gray-100 text-gray-700 px-2 py-1 rounded-full">
                      {data.subject}
                    </span>
                  )}
                  {data.topic && (
                    <span className="bg-gray-100 text-gray-700 px-2 py-1 rounded-full">
                      {data.topic}
                    </span>
                  )}
                  {!data.question && data.fileAnalysis && (
                    <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded-full">
                      Auto-detected
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Submitted Answer - Show answer from file analysis if available */}
            {(answerFromFileAnalysis ||
              data.fileProcessing?.extractedText ||
              data.submittedAnswer) && (
              <div className="bg-white rounded-xl shadow-lg p-6 w-full">
                <h2 className="text-lg font-bold text-gray-900 mb-2">
                  Your Answer
                </h2>
                <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                  {answerFromFileAnalysis ||
                    data.fileProcessing?.extractedText ||
                    data.submittedAnswer ||
                    "Your Answer will be displayed here after processing"}
                </p>
              </div>
            )}
          </div>
          <div className="flex flex-col gap-4 w-1/4">
            <div className="bg-white rounded-xl shadow-lg p-6 text-center border-t-4 border-blue-500 h-32 min-w-[400px]">
              <div className="text-4xl font-bold text-blue-600">
                {data.overallScore}
                <span className="text-xl font-normal">
                  /{data.overallScoreMax}
                </span>
              </div>
              <p className="text-gray-500 mt-1">Overall Score</p>
            </div>
            <div className="flex flex-col gap-4 h-fit">
              {/* Scorecard Breakdown - Only show if data exists */}
              {data.scorecard && (
                <div className="bg-white rounded-xl shadow-lg p-6 space-y-4 flex-1 min-w-[400px]">
                  <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                    <ClipboardList size={20} className="text-blue-500" />
                    Scorecard Breakdown
                  </h2>
                  {renderScorecardBreakdown()}
                  {data.scorecard.total && (
                    <div className="mt-4 p-4 bg-blue-50 rounded-lg">
                      <div className="flex justify-between items-center">
                        <span className="font-semibold text-blue-800">
                          Total Score
                        </span>
                        <span className="text-2xl font-bold text-blue-600">
                          {data.scorecard.total}
                        </span>
                      </div>
                      {data.scorecard.grade && (
                        <div className="mt-2 text-center">
                          <span className="text-sm font-medium text-blue-700">
                            Grade: {data.scorecard.grade}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* AI Suggestions - Only show if data exists */}
          {/* {data.aiSuggestions && data.aiSuggestions.length > 0 && (
            <div className="bg-white rounded-xl shadow-lg p-6 space-y-4 flex-1 min-w-[300px] h-32">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <TrendingUp size={20} className="text-green-500" />
                AI Suggestions
              </h2>
              <ul className="space-y-3">
                {data.aiSuggestions.map((suggestion, index) => (
                  <li key={index} className="flex items-start gap-3">
                    <CheckCircle size={20} className="text-green-500 flex-shrink-0" />
                    <span className="text-gray-700 text-sm">{suggestion}</span>
                  </li>
                ))}
              </ul>
            </div>
          )} */}
        </div>
        <div className='w-full min-w-[1300px]'>
          {data.modelAnswer && (
            <div className="bg-white rounded-xl shadow-lg p-6 w-full my-4">
              <h2 className="text-lg font-bold text-gray-900 mb-2 flex items-center gap-2">
                <span className="text-2xl">🤖</span>
                AI Improved Answer
              </h2>
              <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                {data.modelAnswer}
              </p>
            </div>
          )}

          {/* File Analysis Section */}
          {/* {data.fileAnalysis && (
            <div className="bg-white rounded-xl shadow-lg p-6 flex-1 min-w-[400px]">
              <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <span className="text-2xl">📄</span>
                File Analysis
              </h2>
              <div className="space-y-4">
                <div className="bg-blue-50 p-4 rounded-lg">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-semibold text-blue-800">Questions Found</span>
                    <span className="text-xl font-bold text-blue-600">{data.fileAnalysis.totalQuestionsFound}</span>
                  </div>
                  <span className="text-sm text-blue-700">Evaluation Mode: {data.fileAnalysis.evaluationMode}</span>
                </div>
                
                {data.fileAnalysis.questionsIdentified && data.fileAnalysis.questionsIdentified.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="font-semibold text-gray-800">Identified Questions:</h3>
                    {data.fileAnalysis.questionsIdentified.map((q, idx) => (
                      <div key={idx} className="bg-gray-50 p-4 rounded-lg border-l-4 border-blue-400">
                        <div className="flex justify-between items-start mb-2">
                          <span className="font-medium text-gray-800">Q{q.questionNumber}</span>
                          <div className="flex gap-2">
                            <span className={`text-xs px-2 py-1 rounded-full ${
                              q.isNumbered ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                            }`}>
                              {q.isNumbered ? 'Numbered' : 'Non-numbered'}
                            </span>
                            {q.pageReference && (
                              <span className="text-xs px-2 py-1 rounded-full bg-gray-100 text-gray-700">
                                {q.pageReference}
                              </span>
                            )}
                          </div>
                        </div>
                        <p className="text-sm text-gray-700 mb-2">{q.questionText}</p>
                        <div className="text-xs text-gray-600 bg-white p-2 rounded border">
                          <strong>Answer:</strong> 
                          <div className="mt-1">
                            {expandedAnswers[q.questionNumber] ? (
                              <div>
                                <p className="whitespace-pre-wrap">{q.answerText}</p>
                                <button
                                  onClick={() => toggleAnswerExpansion(q.questionNumber)}
                                  className="text-blue-600 hover:text-blue-800 font-medium mt-2"
                                >
                                  See less
                                </button>
                              </div>
                            ) : (
                              <div>
                                <p>{q.answerText.substring(0, 100)}...</p>
                                <button
                                  onClick={() => toggleAnswerExpansion(q.questionNumber)}
                                  className="text-blue-600 hover:text-blue-800 font-medium mt-2"
                                >
                                  See more
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )} */}

          {/* Paper Selection Section */}
          {/* {data.paperSelection && (
              <div className="bg-white rounded-xl shadow-lg p-6 flex-1 min-w-[400px]">
                <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <Target className="w-5 h-5 text-green-600" />
                  Paper Selection Details
                </h2>
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-3 bg-green-50 rounded-lg">
                    <div className="text-lg font-bold text-green-600">
                      {data.paperSelection.selectedPaper}
                    </div>
                    <div className="text-xs text-gray-600">Selected Paper</div>
                  </div>
                  <div className="text-center p-3 bg-blue-50 rounded-lg">
                    <div className="text-lg font-bold text-blue-600">
                      {data.paperSelection.selectedMarks}
                    </div>
                    <div className="text-xs text-gray-600">Total Marks</div>
                  </div>
                  <div className="text-center p-3 bg-purple-50 rounded-lg">
                    <div className="text-sm font-bold text-purple-600 capitalize">
                      {data.paperSelection.evaluationMode}
                    </div>
                    <div className="text-xs text-gray-600">Evaluation Mode</div>
                  </div>
                  <div className="text-center p-3 bg-orange-50 rounded-lg">
                    <div className="text-sm font-bold text-orange-600 capitalize">
                      {data.paperSelection.language}
                    </div>
                    <div className="text-xs text-gray-600">Language</div>
                  </div>
                </div>
              </div>
            )} */}

          {/* Enhanced Features Section */}
          {/* {data.enhancedFeatures && (
            <div className="bg-white rounded-xl shadow-lg p-6 flex-1 min-w-[400px]">
              <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <span className="text-2xl">⚡</span>
                Enhanced Features
              </h2>
              <div className="grid grid-cols-2 gap-3">
                {Object.entries(data.enhancedFeatures).map(([key, value]) => (
                  <div key={key} className={`p-3 rounded-lg text-center ${
                    value ? 'bg-green-50 text-green-700' : 'bg-gray-50 text-gray-500'
                  }`}>
                    <div className="text-sm font-medium capitalize">
                      {key.replace(/([A-Z])/g, ' $1').trim()}
                    </div>
                    <div className="text-xs mt-1">
                      {value ? '✓ Enabled' : '✗ Disabled'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )} */}

          {/* Raw AI Response (Debug) */}
          {/* {data.rawAIResponseText && (
              <div className="bg-gray-900 rounded-xl shadow-lg p-6 flex-1 min-w-[400px]">
                <h2 className="text-xl font-bold text-white mb-4 flex items-center">
                  <span className="text-2xl mr-3">🤖</span>
                  Raw AI Response (Debug)
                </h2>
                <div className="bg-gray-800 p-4 rounded-lg overflow-auto max-h-96">
                  <pre className="text-green-400 text-xs font-mono whitespace-pre-wrap">
                    {data.rawAIResponseText}
                  </pre>
                </div>
                {data.responseLength && (
                  <div className="mt-2 text-sm text-gray-400">
                    Response length: {data.responseLength} characters
                  </div>
                )}
              </div>
            )} */}

          {/* Complete AI Response Section */}
          {data.completeAIResponse && (
            <div className="bg-white rounded-xl shadow-lg p-6 flex-1 min-w-[400px]">
              <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
                <Brain className="w-6 h-6 mr-3 text-blue-600" />
                Complete AI Evaluation Response (Legacy)
              </h2>

              {/* Paper Selection */}
              {data.completeAIResponse?.paperSelection && (
                <div className="mb-8">
                  <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                    <Target className="w-5 h-5 mr-2 text-green-600" />
                    Paper Selection Details
                  </h3>
                  <div className="bg-gradient-to-r from-green-50 to-blue-50 p-6 rounded-xl border border-green-200">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="text-center p-4 bg-white rounded-lg shadow-sm">
                        <div className="text-2xl font-bold text-green-600 mb-1">
                          {data.completeAIResponse.paperSelection.selectedPaper}
                        </div>
                        <div className="text-sm text-gray-600">
                          Selected Paper
                        </div>
                      </div>
                      <div className="text-center p-4 bg-white rounded-lg shadow-sm">
                        <div className="text-2xl font-bold text-blue-600 mb-1">
                          {data.completeAIResponse.paperSelection.selectedMarks}
                        </div>
                        <div className="text-sm text-gray-600">Total Marks</div>
                      </div>
                      <div className="text-center p-4 bg-white rounded-lg shadow-sm">
                        <div className="text-lg font-bold text-purple-600 mb-1 capitalize">
                          {
                            data.completeAIResponse.paperSelection
                              .evaluationMode
                          }
                        </div>
                        <div className="text-sm text-gray-600">
                          Evaluation Mode
                        </div>
                      </div>
                      <div className="text-center p-4 bg-white rounded-lg shadow-sm">
                        <div className="text-lg font-bold text-orange-600 mb-1 capitalize">
                          {data.completeAIResponse.paperSelection.language}
                        </div>
                        <div className="text-sm text-gray-600">Language</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Scorecard with Tabs */}
              {data.scorecard && (
                <div className="mb-8">
                  <h3 className="text-lg font-semibold text-gray-800 mb-6 flex items-center">
                    <ClipboardList className="w-5 h-5 mr-2 text-blue-600" />
                    Detailed Scorecard Analysis
                  </h3>

                  {/* Tabs */}
                  <div className="flex border-b border-gray-200 mb-4">
                    {data.scorecard.introduction && (
                      <button
                        onClick={() => setActiveTab("introduction")}
                        className={`px-4 py-2 font-medium text-sm transition-colors ${
                          activeTab === "introduction"
                            ? "border-b-2 border-blue-500 text-blue-600"
                            : "text-gray-500 hover:text-gray-700"
                        }`}
                      >
                        Introduction
                      </button>
                    )}
                    {data.scorecard.body && (
                      <button
                        onClick={() => setActiveTab("body")}
                        className={`px-4 py-2 font-medium text-sm transition-colors ${
                          activeTab === "body"
                            ? "border-b-2 border-green-500 text-green-600"
                            : "text-gray-500 hover:text-gray-700"
                        }`}
                      >
                        Body
                      </button>
                    )}
                    {data.scorecard.conclusion && (
                      <button
                        onClick={() => setActiveTab("conclusion")}
                        className={`px-4 py-2 font-medium text-sm transition-colors ${
                          activeTab === "conclusion"
                            ? "border-b-2 border-purple-500 text-purple-600"
                            : "text-gray-500 hover:text-gray-700"
                        }`}
                      >
                        Conclusion
                      </button>
                    )}
                    {data.scorecard.presentation && (
                      <button
                        onClick={() => setActiveTab("presentation")}
                        className={`px-4 py-2 font-medium text-sm transition-colors ${
                          activeTab === "presentation"
                            ? "border-b-2 border-orange-500 text-orange-600"
                            : "text-gray-500 hover:text-gray-700"
                        }`}
                      >
                        Presentation
                      </button>
                    )}
                  </div>

                  {/* Tab Content */}
                  <div className="bg-white p-6 rounded-xl shadow-lg">
                    {Object.entries(data.scorecard).map(([key, section]) => {
                      if (key === "total" || key === "grade") return null;
                      if (activeTab !== key) return null;

                      const typedSection = section as {
                        score: number;
                        maxScore: number;
                        feedback: string;
                        strengths?: string[];
                        weaknesses?: Array<{
                          deficiency: string;
                          example: string;
                        }>;
                        questionSpecificFeedback?: string;
                      };

                      const scorePercentage =
                        (typedSection.score / typedSection.maxScore) * 100;
                      const getScoreColor = (percentage: number) => {
                        if (percentage >= 80) return "border-blue-400";
                        if (percentage >= 60) return "border-yellow-400";
                        return "border-red-400";
                      };

                      return (
                        <div
                          key={key}
                          className={`border-l-4 ${getScoreColor(
                            scorePercentage
                          )} pl-4`}
                        >
                          <div className="flex justify-between items-center mb-4">
                            <h4 className="text-lg font-bold text-gray-800 capitalize flex items-center">
                              {key === "introduction" && "📝"}
                              {key === "body" && "📄"}
                              {key === "conclusion" && "🎯"}
                              {key === "presentation" && "✨"}
                              <span className="ml-2">{key}</span>
                            </h4>
                            <div className="text-right">
                              <div className="text-2xl font-bold text-gray-800">
                                {typedSection.score}/{typedSection.maxScore}
                              </div>
                              <div className="text-sm text-gray-500">
                                {scorePercentage.toFixed(1)}%
                              </div>
                            </div>
                          </div>

                          <div className="mb-4">
                            <div className="w-full bg-gray-200 rounded-full h-3 mb-2">
                              <div
                                className={`h-3 rounded-full transition-all duration-500 ${
                                  scorePercentage >= 80
                                    ? "bg-green-500"
                                    : scorePercentage >= 60
                                    ? "bg-yellow-500"
                                    : "bg-red-500"
                                }`}
                                style={{
                                  width: `${Math.min(scorePercentage, 100)}%`,
                                }}
                              ></div>
                            </div>
                          </div>

                          <p className="text-sm text-gray-700 mb-4 leading-relaxed">
                            {typedSection.feedback}
                          </p>

                          {typedSection.strengths &&
                            typedSection.strengths.length > 0 && (
                              <div className="mb-4">
                                <button
                                  onClick={() =>
                                    toggleCollapse(`${key}Strengths`)
                                  }
                                  className="flex items-center gap-2 text-sm font-semibold text-green-700 mb-2 w-full text-left"
                                >
                                  <CheckCircle className="w-4 h-4 text-green-600" />
                                  Strengths
                                  {collapsedSections[`${key}Strengths`] ? (
                                    <ChevronUp className="w-4 h-4" />
                                  ) : (
                                    <ChevronDown className="w-4 h-4" />
                                  )}
                                </button>
                                {!collapsedSections[`${key}Strengths`] && (
                                  <ul className="text-sm text-green-600 space-y-1">
                                    {typedSection.strengths!.map(
                                      (strength: string, idx: number) => (
                                        <li
                                          key={idx}
                                          className="flex items-start"
                                        >
                                          <span className="text-green-500 mr-2">
                                            ✓
                                          </span>
                                          {strength}
                                        </li>
                                      )
                                    )}
                                  </ul>
                                )}
                              </div>
                            )}

                          {typedSection.weaknesses &&
                            typedSection.weaknesses.length > 0 && (
                              <div>
                                <button
                                  onClick={() =>
                                    toggleCollapse(`${key}Improvements`)
                                  }
                                  className="flex items-center gap-2 text-sm font-semibold text-red-700 mb-2 w-full text-left"
                                >
                                  <TrendingUp className="w-4 h-4 text-red-600" />
                                  Areas for Improvement
                                  {collapsedSections[`${key}Improvements`] ? (
                                    <ChevronUp className="w-4 h-4" />
                                  ) : (
                                    <ChevronDown className="w-4 h-4" />
                                  )}
                                </button>
                                {!collapsedSections[`${key}Improvements`] && (
                                  <ul className="text-sm text-red-600 space-y-1">
                                    {typedSection.weaknesses!.map(
                                      (
                                        weakness:
                                          | string
                                          | {
                                              deficiency: string;
                                              example: string;
                                            },
                                        idx: number
                                      ) => (
                                        <li
                                          key={idx}
                                          className="flex items-start"
                                        >
                                          <span className="text-red-500 mr-2">
                                            •
                                          </span>
                                          {typeof weakness === "string"
                                            ? weakness
                                            : weakness.deficiency}
                                        </li>
                                      )
                                    )}
                                  </ul>
                                )}
                              </div>
                            )}

                          {typedSection.questionSpecificFeedback && (
                            <div className="mt-3 p-2 bg-blue-50 rounded text-sm text-blue-700">
                              {typedSection.questionSpecificFeedback}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Improvement Plan */}
              {data.completeAIResponse?.improvementPlan && (
                <div className="mb-8">
                  <h3 className="text-lg font-semibold text-gray-800 mb-6 flex items-center">
                    <TrendingUp className="w-5 h-5 mr-2 text-purple-600" />
                    Comprehensive Improvement Plan
                  </h3>

                  <div className="space-y-6">
                    {/* Overall Performance */}
                    {data.completeAIResponse.improvementPlan
                      .overallPerformance && (
                      <div className="bg-gradient-to-r from-purple-50 to-pink-50 p-6 rounded-xl border border-purple-200">
                        <h4 className="text-lg font-bold text-gray-800 mb-4 flex items-center">
                          <Star className="w-5 h-5 mr-2 text-purple-600" />
                          Overall Performance Assessment
                        </h4>
                        <div className="bg-white p-4 rounded-lg shadow-sm">
                          <div className="flex items-center justify-between mb-3">
                            <span className="text-sm font-medium text-gray-600">
                              Current Grade
                            </span>
                            <span className="text-xl font-bold text-purple-600">
                              {
                                data.completeAIResponse.improvementPlan
                                  .overallPerformance.grade
                              }
                            </span>
                          </div>
                          <p className="text-sm text-gray-700 leading-relaxed">
                            {
                              data.completeAIResponse.improvementPlan
                                .overallPerformance.summary
                            }
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Key Strengths and Primary Weaknesses with Tabs */}
                    {((data.completeAIResponse?.improvementPlan as any)
                      ?.keyStrengths?.length > 0 ||
                      (data.completeAIResponse.improvementPlan
                        ?.primaryWeaknesses &&
                        data.completeAIResponse.improvementPlan
                          .primaryWeaknesses.length > 0)) && (
                      <div className="bg-gradient-to-r from-gray-50 to-blue-50 p-6 rounded-xl border border-gray-200">
                        <h4 className="text-lg font-bold text-gray-800 mb-4 flex items-center">
                          <TrendingUp className="w-5 h-5 mr-2 text-purple-600" />
                          Strengths & Weaknesses Analysis
                        </h4>

                        {/* Tabs */}
                        <div className="flex border-b border-gray-200 mb-4">
                          {(data.completeAIResponse.improvementPlan as any)
                            ?.keyStrengths?.length > 0 && (
                            <button
                              onClick={() =>
                                setStrengthsWeaknessesTab("strengths")
                              }
                              className={`px-4 py-2 font-medium text-sm transition-colors ${
                                strengthsWeaknessesTab === "strengths"
                                  ? "border-b-2 border-green-500 text-green-600"
                                  : "text-gray-500 hover:text-gray-700"
                              }`}
                            >
                              Key Strengths
                            </button>
                          )}
                          {data.completeAIResponse.improvementPlan
                            ?.primaryWeaknesses &&
                            data.completeAIResponse.improvementPlan
                              .primaryWeaknesses.length > 0 && (
                              <button
                                onClick={() =>
                                  setStrengthsWeaknessesTab("weaknesses")
                                }
                                className={`px-4 py-2 font-medium text-sm transition-colors ${
                                  strengthsWeaknessesTab === "weaknesses"
                                    ? "border-b-2 border-red-500 text-red-600"
                                    : "text-gray-500 hover:text-gray-700"
                                }`}
                              >
                                Primary Weaknesses
                              </button>
                            )}
                        </div>

                        {/* Tab Content */}
                        <div className="mt-4">
                          {/* Strengths Tab */}
                          {strengthsWeaknessesTab === "strengths" &&
                            (data.completeAIResponse.improvementPlan as any)
                              ?.keyStrengths && (
                              <div className="space-y-2">
                                {(
                                  data.completeAIResponse.improvementPlan as any
                                ).keyStrengths.map(
                                  (strength: string, idx: number) => (
                                    <div
                                      key={idx}
                                      className="bg-gradient-to-r from-green-50 to-emerald-50 p-4 rounded-lg shadow-sm border-l-4 border-green-400"
                                    >
                                      <div className="flex items-start">
                                        <CheckCircle className="w-5 h-5 text-green-600 mr-3 mt-0.5 flex-shrink-0" />
                                        <span className="text-sm text-gray-700">
                                          {strength}
                                        </span>
                                      </div>
                                    </div>
                                  )
                                )}
                              </div>
                            )}

                          {/* Weaknesses Tab */}
                          {strengthsWeaknessesTab === "weaknesses" &&
                            data.completeAIResponse.improvementPlan
                              ?.primaryWeaknesses && (
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {data.completeAIResponse.improvementPlan.primaryWeaknesses.map(
                                  (weakness: string, idx: number) => (
                                    <div
                                      key={idx}
                                      className="bg-gradient-to-r from-red-50 to-orange-50 p-4 rounded-lg shadow-sm border-l-4 border-red-400"
                                    >
                                      <div className="flex items-start">
                                        <span className="text-red-500 mr-3 mt-1 text-lg">
                                          ⚠️
                                        </span>
                                        <span className="text-sm text-gray-700">
                                          {weakness}
                                        </span>
                                      </div>
                                    </div>
                                  )
                                )}
                              </div>
                            )}
                        </div>
                      </div>
                    )}

                    {/* Improvement Plan Tabs */}
                    {((data.improvementPlan?.immediateActions &&
                      data.improvementPlan.immediateActions.length > 0) ||
                      (data.improvementPlan?.studyRecommendations &&
                        data.improvementPlan.studyRecommendations.length > 0) ||
                      (data.completeAIResponse?.improvementPlan
                        ?.practiceAreas &&
                        data.completeAIResponse.improvementPlan.practiceAreas
                          .length > 0)) && (
                      <div className="bg-gradient-to-r from-gray-50 to-blue-50 p-6 rounded-xl border border-gray-200">
                        <h4 className="text-lg font-bold text-gray-800 mb-4 flex items-center">
                          <TrendingUp className="w-5 h-5 mr-2 text-purple-600" />
                          Improvement Plan
                        </h4>

                        {/* Tabs */}
                        <div className="flex border-b border-gray-200 mb-4">
                          {data.improvementPlan?.immediateActions &&
                            data.improvementPlan.immediateActions.length >
                              0 && (
                              <button
                                onClick={() =>
                                  setImprovementPlanTab("immediateActions")
                                }
                                className={`px-4 py-2 font-medium text-sm transition-colors ${
                                  improvementPlanTab === "immediateActions"
                                    ? "border-b-2 border-blue-500 text-blue-600"
                                    : "text-gray-500 hover:text-gray-700"
                                }`}
                              >
                                Immediate Actions
                              </button>
                            )}
                          {data.improvementPlan?.studyRecommendations &&
                            data.improvementPlan.studyRecommendations.length >
                              0 && (
                              <button
                                onClick={() =>
                                  setImprovementPlanTab("studyRecommendations")
                                }
                                className={`px-4 py-2 font-medium text-sm transition-colors ${
                                  improvementPlanTab === "studyRecommendations"
                                    ? "border-b-2 border-green-500 text-green-600"
                                    : "text-gray-500 hover:text-gray-700"
                                }`}
                              >
                                Study Recommendations
                              </button>
                            )}
                          {data.completeAIResponse?.improvementPlan
                            ?.practiceAreas &&
                            data.completeAIResponse.improvementPlan
                              .practiceAreas.length > 0 && (
                              <button
                                onClick={() =>
                                  setImprovementPlanTab("practiceAreas")
                                }
                                className={`px-4 py-2 font-medium text-sm transition-colors ${
                                  improvementPlanTab === "practiceAreas"
                                    ? "border-b-2 border-purple-500 text-purple-600"
                                    : "text-gray-500 hover:text-gray-700"
                                }`}
                              >
                                Practice Areas
                              </button>
                            )}
                        </div>

                        {/* Tab Content */}
                        <div className="mt-4">
                          {/* Immediate Actions Tab */}
                          {improvementPlanTab === "immediateActions" &&
                            data.improvementPlan?.immediateActions && (
                              <div className="space-y-4">
                                {data.improvementPlan.immediateActions.map(
                                  (action, idx: number) => {
                                    const typedAction = action as {
                                      priority: string;
                                      action: string;
                                      impact: string;
                                      resources: string;
                                    };
                                    return (
                                      <div
                                        key={idx}
                                        className="bg-white p-5 rounded-xl shadow-lg border-l-4 border-blue-500"
                                      >
                                        <div className="flex justify-between items-start mb-3">
                                          <span
                                            className={`text-xs font-bold px-3 py-1 rounded-full uppercase ${
                                              typedAction.priority ===
                                              "critical"
                                                ? "bg-red-100 text-red-700"
                                                : typedAction.priority ===
                                                  "high"
                                                ? "bg-orange-100 text-orange-700"
                                                : "bg-yellow-100 text-yellow-700"
                                            }`}
                                          >
                                            {typedAction.priority}
                                          </span>
                                          <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                                            Impact: {typedAction.impact}
                                          </span>
                                        </div>
                                        <p className="text-sm text-gray-800 mb-3 font-medium">
                                          {typedAction.action}
                                        </p>
                                        <div className="bg-gray-50 p-3 rounded-lg">
                                          <span className="text-xs font-semibold text-gray-600">
                                            📚 Resources:
                                          </span>
                                          <p className="text-xs text-gray-600 mt-1">
                                            {typedAction.resources}
                                          </p>
                                        </div>
                                      </div>
                                    );
                                  }
                                )}
                              </div>
                            )}

                          {/* Study Recommendations Tab */}
                          {improvementPlanTab === "studyRecommendations" &&
                            data.improvementPlan?.studyRecommendations && (
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {data.improvementPlan.studyRecommendations.map(
                                  (rec: string, idx: number) => (
                                    <div
                                      key={idx}
                                      className="bg-gradient-to-r from-green-50 to-teal-50 p-4 rounded-lg shadow-sm border-l-4 border-green-400"
                                    >
                                      <div className="flex items-start">
                                        <span className="text-green-500 mr-3 mt-1">
                                          📖
                                        </span>
                                        <span className="text-sm text-gray-700">
                                          {rec}
                                        </span>
                                      </div>
                                    </div>
                                  )
                                )}
                              </div>
                            )}

                          {/* Practice Areas Tab */}
                          {improvementPlanTab === "practiceAreas" &&
                            data.completeAIResponse?.improvementPlan
                              ?.practiceAreas && (
                              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
                                {data.completeAIResponse.improvementPlan.practiceAreas.map(
                                  (area: string, idx: number) => (
                                    <div
                                      key={idx}
                                      className="bg-gradient-to-r from-purple-50 to-pink-50 p-4 rounded-lg shadow-sm border-l-4 border-purple-400"
                                    >
                                      <div className="flex items-start">
                                        <span className="text-purple-500 mr-3 mt-1 text-lg">
                                          📚
                                        </span>
                                        <span className="text-sm text-gray-700">
                                          {area}
                                        </span>
                                      </div>
                                    </div>
                                  )
                                )}
                              </div>
                            )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Performance Summary */}
              {data.completeAIResponse?.performanceSummary && (
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-xl border border-blue-200">
                  <h4 className="text-lg font-bold text-blue-800 mb-4 flex items-center">
                    <span className="text-2xl mr-3">📊</span>
                    Performance Summary
                  </h4>
                  <div className="bg-white p-4 rounded-lg shadow-sm border-l-4 border-blue-400">
                    <p className="text-sm text-gray-700 leading-relaxed">
                      {data.completeAIResponse.performanceSummary}
                    </p>
                  </div>
                </div>
              )}

              {/* Critical Weaknesses */}
              {data.completeAIResponse?.criticalWeaknesses &&
                data.completeAIResponse.criticalWeaknesses.length > 0 && (
                  <div className="bg-gradient-to-r from-red-50 to-pink-50 p-6 rounded-xl border border-red-200">
                    <h4 className="text-lg font-bold text-red-800 mb-4 flex items-center">
                      <span className="text-2xl mr-3">⚠️</span>
                      Critical Weaknesses
                    </h4>
                    <div className="space-y-3">
                      {data.completeAIResponse.criticalWeaknesses.map(
                        (weakness: string, idx: number) => (
                          <div
                            key={idx}
                            className="bg-white p-4 rounded-lg shadow-sm border-l-4 border-red-400"
                          >
                            <div className="flex items-start">
                              <span className="text-red-500 mr-3 mt-1">•</span>
                              <span className="text-sm text-gray-700">
                                {weakness}
                              </span>
                            </div>
                          </div>
                        )
                      )}
                    </div>
                  </div>
                )}

              {/* Sub-part Analysis */}
              {data.completeAIResponse?.subPartAnalysis &&
                data.completeAIResponse.subPartAnalysis.length > 0 && (
                  <div className="bg-gradient-to-r from-purple-50 to-pink-50 p-6 rounded-xl border border-purple-200">
                    <h4 className="text-lg font-bold text-purple-800 mb-4 flex items-center">
                      <span className="text-2xl mr-3">🔍</span>
                      Sub-part Analysis
                    </h4>
                    <div className="space-y-4">
                      {data.completeAIResponse.subPartAnalysis.map(
                        (
                          subPart: {
                            statement: string;
                            score: number;
                            maxScore: number;
                            pageNumber?: number;
                            detailedFeedback?: string;
                          },
                          idx: number
                        ) => {
                          const scorePercentage =
                            (subPart.score / subPart.maxScore) * 100;
                          const getScoreColor = (percentage: number) => {
                            if (percentage >= 80)
                              return "bg-green-100 border-green-300 text-green-800";
                            if (percentage >= 60)
                              return "bg-yellow-100 border-yellow-300 text-yellow-800";
                            return "bg-red-100 border-red-300 text-red-800";
                          };

                          return (
                            <div
                              key={idx}
                              className="bg-white p-4 rounded-lg shadow-sm border-l-4 border-purple-400"
                            >
                              <div className="flex justify-between items-start mb-3">
                                <div className="flex-1">
                                  <h5 className="font-semibold text-gray-800 mb-1">
                                    {subPart.statement}
                                  </h5>
                                  {subPart.pageNumber && (
                                    <span className="text-xs text-gray-500">
                                      Page {subPart.pageNumber}
                                    </span>
                                  )}
                                </div>
                                <div
                                  className={`px-3 py-1 rounded-full text-sm font-bold ${getScoreColor(
                                    scorePercentage
                                  )}`}
                                >
                                  {subPart.score}/{subPart.maxScore}
                                </div>
                              </div>
                              {subPart.detailedFeedback && (
                                <p className="text-sm text-gray-600 mt-2">
                                  {subPart.detailedFeedback}
                                </p>
                              )}
                            </div>
                          );
                        }
                      )}
                    </div>
                  </div>
                )}

              {/* AI Improved Answer Details with Tabs */}
              {data.completeAIResponse?.aiImprovedAnswer && (
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-xl border border-blue-200">
                  <h4 className="text-lg font-bold text-blue-800 mb-4 flex items-center">
                    <span className="text-2xl mr-3">🤖</span>
                    AI Improved Answer Details
                  </h4>

                  {/* Tabs */}
                  <div className="flex border-b border-gray-200 mb-4">
                    {data.completeAIResponse.aiImprovedAnswer.structure && (
                      <button
                        onClick={() => setAiImprovedAnswerTab("structure")}
                        className={`px-4 py-2 font-medium text-sm transition-colors ${
                          aiImprovedAnswerTab === "structure"
                            ? "border-b-2 border-green-500 text-green-600"
                            : "text-gray-500 hover:text-gray-700"
                        }`}
                      >
                        Structure
                      </button>
                    )}
                    {data.completeAIResponse.aiImprovedAnswer.examples &&
                      data.completeAIResponse.aiImprovedAnswer.examples.length >
                        0 && (
                        <button
                          onClick={() => setAiImprovedAnswerTab("examples")}
                          className={`px-4 py-2 font-medium text-sm transition-colors ${
                            aiImprovedAnswerTab === "examples"
                              ? "border-b-2 border-purple-500 text-purple-600"
                              : "text-gray-500 hover:text-gray-700"
                          }`}
                        >
                          Examples
                        </button>
                      )}
                    {data.completeAIResponse.aiImprovedAnswer.analysis && (
                      <button
                        onClick={() => setAiImprovedAnswerTab("analysis")}
                        className={`px-4 py-2 font-medium text-sm transition-colors ${
                          aiImprovedAnswerTab === "analysis"
                            ? "border-b-2 border-orange-500 text-orange-600"
                            : "text-gray-500 hover:text-gray-700"
                        }`}
                      >
                        Analysis
                      </button>
                    )}
                    {data.completeAIResponse.aiImprovedAnswer.wordCount && (
                      <button
                        onClick={() => setAiImprovedAnswerTab("wordCount")}
                        className={`px-4 py-2 font-medium text-sm transition-colors ${
                          aiImprovedAnswerTab === "wordCount"
                            ? "border-b-2 border-teal-500 text-teal-600"
                            : "text-gray-500 hover:text-gray-700"
                        }`}
                      >
                        Word Count
                      </button>
                    )}
                  </div>

                  {/* Tab Content */}
                  <div className="mt-4">
                    {/* Structure Tab */}
                    {aiImprovedAnswerTab === "structure" &&
                      data.completeAIResponse.aiImprovedAnswer.structure && (
                        <div className="bg-white p-4 rounded-lg shadow-sm border-l-4 border-green-400">
                          <h5 className="font-semibold text-green-700 mb-2">
                            Improved Structure
                          </h5>
                          <p className="text-sm text-gray-700">
                            {data.completeAIResponse.aiImprovedAnswer.structure}
                          </p>
                        </div>
                      )}

                    {/* Examples Tab */}
                    {aiImprovedAnswerTab === "examples" &&
                      data.completeAIResponse.aiImprovedAnswer.examples &&
                      data.completeAIResponse.aiImprovedAnswer.examples.length >
                        0 && (
                        <div className="bg-white p-4 rounded-lg shadow-sm border-l-4 border-purple-400">
                          <h5 className="font-semibold text-purple-700 mb-3">
                            Examples & Case Studies
                          </h5>
                          <ul className="space-y-1">
                            {data.completeAIResponse.aiImprovedAnswer.examples.map(
                              (example: string, idx: number) => (
                                <li
                                  key={idx}
                                  className="text-sm text-gray-700 flex items-start gap-2"
                                >
                                  <span className="text-purple-500 mt-1">
                                    •
                                  </span>
                                  {example}
                                </li>
                              )
                            )}
                          </ul>
                        </div>
                      )}

                    {/* Analysis Tab */}
                    {aiImprovedAnswerTab === "analysis" &&
                      data.completeAIResponse.aiImprovedAnswer.analysis && (
                        <div className="bg-white p-4 rounded-lg shadow-sm border-l-4 border-orange-400">
                          <h5 className="font-semibold text-orange-700 mb-2">
                            Analysis Approach
                          </h5>
                          <p className="text-sm text-gray-700">
                            {data.completeAIResponse.aiImprovedAnswer.analysis}
                          </p>
                        </div>
                      )}

                    {/* Word Count Tab */}
                    {aiImprovedAnswerTab === "wordCount" &&
                      data.completeAIResponse.aiImprovedAnswer.wordCount && (
                        <div className="bg-white p-4 rounded-lg shadow-sm border-l-4 border-teal-400">
                          <h5 className="font-semibold text-teal-700 mb-2">
                            Word Count
                          </h5>
                          <p className="text-sm text-gray-700">
                            {data.completeAIResponse.aiImprovedAnswer.wordCount}
                          </p>
                        </div>
                      )}
                  </div>
                </div>
              )}

              {/* Critical Note */}
              {data.completeAIResponse?.criticalNote && (
                <div className="bg-gradient-to-r from-yellow-50 to-orange-50 p-6 rounded-xl border border-yellow-200">
                  <h4 className="text-lg font-bold text-yellow-800 mb-3 flex items-center">
                    <span className="text-2xl mr-3">⚠️</span>
                    Critical Evaluation Note
                  </h4>
                  <div className="bg-white p-4 rounded-lg shadow-sm border-l-4 border-yellow-400">
                    <p className="text-sm text-yellow-700 leading-relaxed">
                      {data.completeAIResponse.criticalNote}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AIEvaluationFeedback;
