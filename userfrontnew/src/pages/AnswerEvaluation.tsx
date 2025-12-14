import { apiService, type AnswerEvaluation } from '@/services/api';
import React, { useEffect, useState } from 'react';
import { AiOutlineBulb, AiOutlineEdit, AiOutlineFileText, AiOutlineTrophy } from 'react-icons/ai';
import { BsArrowLeft, BsBookmark, BsFillChatDotsFill } from 'react-icons/bs';
import { FiAlertTriangle, FiBarChart, FiBookOpen, FiChevronDown, FiChevronUp, FiList, FiMessageSquare, FiTarget, FiTrendingUp } from 'react-icons/fi';
import { useNavigate, useParams } from 'react-router-dom';
import ImagePreview from '../components/ImagePreview';

const AnswerEvaluation: React.FC = () => {
  const { evaluationId } = useParams<{ evaluationId: string }>();
  const navigate = useNavigate();
  const [evaluationData, setEvaluationData] = useState<AnswerEvaluation | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Image preview states
  const [showImagePreview, setShowImagePreview] = useState(false);
  const [pageImages, setPageImages] = useState<Array<{
    pageNumber: number;
    imageUrl: string;
    language: string;
    questionsFound: number;
  }>>([]);
  const [currentPreviewPage, setCurrentPreviewPage] = useState(1);
  
  // State for tabs (introduction, body, conclusion, presentation)
  const [activeTab, setActiveTab] = useState<string>('introduction');
  
  // State for strengths/weaknesses tab
  const [strengthsWeaknessesTab, setStrengthsWeaknessesTab] = useState<string>('strengths');
  
  // State for improvement plan tabs (immediate actions, study recommendations, practice areas)
  const [improvementPlanTab, setImprovementPlanTab] = useState<string>('immediateActions');
  
  // State for AI Improved Answer Details tabs
  const [aiImprovedAnswerTab, setAiImprovedAnswerTab] = useState<string>('structure');
  
  // Set initial tab based on available data
  useEffect(() => {
    if (evaluationData?.completeAIResponse?.scorecard) {
      if (evaluationData.completeAIResponse.scorecard.introduction) {
        setActiveTab('introduction');
      } else if (evaluationData.completeAIResponse.scorecard.body) {
        setActiveTab('body');
      } else if (evaluationData.completeAIResponse.scorecard.conclusion) {
        setActiveTab('conclusion');
      } else if (evaluationData.completeAIResponse.scorecard.presentation) {
        setActiveTab('presentation');
      }
    }
    
    // Set initial strengths/weaknesses tab
    if ((evaluationData?.completeAIResponse?.improvementPlan as any)?.keyStrengths?.length > 0) {
      setStrengthsWeaknessesTab('strengths');
    } else if (evaluationData?.completeAIResponse?.improvementPlan?.primaryWeaknesses && evaluationData.completeAIResponse.improvementPlan.primaryWeaknesses.length > 0) {
      setStrengthsWeaknessesTab('weaknesses');
    }
    
    // Set initial improvement plan tab
    if (evaluationData?.improvementPlan?.immediateActions && evaluationData.improvementPlan.immediateActions.length > 0) {
      setImprovementPlanTab('immediateActions');
    } else if (evaluationData?.improvementPlan?.studyRecommendations && evaluationData.improvementPlan.studyRecommendations.length > 0) {
      setImprovementPlanTab('studyRecommendations');
    } else if (evaluationData?.completeAIResponse?.improvementPlan?.practiceAreas && evaluationData.completeAIResponse.improvementPlan.practiceAreas.length > 0) {
      setImprovementPlanTab('practiceAreas');
    }
    
    // Set initial AI Improved Answer tab
    if (evaluationData?.completeAIResponse?.aiImprovedAnswer?.structure) {
      setAiImprovedAnswerTab('structure');
    } else if (evaluationData?.completeAIResponse?.aiImprovedAnswer?.examples && evaluationData.completeAIResponse.aiImprovedAnswer.examples.length > 0) {
      setAiImprovedAnswerTab('examples');
    } else if (evaluationData?.completeAIResponse?.aiImprovedAnswer?.analysis) {
      setAiImprovedAnswerTab('analysis');
    }
  }, [evaluationData]);
  
  // State for collapsible sections
  const [collapsedSections, setCollapsedSections] = useState<{ [key: string]: boolean }>({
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
    setCollapsedSections(prev => ({
      ...prev,
      [sectionKey]: !prev[sectionKey]
    }));
  };
  
  // Get the question to display - use file analysis question if no question provided
  const getDisplayQuestion = () => {
    if (evaluationData?.question && evaluationData.question.trim() !== "") {
      return evaluationData.question;
    }
    
    // If no question provided, try to get it from file analysis
    if (evaluationData?.completeAIResponse && 
        (evaluationData.completeAIResponse as any)?.fileAnalysis && 
        (evaluationData.completeAIResponse as any).fileAnalysis.questionsIdentified && 
        (evaluationData.completeAIResponse as any).fileAnalysis.questionsIdentified.length > 0) {
      return (evaluationData.completeAIResponse as any).fileAnalysis.questionsIdentified[0].questionText;
    }
    
    return null;
  };
  
  const displayQuestion = getDisplayQuestion();
  
  // Get the answer text from file analysis (excluding question text)
  const getAnswerFromFileAnalysis = () => {
    if (evaluationData?.completeAIResponse && 
        (evaluationData.completeAIResponse as any)?.fileAnalysis && 
        (evaluationData.completeAIResponse as any).fileAnalysis.questionsIdentified && 
        (evaluationData.completeAIResponse as any).fileAnalysis.questionsIdentified.length > 0) {
      // Return the answer text from the first identified question
      return (evaluationData.completeAIResponse as any).fileAnalysis.questionsIdentified[0].answerText;
    }
    return null;
  };
  
  const answerFromFileAnalysis = getAnswerFromFileAnalysis();

  // Image preview handlers (kept for future use)
  // const handleShowImagePreview = () => {
  //   setShowImagePreview(true);
  // };

  const handleCloseImagePreview = () => {
    setShowImagePreview(false);
  };

  const handlePageChange = (page: number) => {
    setCurrentPreviewPage(page);
  };

  useEffect(() => {
    const load = async () => {
      try {
        if (!evaluationId) return;
        const data = await apiService.getAnswerEvaluation(evaluationId);
        setEvaluationData(data.evaluation);
        
        // Generate page images if available
        if (data.evaluation?.fileProcessing?.imagePreviews) {
          const pageImagesFromResult = data.evaluation.fileProcessing.imagePreviews.map((imageUrl: string, index: number) => ({
            pageNumber: index + 1,
            imageUrl: imageUrl,
            language: data.evaluation.language || 'English',
            questionsFound: 0
          }));
          setPageImages(pageImagesFromResult);
        }
      } catch (e) {
        console.error("Failed to load evaluation:", e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [evaluationId]);

  // Enhanced loading state with better UX
  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B0A1F] text-white flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto"></div>
          <p className="text-gray-400">Loading evaluation...</p>
        </div>
      </div>
    );
  }

  if (!evaluationData) {
    return (
      <div className="min-h-screen bg-[#0B0A1F] text-white flex items-center justify-center">
        <div className="text-center space-y-4">
          <AiOutlineFileText className="mx-auto text-6xl text-gray-600" />
          <h2 className="text-2xl font-semibold text-gray-300">No evaluation found</h2>
          <p className="text-gray-500">The evaluation you're looking for doesn't exist.</p>
          <button 
            onClick={() => navigate('/answer-writing')}
            className="flex items-center gap-2 bg-purple-500 hover:bg-purple-600 px-4 py-2 rounded-lg transition-colors mx-auto"
          >
            <BsArrowLeft />
            Back to Answer Writing
          </button>
        </div>
      </div>
    );
  }

  // Calculate overall percentage for better visual representation
  const overallPercentage = Math.round((evaluationData.overallScore / evaluationData.overallScoreMax) * 100);

  return (
    <div className="min-h-screen bg-[#0B0A1F] text-white">
      {/* Enhanced Header with better navigation and info */}
      <div className="bg-[#111132] border-b border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <button 
                onClick={() => navigate('/answer-writing')}
                className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
                title="Back to Answer Writing"
              >
                <BsArrowLeft className="text-gray-400 hover:text-white" size={20} />
              </button>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-500/20 rounded-lg">
                  <AiOutlineFileText className="text-blue-400" size={24} />
                </div>
                <div>
                  <h1 className="text-xl font-semibold">Answer Evaluation</h1>
                  <p className="text-sm text-gray-400">{evaluationData.subject} • {evaluationData.topic}</p>
                </div>
              </div>
            </div>
            
            {/* Enhanced status and metadata */}
            <div className="flex flex-wrap items-center gap-4 text-sm">
              <div className="flex items-center gap-2 bg-green-500/20 text-green-400 px-3 py-1 rounded-full">
                <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                Completed
              </div>
              <div className="text-gray-400">
                {evaluationData.createdAt && new Date(evaluationData.createdAt).toLocaleDateString()}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="w-full px-8 sm:px-6 lg:px-24 py-6">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Main Content - Enhanced layout with better structure */}
          <div className="xl:col-span-8 space-y-6">
            {/* Question Card - Show if question exists or can be derived from file analysis */}
            {displayQuestion && (
              <div className="bg-[#111132] rounded-xl p-6 border border-gray-700/50">
                <div className="space-y-4">
                  <div className="flex items-start justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-sm text-gray-400">
                        <FiBookOpen size={16} />
                        Question
                        {!evaluationData?.question && (
                          <span className="bg-blue-500/20 text-blue-400 px-2 py-1 rounded text-xs">
                            Auto-detected
                          </span>
                        )}
                      </div>
                      <h2 className="text-lg font-semibold leading-relaxed text-white">
                        {displayQuestion}
                      </h2>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-gray-500">
                      <span className="flex items-center gap-1">
                        📄 250 words
                      </span>
                      <span className="flex items-center gap-1">
                        🏆 15 marks
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Your Answer Section - Show answer from file analysis if available */}
            {(answerFromFileAnalysis || evaluationData.fileProcessing?.extractedText || evaluationData.answerText) && (
              <div className="bg-[#111132] rounded-xl p-6 border border-gray-700/50">
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-sm text-gray-400">
                    <AiOutlineEdit size={16} />
                    Your Answer
                    <span className="ml-auto text-xs bg-gray-700 px-2 py-1 rounded">
                      {evaluationData.answerType}
                    </span>
                  </div>
                  <div className="bg-[#0B0A1F] rounded-lg p-4 border border-gray-600/30">
                    <p className="text-gray-300 leading-relaxed whitespace-pre-wrap">
                      {answerFromFileAnalysis || evaluationData.fileProcessing?.extractedText || evaluationData.answerText}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* File Analysis Section - Show if file analysis data exists */}
            {/* {evaluationData?.completeAIResponse && 
             (evaluationData.completeAIResponse as any)?.fileAnalysis && 
             (evaluationData.completeAIResponse as any).fileAnalysis.questionsIdentified && 
             (evaluationData.completeAIResponse as any).fileAnalysis.questionsIdentified.length > 0 && (
              <div className="bg-[#111132] rounded-xl p-6 border border-gray-700/50">
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-sm text-gray-400">
                    <span className="text-2xl">📄</span>
                    File Analysis
                    <span className="ml-auto text-xs bg-blue-500/20 text-blue-400 px-2 py-1 rounded">
                      {(evaluationData.completeAIResponse as any).fileAnalysis.totalQuestionsFound} questions found
                    </span>
                  </div>
                  
                  <div className="space-y-3">
                    <h3 className="font-semibold text-white">Identified Questions:</h3>
                    {(evaluationData.completeAIResponse as any).fileAnalysis.questionsIdentified.map((q: any, idx: number) => (
                      <div key={idx} className="bg-[#0B0A1F] p-4 rounded-lg border-l-4 border-blue-400">
                        <div className="flex justify-between items-start mb-2">
                          <span className="font-medium text-white">Q{q.questionNumber}</span>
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
                        <p className="text-sm text-gray-300 mb-2">{q.questionText}</p>
                        <div className="text-xs text-gray-400 bg-[#111132] p-2 rounded border">
                          <strong>Answer:</strong> 
                          <div className="mt-1">
                            {expandedAnswers[q.questionNumber] ? (
                              <div>
                                <p className="whitespace-pre-wrap text-gray-300">{q.answerText}</p>
                                <button
                                  onClick={() => toggleAnswerExpansion(q.questionNumber)}
                                  className="text-blue-400 hover:text-blue-300 font-medium mt-2"
                                >
                                  See less
                                </button>
                              </div>
                            ) : (
                              <div>
                                <p className="text-gray-300">{q.answerText.substring(0, 100)}...</p>
                                <button
                                  onClick={() => toggleAnswerExpansion(q.questionNumber)}
                                  className="text-blue-400 hover:text-blue-300 font-medium mt-2"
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
                </div>
              </div>
            )} */}

            {/* Page Preview Section - Show only if page images are available */}
            {/* {pageImages.length > 0 && (
              <div className="bg-[#111132] rounded-xl p-6 border border-gray-700/50">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm text-gray-400">
                      <FiFileText size={16} />
                      PDF Page Preview
                      <span className="ml-auto text-xs bg-blue-500/20 text-blue-400 px-2 py-1 rounded">
                        {pageImages.length} pages
                      </span>
                    </div>
                    <button
                      onClick={handleShowImagePreview}
                      className="px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-lg font-semibold transition-colors flex items-center gap-2"
                    >
                      <FiEye size={16} />
                      View All Pages
                    </button>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {pageImages.slice(0, 4).map((page, index) => (
                      <div key={index} className="relative group cursor-pointer" onClick={handleShowImagePreview}>
                        <img
                          src={page.imageUrl}
                          alt={`Page ${page.pageNumber}`}
                          className="w-full h-32 object-cover rounded-lg border border-gray-600 hover:border-blue-400 transition-colors"
                        />
                        <div className="absolute inset-0 bg-black bg-opacity-50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center">
                          <span className="text-white text-sm font-medium">Page {page.pageNumber}</span>
                        </div>
                      </div>
                    ))}
                    {pageImages.length > 4 && (
                      <div className="flex items-center justify-center h-32 bg-gray-700 rounded-lg border border-gray-600 cursor-pointer hover:border-blue-400 transition-colors" onClick={handleShowImagePreview}>
                        <span className="text-gray-400 text-sm">+{pageImages.length - 4} more</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )} */}
          </div>

          {/* Enhanced Sidebar - Better organized and more informative */}
          <div className="xl:col-span-4 space-y-6">
            {/* Overall Score Card - Only show if score exists */}
            {evaluationData.overallScore !== undefined && evaluationData.overallScoreMax !== undefined && (
              <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-200 shadow-lg">
                <div className="text-center space-y-4">
                  <div className="flex items-center justify-center gap-2 text-blue-600 font-bold text-lg">
                    <AiOutlineTrophy size={24} />
                    Overall Score
                  </div>
                  <div className="space-y-3">
                    <div className="text-5xl font-bold text-blue-600">
                      {evaluationData.overallScore}
                      <span className="text-2xl text-gray-500">/{evaluationData.overallScoreMax}</span>
                    </div>
                    <div className="text-lg font-semibold text-gray-600">
                      {overallPercentage}% Performance
                    </div>
                    {/* Enhanced progress bar */}
                    {/* <div className="w-fit bg-gray-200 rounded-full h-4 shadow-inner">
                      <div 
                        className={`h-4 rounded-full transition-all duration-700 shadow-sm ${
                          overallPercentage >= 80 ? 'bg-gradient-to-r from-green-400 to-green-500' : 
                          overallPercentage >= 60 ? 'bg-gradient-to-r from-yellow-400 to-yellow-500' : 
                          'bg-gradient-to-r from-red-400 to-red-500'
                        }`}
                        style={{ width: `${overallPercentage}%` }}
                      ></div>
                    </div> */}
                    <div className="text-sm text-gray-500">
                      {overallPercentage >= 80 ? 'Excellent Performance!' : 
                       overallPercentage >= 60 ? 'Good Performance' : 'Needs Improvement'}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Detailed Analysis - Only show if data exists */}
            {evaluationData.detailedAnalysis && Object.keys(evaluationData.detailedAnalysis).length > 0 && (
              <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl p-6 border border-purple-200 shadow-lg">
                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-purple-600 flex items-center">
                    <FiTarget size={20} className="mr-2" />
                    Detailed Analysis
                  </h3>
                  <div className="space-y-2">
                    {Object.entries(evaluationData.detailedAnalysis).map(([key, item]) => {
                      const percentage = Math.round((item.score / item.max) * 100);
                      const getScoreColor = (percentage: number) => {
                        if (percentage >= 80) return 'text-green-600 bg-green-50 border-green-200';
                        if (percentage >= 60) return 'text-yellow-600 bg-yellow-50 border-yellow-200';
                        return 'text-red-600 bg-red-50 border-red-200';
                      };
                      
                      return (
                        <div key={key} className={`bg-white p-4 rounded-lg shadow-sm border-l-4 ${getScoreColor(percentage)}`}>
                          <div className="flex justify-between items-center mb-3">
                            <span className="text-sm font-bold text-gray-700">{item.label}</span>
                            <div className="text-right">
                              <div className="text-lg font-bold text-gray-800">{item.score}/{item.max}</div>
                              <div className="text-xs text-gray-500">{percentage}%</div>
                            </div>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-3 shadow-inner">
                            <div
                              className={`h-3 rounded-full transition-all duration-700 ${
                                percentage >= 80 ? 'bg-gradient-to-r from-green-400 to-green-500' : 
                                percentage >= 60 ? 'bg-gradient-to-r from-yellow-400 to-yellow-500' : 
                                'bg-gradient-to-r from-red-400 to-red-500'
                              }`}
                              style={{ width: `${percentage}%` }}
                            ></div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* AI Suggestions - Only show if suggestions exist */}
            {evaluationData.aiSuggestions && evaluationData.aiSuggestions.length > 0 && (
              <div className="bg-gradient-to-br from-teal-50 to-cyan-50 rounded-xl p-3 border border-teal-200 shadow-lg">
                <div className="space-y-1">
                  <h3 className="flex items-center gap-2 text-lg font-bold text-teal-600">
                    <AiOutlineBulb size={20} />
                    AI Suggestions
                  </h3>
                  <div className="space-y-3">
                    {evaluationData.aiSuggestions.map((suggestion, index) => (
                      <div key={index} className="flex items-start gap-4 p-4 bg-white rounded-lg shadow-sm border-l-4 border-teal-400">
                        <div className="w-8 h-8 bg-teal-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                          <span className="text-sm font-bold text-teal-600">{index + 1}</span>
                        </div>
                        <span className="text-sm text-gray-700 leading-relaxed">{suggestion}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
        <div>

          {/* AI Improved Answer Section - Now displayed below user's answer */}
          <div className='my-4'>
          {evaluationData.modelAnswer && (
              <div className="bg-[#111132] rounded-xl p-6 border border-gray-700/50">
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-sm text-green-400">
                    <span className="text-2xl">🤖</span>
                    AI Improved Answer
                    <span className="ml-auto text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded">
                      AI Enhanced
                    </span>
                  </div>
                  <div className="bg-[#0B0A1F] rounded-lg p-4 border border-green-500/30">
                    <p className="text-gray-300 leading-relaxed whitespace-pre-wrap">
                      {evaluationData.modelAnswer}
                    </p>
                  </div>
                  <div className="text-xs text-gray-500 italic">
                    This is an AI-improved version of your answer with enhanced structure, examples, and analysis.
                  </div>
                </div>
              </div>
            )}
            </div>

            {/* Enhanced Feedback Section - Only show if feedback exists */}
            {/* {evaluationData.feedback && (evaluationData.feedback.strengths.length > 0 || evaluationData.feedback.improvements.length > 0) && (
              <div className="bg-[#111132] rounded-xl p-6 border border-gray-700/50">
                <div className="space-y-6">
                  <div className="flex items-center gap-2 text-lg font-semibold text-blue-400">
                    <FiMessageSquare size={20} />
                    AI Feedback
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {evaluationData.feedback.strengths.length > 0 && (
                      <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-6 rounded-xl border border-green-200">
                        <h4 className="flex items-center gap-2 text-green-600 font-bold mb-4">
                          <FiTrendingUp size={18} />
                          Strengths
                        </h4>
                        <div className="space-y-3">
                          {evaluationData.feedback.strengths.map((strength, index) => (
                            <div key={index} className="flex items-start gap-3 bg-white p-3 rounded-lg shadow-sm border-l-4 border-green-400">
                              <span className="text-green-500 text-lg">✓</span>
                              <span className="text-gray-700 text-sm">{strength}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {evaluationData.feedback.improvements.length > 0 && (
                      <div className="bg-gradient-to-r from-orange-50 to-red-50 p-6 rounded-xl border border-orange-200">
                        <h4 className="flex items-center gap-2 text-orange-600 font-bold mb-4">
                          <FiTarget size={18} />
                          Areas for Improvement
                        </h4>
                        <div className="space-y-3">
                          {evaluationData.feedback.improvements.map((improvement, index) => (
                            <div key={index} className="flex items-start gap-3 bg-white p-3 rounded-lg shadow-sm border-l-4 border-orange-400">
                              <span className="text-orange-500 text-lg">•</span>
                              <span className="text-gray-700 text-sm">{improvement}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )} */}
<div className='mb-4'>
            {/* Detailed Scorecard Analysis */}
            {evaluationData.scorecardAnalysis && (
              <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-200 shadow-lg">
                <h3 className="text-lg font-bold text-blue-600 mb-6 flex items-center">
                  <FiBarChart size={20} className="mr-2" />
                  Detailed Scorecard Analysis
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {Object.entries(evaluationData.scorecardAnalysis).map(([key, section]) => {
                    if (typeof section === 'object' && section !== null && 'score' in section) {
                      const scorePercentage = (section.score / section.maxScore) * 100;
                      return (
                        <div key={key} className="bg-white p-4 rounded-lg shadow-sm border-l-4 border-blue-400">
                          <div className="flex justify-between items-center mb-2">
                            <h4 className="font-semibold text-gray-800 capitalize">{key}</h4>
                            <div className="text-right">
                              <div className="text-lg font-bold text-blue-600">
                                {section.score}/{section.maxScore}
                              </div>
                              <div className="text-sm text-gray-500">
                                {scorePercentage.toFixed(1)}%
                              </div>
                            </div>
                          </div>
                          <p className="text-sm text-gray-600 mb-3">{section.feedback}</p>
                          
                          {'strengths' in section && section.strengths && section.strengths.length > 0 && (
                            <div className="mb-2">
                              <button
                                onClick={() => toggleCollapse(`strengths-${key}`)}
                                className="flex items-center gap-1 text-xs font-semibold text-green-600 mb-1 w-full text-left"
                              >
                                Strengths:
                                {collapsedSections[`strengths-${key}`] ? (
                                  <span className="text-xs">▲</span>
                                ) : (
                                  <span className="text-xs">▼</span>
                                )}
                              </button>
                              {!collapsedSections[`strengths-${key}`] && (
                                <ul className="text-xs text-gray-600 space-y-1">
                                  {section.strengths.map((strength, idx) => (
                                    <li key={idx} className="flex items-start gap-1">
                                      <span className="text-green-500">•</span>
                                      <span>{strength}</span>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          )}
                          
                          {'weaknesses' in section && section.weaknesses && section.weaknesses.length > 0 && (
                            <div>
                              <button
                                onClick={() => toggleCollapse(`improvements-${key}`)}
                                className="flex items-center gap-1 text-xs font-semibold text-orange-600 mb-1 w-full text-left"
                              >
                                Areas to Improve:
                                {collapsedSections[`improvements-${key}`] ? (
                                  <span className="text-xs">▲</span>
                                ) : (
                                  <span className="text-xs">▼</span>
                                )}
                              </button>
                              {!collapsedSections[`improvements-${key}`] && (
                                <ul className="text-xs text-gray-600 space-y-1">
                                  {section.weaknesses.map((weakness, idx) => (
                                    <li key={idx} className="flex items-start gap-1">
                                      <span className="text-orange-500">•</span>
                                      <span>{typeof weakness === 'string' ? weakness : weakness.deficiency}</span>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    }
                    return null;
                  })}
                </div>
              </div>
            )}

            {/* Comprehensive Improvement Plan */}
            {evaluationData.improvementPlan && (
              <div className="bg-gradient-to-br from-green-50 to-teal-50 rounded-xl p-6 border border-green-200 shadow-lg">
                <h3 className="text-lg font-bold text-green-600 mb-6 flex items-center">
                  <FiTarget size={20} className="mr-2" />
                  Comprehensive Improvement Plan
                </h3>
                
                {/* {evaluationData.improvementPlan.overallPerformance && (
                  <div className="bg-white p-4 rounded-lg shadow-sm mb-4">
                    <h4 className="font-semibold text-gray-800 mb-2">Overall Performance</h4>
                    <div className="flex items-center gap-2 mb-2">
                      <span className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-sm font-semibold">
                        {evaluationData.improvementPlan.overallPerformance.grade}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600">{evaluationData.improvementPlan.overallPerformance.summary}</p>
                  </div>
                )} */}
                
                {/* Improvement Plan Tabs */}
                {((evaluationData.improvementPlan?.immediateActions && evaluationData.improvementPlan.immediateActions.length > 0) ||
                  (evaluationData.improvementPlan?.studyRecommendations && evaluationData.improvementPlan.studyRecommendations.length > 0) ||
                  (evaluationData.completeAIResponse?.improvementPlan?.practiceAreas && evaluationData.completeAIResponse.improvementPlan.practiceAreas.length > 0)) && (
                  <div className="bg-white p-4 rounded-lg shadow-sm mb-4">
                    {/* <h4 className="text-md font-semibold text-gray-800 mb-4 flex items-center gap-2">
                      <span className="text-xl">📋</span>
                      Improvement Plan
                    </h4> */}
                    
                    {/* Tabs */}
                    <div className="flex border-b border-gray-200 mb-4">
                      {evaluationData.improvementPlan?.immediateActions && evaluationData.improvementPlan.immediateActions.length > 0 && (
                        <button
                          onClick={() => setImprovementPlanTab('immediateActions')}
                          className={`px-4 py-2 font-medium text-sm transition-colors ${
                            improvementPlanTab === 'immediateActions'
                              ? 'border-b-2 border-blue-500 text-blue-600'
                              : 'text-gray-500 hover:text-gray-700'
                          }`}
                        >
                          Immediate Actions
                        </button>
                      )}
                      {evaluationData.improvementPlan?.studyRecommendations && evaluationData.improvementPlan.studyRecommendations.length > 0 && (
                        <button
                          onClick={() => setImprovementPlanTab('studyRecommendations')}
                          className={`px-4 py-2 font-medium text-sm transition-colors ${
                            improvementPlanTab === 'studyRecommendations'
                              ? 'border-b-2 border-green-500 text-green-600'
                              : 'text-gray-500 hover:text-gray-700'
                          }`}
                        >
                          Study Recommendations
                        </button>
                      )}
                      {evaluationData.completeAIResponse?.improvementPlan?.practiceAreas && evaluationData.completeAIResponse.improvementPlan.practiceAreas.length > 0 && (
                        <button
                          onClick={() => setImprovementPlanTab('practiceAreas')}
                          className={`px-4 py-2 font-medium text-sm transition-colors ${
                            improvementPlanTab === 'practiceAreas'
                              ? 'border-b-2 border-purple-500 text-purple-600'
                              : 'text-gray-500 hover:text-gray-700'
                          }`}
                        >
                          Practice Areas
                        </button>
                      )}
                    </div>
                    
                    {/* Tab Content */}
                    <div>
                      {/* Immediate Actions Tab */}
                      {improvementPlanTab === 'immediateActions' && evaluationData.improvementPlan?.immediateActions && (
                        <div className="space-y-3">
                          {evaluationData.improvementPlan.immediateActions.map((action, index) => (
                            <div key={index} className="border-l-4 border-green-400 pl-4">
                              <div className="flex items-center gap-2 mb-1">
                                <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                                  action.priority === 'high' ? 'bg-red-100 text-red-800' :
                                  action.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                                  'bg-blue-100 text-blue-800'
                                }`}>
                                  {action.priority}
                                </span>
                              </div>
                              <p className="font-medium text-gray-800 mb-1">{action.action}</p>
                              <p className="text-sm text-gray-600 mb-1"><strong>Impact:</strong> {action.impact}</p>
                              <p className="text-sm text-gray-600"><strong>Resources:</strong> {action.resources}</p>
                            </div>
                          ))}
                        </div>
                      )}
                      
                      {/* Study Recommendations Tab */}
                      {improvementPlanTab === 'studyRecommendations' && evaluationData.improvementPlan?.studyRecommendations && (
                        <ul className="space-y-2">
                          {evaluationData.improvementPlan.studyRecommendations.map((recommendation, index) => (
                            <li key={index} className="flex items-start gap-2">
                              <span className="text-green-500 mt-1">•</span>
                              <span className="text-sm text-gray-600">{recommendation}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                      
                      {/* Practice Areas Tab */}
                      {improvementPlanTab === 'practiceAreas' && evaluationData.completeAIResponse?.improvementPlan?.practiceAreas && (
                        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
                          {evaluationData.completeAIResponse.improvementPlan.practiceAreas.map((area: string, idx: number) => (
                            <div key={idx} className="bg-gradient-to-r from-purple-50 to-pink-50 p-3 rounded-lg shadow-sm border-l-4 border-purple-400">
                              <div className="flex items-start">
                                <span className="text-purple-500 mr-2 text-lg">📚</span>
                                <span className="text-sm text-gray-700">{area}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Performance Summary */}
            {evaluationData.performanceSummary && (
              <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl p-6 border border-purple-200 shadow-lg">
                <h3 className="text-lg font-bold text-purple-600 mb-4 flex items-center">
                  <FiTrendingUp size={20} className="mr-2" />
                  Performance Summary
                </h3>
                <div className="bg-white p-4 rounded-lg shadow-sm">
                  <p className="text-gray-700 leading-relaxed">{evaluationData.performanceSummary}</p>
                </div>
              </div>
            )}

            {/* Critical Weaknesses */}
            {evaluationData.criticalWeaknesses && evaluationData.criticalWeaknesses.length > 0 && (
              <div className="bg-gradient-to-br from-red-50 to-orange-50 rounded-xl p-6 border border-red-200 shadow-lg">
                <h3 className="text-lg font-bold text-red-600 mb-4 flex items-center">
                  <FiAlertTriangle size={20} className="mr-2" />
                  Critical Weaknesses
                </h3>
                <div className="bg-white p-4 rounded-lg shadow-sm">
                  <ul className="space-y-2">
                    {evaluationData.criticalWeaknesses.map((weakness, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <span className="text-red-500 mt-1">•</span>
                        <span className="text-gray-700">{weakness}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {/* Sub-part Analysis */}
            {evaluationData.subPartAnalysis && evaluationData.subPartAnalysis.length > 0 && (
              <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-xl p-6 border border-indigo-200 shadow-lg">
                <h3 className="text-lg font-bold text-indigo-600 mb-4 flex items-center">
                  <FiList size={20} className="mr-2" />
                  Sub-part Analysis
                </h3>
                <div className="space-y-4">
                  {evaluationData.subPartAnalysis.map((subPart, index) => {
                    const scorePercentage = (subPart.score / subPart.maxScore) * 100;
                    return (
                      <div key={index} className="bg-white p-4 rounded-lg shadow-sm border-l-4 border-indigo-400">
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex-1">
                            <h4 className="font-semibold text-gray-800 mb-1">{subPart.statement}</h4>
                            {subPart.pageNumber && (
                              <span className="text-xs text-gray-500">Page {subPart.pageNumber}</span>
                            )}
                          </div>
                          <div className={`px-3 py-1 rounded-full text-sm font-bold ${
                            scorePercentage >= 80 ? 'bg-green-100 text-green-800' :
                            scorePercentage >= 60 ? 'bg-yellow-100 text-yellow-800' :
                            'bg-red-100 text-red-800'
                          }`}>
                            {subPart.score}/{subPart.maxScore}
                          </div>
                        </div>
                        {subPart.detailedFeedback && (
                          <p className="text-sm text-gray-600 mt-2">{subPart.detailedFeedback}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            </div>

            {/* Complete AI Response Section */}
            {evaluationData.completeAIResponse && (
              <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-xl p-6 border border-indigo-200 shadow-lg">
                <h3 className="text-lg font-bold text-indigo-600 mb-6 flex items-center">
                  <AiOutlineBulb size={20} className="mr-2" />
                  Complete AI Evaluation Response
                </h3>
                
                {/* Paper Selection */}
                {evaluationData.completeAIResponse.paperSelection && (
                  <div className="mb-6">
                    <h4 className="text-md font-semibold text-gray-800 mb-3 flex items-center gap-2">
                      <span className="text-xl">📋</span>
                      Paper Selection Details
                    </h4>
                    <div className="bg-white p-4 rounded-lg shadow-sm">
                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
                        <div className="text-center p-3 bg-blue-50 rounded-lg">
                          <div className="font-bold text-blue-600">{evaluationData.completeAIResponse.paperSelection.selectedPaper}</div>
                          <div className="text-gray-600">Paper</div>
                        </div>
                        <div className="text-center p-3 bg-green-50 rounded-lg">
                          <div className="font-bold text-green-600">{evaluationData.completeAIResponse.paperSelection.selectedMarks}</div>
                          <div className="text-gray-600">Marks</div>
                        </div>
                        <div className="text-center p-3 bg-purple-50 rounded-lg">
                          <div className="font-bold text-purple-600 capitalize">{evaluationData.completeAIResponse.paperSelection.evaluationMode}</div>
                          <div className="text-gray-600">Mode</div>
                        </div>
                        <div className="text-center p-3 bg-orange-50 rounded-lg">
                          <div className="font-bold text-orange-600 capitalize">{evaluationData.completeAIResponse.paperSelection.language}</div>
                          <div className="text-gray-600">Language</div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Scorecard Analysis with Tabs */}
                {evaluationData.completeAIResponse.scorecard && (
                  <div className="mb-6">
                    <h4 className="text-md font-semibold text-gray-800 mb-4 flex items-center gap-2">
                      <span className="text-xl">📊</span>
                      Detailed Scorecard Analysis
                    </h4>
                    
                    {/* Tabs */}
                    <div className="flex border-b border-gray-200 mb-4">
                      {evaluationData.completeAIResponse.scorecard.introduction && (
                        <button
                          onClick={() => setActiveTab('introduction')}
                          className={`px-4 py-2 font-medium text-sm transition-colors ${
                            activeTab === 'introduction'
                              ? 'border-b-2 border-blue-500 text-blue-600'
                              : 'text-gray-500 hover:text-gray-700'
                          }`}
                        >
                          Introduction
                        </button>
                      )}
                      {evaluationData.completeAIResponse.scorecard.body && (
                        <button
                          onClick={() => setActiveTab('body')}
                          className={`px-4 py-2 font-medium text-sm transition-colors ${
                            activeTab === 'body'
                              ? 'border-b-2 border-green-500 text-green-600'
                              : 'text-gray-500 hover:text-gray-700'
                          }`}
                        >
                          Body
                        </button>
                      )}
                      {evaluationData.completeAIResponse.scorecard.conclusion && (
                        <button
                          onClick={() => setActiveTab('conclusion')}
                          className={`px-4 py-2 font-medium text-sm transition-colors ${
                            activeTab === 'conclusion'
                              ? 'border-b-2 border-purple-500 text-purple-600'
                              : 'text-gray-500 hover:text-gray-700'
                          }`}
                        >
                          Conclusion
                        </button>
                      )}
                      {evaluationData.completeAIResponse.scorecard.presentation && (
                        <button
                          onClick={() => setActiveTab('presentation')}
                          className={`px-4 py-2 font-medium text-sm transition-colors ${
                            activeTab === 'presentation'
                              ? 'border-b-2 border-orange-500 text-orange-600'
                              : 'text-gray-500 hover:text-gray-700'
                          }`}
                        >
                          Presentation
                        </button>
                      )}
                    </div>
                    
                    {/* Tab Content */}
                    <div className="bg-white p-4 rounded-lg shadow-sm">
                      {/* Introduction Tab */}
                      {activeTab === 'introduction' && evaluationData.completeAIResponse.scorecard.introduction && (
                        <div className="border-l-4 border-blue-400 pl-4">
                          <div className="flex justify-between items-center mb-3">
                            <span className="text-sm font-medium text-gray-600">Score</span>
                            <span className="text-lg font-bold text-blue-600">
                              {evaluationData.completeAIResponse.scorecard.introduction.score}/
                              {evaluationData.completeAIResponse.scorecard.introduction.maxScore}
                            </span>
                          </div>
                          <p className="text-sm text-gray-700 mb-3">{evaluationData.completeAIResponse.scorecard.introduction.feedback}</p>
                          
                          {evaluationData.completeAIResponse.scorecard.introduction.strengths && evaluationData.completeAIResponse.scorecard.introduction.strengths.length > 0 && (
                            <div className="mt-3">
                              <button
                                onClick={() => toggleCollapse('introStrengths')}
                                className="flex items-center gap-2 text-sm font-semibold text-green-700 mb-2 w-full text-left"
                              >
                                Strengths
                                {collapsedSections.introStrengths ? (
                                  <FiChevronUp size={16} />
                                ) : (
                                  <FiChevronDown size={16} />
                                )}
                              </button>
                              {!collapsedSections.introStrengths && (
                                <ul className="list-disc list-inside text-sm text-green-600 space-y-1">
                                  {evaluationData.completeAIResponse.scorecard.introduction.strengths.map((s: string, idx: number) => (
                                    <li key={idx}>{s}</li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          )}
                          
                          {evaluationData.completeAIResponse.scorecard.introduction.weaknesses && evaluationData.completeAIResponse.scorecard.introduction.weaknesses.length > 0 && (
                            <div className="mt-3">
                              <button
                                onClick={() => toggleCollapse('introImprovements')}
                                className="flex items-center gap-2 text-sm font-semibold text-red-700 mb-2 w-full text-left"
                              >
                                Areas for Improvement
                                {collapsedSections.introImprovements ? (
                                  <FiChevronUp size={16} />
                                ) : (
                                  <FiChevronDown size={16} />
                                )}
                              </button>
                              {!collapsedSections.introImprovements && (
                                <ul className="list-disc list-inside text-sm text-red-600 space-y-1">
                                  {evaluationData.completeAIResponse.scorecard.introduction.weaknesses.map((w: any, idx: number) => (
                                    <li key={idx}>{typeof w === 'string' ? w : w.deficiency}</li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          )}
                          
                          {(evaluationData.completeAIResponse.scorecard.introduction as any).questionSpecificFeedback && (
                            <div className="mt-3 p-2 bg-blue-50 rounded text-sm text-blue-700">
                              {(evaluationData.completeAIResponse.scorecard.introduction as any).questionSpecificFeedback}
                            </div>
                          )}
                        </div>
                      )}
                      
                      {/* Body Tab */}
                      {activeTab === 'body' && evaluationData.completeAIResponse.scorecard.body && (
                        <div className="border-l-4 border-green-400 pl-4">
                          <div className="flex justify-between items-center mb-3">
                            <span className="text-sm font-medium text-gray-600">Score</span>
                            <span className="text-lg font-bold text-green-600">
                              {evaluationData.completeAIResponse.scorecard.body.score}/
                              {evaluationData.completeAIResponse.scorecard.body.maxScore}
                            </span>
                          </div>
                          <p className="text-sm text-gray-700 mb-3">{evaluationData.completeAIResponse.scorecard.body.feedback}</p>
                          
                          {evaluationData.completeAIResponse.scorecard.body.strengths && evaluationData.completeAIResponse.scorecard.body.strengths.length > 0 && (
                            <div className="mt-3">
                              <button
                                onClick={() => toggleCollapse('bodyStrengths')}
                                className="flex items-center gap-2 text-sm font-semibold text-green-700 mb-2 w-full text-left"
                              >
                                Strengths
                                {collapsedSections.bodyStrengths ? (
                                  <FiChevronUp size={16} />
                                ) : (
                                  <FiChevronDown size={16} />
                                )}
                              </button>
                              {!collapsedSections.bodyStrengths && (
                                <ul className="list-disc list-inside text-sm text-green-600 space-y-1">
                                  {evaluationData.completeAIResponse.scorecard.body.strengths.map((s: string, idx: number) => (
                                    <li key={idx}>{s}</li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          )}
                          
                          {evaluationData.completeAIResponse.scorecard.body.weaknesses && evaluationData.completeAIResponse.scorecard.body.weaknesses.length > 0 && (
                            <div className="mt-3">
                              <button
                                onClick={() => toggleCollapse('bodyImprovements')}
                                className="flex items-center gap-2 text-sm font-semibold text-red-700 mb-2 w-full text-left"
                              >
                                Areas for Improvement
                                {collapsedSections.bodyImprovements ? (
                                  <FiChevronUp size={16} />
                                ) : (
                                  <FiChevronDown size={16} />
                                )}
                              </button>
                              {!collapsedSections.bodyImprovements && (
                                <ul className="list-disc list-inside text-sm text-red-600 space-y-1">
                                  {evaluationData.completeAIResponse.scorecard.body.weaknesses.map((w: any, idx: number) => (
                                    <li key={idx}>{typeof w === 'string' ? w : w.deficiency}</li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                      
                      {/* Conclusion Tab */}
                      {activeTab === 'conclusion' && evaluationData.completeAIResponse.scorecard.conclusion && (
                        <div className="border-l-4 border-purple-400 pl-4">
                          <div className="flex justify-between items-center mb-3">
                            <span className="text-sm font-medium text-gray-600">Score</span>
                            <span className="text-lg font-bold text-purple-600">
                              {evaluationData.completeAIResponse.scorecard.conclusion.score}/
                              {evaluationData.completeAIResponse.scorecard.conclusion.maxScore}
                            </span>
                          </div>
                          <p className="text-sm text-gray-700 mb-3">{evaluationData.completeAIResponse.scorecard.conclusion.feedback}</p>
                          
                          {evaluationData.completeAIResponse.scorecard.conclusion.strengths && evaluationData.completeAIResponse.scorecard.conclusion.strengths.length > 0 && (
                            <div className="mt-3">
                              <button
                                onClick={() => toggleCollapse('conclusionStrengths')}
                                className="flex items-center gap-2 text-sm font-semibold text-purple-700 mb-2 w-full text-left"
                              >
                                Strengths
                                {collapsedSections.conclusionStrengths ? (
                                  <FiChevronUp size={16} />
                                ) : (
                                  <FiChevronDown size={16} />
                                )}
                              </button>
                              {!collapsedSections.conclusionStrengths && (
                                <ul className="list-disc list-inside text-sm text-purple-600 space-y-1">
                                  {evaluationData.completeAIResponse.scorecard.conclusion.strengths.map((s: string, idx: number) => (
                                    <li key={idx}>{s}</li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          )}
                          
                          {evaluationData.completeAIResponse.scorecard.conclusion.weaknesses && evaluationData.completeAIResponse.scorecard.conclusion.weaknesses.length > 0 && (
                            <div className="mt-3">
                              <button
                                onClick={() => toggleCollapse('conclusionImprovements')}
                                className="flex items-center gap-2 text-sm font-semibold text-red-700 mb-2 w-full text-left"
                              >
                                Areas for Improvement
                                {collapsedSections.conclusionImprovements ? (
                                  <FiChevronUp size={16} />
                                ) : (
                                  <FiChevronDown size={16} />
                                )}
                              </button>
                              {!collapsedSections.conclusionImprovements && (
                                <ul className="list-disc list-inside text-sm text-red-600 space-y-1">
                                  {evaluationData.completeAIResponse.scorecard.conclusion.weaknesses.map((w: any, idx: number) => (
                                    <li key={idx}>{typeof w === 'string' ? w : w.deficiency}</li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                      
                      {/* Presentation Tab */}
                      {activeTab === 'presentation' && evaluationData.completeAIResponse.scorecard.presentation && (
                        <div className="border-l-4 border-orange-400 pl-4">
                          <div className="flex justify-between items-center mb-3">
                            <span className="text-sm font-medium text-gray-600">Score</span>
                            <span className="text-lg font-bold text-orange-600">
                              {evaluationData.completeAIResponse.scorecard.presentation.score}/
                              {evaluationData.completeAIResponse.scorecard.presentation.maxScore}
                            </span>
                          </div>
                          <p className="text-sm text-gray-700">{evaluationData.completeAIResponse.scorecard.presentation.feedback}</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Performance Summary */}
                {evaluationData.completeAIResponse.performanceSummary && (
                  <div className="mb-6">
                    <h4 className="text-md font-semibold text-gray-800 mb-3 flex items-center gap-2">
                      <span className="text-xl">📊</span>
                      Performance Summary
                    </h4>
                    <div className="bg-white p-4 rounded-lg shadow-sm border-l-4 border-blue-400">
                      <p className="text-sm text-gray-700 leading-relaxed">{evaluationData.completeAIResponse.performanceSummary}</p>
                    </div>
                  </div>
                )}
                
                {/* Overall Performance from Improvement Plan */}
                {evaluationData.completeAIResponse.improvementPlan?.overallPerformance && (
                  <div className="mb-6">
                    <h4 className="text-md font-semibold text-gray-800 mb-3 flex items-center gap-2">
                      <span className="text-xl">🎯</span>
                      Overall Performance Assessment
                    </h4>
                    <div className="bg-gradient-to-r from-purple-50 to-pink-50 p-4 rounded-lg">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-sm font-medium text-gray-600">Grade</span>
                        <span className="text-xl font-bold text-purple-600">
                          {evaluationData.completeAIResponse.improvementPlan.overallPerformance.grade}
                        </span>
                      </div>
                      <p className="text-sm text-gray-700">{evaluationData.completeAIResponse.improvementPlan.overallPerformance.summary}</p>
                    </div>
                  </div>
                )}
                
                {/* Key Strengths and Primary Weaknesses with Tabs */}
                {(((evaluationData.completeAIResponse.improvementPlan as any)?.keyStrengths && (evaluationData.completeAIResponse.improvementPlan as any).keyStrengths.length > 0) ||
                  (evaluationData.completeAIResponse.improvementPlan?.primaryWeaknesses && evaluationData.completeAIResponse.improvementPlan.primaryWeaknesses.length > 0)) && (
                  <div className="mb-6">
                    <h4 className="text-md font-semibold text-gray-800 mb-4 flex items-center gap-2">
                      <span className="text-xl">📋</span>
                      Strengths & Weaknesses Analysis
                    </h4>
                    
                    {/* Tabs */}
                    <div className="flex border-b border-gray-200 mb-4">
                      {(evaluationData.completeAIResponse.improvementPlan as any)?.keyStrengths && (evaluationData.completeAIResponse.improvementPlan as any).keyStrengths.length > 0 && (
                        <button
                          onClick={() => setStrengthsWeaknessesTab('strengths')}
                          className={`px-4 py-2 font-medium text-sm transition-colors ${
                            strengthsWeaknessesTab === 'strengths'
                              ? 'border-b-2 border-green-500 text-green-600'
                              : 'text-gray-500 hover:text-gray-700'
                          }`}
                        >
                          Key Strengths
                        </button>
                      )}
                      {evaluationData.completeAIResponse.improvementPlan?.primaryWeaknesses && evaluationData.completeAIResponse.improvementPlan.primaryWeaknesses.length > 0 && (
                        <button
                          onClick={() => setStrengthsWeaknessesTab('weaknesses')}
                          className={`px-4 py-2 font-medium text-sm transition-colors ${
                            strengthsWeaknessesTab === 'weaknesses'
                              ? 'border-b-2 border-red-500 text-red-600'
                              : 'text-gray-500 hover:text-gray-700'
                          }`}
                        >
                          Primary Weaknesses
                        </button>
                      )}
                    </div>
                    
                    {/* Tab Content */}
                    <div className="bg-white p-4 rounded-lg shadow-sm">
                      {/* Strengths Tab */}
                      {strengthsWeaknessesTab === 'strengths' && (evaluationData.completeAIResponse.improvementPlan as any)?.keyStrengths && (
                        <div className="space-y-2">
                          {(evaluationData.completeAIResponse.improvementPlan as any).keyStrengths.map((strength: string, idx: number) => (
                            <div key={idx} className="bg-gradient-to-r from-green-50 to-emerald-50 p-3 rounded-lg shadow-sm border-l-4 border-green-400">
                              <div className="flex items-start">
                                <span className="text-green-500 mr-2 text-lg">✓</span>
                                <span className="text-sm text-gray-700">{strength}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                      
                      {/* Weaknesses Tab */}
                      {strengthsWeaknessesTab === 'weaknesses' && evaluationData.completeAIResponse.improvementPlan?.primaryWeaknesses && (
                        <div className="space-y-2">
                          {evaluationData.completeAIResponse.improvementPlan.primaryWeaknesses.map((weakness: string, idx: number) => (
                            <div key={idx} className="bg-gradient-to-r from-red-50 to-orange-50 p-3 rounded-lg shadow-sm border-l-4 border-red-400">
                              <div className="flex items-start">
                                <span className="text-red-500 mr-2 text-lg">•</span>
                                <span className="text-sm text-gray-700">{weakness}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
                
                {/* Critical Weaknesses */}
                {evaluationData.completeAIResponse.criticalWeaknesses && evaluationData.completeAIResponse.criticalWeaknesses.length > 0 && (
                  <div className="mb-6">
                    <h4 className="text-md font-semibold text-gray-800 mb-3 flex items-center gap-2">
                      <span className="text-xl">🚨</span>
                      Critical Weaknesses
                    </h4>
                    <div className="space-y-3">
                      {evaluationData.completeAIResponse.criticalWeaknesses.map((weakness: string, idx: number) => (
                        <div key={idx} className="bg-white p-4 rounded-lg shadow-sm border-l-4 border-red-400">
                          <div className="flex items-start">
                            <span className="text-red-500 mr-3 mt-1">•</span>
                            <span className="text-sm text-gray-700">{weakness}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Sub-part Analysis */}
                {evaluationData.completeAIResponse.subPartAnalysis && evaluationData.completeAIResponse.subPartAnalysis.length > 0 && (
                  <div className="mb-6">
                    <h4 className="text-md font-semibold text-gray-800 mb-3">Sub-part Analysis</h4>
                    <div className="space-y-4">
                      {evaluationData.completeAIResponse.subPartAnalysis.map((subPart: { statement: string; score: number; maxScore: number; pageNumber?: number; detailedFeedback?: string }, idx: number) => {
                        const scorePercentage = (subPart.score / subPart.maxScore) * 100;
                        const getScoreColor = (percentage: number) => {
                          if (percentage >= 80) return 'bg-green-100 border-green-300 text-green-800';
                          if (percentage >= 60) return 'bg-yellow-100 border-yellow-300 text-yellow-800';
                          return 'bg-red-100 border-red-300 text-red-800';
                        };
                        
                        return (
                          <div key={idx} className="bg-white p-4 rounded-lg shadow-sm border-l-4 border-purple-400">
                            <div className="flex justify-between items-start mb-3">
                              <div className="flex-1">
                                <h5 className="font-semibold text-gray-800 mb-1">{subPart.statement}</h5>
                                {subPart.pageNumber && (
                                  <span className="text-xs text-gray-500">Page {subPart.pageNumber}</span>
                                )}
                              </div>
                              <div className={`px-3 py-1 rounded-full text-sm font-bold ${getScoreColor(scorePercentage)}`}>
                                {subPart.score}/{subPart.maxScore}
                              </div>
                            </div>
                            {subPart.detailedFeedback && (
                              <p className="text-sm text-gray-600 mt-2">{subPart.detailedFeedback}</p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
                
                {/* AI Improved Answer Details with Tabs */}
                {evaluationData.completeAIResponse?.aiImprovedAnswer && (
                  <div className="mb-6">
                    <h4 className="text-md font-semibold text-gray-800 mb-4 flex items-center gap-2">
                      <span className="text-xl">🤖</span>
                      AI Improved Answer Details
                    </h4>
                    
                    {/* Tabs */}
                    <div className="flex border-b border-gray-200 mb-4">
                      {evaluationData.completeAIResponse.aiImprovedAnswer.structure && (
                        <button
                          onClick={() => setAiImprovedAnswerTab('structure')}
                          className={`px-4 py-2 font-medium text-sm transition-colors ${
                            aiImprovedAnswerTab === 'structure'
                              ? 'border-b-2 border-green-500 text-green-600'
                              : 'text-gray-500 hover:text-gray-700'
                          }`}
                        >
                          Structure
                        </button>
                      )}
                      {evaluationData.completeAIResponse.aiImprovedAnswer.examples && evaluationData.completeAIResponse.aiImprovedAnswer.examples.length > 0 && (
                        <button
                          onClick={() => setAiImprovedAnswerTab('examples')}
                          className={`px-4 py-2 font-medium text-sm transition-colors ${
                            aiImprovedAnswerTab === 'examples'
                              ? 'border-b-2 border-purple-500 text-purple-600'
                              : 'text-gray-500 hover:text-gray-700'
                          }`}
                        >
                          Examples
                        </button>
                      )}
                      {evaluationData.completeAIResponse.aiImprovedAnswer.analysis && (
                        <button
                          onClick={() => setAiImprovedAnswerTab('analysis')}
                          className={`px-4 py-2 font-medium text-sm transition-colors ${
                            aiImprovedAnswerTab === 'analysis'
                              ? 'border-b-2 border-orange-500 text-orange-600'
                              : 'text-gray-500 hover:text-gray-700'
                          }`}
                        >
                          Analysis
                        </button>
                      )}
                      {evaluationData.completeAIResponse.aiImprovedAnswer.wordCount && (
                        <button
                          onClick={() => setAiImprovedAnswerTab('wordCount')}
                          className={`px-4 py-2 font-medium text-sm transition-colors ${
                            aiImprovedAnswerTab === 'wordCount'
                              ? 'border-b-2 border-teal-500 text-teal-600'
                              : 'text-gray-500 hover:text-gray-700'
                          }`}
                        >
                          Word Count
                        </button>
                      )}
                    </div>
                    
                    {/* Tab Content */}
                    <div className="bg-white p-4 rounded-lg shadow-sm">
                      {/* Structure Tab */}
                      {aiImprovedAnswerTab === 'structure' && evaluationData.completeAIResponse.aiImprovedAnswer.structure && (
                        <div className="border-l-4 border-green-400 pl-4">
                          <h5 className="font-semibold text-green-700 mb-2">Improved Structure</h5>
                          <p className="text-sm text-gray-700">{evaluationData.completeAIResponse.aiImprovedAnswer.structure}</p>
                        </div>
                      )}
                      
                      {/* Examples Tab */}
                      {aiImprovedAnswerTab === 'examples' && evaluationData.completeAIResponse.aiImprovedAnswer.examples && evaluationData.completeAIResponse.aiImprovedAnswer.examples.length > 0 && (
                        <div className="border-l-4 border-purple-400 pl-4">
                          <h5 className="font-semibold text-purple-700 mb-3">Examples & Case Studies</h5>
                          <ul className="space-y-1">
                            {evaluationData.completeAIResponse.aiImprovedAnswer.examples.map((example: string, idx: number) => (
                              <li key={idx} className="text-sm text-gray-700 flex items-start gap-2">
                                <span className="text-purple-500 mt-1">•</span>
                                <span>{example}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      
                      {/* Analysis Tab */}
                      {aiImprovedAnswerTab === 'analysis' && evaluationData.completeAIResponse.aiImprovedAnswer.analysis && (
                        <div className="border-l-4 border-orange-400 pl-4">
                          <h5 className="font-semibold text-orange-700 mb-2">Analysis Approach</h5>
                          <p className="text-sm text-gray-700">{evaluationData.completeAIResponse.aiImprovedAnswer.analysis}</p>
                        </div>
                      )}
                      
                      {/* Word Count Tab */}
                      {aiImprovedAnswerTab === 'wordCount' && evaluationData.completeAIResponse.aiImprovedAnswer.wordCount && (
                        <div className="border-l-4 border-teal-400 pl-4">
                          <h5 className="font-semibold text-teal-700 mb-2">Word Count</h5>
                          <p className="text-sm text-gray-700">{evaluationData.completeAIResponse.aiImprovedAnswer.wordCount}</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Critical Note */}
                {evaluationData.completeAIResponse.criticalNote && (
                  <div className="bg-gradient-to-r from-yellow-50 to-orange-50 p-4 rounded-lg border border-yellow-200">
                    <h4 className="text-md font-bold text-yellow-800 mb-2 flex items-center">
                      <span className="text-xl mr-2">⚠️</span>
                      Critical Note
                    </h4>
                    <p className="text-sm text-yellow-700">{evaluationData.completeAIResponse.criticalNote}</p>
                  </div>
                )}
              </div>
            )}
        </div>

        {/* Enhanced Action Buttons - Better spacing and hover effects */}
        <div className="mt-8 bg-gradient-to-r from-gray-50 to-blue-50 p-6 rounded-xl border border-gray-200">
          <h3 className="text-lg font-bold text-gray-800 mb-4">Take Action</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            <button className="flex items-center gap-3 bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600 px-6 py-3 rounded-xl font-semibold text-white transition-all duration-200 transform hover:scale-105 shadow-lg">
              <BsFillChatDotsFill size={20} />
              Compare with Model Answer
            </button>
            <button className="flex items-center gap-3 bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 px-6 py-3 rounded-xl font-semibold text-white transition-all duration-200 transform hover:scale-105 shadow-lg">
              <FiMessageSquare size={20} />
              Request Mentor Review
            </button>
            <button className="flex items-center gap-3 bg-gradient-to-r from-green-500 to-teal-500 hover:from-green-600 hover:to-teal-600 px-6 py-3 rounded-xl font-semibold text-white transition-all duration-200 transform hover:scale-105 shadow-lg">
              <BsBookmark size={20} />
              Save to My Notes
            </button>
          </div>
        </div>
      </div>
      
      {/* Image Preview Modal */}
      <ImagePreview
        pageImages={pageImages}
        isOpen={showImagePreview}
        onClose={handleCloseImagePreview}
        currentPage={currentPreviewPage}
        onPageChange={handlePageChange}
      />
    </div>
  );
};

const AnswerEvaluationPage = AnswerEvaluation;

export default AnswerEvaluationPage;