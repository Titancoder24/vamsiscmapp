import AuthModal from "@/components/AuthModal";
import ImagePreview from "@/components/ImagePreview";
import PDFViewer from "@/components/PDFViewer";
import SubjectSelector from "@/components/SubjectSelector";
import {
  ArrowLeft,
  Brain,
  Eye,
  FileText,
  RefreshCw,
  Star,
  Target,
  Trash2,
  UploadCloud,
  X
} from "lucide-react";
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AIEvaluationFeedback from "../components/AIEvaluationFeedback";
import { useAuth } from "../contexts/AuthContext";
import { useLanguage } from "../contexts/LanguageContext";
import { apiService, type AnswerEvaluation } from "../services/api";
import type { Subject } from "../services/subjectService";
import { DEFAULT_MESSAGES, ToastService } from "../services/toastService";
import { validateContentLanguage } from "../utils/languageDetection";

// -------------------- AnswerCard --------------------
interface AnswerCardProps {
  title: string;
  score: number;
  description?: string;
  scoreMax: number;
  onPreview: () => void;
  onDelete: () => void;
  onViewFile?: () => void;
  showViewFile?: boolean;
}

const AnswerCard: React.FC<AnswerCardProps> = ({
  title,
  score,
  scoreMax,
  description,
  onPreview,
  onDelete,
  onViewFile,
  showViewFile = false,
}) => {
  const { t } = useLanguage();
  
  return (
  <div className="bg-[#111132] rounded-xl p-4 flex justify-between items-center hover:bg-[#1b1b46] transition-colors duration-200">
    <div className="flex items-center space-x-3">
      <FileText size={20} className="text-blue-400" />
      <div>
        <h3 className="text-sm font-semibold text-white">{title}</h3>
        <p className="text-gray-400 text-xs">
          {description?.substring(0, 40)}...
        </p>
      </div>
    </div>
    <div className="flex items-center space-x-3">
      <span className="text-sm text-blue-400 font-semibold">{score}/{scoreMax}</span>
      {showViewFile && onViewFile && (
        <button onClick={onViewFile} title={t('mcq.viewFile')}>
          <FileText size={18} className="text-gray-400 hover:text-purple-400" />
        </button>
      )}
      <button onClick={onPreview} title={t('answer.viewEvaluation')}>
        <Eye size={18} className="text-gray-400 hover:text-white" />
      </button>
      <button onClick={onDelete} title={t('answer.deleteEvaluation')}>
        <Trash2 size={18} className="text-gray-400 hover:text-red-400" />
      </button>
    </div>
  </div>
);
};

// -------------------- Main Component --------------------
const AnswerWriting: React.FC = () => {
  const { language, setLanguage, t } = useLanguage();
  
  const [activeTab, setActiveTab] = useState<"typeAnswer" | "uploadFile">(
    "typeAnswer"
  );

  // New form fields
  const [questionMarks, setQuestionMarks] = useState<number | null>(null);
  const [difficulty, setDifficulty] = useState("hard");
  const [question, setQuestion] = useState("");
  const [subject, setSubject] = useState("");
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [answerText, setAnswerText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [evaluationProgress, setEvaluationProgress] = useState<{
    jobId: string;
    status: string;
    progress: number;
    step: string;
  } | null>(null);

  // Progress bar states
  const [showProgressBar, setShowProgressBar] = useState(false);
  const [progressPercentage, setProgressPercentage] = useState(0);
  const [progressInterval, setProgressInterval] = useState<NodeJS.Timeout | null>(null);

  const { isAuthenticated } = useAuth();
  const [evaluationData, setEvaluationData] = useState<AnswerEvaluation | null>(
    null
  );

  // Debug: Log evaluation data changes removed
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [previousUploads, setPreviousUploads] = useState<AnswerEvaluation[]>(
    []
  );

  // Image preview and PDF viewer states
  const [showImagePreview, setShowImagePreview] = useState(false);
  const [pageImages, setPageImages] = useState<Array<{
    pageNumber: number;
    imageUrl: string;
    language: string;
    questionsFound: number;
  }>>([]);
  const [currentPreviewPage, setCurrentPreviewPage] = useState(1);
  const [isPreviewVisible, setIsPreviewVisible] = useState(true);
  const [isFullscreenView, setIsFullscreenView] = useState(false);
  
  // PDF Viewer state
  const [showPdfViewer, setShowPdfViewer] = useState(false);
  const [currentPdfUrl, setCurrentPdfUrl] = useState("");
  const [currentPdfFilename, setCurrentPdfFilename] = useState("");
  const navigate = useNavigate();
  
  // Question marks options
  const marksOptions = [10, 15, 20, 25, 30];

  // Move fetchUserEvaluations inside useEffect
  useEffect(() => {
    const fetchUserEvaluations = async () => {
      if (isAuthenticated) {
        try {
          const response = await apiService.getUserAnswerEvaluations();
          setPreviousUploads(Array.isArray(response) ? response : []);
        } catch (error) {
          console.error("Failed to fetch user evaluations:", error);
          setPreviousUploads([]);
        }
      }
    };

    fetchUserEvaluations();
  }, [isAuthenticated]);

  // Utility function to convert file to base64 data URI (similar to backend fileToDataUri)
  const fileToDataUri = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  // Utility function to convert PDF to images for immediate preview
  const convertPDFToImages = async (file: File): Promise<Array<{pageNumber: number; imageUrl: string; language: string; questionsFound: number}>> => {
    try {
      
      if (file.type === 'application/pdf') {
        // For PDFs, convert pages to images using PDF.js
        
        // Dynamically import PDF.js
        const pdfjsLib = await import('pdfjs-dist');
        
        // Set up PDF.js worker with fallback options
        try {
          // Try CDN first
          pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
        } catch (error) {
          console.warn('CDN worker failed, trying local worker:', error);
          try {
            // Fallback to local worker
            pdfjsLib.GlobalWorkerOptions.workerSrc = '/node_modules/pdfjs-dist/build/pdf.worker.min.js';
          } catch (localError) {
            console.warn('Local worker also failed, continuing without worker:', localError);
          }
        }
        
        // Read file as array buffer
        const arrayBuffer = await file.arrayBuffer();
        
        // Load PDF document
        const pdf = await pdfjsLib.getDocument(arrayBuffer).promise;
        
        const pageImages: Array<{pageNumber: number; imageUrl: string; language: string; questionsFound: number}> = [];
        
        // Convert each page to image
        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
          const page = await pdf.getPage(pageNum);
          const viewport = page.getViewport({ scale: 2.0 }); // Higher scale for better quality
          
          // Create canvas
          const canvas = document.createElement('canvas');
          const context = canvas.getContext('2d');
          canvas.height = viewport.height;
          canvas.width = viewport.width;
          
          if (!context) {
            throw new Error('Failed to get canvas context');
          }
          
          // Render page to canvas
          const renderContext = {
            canvasContext: context,
            viewport: viewport
          };
          
          await page.render(renderContext).promise;
          
          // Convert canvas to data URL
          const imageUrl = canvas.toDataURL('image/png');
          
          pageImages.push({
            pageNumber: pageNum,
            imageUrl: imageUrl,
          language: 'English',
          questionsFound: 0
          });
          
        }
        
        return pageImages;
        
      } else if (file.type.startsWith('image/')) {
        // For image files, convert to base64 data URI
        const dataUri = await fileToDataUri(file);
        
        return [{
          pageNumber: 1,
          imageUrl: dataUri,
          language: 'English',
          questionsFound: 0
        }];
      } else {
        throw new Error('Unsupported file type');
      }
    } catch (error) {
      console.error('❌ File conversion error:', error);
      throw error;
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      const selectedFile = e.target.files[0];
      const maxSize = 30 * 1024 * 1024; // 30MB

      if (selectedFile.size > maxSize) {
        ToastService.error(DEFAULT_MESSAGES.FILE_TOO_LARGE);
        setFile(null);
        return;
      }

      setFile(selectedFile);

      // Convert PDF to images for immediate preview
      if (selectedFile.type === 'application/pdf' || selectedFile.type.startsWith('image/')) {
        try {
          const pageImages = await convertPDFToImages(selectedFile);
          setPageImages(pageImages);
        } catch (error) {
          console.error('❌ Failed to convert file to images:', error);
          setPageImages([]);
          ToastService.error(`Failed to preview file: ${error instanceof Error ? error.message : 'Unknown error'}`, "Preview Error");
        }
      } else {
        setPageImages([]);
      }
    }
  };

  // Progress bar functions
  const startProgressBar = () => {
    setShowProgressBar(true);
    setProgressPercentage(0);
    
    const interval = setInterval(() => {
      setProgressPercentage(prev => {
        // Slower, more granular progress
        const increment = Math.random() * 1.5 + 0.5; // 0.5 to 2.0
        const newProgress = prev + increment;
        
        // Stop at 95% until actual completion
        if (newProgress >= 95) {
          clearInterval(interval);
          setProgressInterval(null);
          return 95;
        }
        
        return newProgress;
      });
    }, 500); // Update every 500ms
    
    setProgressInterval(interval);
  };

  const stopProgressBar = () => {
    if (progressInterval) {
      clearInterval(progressInterval);
      setProgressInterval(null);
    }
    // Immediately set to 100% when actually done
    setProgressPercentage(100);
    // Hide progress bar after a short delay
    setTimeout(() => {
      setShowProgressBar(false);
      setProgressPercentage(0);
    }, 1500); // Slightly longer delay to show 100%
  };

  // Cleanup effect
  useEffect(() => {
    return () => {
      if (progressInterval) {
        clearInterval(progressInterval);
      }
    };
  }, [progressInterval]);

  const handleEvaluate = async () => {
    // Check authentication first
    if (!isAuthenticated) {
      setShowLoginModal(true);
      return;
    }

    // Check if user has provided either text content or file
    const hasQuestion = question.trim().length > 0;
    const hasAnswerText = answerText.trim().length > 0;
    const hasFile = file !== null;

    if (!hasQuestion && activeTab === "typeAnswer") {
          ToastService.error(t('error.questionRequired'), t('common.error'));
      return;
    }

    // Language validation for Hindi evaluation
    if (language === 'Hindi') {
      // Validate question language
      if (hasQuestion) {
        const questionValidation = validateContentLanguage(question, 'Hindi');
        if (!questionValidation.isValid) {
          ToastService.error(t('error.hindiContentRequired'), t('common.error'));
          return;
        }
      }

      // Validate answer language
      if (hasAnswerText) {
        const answerValidation = validateContentLanguage(answerText, 'Hindi');
        if (!answerValidation.isValid) {
          ToastService.error(t('error.hindiContentRequired'), t('common.error'));
          return;
        }
      }

    }

    setLoading(true);
    
    // Start progress bar
    startProgressBar();

    try {
      let response;

      if (activeTab === "typeAnswer") {
        // Text-based evaluation
        response = await apiService.evaluateTextAnswer({
          language,
          questionMarks: questionMarks || undefined,
          difficulty,
          question: question || undefined,
          subject,
          answerText,
        });
      } else if (activeTab === "uploadFile" && hasFile) {
        // File-based evaluation
        response = await apiService.evaluateFileAnswer(file!, {
          language,
          questionMarks: questionMarks || undefined,
          difficulty,
          question: question || undefined, // Make question optional
          subject, // Use paperType as subject
        });
      } else {
        ToastService.error(t('error.answerRequired'), t('common.error'));
        return;
      }


      // Handle progress tracking
      if (response.jobId) {
        setEvaluationProgress({
          jobId: response.jobId!,
          status: "processing",
          progress: 0,
          step: "Processing...",
        });

        // Poll for progress updates
        const pollInterval = setInterval(async () => {
          try {
            const progressResponse = await apiService.getEvaluationProgress(
              response.jobId!
            );
            setEvaluationProgress(progressResponse);

            if (
              progressResponse.status === "completed" ||
              progressResponse.status === "failed"
            ) {
              clearInterval(pollInterval);
              if (progressResponse.status === "completed") {
                if (progressResponse.result) {
                  setEvaluationData(progressResponse.result);
                  
                  // Generate page images for PDF files after evaluation completion
                  if (file && file.type === 'application/pdf' && progressResponse.result.fileProcessing?.imagePreviews) {
                    try {
                      const pageImagesFromResult = progressResponse.result.fileProcessing.imagePreviews.map((imageUrl: string, index: number) => ({
                        pageNumber: index + 1,
                        imageUrl: imageUrl,
                        language: language,
                        questionsFound: 0
                      }));
                      setPageImages(pageImagesFromResult);
                    } catch (error) {
                      console.error('❌ Failed to generate page images from evaluation result:', error);
                    }
                  }
                }
              }
              setLoading(false);
            }
          } catch (error) {
            console.error("Error polling progress:", error);
            clearInterval(pollInterval);
            setLoading(false);
          }
        }, 2000);
      } else {
        // Direct response (legacy)

        const evaluationData: AnswerEvaluation = {
          question: response.evaluation?.question || question || "No question provided",
          subject: response.evaluation?.subject || subject,
          topic: response.evaluation?.topic || "General",
          language: response.evaluation?.language || language,
          difficulty: response.evaluation?.difficulty || difficulty,
          answerText:
            response.evaluation?.answerText || answerText || "File uploaded",
          answerType: activeTab === "typeAnswer" ? "Text" : "File",
          overallScore: response.evaluationResult?.scorecard?.total || response.evaluationResult?.overallScore || 7.5,
          overallScoreMax: response.evaluationResult?.scorecard?.total || response.evaluationResult?.overallScoreMax || 10,
          feedback: response.evaluationResult?.feedback || {
            strengths: ["Good attempt", "Clear structure"],
            improvements: ["Add more examples", "Strengthen analysis"],
          },
          detailedAnalysis: response.evaluationResult?.detailedAnalysis || {
            content: { label: "Content Relevance", score: 75, max: 100 },
            structure: { label: "Structure & Flow", score: 70, max: 100 },
            examples: { label: "Use of Examples", score: 65, max: 100 },
            analysis: { label: "Depth of Analysis", score: 70, max: 100 },
            grammar: { label: "Language & Expression", score: 80, max: 100 },
          },
          aiSuggestions: response.evaluationResult?.aiSuggestions || [
            "Add more specific examples",
            "Strengthen your conclusion",
            "Include recent data and statistics",
          ],
          modelAnswer:
            response.evaluationResult?.modelAnswer ||
            "This is the model answer",
          fileProcessing: response.evaluation?.fileProcessing,
          status: "Completed",
        };

        setEvaluationData(evaluationData);
        
        // Generate page images for PDF files after evaluation completion (direct response)
        if (file && file.type === 'application/pdf' && evaluationData.fileProcessing?.imagePreviews) {
          try {
            const pageImagesFromResult = evaluationData.fileProcessing.imagePreviews.map((imageUrl: string, index: number) => ({
              pageNumber: index + 1,
              imageUrl: imageUrl,
              language: language,
              questionsFound: 0
            }));
            setPageImages(pageImagesFromResult);
          } catch (error) {
            console.error('❌ Failed to generate page images from direct evaluation result:', error);
          }
        }
        
        setLoading(false);
      }

      // Stop progress bar on success
      stopProgressBar();

      // Refresh evaluations list after successful evaluation
      const evaluationsResponse = await apiService.getUserAnswerEvaluations();
      setPreviousUploads(
        Array.isArray(evaluationsResponse) ? evaluationsResponse : []
      );
    } catch (error) {
      console.error("❌ Evaluation error:", error);
      console.error(
        "🔍 Error details:",
        error instanceof Error ? error.message : error
      );

      setLoading(false);
      
      // Stop progress bar on error
      stopProgressBar();

      ToastService.handleApiError(error, "Failed to evaluate answer. Please try again.");

      return;
    }
  };

  const handlePreview = (evaluationId: string) => {
    navigate(`/answer-evaluations/${evaluationId}`);
  };

  const handleDeleteAnswer = async (evaluationId: string) => {
    try {
      await apiService.deleteAnswerEvaluation(evaluationId);
      setPreviousUploads((prev) =>
        prev.filter((evaluation) => evaluation.evaluationId !== evaluationId)
      );
    } catch (error) {
      console.error("Failed to delete evaluation:", error);
      ToastService.handleApiError(error, "Failed to delete evaluation. Please try again.");
    }
  };

  const handleBackToForm = () => {
    setEvaluationData(null);
    setEvaluationProgress(null);
    // Refresh evaluations list when returning from AI evaluation page
    apiService
      .getUserAnswerEvaluations()
      .then((response) => {
        setPreviousUploads(Array.isArray(response) ? response : []);
      })
      .catch((error) => {
        console.error("Failed to fetch user evaluations:", error);
        ToastService.handleApiError(error, "Failed to refresh evaluations list");
      });
  };

  // Image preview handlers
  const handleShowImagePreview = () => {
    if (pageImages.length > 0) {
      setShowImagePreview(true);
      setCurrentPreviewPage(1);
    }
  };

  const handleCloseImagePreview = () => {
    setShowImagePreview(false);
  };

  const handlePageChange = (pageNumber: number) => {
    setCurrentPreviewPage(pageNumber);
  };
  
  // PDF Viewer handlers
  const handleClosePdfViewer = () => {
    setShowPdfViewer(false);
    setCurrentPdfUrl("");
    setCurrentPdfFilename("");
  };


  if (evaluationData) {
    return (
      <div className="min-h-screen bg-[#0B0A1F] text-white">
        <div className="max-w-7xl mx-auto p-6 space-y-6">
          <button
            onClick={handleBackToForm}
            className="flex items-center text-gray-400 hover:text-white transition-colors"
          >
            <ArrowLeft size={20} className="mr-2" /> {t('answer.backToForm')}
          </button>
          <AIEvaluationFeedback
            evaluationData={{
              question: evaluationData.question || evaluationData.fileAnalysis?.questionsIdentified?.[0]?.questionText || "",
              subject: evaluationData.subject,
              topic: evaluationData.topic || "General",
              submittedAnswer: evaluationData.answerText || evaluationData.fileAnalysis?.questionsIdentified?.[0]?.answerText || "",
              fileProcessing: evaluationData.fileProcessing,
              // Map scorecard total to overallScore
              overallScore: evaluationData.scorecard?.total || evaluationData.overallScore || 0,
              overallScoreMax: evaluationData.scorecard ? 
                (evaluationData.scorecard.introduction?.maxScore || 0) + 
                (evaluationData.scorecard.body?.maxScore || 0) + 
                (evaluationData.scorecard.conclusion?.maxScore || 0) + 
                (evaluationData.scorecard.presentation?.maxScore || 0) : 
                evaluationData.overallScoreMax || 10,
              feedback: evaluationData.feedback,
              aiSuggestions: evaluationData.aiSuggestions || evaluationData.improvementPlan?.immediateActions?.map(action => 
                typeof action === 'string' ? action : action.action
              ) || [],
              modelAnswer: evaluationData.modelAnswer || evaluationData.aiImprovedAnswer ? 
                `${evaluationData.aiImprovedAnswer?.introduction || ''}\n\n${evaluationData.aiImprovedAnswer?.body || ''}\n\n${evaluationData.aiImprovedAnswer?.conclusion || ''}`.trim() : 
                undefined,
              // Direct mapping from backend response
              paperSelection: evaluationData.paperSelection,
              fileAnalysis: evaluationData.fileAnalysis,
              scorecard: evaluationData.scorecard,
              improvementPlan: evaluationData.improvementPlan as {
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
              } | undefined,
              aiImprovedAnswer: evaluationData.aiImprovedAnswer,
              evaluationMode: evaluationData.evaluationMode,
              language: evaluationData.language,
              enhancedFeatures: evaluationData.enhancedFeatures,
              // Complete AI Response - Pass the entire completeAIResponse structure
              completeAIResponse: evaluationData.completeAIResponse,
              // Legacy fields
              rawAIResponseText: evaluationData.rawAIResponseText,
              responseLength: evaluationData.responseLength,
            }}
          />
          
          {/* Page Preview Section - Show only after evaluation completion */}
          {pageImages.length > 0 && (
            <div className="bg-[#111132] rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-2xl font-bold text-white mb-2">PDF Page Preview</h2>
                  <p className="text-gray-400">
                    View the processed pages from your uploaded PDF ({pageImages.length} pages)
                  </p>
                </div>
                <button
                  onClick={handleShowImagePreview}
                  className="px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-xl font-semibold shadow-lg transition-colors flex items-center gap-2"
                >
                  <Eye className="w-5 h-5" />
                  View Pages
                </button>
              </div>
              
              {/* Quick preview thumbnails */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {pageImages.slice(0, 4).map((page, index) => (
                  <div key={index} className="relative group">
                    <img
                      src={page.imageUrl}
                      alt={`Page ${page.pageNumber}`}
                      className="w-full h-32 object-cover rounded-lg border border-gray-600"
                    />
                    <div className="absolute inset-0 bg-black bg-opacity-50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center">
                      <span className="text-white text-sm font-medium">Page {page.pageNumber}</span>
                    </div>
                  </div>
                ))}
                {pageImages.length > 4 && (
                  <div className="flex items-center justify-center h-32 bg-gray-700 rounded-lg border border-gray-600">
                    <span className="text-gray-400 text-sm">+{pageImages.length - 4} more</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0A1F] text-white">
      <div className="max-w-7xl mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold">{t('answer.title')}</h1>
            <p className="text-gray-400">
              {t('answer.description')}
            </p>
          </div>
          <div className="bg-gradient-to-r from-pink-500 to-purple-500 p-3 rounded-full">
            <Brain size={28} />
          </div>
        </div>

        {/* Tabbed component */}
        <div className="bg-[#111132] rounded-xl p-6">
          {/* Tabs */}
          <div className="flex bg-[#0B0A1F] rounded-lg p-1 mb-6">
            <button
              onClick={() => setActiveTab("typeAnswer")}
              className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
                activeTab === "typeAnswer"
                  ? "bg-purple-500 text-white"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              <FileText size={18} /> {t('answer.typeAnswer')}
            </button>
            <button
              onClick={() => setActiveTab("uploadFile")}
              className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
                activeTab === "uploadFile"
                  ? "bg-purple-500 text-white"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              <UploadCloud size={18} /> {t('answer.uploadFile')}
            </button>
          </div>

          {/* Form Fields */}
          <div className="mt-4 space-y-6">
            {/* Paper Type & Language Section */}
            <div className="bg-[#0B0A1F] rounded-lg p-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Subject Dropdown */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    {t('answer.selectSubject')} *
                  </label>
                  <SubjectSelector
                    onSubjectSelect={(subject) => {
                      setSelectedSubject(subject);
                      setSubject(subject.code);
                    }}
                    selectedSubject={selectedSubject}
                    placeholder={t('answer.chooseSubject')}
                    showError={!selectedSubject}
                    required={true}
                  />
                </div>
                {/* Language Selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    {t('answer.evaluationLanguage')} *
                  </label>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setLanguage("English")}
                      className={`px-4 py-2 rounded-lg text-lg font-medium transition-colors ${
                        language === "English"
                          ? "bg-purple-600 text-white"
                          : "bg-gray-700 text-gray-300 hover:bg-gray-600"
                      }`}
                    >
                      {t('answer.english')}
                    </button>
                    <button
                      onClick={() => setLanguage("Hindi")}
                      className={`px-4 py-2 rounded-lg text-lg font-medium transition-colors ${
                        language === "Hindi"
                          ? "bg-purple-600 text-white"
                          : "bg-gray-700 text-gray-300 hover:bg-gray-600"
                      }`}
                    >
                      {t('answer.hindi')}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Question Marks Section */}
            <div className="bg-[#0B0A1F] rounded-lg p-4">
              <div className="flex items-center gap-2 mb-4">
                <Star size={20} className="text-yellow-400" />
                <h3 className="text-lg font-semibold">
                  {t('answer.questionMarks')}
                </h3>
              </div>

              <div className="flex gap-2 flex-wrap">
                <button
                  onClick={() => setQuestionMarks(null)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    questionMarks === null
                      ? "bg-gray-600 text-white border-2 border-gray-500"
                      : "bg-gray-700 text-gray-300 border border-gray-600 hover:bg-gray-600"
                  }`}
                >
                  Not specified
                </button>
                {marksOptions.map((marks) => (
                  <button
                    key={marks}
                    onClick={() => setQuestionMarks(marks)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      questionMarks === marks
                        ? "bg-gray-600 text-white border-2 border-gray-500"
                        : "bg-gray-700 text-gray-300 border border-gray-600 hover:bg-gray-600"
                    }`}
                  >
                    {marks} {t('answer.marks')}
                  </button>
                ))}
              </div>
            </div>

            {/* Difficulty Section */}
            <div className="bg-[#0B0A1F] rounded-lg p-4">
              <div className="flex items-center gap-2 mb-4">
                <Target size={20} className="text-green-400" />
                <h3 className="text-lg font-semibold">
                  {t('answer.evaluatorQuestion')}
                </h3>
              </div>

              <div className="flex gap-4">
                <button
                  onClick={() => setDifficulty("hard")}
                  className={`flex items-center gap-2 px-6 py-3 rounded-lg text-sm font-medium transition-colors ${
                    difficulty === "hard"
                      ? "bg-red-500 text-white"
                      : "bg-gray-700 text-gray-300 hover:bg-gray-600"
                  }`}
                >
                  <Target size={18} />
                  {t('answer.hard')}
                </button>
                <button
                  onClick={() => setDifficulty("easy")}
                  className={`flex items-center gap-2 px-6 py-3 rounded-lg text-sm font-medium transition-colors ${
                    difficulty === "easy"
                      ? "bg-green-500 text-white"
                      : "bg-gray-700 text-gray-300 hover:bg-gray-600"
                  }`}
                >
                  <Star size={18} />
                  {t('answer.easy')}
                </button>
              </div>
            </div>

            {/* Question Section (Optional) */}
            <div className="bg-[#0B0A1F] rounded-lg p-4">
              <div className="flex items-center gap-2 mb-4">
                <FileText size={20} className="text-purple-400" />
                <h3 className="text-lg font-semibold">{t('answer.questionOptional')}</h3>
              </div>

              <textarea
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder={t('answer.questionPlaceholder')}
                className="w-full h-24 bg-[#111132] border border-gray-700 rounded-lg px-4 py-3 text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-purple-500 resize-none"
              />
            </div>

            {/* Conditional Content based on active tab */}
            {activeTab === "typeAnswer" ? (
              <div className="space-y-4">

                {/* Answer Textarea */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    {t('answer.writeAnswer')}
                  </label>
                  <textarea
                    value={answerText}
                    onChange={(e) => setAnswerText(e.target.value)}
                    placeholder={t('answer.enterAnswer')}
                    className="w-full min-h-[200px] bg-[#111132] border border-gray-700 rounded-lg px-4 py-3 text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-purple-500 resize-none"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Upload File Section */}
                <label className="relative block border-2 border-dashed border-gray-700 rounded-xl p-6 text-center text-gray-500 cursor-pointer bg-[#111132] hover:border-purple-500 transition-colors">
                  <UploadCloud className="mx-auto mb-3 w-10 h-10 text-gray-400" />
                  <p className="text-gray-300 font-medium">
                    {t('mcq.dragDrop')}
                  </p>
                  <p className="text-gray-400 text-sm">
                    {t('mcq.supportedFormats')}
                  </p>
                  <span className="mt-2 inline-block px-4 py-2 bg-[#1b1b46] rounded-lg text-sm text-white">
                    {t('mcq.selectFile')}
                  </span>
                    <input
                      id="fileInput"
                      type="file"
                      className="hidden"
                      onChange={handleFileChange}
                      accept=".docx,.pdf,.jpg,.png"
                      multiple
                    />
                  {file && (
                    <div className="flex items-center justify-between p-2 mt-4 bg-gray-700 rounded-lg text-white">
                      <span className="text-sm truncate">{file.name}</span>
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          setFile(null);
                        }}
                        className="text-gray-400 hover:text-white"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  )}
                  
                </label>
              </div>
            )}

            {/* Progress Bar */}
            {showProgressBar && (
              <div className="mb-6">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-medium text-gray-300">
                    {t('answer.evaluating')}
                  </span>
                  <span className="text-sm font-medium text-gray-300">
                    {Math.round(progressPercentage)}%
                  </span>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-3">
                  <div
                    className="bg-gradient-to-r from-purple-600 to-pink-600 h-3 rounded-full transition-all duration-300 ease-out"
                    style={{ width: `${progressPercentage}%` }}
                  ></div>
                </div>
                <div className="text-xs text-gray-400 mt-1 text-center">
                  {progressPercentage < 15 && "Starting evaluation..."}
                  {progressPercentage >= 15 && progressPercentage < 30 && "Processing content..."}
                  {progressPercentage >= 30 && progressPercentage < 50 && "Analyzing answer..."}
                  {progressPercentage >= 50 && progressPercentage < 70 && "Generating feedback..."}
                  {progressPercentage >= 70 && progressPercentage < 85 && "Finalizing evaluation..."}
                  {progressPercentage >= 85 && progressPercentage < 95 && "Almost done..."}
                  {progressPercentage >= 95 && progressPercentage < 100 && "Completing..."}
                  {progressPercentage === 100 && "Complete!"}
                </div>
              </div>
            )}

            {/* Submit Button */}
            <div className="flex justify-center mt-6">
              <button
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-pink-500 to-purple-500 text-white font-semibold hover:opacity-90 transition-opacity"
                onClick={handleEvaluate}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-5 h-5 mr-2 animate-spin" />
                    {t('answer.evaluating')}
                  </>
                ) : (
                  t('answer.evaluateAnswer')
                )}
              </button>
            </div>

            {/* Immediate File Preview - Show right after file upload */}
            {file && pageImages.length > 0 && (
              <div className="bg-[#111132] rounded-xl p-6">
                {!isPreviewVisible ? (
                  // Show button to view preview when hidden
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-bold text-white mb-2">
                        {file.type === 'application/pdf' ? t('answer.pdf') : t('answer.image')} {t('answer.uploaded')}
                      </h3>
                      <p className="text-gray-400">
                        {file.name} {pageImages.length > 1 ? ` (${pageImages.length} pages)` : ''}
                      </p>
                    </div>
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        setIsPreviewVisible(true);
                      }}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition-colors flex items-center gap-2"
                      title={t('answer.showPreview')}
                    >
                      <Eye className="w-4 h-4" />
                      View Preview
                    </button>
                  </div>
                ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-bold text-white mb-2">
                        {file.type === 'application/pdf' ? 'PDF Preview' : 'Image Preview'}
                      </h3>
                      <p className="text-gray-400">
                        Preview of your uploaded {file.type === 'application/pdf' ? 'PDF' : 'image'} 
                        {pageImages.length > 1 ? ` (${pageImages.length} pages)` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                          onClick={(e) => {
                            e.preventDefault();
                            setIsPreviewVisible(false);
                          }}
                        className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-semibold transition-colors"
                          title="Hide Preview"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  
                  {/* Single page preview with navigation */}
                  <div className="bg-[#0B0A1F] rounded-lg p-4 border border-gray-600">
                    {pageImages.length > 1 && (
                      <div className="flex items-center justify-between mb-4">
                        <span className="text-sm text-gray-400">
                          Page {currentPreviewPage} of {pageImages.length}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setCurrentPreviewPage(Math.max(1, currentPreviewPage - 1))}
                            disabled={currentPreviewPage === 1}
                            className="px-3 py-1 bg-gray-700 hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
                          >
                            Previous
                          </button>
                          <button
                            onClick={() => setCurrentPreviewPage(Math.min(pageImages.length, currentPreviewPage + 1))}
                            disabled={currentPreviewPage === pageImages.length}
                            className="px-3 py-1 bg-gray-700 hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
                          >
                            Next
                          </button>
                        </div>
                      </div>
                    )}
                    
                    {/* Current page image */}
                    <div className="flex justify-center">
                      <img
                        src={pageImages[currentPreviewPage - 1]?.imageUrl}
                        alt={`Page ${currentPreviewPage}`}
                        className="max-w-full h-auto max-h-96 object-contain rounded-lg border border-gray-600 cursor-pointer hover:opacity-80 transition-opacity"
                        onClick={() => setIsFullscreenView(true)}
                        title="Click to view fullscreen"
                      />
                    </div>
                  </div>
                  
                  {/* Quick page thumbnails - Only show for multi-page files */}
                  {/* {pageImages.length > 1 && (
                    <div className="grid grid-cols-4 md:grid-cols-6 gap-2">
                      {pageImages.map((page, index) => (
                        <button
                          key={index}
                          onClick={() => setCurrentPreviewPage(page.pageNumber)}
                          className={`relative group ${
                            currentPreviewPage === page.pageNumber ? 'ring-2 ring-blue-400' : ''
                          }`}
                        >
                          <img
                            src={page.imageUrl}
                            alt={`Page ${page.pageNumber}`}
                            className="w-full h-20 object-cover rounded-lg border border-gray-600 hover:border-blue-400 transition-colors"
                          />
                          <div className="absolute inset-0 bg-black bg-opacity-50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center">
                            <span className="text-white text-xs font-medium">Page {page.pageNumber}</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )} */}
                    </div>
                  )}
              </div>
            )}

            {/* Progress Tracking */}
            {evaluationProgress && (
              <div className="bg-[#0B0A1F] rounded-lg p-4">
                <div className="flex items-center gap-2 mb-4">
                  <RefreshCw size={20} className="text-blue-400 animate-spin" />
                  <h3 className="text-lg font-semibold">Evaluation Progress</h3>
                </div>

                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-300">
                      {evaluationProgress.step}
                    </span>
                    <span className="text-blue-400">
                      {evaluationProgress.progress}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-700 rounded-full h-2">
                    <div
                      className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${evaluationProgress.progress}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            )}

            
          </div>
        </div>

        {/* Previous Uploads Section */}
        <div className="bg-[#111132] rounded-xl p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-white">
              {t('answer.previousEvaluations')}
            </h2>
            <button className="text-blue-400 hover:underline text-sm">
              View All
            </button>
          </div>
          <div className="space-y-4">
            {Array.isArray(previousUploads) &&
              previousUploads.map((evaluation) => (
                <AnswerCard
                  key={evaluation.evaluationId}
                  title={`${evaluation.subject} - ${evaluation.topic}`}
                  score={evaluation.overallScore}
                  scoreMax={evaluation.overallScoreMax}
                  description={evaluation?.question}
                  showViewFile={!!evaluation.answerFile}
                  onViewFile={async () => {
                    if (evaluation.answerFile) {
                      try {
                        const fileName = evaluation.fileProcessing?.originalFileName || 'document.pdf';
                        
                        // Generate presigned URL for secure access
                        const presignedUrl = await apiService.generatePresignedUrl(evaluation.answerFile);
                        
                        setCurrentPdfUrl(presignedUrl);
                        setCurrentPdfFilename(fileName);
                        setShowPdfViewer(true);
                      } catch (error) {
                        console.error('❌ Error generating presigned URL:', error);
                        ToastService.handleApiError(error, "Failed to load file. Please try again.");
                      }
                    }
                  }}
                  onPreview={() =>
                    evaluation.evaluationId &&
                    handlePreview(evaluation.evaluationId)
                  }
                  onDelete={() =>
                    evaluation.evaluationId &&
                    handleDeleteAnswer(evaluation.evaluationId)
                  }
                />
              ))}
          </div>
        </div>
      </div>

      {/* Auth Modal */}
      <AuthModal
        isOpen={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        onSuccess={() => {
          setShowLoginModal(false);
          // Retry the action that required authentication
          if (answerText.trim() || file) {
            handleEvaluate();
          }
        }}
        title="Login Required"
        message="Please login to evaluate answers and save your progress."
      />

      {/* Image Preview */}
      <ImagePreview
        pageImages={pageImages}
        isOpen={showImagePreview}
        onClose={handleCloseImagePreview}
        currentPage={currentPreviewPage}
        onPageChange={handlePageChange}
      />
      
      {/* PDF Viewer */}
      <PDFViewer
        pdfUrl={currentPdfUrl}
        filename={currentPdfFilename}
        isOpen={showPdfViewer}
        onClose={handleClosePdfViewer}
      />

      {/* Fullscreen Image Viewer Modal */}
      {isFullscreenView && pageImages.length > 0 && (
        <div 
          className="fixed inset-0 z-50 bg-black bg-opacity-95 flex items-center justify-center"
          onClick={() => setIsFullscreenView(false)}
        >
          <div className="relative w-full h-full flex flex-col p-4" onClick={(e) => e.stopPropagation()}>
            {/* Header with close button and page info */}
            <div className="flex items-center justify-between mb-4">
              <div className="text-white">
                <h3 className="text-lg font-semibold">
                  {file?.name || 'Image Preview'}
                </h3>
                {pageImages.length > 1 && (
                  <p className="text-sm text-gray-400">
                    Page {currentPreviewPage} of {pageImages.length}
                  </p>
                )}
              </div>
              <button
                onClick={() => setIsFullscreenView(false)}
                className="p-2 bg-gray-800 hover:bg-gray-700 text-white rounded-lg transition-colors"
                title="Close fullscreen"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Image container */}
            <div className="flex-1 flex items-center justify-center overflow-hidden">
              <img
                src={pageImages[currentPreviewPage - 1]?.imageUrl}
                alt={`Page ${currentPreviewPage}`}
                className="max-w-full max-h-full object-contain"
              />
            </div>

            {/* Navigation controls */}
            {pageImages.length > 1 && (
              <div className="flex items-center justify-center gap-4 mt-4">
                <button
                  onClick={() => setCurrentPreviewPage(Math.max(1, currentPreviewPage - 1))}
                  disabled={currentPreviewPage === 1}
                  className="px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-semibold transition-colors"
                >
                  Previous
                </button>
                <span className="text-white font-semibold">
                  {currentPreviewPage} / {pageImages.length}
                </span>
                <button
                  onClick={() => setCurrentPreviewPage(Math.min(pageImages.length, currentPreviewPage + 1))}
                  disabled={currentPreviewPage === pageImages.length}
                  className="px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-semibold transition-colors"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AnswerWriting;
