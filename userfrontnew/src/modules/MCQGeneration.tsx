import {
    Brain,
    CheckCircle,
    Download,
    Eye,
    FileText,
    Loader2,
    Minus,
    Play,
    Plus,
    RefreshCw,
    UploadCloud,
    X,
} from "lucide-react";
import React, { useCallback, useEffect, useState } from "react";
import AuthModal from "../components/AuthModal";
  // import SubjectSelector from "../components/SubjectSelector";
  import ImagePreview from "../components/ImagePreview";
import PDFViewer from "../components/PDFViewer";
import TestResultsDetail from "../components/TestResultsDetail";
import { useAuth } from "../contexts/AuthContext";
import { useLanguage } from "../contexts/LanguageContext";
import type { MCQ as APIMcq, MCQFile, TestResult } from "../services/api";
import { apiService } from "../services/api";
import { DEFAULT_MESSAGES, ToastService } from "../services/toastService";
  // import type { Subject } from "../services/subjectService";
  
  const MCQGenerator = () => {
    const { user, isAuthenticated } = useAuth();
    const { language, setLanguage, t } = useLanguage();
  
  
    // Form state
    const [activeInputTab, setActiveInputTab] = useState<"text" | "file">("text"); // New state for input tab
    // const [subject, setSubject] = useState("GS1");
    // const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
    // const [topic, setTopic] = useState("");
    const [difficulty, setDifficulty] = useState("Medium");
    const [numQuestions, setNumQuestions] = useState(1);
    const [includeCurrentAffairs, setIncludeCurrentAffairs] = useState(true);
    const [singleCorrectOnly, setSingleCorrectOnly] = useState(true);
    const [avoidDuplicate, setAvoidDuplicate] = useState(true);
  
    // Validation state
    const [errors, setErrors] = useState<{
      textContent?: string;
      selectedFile?: string;
      // selectedSubject?: string;
      numQuestions?: string;
      testDuration?: string;
    }>({});
    const [hasSubmitted, setHasSubmitted] = useState(false);
  
    // Input content
    const [textContent, setTextContent] = useState("");
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [selectedImages, setSelectedImages] = useState<File[]>([]); // For multiple image uploads
    const [wordCount, setWordCount] = useState(0);
  
    // File upload states
    const [isGenerating, setIsGenerating] = useState(false);
    const [generatedQuestions, setGeneratedQuestions] = useState<APIMcq[]>([]);
    
    // Progress bar states
    const [showProgressBar, setShowProgressBar] = useState(false);
    const [progressPercentage, setProgressPercentage] = useState(0);
    const [progressInterval, setProgressInterval] = useState<NodeJS.Timeout | null>(null);
  
    // Auth modal
    const [showLoginModal, setShowLoginModal] = useState(false);
  
    // Test management states
    const [showTestCreation, setShowTestCreation] = useState(false);
    const [testTitle, setTestTitle] = useState("");
    const [testDuration, setTestDuration] = useState(60); // in minutes
    const [selectedQuestions, setSelectedQuestions] = useState<number[]>([]);
    // const [attemptedTests, setAttemptedTests] = useState<any[]>([]);
    // const [attemptedCreatedTests, setAttemptedCreatedTests] = useState<any[]>([]);
    // const [unattemptedCreatedTests, setUnattemptedCreatedTests] = useState<any[]>(
    //   []
    // );
    // const [allUserCreatedTests, setAllUserCreatedTests] = useState<any[]>([]); // To store all fetched tests
    const [mergedTests, setMergedTests] = useState<any[]>([]); // To store all fetched tests
    const [displayedTests, setDisplayedTests] = useState<any[]>([]); // To store all fetched tests
    const [testsDisplayLimit, setTestsDisplayLimit] = useState(5); // Initial display limit
    const [currentS3Url, setCurrentS3Url] = useState<string | null>(null); // Store S3 URL for current file upload
  
    // New state for showing test results detail
    const [selectedTestResult, setSelectedTestResult] =
      useState<TestResult | null>(null);
    const [viewMode, setViewMode] = useState<"generator" | "results">(
      "generator"
    );
    const [isFileGenerating, setIsFileGenerating] = useState(false);
    const [fileGeneratedQuestions, setFileGeneratedQuestions] = useState<
      MCQFile[]
    >([]);
    const [fileGeneratedSelectedQuestions, setFileGeneratedSelectedQuestions] =
      useState<number[]>([]);
  
    // Image preview states
    const [showImagePreview, setShowImagePreview] = useState(false);
    const [pageImages, setPageImages] = useState<
      Array<{
        pageNumber: number;
        imageUrl: string;
        language: string;
        questionsFound: number;
      }>
    >([]);
    const [currentPreviewPage, setCurrentPreviewPage] = useState(1);
    const [isPreviewVisible, setIsPreviewVisible] = useState(true);
    const [isFullscreenView, setIsFullscreenView] = useState(false);
  
    // PDF Viewer state
    const [showPdfViewer, setShowPdfViewer] = useState(false);
    const [currentPdfUrl, setCurrentPdfUrl] = useState("");
    const [currentPdfFilename, setCurrentPdfFilename] = useState("");
  
    // PDF File ID for linking to tests
    const [currentPdfFileId, setCurrentPdfFileId] = useState<string | null>(null);
  
    // Quick example prompts
    const quickExamples = [
      t("mcq.indianConstitution"),
      t("mcq.climateChange"),
      t("mcq.economicSurvey"),
      t("mcq.spaceProgram"),
      t("mcq.fundamentalRights"),
      t("mcq.foreignPolicy"),
    ];
    // File processing progress state removed - using progress bar above button instead
  
    // FileProcessingProgress component removed - using progress bar above button instead
  
    const fetchUserTests = useCallback(async () => {
      if (isAuthenticated) {
        try {
          // Fetch tests and MCQs
          const allAttemptedTests = await apiService.getUserTestResults(); // Attempts
          const allCreatedTests = await apiService.getUserTests(); // Created tests
          const userMCQs = await apiService.getUserMCQs(); // Individual MCQs
  
          // Debug logging
          console.log("📊 Fetched User MCQs:", userMCQs);
          console.log("📊 User MCQs count:", Array.isArray(userMCQs) ? userMCQs.length : "Not an array");
  
          // Ensure we have arrays to work with
          const safeAttemptedTests = Array.isArray(allAttemptedTests)
            ? allAttemptedTests
            : [];
          const safeCreatedTests = Array.isArray(allCreatedTests)
            ? allCreatedTests
            : [];
          const safeUserMCQs = Array.isArray(userMCQs)
            ? userMCQs
            : [];
          
          console.log("✅ Safe User MCQs count:", safeUserMCQs.length);
  
  
  
          // Format created tests (from getUserTests)
          const createdTestsFormatted = safeCreatedTests.map((test) => ({
            id: test._id,
            title: test.aiGeneratedTitle || test.title,
            // subject: test.subject,
            difficulty: test.difficulty,
            questionCount: test.totalQuestions,
            duration: test.duration,
            maxAttempts: (test as any).maxAttempts || 1, // Use type assertion
            createdAt: test.createdAt
              ? new Date(test.createdAt).toISOString().split("T")[0]
              : "",
            status: test.status || "Draft",
            sourceType: test.sourceType || "PDF",
            uploadedFileInfo: test.uploadedFileInfo || null,
          }));
  
          // Format attempted tests (from getUserTestResults) and count attempts per test
          const attemptedTestsMap = new Map();
          const attemptCounts = new Map(); // Track attempt counts per test
  
          safeAttemptedTests.forEach((result) => {
            const testId = result.testId;
  
            // Skip if testId is undefined or null
            if (!testId) {
              console.warn("Skipping attempt with undefined testId:", result);
              return;
            }
  
            // Count attempts per test
            attemptCounts.set(testId, (attemptCounts.get(testId) || 0) + 1);
  
            const existingAttempt = attemptedTestsMap.get(testId);
  
            // Keep only the latest attempt for each test
            if (
              !existingAttempt ||
              new Date(result.completedAt) > new Date(existingAttempt.completedAt)
            ) {
              attemptedTestsMap.set(testId, result);
            }
          });
  
          // Update the attemptedTestsFormatted mapping:
          // We need to get the original test data to include file information
          const attemptedTestsFormatted = await Promise.all(
            Array.from(attemptedTestsMap.values()).map(async (result) => {
              const testId = result.testId || result.id || result.attemptId;
              
              // Try to find the original test data from created tests
              let originalTest = safeCreatedTests.find(test => test._id === testId);
              
              // If not found in created tests, try to fetch it from API
              if (!originalTest && testId) {
                try {
                  originalTest = await apiService.getTest(testId);
                } catch (error) {
                  console.warn(`Could not fetch original test data for ${testId}:`, error);
                }
              }
              
              const formattedTest = {
                id: testId,
                _id: testId, // Add _id for consistency
                title: result.testTitle || `Test Attempt #${result.attemptId}`,
                questionCount: result.totalQuestions || 0,
                duration: result.timeTaken || 0,
                maxAttempts: 1,
                createdAt: result.completedAt
                  ? new Date(result.completedAt).toISOString().split("T")[0]
                  : new Date().toISOString().split("T")[0],
                status: "Complete",
                attempts: attemptCounts.get(result.testId) || 1,
                attemptId: result.attemptId,
                // Include file information from original test
                sourceType: originalTest?.sourceType || "PDF",
                uploadedFileInfo: originalTest?.uploadedFileInfo || null,
              };
              
              
              return formattedTest;
            })
          );
  
          // Create Set of attempted test IDs
          const attemptedTestIds = new Set(
            attemptedTestsFormatted
              .map((attempt) => attempt.id?.toString())
              .filter((id) => id !== undefined)
          );
  
          // Find unattempted created tests (exclude tests that have been attempted)
          const unattemptedCreatedTests = createdTestsFormatted.filter(
            (test) => !attemptedTestIds.has(test.id?.toString() || "")
          );
  
          // Get all question IDs that are already part of created tests
          const questionIdsInTests = new Set<string>();
          safeCreatedTests.forEach((test) => {
            if (test.questions && Array.isArray(test.questions)) {
              test.questions.forEach((q: any) => {
                const questionId = q.question?._id || q.question?.questionId || q.question?._id;
                if (questionId) {
                  questionIdsInTests.add(questionId.toString());
                }
              });
            }
          });
  
          // Format individual MCQs as "test-like" items for display
          // Show ALL user MCQs that are NOT already part of any created test
          // These will have "Create Test" button
          const mcqItemsFormatted = safeUserMCQs
            .filter((mcq) => {
              const mcqId = (mcq._id || mcq.questionId)?.toString();
              // Only show MCQs that are NOT already part of any created test
              return !questionIdsInTests.has(mcqId || "");
            })
            .map((mcq) => ({
              id: mcq._id || mcq.questionId,
              _id: mcq._id || mcq.questionId,
              title: mcq.questionText?.substring(0, 50) + "..." || "MCQ",
              questionCount: 1,
              duration: 5, // Default 5 minutes for single MCQ
              maxAttempts: 1,
              createdAt: mcq.createdAt
                ? new Date(mcq.createdAt).toISOString().split("T")[0]
                : new Date().toISOString().split("T")[0],
              status: "Draft", // MCQs without tests are Draft
              sourceType: mcq.sourceType || "Text",
              uploadedFileInfo: null,
              isMCQ: true, // Flag to identify MCQ items that need test creation
              mcqData: mcq, // Store full MCQ data
            }));
  
          // ✅ Merge attempted + unattempted + MCQs into one array
          const mergedTests = [
            ...attemptedTestsFormatted,
            ...unattemptedCreatedTests,
            ...mcqItemsFormatted,
          ];
  
          // Add maxAttempts and attempt counts to all tests
          const finalMergedTests = mergedTests.map((test) => {
            const maxAttempts = test.maxAttempts || 1;
            const currentAttempts = (test as any).attempts || 0; // Type assertion to bypass TypeScript check
            const canTakeTest = currentAttempts < maxAttempts;
  
            return {
              ...test,
              maxAttempts,
              currentAttempts,
              canTakeTest,
              attemptsRemaining: Math.max(0, maxAttempts - currentAttempts),
            };
          });
  
  
          // Sort by status: Published → Active → Completed → Draft → Archived
          const sortedMergedTests = finalMergedTests.sort((a, b) => {
            const statusOrder = {
              Published: 0,
              Active: 1,
              Completed: 2,
              Draft: 3,
              Archived: 4,
            };
            const aOrder = statusOrder[a.status as keyof typeof statusOrder] ?? 5;
            const bOrder = statusOrder[b.status as keyof typeof statusOrder] ?? 5;
  
            if (aOrder !== bOrder) {
              return aOrder - bOrder;
            }
  
            // If same status, sort by creation date (newest first)
            return (
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
            );
          });
  
          // Save to state
          // setAllUserCreatedTests(createdTestsFormatted);
          // setAttemptedTests(attemptedTestsFormatted);
          // setUnattemptedCreatedTests(unattemptedCreatedTests);
          // setAttemptedCreatedTests(
          //   createdTestsFormatted.filter((test) =>
          //     attemptedTestIds.has(test.id?.toString() || "")
          //   )
          // );
          setMergedTests(sortedMergedTests);
        } catch (error) {
          console.error(
            "Failed to fetch user test results for previous uploads:",
            error
          );
        }
      }
    }, [isAuthenticated]);
  
    // Fetch user's tests when authenticated or when testsDisplayLimit changes
    useEffect(() => {
      fetchUserTests();
    }, [fetchUserTests]);
  
    const handleLoadMoreTests = () => {
      setTestsDisplayLimit((prev) => prev + 5); // Load 5 more tests
    };
    useEffect(() => {
      setDisplayedTests(mergedTests.slice(0, testsDisplayLimit));
    }, [mergedTests, testsDisplayLimit]);
  
    // Validation functions
    const validateForm = () => {
      const newErrors: typeof errors = {};
  
      if (activeInputTab === "text") {
        if (!textContent.trim()) {
          newErrors.textContent = t("mcq.pleaseEnterTextContent");
        }
        // if (!selectedSubject) {
        //   newErrors.selectedSubject = "Please select a subject";
        // }
      } else {
        if (!selectedFile && selectedImages.length === 0) {
          newErrors.selectedFile = t("mcq.pleaseSelectFile");
        }
        // if (!selectedSubject) {
        //   newErrors.selectedSubject = "Please select a subject";
        // }
      }
  
      // Validate number of questions (minimum 1, maximum 10)
      if (numQuestions === 0 || numQuestions < 1) {
        newErrors.numQuestions = t("mcq.numberOfQuestionsMustBe");
      } else if (numQuestions > 10) {
        newErrors.numQuestions = t("mcq.numberOfQuestionsCannotExceed");
      }
  
      // Validate test duration (minimum 5 minutes, maximum 180 minutes)
      if (testDuration === 0 || testDuration < 5) {
        newErrors.testDuration = t("mcq.durationMustBeAtLeast");
      } else if (testDuration > 180) {
        newErrors.testDuration = t("mcq.durationCannotExceed");
      }
  
      setErrors(newErrors);
      return Object.keys(newErrors).length === 0;
    };
  
    const clearErrors = () => {
      setErrors({});
    };
  
    // Progress bar functions
    const startProgressBar = () => {
      setShowProgressBar(true);
      setProgressPercentage(0);
      
      const interval = setInterval(() => {
        setProgressPercentage(prev => {
          if (prev >= 95) {
            // Slow down near the end, don't reach 100% until actually done
            return prev;
          }
          // Much slower progress - increment by 0.5-1.5% randomly
          const increment = Math.random() * 1 + 0.5;
          return Math.min(prev + increment, 95);
        });
      }, 500); // Update every 500ms for slower progress
      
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
  
    const handleGenerate = async () => {
      // Check authentication first
      if (!isAuthenticated) {
        setShowLoginModal(true);
        return;
      }
  
      // Set hasSubmitted to true to show validation errors
      setHasSubmitted(true);
  
      // Validate form
      if (!validateForm()) {
        return;
      }
  
      // Check if user has provided text content
      if (!textContent.trim()) {
        ToastService.error(t("error.textContentRequired"), t("common.error"));
        return;
      }
      // if (!hasFile) {
      //   alert("Please upload a file to generate MCQs");
      //   return;
      // }
      // if (!topic.trim()) {
      //   alert("Please enter a topic");
      //   return;
      // }
  
      // Start progress bar
      startProgressBar();
      setIsGenerating(true);
  
      try {
        // Call API to generate MCQs
        const response = await apiService.generateMCQs({
          prompt: textContent,
          topic: textContent || t("mcq.generalTopic"), // Use textContent as topic, fallback to "General Topic"
          difficulty,
          numQuestions,
          includeCurrentAffairs,
          singleCorrectOnly,
          avoidDuplicate,
          language,
        });
  
        if (response && response.questions && response.questions.length > 0) {
          setGeneratedQuestions(response.questions);
        } else {
          console.warn("⚠️ No questions received in response:", response);
        }
  
        // Save MCQs to database
        await apiService.saveMCQs(response.questions);
  
        // Show success message
        const successMessage = `✅ Successfully generated ${response.count} MCQ${
          response.count > 1 ? "s" : ""
        } on "${
          response.questions[0]?.topic || t("mcq.generatedContent")
        }"!\n\nQuestions have been saved to the database and are ready for use.`;
        ToastService.success(successMessage, t("success.mcqGenerated"));
      } catch (error) {
        console.error("❌ Generation error:", error);
        console.error(
          "🔍 Error details:",
          error instanceof Error ? error.message : error
        );
        console.error("📊 Full error object:", error);
        ToastService.handleApiError(
          error,
          "Failed to generate questions. Please try again."
        );
      } finally {
        // Stop progress bar
        stopProgressBar();
        setIsGenerating(false);
      }
    };
  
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
    const convertPDFToImages = async (
      file: File
    ): Promise<
      Array<{
        pageNumber: number;
        imageUrl: string;
        language: string;
        questionsFound: number;
      }>
    > => {
      try {
        if (file.type === "application/pdf") {
          // For PDFs, convert pages to images using PDF.js
  
          // Dynamically import PDF.js
          const pdfjsLib = await import("pdfjs-dist");
  
          // Set up PDF.js worker with fallback options
          try {
            // Try CDN first
            pdfjsLib.GlobalWorkerOptions.workerSrc =
              "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
          } catch (error) {
            console.warn("CDN worker failed, trying local worker:", error);
            try {
              // Fallback to local worker
              pdfjsLib.GlobalWorkerOptions.workerSrc =
                "/node_modules/pdfjs-dist/build/pdf.worker.min.js";
            } catch (localError) {
              console.warn(
                "Local worker also failed, continuing without worker:",
                localError
              );
            }
          }
  
          // Read file as array buffer
          const arrayBuffer = await file.arrayBuffer();
  
          // Load PDF document
          const pdf = await pdfjsLib.getDocument(arrayBuffer).promise;
  
          const pageImages: Array<{
            pageNumber: number;
            imageUrl: string;
            language: string;
            questionsFound: number;
          }> = [];
  
          // Convert each page to image
          for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
            const page = await pdf.getPage(pageNum);
            const viewport = page.getViewport({ scale: 2.0 }); // Higher scale for better quality
  
            // Create canvas
            const canvas = document.createElement("canvas");
            const context = canvas.getContext("2d");
            canvas.height = viewport.height;
            canvas.width = viewport.width;
  
            if (!context) {
              throw new Error("Failed to get canvas context");
            }
  
            // Render page to canvas
            const renderContext = {
              canvasContext: context,
              viewport: viewport,
            };
  
            await page.render(renderContext).promise;
  
            // Convert canvas to data URL
            const imageUrl = canvas.toDataURL("image/png");
  
            pageImages.push({
              pageNumber: pageNum,
              imageUrl: imageUrl,
              language: "English",
              questionsFound: 0,
            });
  
          }
  
          return pageImages;
        } else if (file.type.startsWith("image/")) {
          // For image files, convert to base64 data URI
          const dataUri = await fileToDataUri(file);
  
          return [
            {
              pageNumber: 1,
              imageUrl: dataUri,
              language: "English",
              questionsFound: 0,
            },
          ];
        } else {
          throw new Error("Unsupported file type");
        }
      } catch (error) {
        console.error("❌ File conversion error:", error);
        throw error;
      }
    };
  
    const handleFileSelect = async (file: File) => {
      const maxSize = 30 * 1024 * 1024; // 30MB
      if (file.size > maxSize) {
        ToastService.error(DEFAULT_MESSAGES.FILE_TOO_LARGE);
        return;
      }
  
      const allowedTypes = [
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "image/jpeg",
        "image/png",
        "image/gif",
      ];
      if (!allowedTypes.includes(file.type)) {
        ToastService.error(t("error.invalidFileType"), t("common.error"));
        return;
      }
  
      // For PDFs and Word docs, use single file
      if (file.type === "application/pdf" || file.type.includes("word") || file.type.includes("document")) {
        setSelectedFile(file);
        setSelectedImages([]); // Clear images if PDF/Word is selected
      } else if (file.type.startsWith("image/")) {
        // For images, add to array (allow multiple)
        setSelectedImages(prev => [...prev, file]);
        setSelectedFile(null); // Clear PDF/Word if image is selected
      }
  
      // Clear file error when user selects a file
      if (errors.selectedFile) {
        setErrors((prev) => ({ ...prev, selectedFile: undefined }));
      }
  
      // Convert PDF to images for immediate preview
      if (file.type === "application/pdf" || file.type.startsWith("image/")) {
        try {
          const pageImages = await convertPDFToImages(file);
          setPageImages(prev => file.type === "application/pdf" ? pageImages : [...prev, ...pageImages]);
        } catch (error) {
          console.error("❌ Failed to convert file to images:", error);
          setPageImages([]);
          ToastService.error(
            `Failed to preview file: ${
              error instanceof Error ? error.message : "Unknown error"
            }`,
            "Preview Error"
          );
        }
      } else {
        setPageImages([]);
      }
    };
  
    const handleMultipleFilesSelect = async (files: FileList | null) => {
      if (!files || files.length === 0) return;
  
      const maxSize = 30 * 1024 * 1024; // 30MB
      const imageFiles: File[] = [];
      const otherFiles: File[] = [];
  
      // Separate images from other files
      Array.from(files).forEach(file => {
        if (file.size > maxSize) {
          ToastService.error(`File ${file.name} is too large (max 30MB)`);
          return;
        }
  
        if (file.type.startsWith("image/")) {
          imageFiles.push(file);
        } else if (file.type === "application/pdf" || file.type.includes("word") || file.type.includes("document")) {
          otherFiles.push(file);
        } else {
          ToastService.error(`File ${file.name} has invalid type`);
          return;
        }
      });
  
      // If PDF/Word files are selected, use single file mode
      if (otherFiles.length > 0) {
        if (otherFiles.length > 1) {
          ToastService.error("Only one PDF or Word document can be uploaded at a time");
          return;
        }
        setSelectedFile(otherFiles[0]);
        setSelectedImages([]);
        handleFileSelect(otherFiles[0]);
        return;
      }
  
      // For images, add all to array
      if (imageFiles.length > 0) {
        setSelectedImages(imageFiles);
        setSelectedFile(null);
        
        // Preview all images
        const previewPromises = imageFiles.map(async (file, index) => {
          try {
            const preview = await convertPDFToImages(file);
            return preview.map((img, imgIndex) => ({
              ...img,
              pageNumber: index * 1000 + imgIndex + 1, // Unique page numbers
            }));
          } catch (error) {
            console.error(`Failed to preview ${file.name}:`, error);
            return [];
          }
        });
        
        const allPreviews = await Promise.all(previewPromises);
        setPageImages(allPreviews.flat());
        
        // Clear file error
        if (errors.selectedFile) {
          setErrors((prev) => ({ ...prev, selectedFile: undefined }));
        }
      }
    };
  
    const removeImage = async (index: number) => {
      const remainingImages = selectedImages.filter((_, i) => i !== index);
      setSelectedImages(remainingImages);
      
      // Regenerate previews for remaining images
      if (remainingImages.length > 0) {
        const previewPromises = remainingImages.map(async (file, idx) => {
          try {
            const preview = await convertPDFToImages(file);
            return preview.map((img, imgIndex) => ({
              ...img,
              pageNumber: idx * 1000 + imgIndex + 1,
            }));
          } catch (error) {
            console.error(`Failed to preview ${file.name}:`, error);
            return [];
          }
        });
        
        const allPreviews = await Promise.all(previewPromises);
        setPageImages(allPreviews.flat());
      } else {
        setPageImages([]);
      }
    };
  
    const handleGenerateFromFile = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!isAuthenticated) {
        setShowLoginModal(true);
        return;
      }
  
      // Set hasSubmitted to true to show validation errors
      setHasSubmitted(true);
  
      // Validate form
      if (!validateForm()) {
        return;
      }
  
      if (!selectedFile && selectedImages.length === 0) {
        ToastService.error(t("error.fileRequired"), t("common.error"));
        return;
      }
      // Start progress bar
      startProgressBar();
      setIsFileGenerating(true);
      try {
        // Handle multiple images
        if (selectedImages.length > 0) {
          const allQuestions: MCQFile[] = [];
          let allPageImages: typeof pageImages = [];
          let combinedS3Url = "";
          let lastPdfFileId: string | null = null;
  
          // Process each image sequentially
          for (let i = 0; i < selectedImages.length; i++) {
            const imageFile = selectedImages[i];
            
            try {
              const formData = new FormData();
              formData.append("file", imageFile);
              formData.append("language", language);
              formData.append("duration", testDuration.toString());
  
              const { questions, s3Url, pageImages: imagePreviews, pdfFileId } =
                await apiService.generateMCQsFromFile(formData);
              
              
              if (questions && questions.length > 0) {
                allQuestions.push(...questions);
              } else {
                console.warn(`⚠️ No questions found in image ${i + 1}: ${imageFile.name}`);
                ToastService.error(`No questions found in image "${imageFile.name}"`, "Image Processing");
              }
              
              if (imagePreviews && imagePreviews.length > 0) {
                allPageImages = [...allPageImages, ...imagePreviews];
              }
              combinedS3Url = s3Url || combinedS3Url; // Use last S3 URL
              lastPdfFileId = pdfFileId || lastPdfFileId;
            } catch (imageError) {
              console.error(`❌ Error processing image ${i + 1} (${imageFile.name}):`, imageError);
              ToastService.error(
                `Failed to process image "${imageFile.name}": ${imageError instanceof Error ? imageError.message : "Unknown error"}`,
                "Image Processing Error"
              );
              // Continue processing other images
            }
          }
  
          
          if (allQuestions.length === 0) {
            ToastService.error(
              "No questions were generated from any of the uploaded images. Please ensure the images contain clear MCQ questions.",
              "No Questions Generated"
            );
            stopProgressBar();
            setIsFileGenerating(false);
            return;
          }
          
          setFileGeneratedQuestions(allQuestions);
  
          // Store page images for preview
          if (allPageImages.length > 0) {
            setPageImages(allPageImages);
          }
  
          // Store S3 URL for test creation
          if (combinedS3Url) {
            setCurrentS3Url(combinedS3Url);
          }
  
          // Store PDF file ID
          if (lastPdfFileId) {
            setCurrentPdfFileId(lastPdfFileId);
          }
  
          stopProgressBar();
          setIsFileGenerating(false);
          
          // Show success message
          const successMessage = `✅ Successfully generated ${allQuestions.length} MCQ${
            allQuestions.length > 1 ? "s" : ""
          } from ${selectedImages.length} image${selectedImages.length > 1 ? "s" : ""}!\n\nQuestions have been saved to the database and are ready for use.`;
          ToastService.success(successMessage, t("success.mcqGenerated"));
  
  
          return;
        }
  
        // Handle single file (PDF/Word)
        if (!selectedFile) {
          ToastService.error(t("error.fileRequired"), t("common.error"));
          stopProgressBar();
          setIsFileGenerating(false);
          return;
        }
  
        // Upload file and generate MCQs
        const formData = new FormData();
        formData.append("file", selectedFile);
        formData.append("language", language);
        formData.append("duration", testDuration.toString());
  
        const { questions, s3Url, pageImages, pdfFileId } =
          await apiService.generateMCQsFromFile(formData);
        setFileGeneratedQuestions(questions);
  
        // Store page images for preview
        if (pageImages && pageImages.length > 0) {
          setPageImages(pageImages);
        }
  
        // Store S3 URL for test creation
        if (s3Url) {
          setCurrentS3Url(s3Url);
        } 
  
        // Store PDF file ID for test creation
        if (pdfFileId) {
          setCurrentPdfFileId(pdfFileId);
        } 
  
        // Show success message
        const successMessage = `✅ Successfully generated ${questions.length} MCQ${
          questions.length > 1 ? "s" : ""
        } from file!\n\nQuestions have been saved to the database and are ready for use.`;
        ToastService.success(successMessage, t("success.mcqGenerated"));
  
      } catch (error) {
        ToastService.handleApiError(error, "File MCQ generation failed");
      } finally {
        // Stop progress bar
        stopProgressBar();
        setIsFileGenerating(false);
      }
    };
  
    const handleTextContentChange = (text: string) => {
      const words = text
        .trim()
        .split(/\s+/)
        .filter((word) => word.length > 0);
      const currentWordCount = words.length;
  
      if (currentWordCount <= 100 || text === "") {
        setTextContent(text);
        // setTopic(text);
        setWordCount(currentWordCount);
        // Clear text content error when user starts typing
        if (errors.textContent) {
          setErrors((prev) => ({ ...prev, textContent: undefined }));
        }
      }
    };
  
    const handleNumQuestionsChange = (value: number) => {
      setNumQuestions(value);
      // Clear error when user changes the value (only clear, don't validate during typing)
      if (errors.numQuestions) {
        setErrors((prev) => ({ ...prev, numQuestions: undefined }));
      }
    };
  
    const handleTestDurationChange = (value: number) => {
      setTestDuration(value);
      // Clear error when user changes the value (only clear, don't validate during typing)
      if (errors.testDuration) {
        setErrors((prev) => ({ ...prev, testDuration: undefined }));
      }
    };
  
    const handleReset = () => {
      setTextContent("");
      setSelectedFile(null);
      setSelectedImages([]);
      setPageImages([]);
      setNumQuestions(1);
      setDifficulty(t("mcq.medium"));
      setIncludeCurrentAffairs(true);
      setSingleCorrectOnly(true);
      setAvoidDuplicate(true);
      setLanguage("English");
      setWordCount(0);
      setGeneratedQuestions([]);
      setSelectedQuestions([]);
      setFileGeneratedSelectedQuestions([]);
      setCurrentS3Url(null); // Reset S3 URL
      // Reset test result view
      setSelectedTestResult(null);
      setViewMode("generator");
      setActiveInputTab("text"); // Reset to default tab
      // Clear validation errors
      clearErrors();
      setHasSubmitted(false);
    };
  
    const handleCreateTest = async () => {
      if (!isAuthenticated) {
        setShowLoginModal(true);
        return;
      }
  
      if (selectedQuestions.length === 0) {
        ToastService.error(t("error.selectionRequired"), t("common.error"));
        return;
      }
  
      if (!testTitle.trim()) {
        ToastService.error(t("error.titleRequired"), t("common.error"));
        return;
      }
  
      try {
        const selectedMCQs = selectedQuestions.map(
          (index) => generatedQuestions[index]
        );
  
        const testData = {
          title: testTitle,
          difficulty: difficulty,
          duration: testDuration,
          questions: selectedMCQs.map((mcq, index) => ({
            question: {
              ...mcq,
              _id: mcq._id || mcq.questionId,
              type: "MCQ" as const,
              generatedBy: user!.id,
              options: Array.isArray(mcq.options)
                ? mcq.options.map((opt: any) => ({
                    text: opt.text ?? "",
                    isCorrect:
                      typeof opt.isCorrect === "boolean"
                        ? opt.isCorrect
                        : !!opt.isCorrect,
                  }))
                : [],
            },
            order: index + 1,
            marks: 2,
          })),
          createdBy: user!.id,
        };
  
        await apiService.createTest(
          testData as any,
          currentPdfFileId || undefined
        );
        fetchUserTests(); // Refresh the list of user tests
  
        // Save test title for success message before clearing
        const savedTestTitle = testTitle;
  
        // Clear state and close modal
        setShowTestCreation(false);
        setTestTitle("");
        setTestDuration(60);
        setSelectedQuestions([]);
        setGeneratedQuestions([]); // Clear generated questions to prevent modal from reopening
        
        ToastService.success(
          `Test "${savedTestTitle}" created and saved successfully!`,
          t("success.testCreated")
        );
      } catch (error) {
        console.error("Test creation error:", error);
        ToastService.handleApiError(
          error,
          "Failed to create test. Please try again."
        );
      }
    };
    const handleCreateTestForFileUpload = async () => {
      if (!isAuthenticated) {
        setShowLoginModal(true);
        return;
      }
  
      if (fileGeneratedSelectedQuestions.length === 0) {
        ToastService.error(t("error.selectionRequired"), t("common.error"));
        return;
      }
  
      try {
        const selectedMCQs = fileGeneratedSelectedQuestions.map(
          (index) => fileGeneratedQuestions[index]
        );
  
        const testData = {
          title: testTitle,
          // subject: selectedMCQs.length > 0 ? selectedMCQs[0].subject : "",
          difficulty: selectedMCQs.length > 0 ? selectedMCQs[0].difficulty : "",
          duration: testDuration,
          sourceType: t("mcq.pdf"),
          uploadedFileInfo: currentS3Url
            ? {
                name: selectedFile?.name || t("mcq.uploadedFile"),
                url: currentS3Url,
              }
            : undefined, // Store S3 URL with test
        };
  
  
        const fullTestData = {
          ...testData,
          questions: selectedMCQs.map((mcq, index) => ({
            question: {
              ...mcq,
              _id: mcq._id || mcq.questionId,
              type: "MCQ" as const,
              generatedBy: user!.id,
              options: Array.isArray(mcq.options)
                ? mcq.options.map((option: any) => ({
                    text: option.text ?? "",
                    isCorrect: option.isCorrect ?? false,
                  }))
                : [],
            },
            order: index + 1,
            marks: 2,
          })),
          createdBy: user!.id,
        };
  
        await apiService.createTest(fullTestData, currentPdfFileId || undefined);
        fetchUserTests(); // Refresh the list of user tests
  
        // Save test title for success message before clearing
        const savedTestTitle = testTitle;
        
        // Clear state and close modal
        setShowTestCreation(false);
        setTestTitle(""); // Clear test title after creation
        setTestDuration(60);
        setFileGeneratedSelectedQuestions([]);
        setFileGeneratedQuestions([]); // Clear generated questions to prevent modal from reopening
        setSelectedFile(null); // Clear selected file
        setSelectedImages([]); // Clear selected images
        setPageImages([]); // Clear page images
        
        ToastService.success(
          `Test "${savedTestTitle}" created and saved successfully!`,
          "Test Created"
        );
      } catch (error) {
        console.error("Test creation error:", error);
        ToastService.handleApiError(
          error,
          "Failed to create test. Please try again."
        );
      }
    };
  
    useEffect(() => {
      const allIndices = generatedQuestions.map((_, index) => index);
      const allIndicesFromFile = fileGeneratedQuestions.map((_, index) => index);
      setSelectedQuestions(allIndices);
      setFileGeneratedSelectedQuestions(allIndicesFromFile);
      if (generatedQuestions.length > 0 || fileGeneratedQuestions.length > 0) {
        // Set test title to AI-generated topic from questions ONLY if title is empty
        // This allows users to edit the title without it being overwritten
        const questions =
          generatedQuestions.length > 0
            ? generatedQuestions
            : fileGeneratedQuestions;
        if (questions.length > 0 && questions[0].topic && !testTitle.trim()) {
          setTestTitle(questions[0].topic);
        }
        setShowTestCreation(true);
      }
    }, [generatedQuestions, fileGeneratedQuestions, testTitle]);
  
    const handleViewResults = async (attemptId: string) => {
      try {
        const result = await apiService.getTestResult(attemptId);
        setSelectedTestResult(result);
        setViewMode("results");
      } catch (error) {
        console.error("Failed to fetch test results:", error);
        ToastService.error(
          "Failed to load test results. Please try again later.",
          "Load Error"
        );
      }
    };
  
    const handleBackToGenerator = () => {
      setViewMode("generator");
      setSelectedTestResult(null);
    };
  
    // Filter page images by selected language
    const filteredPageImages = pageImages.filter(
      (img) => img.language === language
    );
  
    const handleCloseImagePreview = () => {
      setShowImagePreview(false);
    };
  
    const handlePageChange = (pageNumber: number) => {
      setCurrentPreviewPage(pageNumber);
    };
  
    // PDF Viewer handlers
    const handleShowPdfViewer = async (testId: string, filename: string) => {
      try {
        
        // Find the test to get the S3 URL
        const test = mergedTests.find(t => t._id === testId || t.id === testId);
        if (!test || !test.uploadedFileInfo?.url) {
          throw new Error('File URL not found for this test');
        }
        
        const s3Url = test.uploadedFileInfo.url;
        
        // Generate presigned URL for secure access
        const presignedUrl = await apiService.generatePresignedUrl(s3Url);
        
        setCurrentPdfUrl(presignedUrl);
        setCurrentPdfFilename(filename);
        setShowPdfViewer(true);
      } catch (error) {
        console.error('❌ Error opening PDF viewer:', error);
        ToastService.handleApiError(error, "Failed to load file. Please try again.");
      }
    };
  
    const handleClosePdfViewer = () => {
      setShowPdfViewer(false);
      setCurrentPdfUrl("");
      setCurrentPdfFilename("");
    };
  
    // Download file handler
    const handleDownloadFile = async (testId: string, filename: string) => {
      try {
        
        // Find the test to get the S3 URL
        const test = mergedTests.find(t => t._id === testId || t.id === testId);
        if (!test || !test.uploadedFileInfo?.url) {
          throw new Error('File URL not found for this test');
        }
        
        const s3Url = test.uploadedFileInfo.url;
        
        // Generate presigned URL for secure download
        const presignedUrl = await apiService.generatePresignedUrl(s3Url);
        
        // Create a temporary link and trigger download
        const link = document.createElement('a');
        link.href = presignedUrl;
        link.download = filename;
        link.target = '_blank';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        ToastService.success('File download started', 'Download');
      } catch (error) {
        console.error('❌ Error downloading file:', error);
        ToastService.handleApiError(error, "Failed to download file. Please try again.");
      }
    };
  
    // Conditional rendering based on viewMode
    if (viewMode === "results" && selectedTestResult) {
      return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white p-8">
          <div className="max-w-7xl mx-auto">
            <TestResultsDetail
              testResult={selectedTestResult}
              onBack={handleBackToGenerator}
              onRetakeTest={() => {
                // Logic to start a new test attempt
                const testId = selectedTestResult.testId;
                window.location.href = `/quiz-attempt?testId=${testId}`;
              }}
            />
          </div>
        </div>
      );
    }
  
    return (
      <div className="min-h-screen bg-[#0B0A1F] text-white p-8">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex justify-between items-start mb-8">
            <div>
              <h1 className="text-4xl font-bold mb-2">{t("mcq.title")}</h1>
              <p className="text-gray-300 text-lg">{t("mcq.description")}</p>
              {!isAuthenticated && (
                <div className="mt-4 p-3 bg-yellow-900/20 border border-yellow-500/30 rounded-lg">
                  <p className="text-yellow-400 text-sm">
                    🔐 {t("mcq.loginRequired")}
                  </p>
                </div>
              )}
            </div>
            <div className="bg-gradient-to-r from-pink-500 to-purple-500 p-3 rounded-full">
              <Brain size={28} />
            </div>
          </div>
  
          {/* Main Content Area */}
          <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-8 border border-slate-700/50 mb-8">
            {/* Tabbed Input Selection */}
            <div className="flex bg-slate-700/50 rounded-lg p-1 mb-6">
              <button
                onClick={() => {
                  setActiveInputTab("text");
                  clearErrors();
                }}
                className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
                  activeInputTab === "text"
                    ? "bg-purple-600 text-white"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                <FileText size={18} /> {t("mcq.writeTopic")}
              </button>
              <button
                onClick={() => {
                  setActiveInputTab("file");
                  clearErrors();
                }}
                className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
                  activeInputTab === "file"
                    ? "bg-purple-600 text-white"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                <UploadCloud size={18} /> {t("mcq.fileUpload")}
              </button>
            </div>
  
            {/* Conditional Input Fields based on activeInputTab */}
            <div className="mt-4 space-y-6">
              {/* Text Content / File Upload - Conditional Rendering */}
              {activeInputTab === "text" ? (
                <>
                  <div className="flex gap-4">
                    {/* Subject Selection */}
                    {/* <div className="w-1/2">
                      <label className="block text-gray-300 text-sm mb-2">
                        Select Subject *
                      </label>
                      <SubjectSelector
                        onSubjectSelect={handleSubjectSelect}
                        selectedSubject={selectedSubject}
                        placeholder="Choose a subject for your MCQs"
                        showError={hasSubmitted && !selectedSubject}
                        required={true}
                        errorMessage={hasSubmitted ? errors.selectedSubject : undefined}
                      />
                    </div> */}
                    {/* Language Selection */}
                    <div className="w-1/2">
                      <label className="block text-gray-300 text-sm mb-2">
                        {t("mcq.selectLanguage")}
                      </label>
                      <div className="flex gap-6">
                        <button
                          onClick={() => setLanguage("English")}
                          className={`px-6 py-2 rounded-lg text-lg font-medium transition-colors ${
                            language === "English"
                              ? "bg-purple-600 text-white"
                              : "bg-gray-700 text-gray-300 hover:bg-gray-600"
                          }`}
                        >
                          {t("mcq.english")}
                        </button>
                        <button
                          onClick={() => setLanguage("Hindi")}
                          className={`px-6 py-2 rounded-lg text-lg font-medium transition-colors ${
                            language === "Hindi"
                              ? "bg-purple-600 text-white"
                              : "bg-gray-700 text-gray-300 hover:bg-gray-600"
                          }`}
                        >
                          {t("mcq.hindi")}
                        </button>
                      </div>
                    </div>
                    <div className="w-1/2">
                      <label className="block text-gray-300 text-sm mb-2">
                        {t("mcq.difficulty")}
                      </label>
                      <div className="flex gap-6">
                        {[t("mcq.easy"), t("mcq.medium"), t("mcq.hard")].map(
                          (level, index) => {
                            const levelKey = ["Easy", "Medium", "Hard"][index];
                            return (
                              <button
                                key={levelKey}
                                type="button"
                                onClick={() => setDifficulty(levelKey)}
                                className={`px-8 py-2 text-lg font-medium rounded-lg border transition-colors ${
                                  difficulty === levelKey
                                    ? "bg-purple-500 text-white border-purple-500"
                                    : "bg-slate-700/50 text-gray-300 border-slate-600 hover:bg-slate-600"
                                }`}
                              >
                                {level}
                              </button>
                            );
                          }
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-4">
                    {/* Number of Questions */}
                    <div className="w-1/2">
                      <label className="block text-gray-300 text-sm mb-2">
                        {t("mcq.numberOfQuestions")}
                      </label>
                      <div className="flex items-center gap-2 w-2/3">
                        <button
                          type="button"
                          onClick={() => {
                            const newValue = Math.max(1, numQuestions - 1);
                            handleNumQuestionsChange(newValue);
                          }}
                          className="flex items-center justify-center w-10 h-10 bg-slate-600 hover:bg-slate-500 border border-slate-500 rounded-lg transition-colors"
                          disabled={numQuestions <= 1}
                        >
                          <span className="text-gray-300 font-semibold">
                            <Minus size={18} />
                          </span>
                        </button>
                        <input
                          type="number"
                          min="1"
                          max="10"
                          value={numQuestions}
                          onChange={(e) => {
                            const value =
                              e.target.value === ""
                                ? 0
                                : parseInt(e.target.value);
                            handleNumQuestionsChange(isNaN(value) ? 0 : value);
                          }}
                          className={`flex-1 bg-slate-700/50 text-white border rounded-lg px-4 py-3 focus:outline-none focus:ring-2 text-center ${
                            hasSubmitted && errors.numQuestions
                              ? "border-red-500 focus:ring-red-500"
                              : "border-slate-600 focus:ring-purple-500"
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const newValue = Math.min(10, numQuestions + 1);
                            handleNumQuestionsChange(newValue);
                          }}
                          className="flex items-center justify-center w-10 h-10 bg-slate-600 hover:bg-slate-500 border border-slate-500 rounded-lg transition-colors"
                          disabled={numQuestions >= 10}
                        >
                          <span className="text-gray-300 font-semibold">
                            <Plus size={18} />
                          </span>
                        </button>
                      </div>
                      {hasSubmitted && errors.numQuestions && (
                        <p className="text-red-400 text-sm mt-1">
                          {errors.numQuestions}
                        </p>
                      )}
                    </div>
                    <div className="w-1/2">
                      <label className="block text-gray-300 text-sm mb-2">
                        {t("mcq.estimatedTime")}
                      </label>
                      <div className="flex items-center gap-2 w-2/3">
                        <button
                          type="button"
                          onClick={() => {
                            const newValue = Math.min(180, testDuration - 5);
                            handleTestDurationChange(newValue);
                          }}
                          className="flex items-center justify-center w-10 h-10 bg-purple-600 hover:bg-purple-500 border border-purple-500 rounded-lg transition-colors"
                          disabled={testDuration <= 5}
                        >
                          <span className="text-white font-semibold text-base">
                            -5
                          </span>
                        </button>
                        <div className="relative flex-1">
                          <input
                            type="number"
                            min="5"
                            max="180"
                            value={testDuration}
                            onChange={(e) => {
                              const value =
                                e.target.value === ""
                                  ? 0
                                  : parseInt(e.target.value);
                              handleTestDurationChange(isNaN(value) ? 0 : value);
                            }}
                            className={`w-full bg-slate-700/50 text-white border rounded-lg pl-4 pr-16 py-3 focus:outline-none focus:ring-2 ${
                              hasSubmitted && errors.testDuration
                                ? "border-red-500 focus:ring-red-500"
                                : "border-slate-600 focus:ring-purple-500"
                            }`}
                          />
                          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">
                            {t("mcq.minutes")}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const newValue = Math.min(180, testDuration + 5);
                            handleTestDurationChange(newValue);
                          }}
                          className="flex items-center justify-center w-10 h-10 bg-purple-600 hover:bg-purple-500 border border-purple-500 rounded-lg transition-colors"
                          disabled={testDuration >= 180}
                        >
                          <span className="text-white font-semibold text-base">
                            +5
                          </span>
                        </button>
                      </div>
                      {hasSubmitted && errors.testDuration && (
                        <p className="text-red-400 text-sm mt-1">
                          {errors.testDuration}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="mb-2">
                    <label className="block text-gray-300 text-sm mb-2">
                      {t("mcq.writeTopicPrompt")}
                    </label>
                    <textarea
                      value={textContent}
                      onChange={(e) => handleTextContentChange(e.target.value)}
                      placeholder={t("mcq.enterText")}
                      className={`w-full min-h-[120px] bg-slate-700/50 text-white placeholder:text-gray-400 resize-none text-lg border rounded-lg p-4 focus:outline-none focus:ring-2 ${
                        hasSubmitted && errors.textContent
                          ? "border-red-500 focus:ring-red-500"
                          : "border-slate-600 focus:ring-purple-500"
                      }`}
                    />
                    {hasSubmitted && errors.textContent && (
                      <p className="text-red-400 text-sm mt-1">
                        {errors.textContent}
                      </p>
                    )}
                    <p
                      className={`text-sm text-right mt-1 ${
                        wordCount > 90 ? "text-red-400" : "text-gray-400"
                      }`}
                    >
                      {wordCount}/100 words
                    </p>
                  </div>
                  <div className="mt-1">
                    <p className="text-sm text-gray-400 mb-3">
                      {t("mcq.quickExamples")}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {quickExamples.map((example) => (
                        <button
                          key={example}
                          onClick={() => handleTextContentChange(example)}
                          className="px-3 py-1 text-xs bg-slate-700/50 text-purple-300 rounded-full hover:bg-slate-700 transition-colors border border-slate-600"
                        >
                          {example}
                        </button>
                      ))}
                    </div>
                  </div>
  
                  {/* Generation Options */}
  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={includeCurrentAffairs}
                        onChange={(e) =>
                          setIncludeCurrentAffairs(e.target.checked)
                        }
                        className="mr-2 accent-purple-500"
                      />
                      <span className="text-sm text-gray-300">
                        Include Current Affairs
                      </span>
                    </label>
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={singleCorrectOnly}
                        onChange={(e) => setSingleCorrectOnly(e.target.checked)}
                        className="mr-2 accent-purple-500"
                      />
                      <span className="text-sm text-gray-300">
                        Single Correct Answer Only
                      </span>
                    </label>
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={avoidDuplicate}
                        onChange={(e) => setAvoidDuplicate(e.target.checked)}
                        className="mr-2 accent-purple-500"
                      />
                      <span className="text-sm text-gray-300">
                        Avoid Duplicate Questions
                      </span>
                    </label>
                  </div>
  
                  {/* Progress Bar */}
                  {showProgressBar && (
                    <div className="mb-6">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm font-medium text-gray-300">
                          {t("mcq.generatingQuestions")}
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
                        {progressPercentage < 20 && "Starting generation..."}
                        {progressPercentage >= 20 && progressPercentage < 40 && "Analyzing content..."}
                        {progressPercentage >= 40 && progressPercentage < 60 && "Generating questions..."}
                        {progressPercentage >= 60 && progressPercentage < 80 && "Processing options..."}
                        {progressPercentage >= 80 && progressPercentage < 95 && "Finalizing..."}
                        {progressPercentage >= 95 && progressPercentage < 100 && "Almost done..."}
                        {progressPercentage === 100 && "Complete!"}
                      </div>
                    </div>
                  )}
  
                  {/* Action Buttons */}
                  <div className="flex gap-4 justify-center">
                    <button
                      onClick={handleGenerate}
                      disabled={isGenerating}
                      className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-12 py-3 text-lg rounded-xl font-semibold shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isGenerating ? (
                        <>
                          <Loader2 className="w-5 h-5 mr-2 animate-spin inline" />
                          {t("mcq.generateQuestions")}
                        </>
                      ) : (
                        t("mcq.generateQuestions")
                      )}
                    </button>
  
                    <button
                      onClick={handleReset}
                      className="px-6 py-3 text-lg rounded-xl border border-slate-600 text-gray-300 hover:bg-slate-700 transition-colors flex items-center justify-center"
                    >
                      <RefreshCw className="w-5 h-5 mr-2" />
                      {t("mcq.resetAll")}
                    </button>
                  </div>
                </>
              ) : (
                // Upload File Section
                <div className="space-y-4">
                  <div className="flex gap-8">
                    {/* Subject Selection */}
                    {/* <div className="w-1/3">
                      <label className="block text-gray-300 text-sm mb-2">
                        Select Subject *
                      </label>
                      <SubjectSelector
                        onSubjectSelect={handleSubjectSelect}
                        selectedSubject={selectedSubject}
                        placeholder="Choose a subject for your MCQs"
                        showError={hasSubmitted && !selectedSubject}
                        required={true}
                        errorMessage={hasSubmitted ? errors.selectedSubject : undefined}
                      />
                    </div> */}
                    {/* Language Selection */}
                    <div className="w-1/2">
                      <label className="block text-gray-300 text-sm mb-2">
                        {t("mcq.selectLanguage")}
                      </label>
                      <div className="flex gap-2 w-1/3">
                        <button
                          onClick={() => setLanguage("English")}
                          className={`px-4 py-2 rounded-lg text-lg font-medium transition-colors ${
                            language === "English"
                              ? "bg-purple-600 text-white"
                              : "bg-gray-700 text-gray-300 hover:bg-gray-600"
                          }`}
                        >
                          English
                        </button>
                        <button
                          onClick={() => setLanguage("Hindi")}
                          className={`px-4 py-2 rounded-lg text-lg font-medium transition-colors ${
                            language === "Hindi"
                              ? "bg-purple-600 text-white"
                              : "bg-gray-700 text-gray-300 hover:bg-gray-600"
                          }`}
                        >
                          {t("mcq.hindi")}
                        </button>
                      </div>
                    </div>
                    {/* Estimated Time */}
                    <div className="w-1/2">
                      <label className="block text-gray-300 text-sm mb-2">
                        {t("mcq.estimatedTime")}
                      </label>
                      <div className="flex items-center gap-2 w-2/3">
                        <button
                          type="button"
                          onClick={() => {
                            const newValue = Math.min(180, testDuration - 5);
                            handleTestDurationChange(newValue);
                          }}
                          className="flex items-center justify-center w-10 h-10 bg-purple-600 hover:bg-purple-500 border border-purple-500 rounded-lg transition-colors"
                          disabled={testDuration <= 5}
                        >
                          <span className="text-white font-semibold text-base">
                            -5
                          </span>
                        </button>
                        <div className="relative flex-1">
                          <input
                            type="number"
                            min="5"
                            max="180"
                            value={testDuration}
                            onChange={(e) => {
                              const value =
                                e.target.value === ""
                                  ? 0
                                  : parseInt(e.target.value);
                              handleTestDurationChange(isNaN(value) ? 0 : value);
                            }}
                            className={`w-full bg-slate-700/50 text-white border rounded-lg pl-4 pr-16 py-3 focus:outline-none focus:ring-2 ${
                              hasSubmitted && errors.testDuration
                                ? "border-red-500 focus:ring-red-500"
                                : "border-slate-600 focus:ring-purple-500"
                            }`}
                          />
                          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">
                            {t("mcq.minutes")}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const newValue = Math.min(180, testDuration + 5);
                            handleTestDurationChange(newValue);
                          }}
                          className="flex items-center justify-center w-10 h-10 bg-purple-600 hover:bg-purple-500 border border-purple-500 rounded-lg transition-colors"
                          disabled={testDuration >= 180}
                        >
                          <span className="text-white font-semibold text-base">
                            +5
                          </span>
                        </button>
                      </div>
                      {hasSubmitted && errors.testDuration && (
                        <p className="text-red-400 text-sm mt-1">
                          {errors.testDuration}
                        </p>
                      )}
                    </div>
                  </div>
  
                  {/* Add the progress modal */}
                  <label
                    className={`relative block border-2 border-dashed rounded-xl p-6 text-center text-gray-500 cursor-pointer bg-slate-800 transition-colors ${
                      hasSubmitted && errors.selectedFile
                        ? "border-red-500 hover:border-red-400"
                        : "border-gray-700 hover:border-purple-500"
                    }`}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                        handleMultipleFilesSelect(e.dataTransfer.files);
                      }
                    }}
                  >
                    <UploadCloud className="mx-auto mb-3 w-10 h-10 text-gray-400" />
                    <p className="text-gray-300 font-medium">
                      Click to upload or drag & drop
                    </p>
                    <p className="text-gray-400 text-sm">
                      PDF/DOCX: Single file | Images: Multiple files allowed (Max size: 30MB each)
                    </p>
                    <span className="mt-2 inline-block px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded-lg text-sm text-white">
                      Browse Files
                    </span>
                    <input
                      id="fileInput"
                      type="file"
                      className="hidden"
                      multiple={true} // Allow multiple files
                      onChange={(e) => {
                        const files = e.target.files;
                        if (files && files.length > 0) {
                          handleMultipleFilesSelect(files);
                        }
                      }}
                      accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif"
                    />
                    {/* Show selected PDF/Word file */}
                    {selectedFile && (
                      <div className="flex items-center justify-between p-2 mt-4 bg-slate-700 rounded-lg text-white">
                        <div className="flex items-center gap-3">
                          <CheckCircle className="w-5 h-5 text-green-400" />
                          <div>
                            <p className="text-sm truncate">
                              {selectedFile.name}
                            </p>
                            <p className="text-sm truncate">
                              {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={(e) => {
                            e.preventDefault();
                            setSelectedFile(null);
                            setPageImages([]);
                          }}
                          className="text-gray-400 hover:text-white"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    )}
                    {/* Show selected images */}
                    {selectedImages.length > 0 && (
                      <div className="mt-4 space-y-2">
                        <p className="text-sm text-gray-300 font-medium">
                          Selected Images ({selectedImages.length}):
                        </p>
                        {selectedImages.map((image, index) => (
                          <div key={index} className="flex items-center justify-between p-2 bg-slate-700 rounded-lg text-white">
                            <div className="flex items-center gap-3">
                              <CheckCircle className="w-5 h-5 text-green-400" />
                              <div>
                                <p className="text-sm truncate">
                                  {image.name}
                                </p>
                                <p className="text-sm text-gray-400">
                                  {(image.size / 1024 / 1024).toFixed(2)} MB
                                </p>
                              </div>
                            </div>
                            <button
                              onClick={(e) => {
                                e.preventDefault();
                                removeImage(index);
                              }}
                              className="text-gray-400 hover:text-red-400"
                            >
                              <X size={16} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </label>
                  {hasSubmitted && errors.selectedFile && (
                    <p className="text-red-400 text-sm mt-2">
                      {errors.selectedFile}
                    </p>
                  )}
  
                  {/* Progress Bar for File Generation */}
                  {showProgressBar && (
                    <div className="mb-6">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm font-medium text-gray-300">
                          {t("mcq.generatingQuestions")} from File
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
                        {progressPercentage < 15 && "Starting upload..."}
                        {progressPercentage >= 15 && progressPercentage < 30 && "Uploading file..."}
                        {progressPercentage >= 30 && progressPercentage < 50 && "Processing file..."}
                        {progressPercentage >= 50 && progressPercentage < 70 && "Extracting content..."}
                        {progressPercentage >= 70 && progressPercentage < 85 && "Generating questions..."}
                        {progressPercentage >= 85 && progressPercentage < 95 && "Finalizing..."}
                        {progressPercentage >= 95 && progressPercentage < 100 && "Almost done..."}
                        {progressPercentage === 100 && "Complete!"}
                      </div>
                    </div>
                  )}
  
                  <div className="flex gap-4 justify-center">
                    <button
                      onClick={handleGenerateFromFile}
                      disabled={isFileGenerating}
                      className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-12 py-3 text-lg rounded-xl font-semibold shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isFileGenerating ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin inline" />
                          {t('mcq.generateQuestions')} from File
                        </>
                      ) : (
                        `${t('mcq.generateQuestions')} from File`
                      )}
                    </button>
                    <button
                      onClick={handleReset}
                      className="px-6 py-3 text-lg rounded-xl border border-slate-600 text-gray-300 hover:bg-slate-700 transition-colors flex items-center justify-center"
                    >
                      <RefreshCw className="w-5 h-5 mr-2" />
                      {t('mcq.resetAll')}
                    </button>
                  </div>
                  {/* Immediate File Preview - Show right after file upload */}
                  {((selectedFile && pageImages.length > 0) || (selectedImages.length > 0 && pageImages.length > 0)) && (
                    <div className="mt-6 bg-slate-800 rounded-xl p-6">
                      {!isPreviewVisible ? (
                        // Show button to view preview when hidden
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="text-lg font-bold text-white mb-2">
                              {selectedFile 
                                ? (selectedFile.type === "application/pdf" ? "PDF" : "Image") + " Uploaded"
                                : `${selectedImages.length} Image${selectedImages.length > 1 ? 's' : ''} Uploaded`}
                            </h3>
                            <p className="text-gray-400">
                              {selectedFile 
                                ? `${selectedFile.name}${pageImages.length > 1 ? ` (${pageImages.length} pages)` : ""}`
                                : `${selectedImages.map(img => img.name).join(", ")} (${pageImages.length} images)`}
                            </p>
                          </div>
                          <button
                            onClick={(e) => {
                              e.preventDefault();
                              setIsPreviewVisible(true);
                            }}
                            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition-colors flex items-center gap-2"
                            title={t("mcq.showPreview")}
                          >
                            <Eye className="w-4 h-4" />
                            {t("answer.viewPreview")}
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          <div className="flex items-center justify-between">
                            <div>
                              <h3 className="text-lg font-bold text-white mb-2">
                                {selectedFile 
                                  ? (selectedFile.type === "application/pdf" ? "PDF Preview" : "Image Preview")
                                  : `Image Preview (${selectedImages.length} image${selectedImages.length > 1 ? 's' : ''})`}
                              </h3>
                              <p className="text-gray-400">
                                Preview of your uploaded{" "}
                                {selectedFile 
                                  ? (selectedFile.type === "application/pdf" ? "PDF" : "image")
                                  : "images"}
                                {pageImages.length > 1
                                  ? ` (${pageImages.length} ${selectedFile && selectedFile.type === "application/pdf" ? "pages" : "images"})`
                                  : ""}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                onClick={(e) => {
                                  e.preventDefault();
                                  setIsPreviewVisible(false);
                                }}
                                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-semibold transition-colors"
                                title={t("mcq.hidePreview")}
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
  
                          {/* Single page preview with navigation */}
                          <div className="bg-slate-900 rounded-lg p-4 border border-slate-600">
                            {pageImages.length > 1 && (
                              <div className="flex items-center justify-between mb-4">
                                <span className="text-sm text-gray-400">
                                  Page {currentPreviewPage} of {pageImages.length}
                                </span>
                                <div className="flex items-center gap-2">
                                  <button
                                    onClick={() =>
                                      setCurrentPreviewPage(
                                        Math.max(1, currentPreviewPage - 1)
                                      )
                                    }
                                    disabled={currentPreviewPage === 1}
                                    className="px-3 py-1 bg-slate-700 hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
                                  >
                                    Previous
                                  </button>
                                  <button
                                    onClick={() =>
                                      setCurrentPreviewPage(
                                        Math.min(
                                          pageImages.length,
                                          currentPreviewPage + 1
                                        )
                                      )
                                    }
                                    disabled={
                                      currentPreviewPage === pageImages.length
                                    }
                                    className="px-3 py-1 bg-slate-700 hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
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
                                className="max-w-full h-auto max-h-96 object-contain rounded-lg border border-slate-600 cursor-pointer hover:opacity-80 transition-opacity"
                                onClick={() => setIsFullscreenView(true)}
                                title="Click to view fullscreen"
                              />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
  
          {/* Previous Uploads Section */}
          <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-8 border border-slate-700/50 mb-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-white">
                {t("mcq.previousUploads")}
              </h2>
              <button className="px-4 py-2 text-gray-300 border border-slate-600 hover:bg-slate-700 rounded-md transition-colors">
                {t("mcq.viewAll")}
              </button>
            </div>
  
            <div className="space-y-4">
              {displayedTests.length > 0 ? (
                displayedTests.map((test, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-4 bg-slate-700/50 border border-slate-600 rounded-lg"
                  >
                    <div className="flex items-center gap-4">
                      <div className="text-gray-400 text-sm">
                        {test.createdAt}
                      </div>
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-gray-400" />
                        <span className="text-white font-medium">
                          {test.aiGeneratedTitle || test.title}
                        </span>
                      </div>
                      <div className="text-gray-400 text-sm">
                        {test.questionCount}
                      </div>
                      <div
                        className={`text-xs px-2 py-1 rounded-full ${
                          (test as any).isMCQ
                            ? "bg-purple-600/20 text-purple-400"
                            : test.status === "Complete"
                            ? "bg-green-600/20 text-green-400"
                            : test.status === "In Processing"
                            ? "bg-yellow-600/20 text-yellow-400"
                            : "bg-red-600/20 text-red-400"
                        }`}
                      >
                        {(test as any).isMCQ ? "MCQ" : test.status}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {/* View Uploaded File button - only show for file-uploaded tests */}
                      {test.sourceType === "PDF" && test.uploadedFileInfo && (
                        <>
                          <button
                            onClick={() => {
                              handleShowPdfViewer(
                                test._id,
                                test.uploadedFileInfo?.name || "document.pdf"
                              );
                            }}
                            className="px-3 py-1 bg-purple-600 hover:bg-purple-700 text-white rounded text-xs font-medium transition-colors flex items-center gap-1"
                            title="View Uploaded File"
                          >
                            <FileText className="w-3 h-3" />
                            {t("mcq.viewFile")}
                          </button>
                          <button
                            onClick={() => {
                              handleDownloadFile(
                                test._id,
                                test.uploadedFileInfo?.name || "document.pdf"
                              );
                            }}
                            className="px-3 py-1 bg-green-600 hover:bg-green-700 text-white rounded text-xs font-medium transition-colors flex items-center gap-1"
                            title="Download File"
                          >
                            <Download className="w-3 h-3" />
                            Download
                          </button>
                        </>
                      )}
                      {/* Only show Results button for tests that have been attempted */}
                      {test.status === "Complete" && test.attemptId && (
                        <button
                          onClick={() => handleViewResults(test.attemptId!)}
                          className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-medium transition-colors flex items-center gap-1"
                          title="View Results"
                        >
                          <Eye className="w-3 h-3" />
                          {t("mcq.viewResults")}
                        </button>
                      )}
                      {/* Create Test button for MCQ items (Daily News MCQs without tests) */}
                      {(test as any).isMCQ && (test as any).mcqData && (
                        <button
                          onClick={() => {
                            // Pre-select this MCQ and open test creation modal
                            const mcqData = (test as any).mcqData;
                            setGeneratedQuestions([mcqData]);
                            setSelectedQuestions([0]); // Select the first (and only) MCQ
                            setTestTitle(mcqData.topic || "Daily News Test");
                            setTestDuration(5); // Default 5 minutes for single MCQ
                            setShowTestCreation(true);
                          }}
                          className="px-3 py-1 bg-purple-600 hover:bg-purple-700 text-white rounded text-xs font-medium transition-colors flex items-center gap-1"
                          title="Create Test"
                        >
                          <Plus className="w-3 h-3" />
                          Create Test
                        </button>
                      )}
                      {/* Take Test button - only for tests (not MCQs) */}
                      {!(test as any).isMCQ && (
                        <button
                          onClick={() => {
                            if (
                              test.status === "Complete" ||
                              test.status === "Published"
                            ) {
                              window.location.href = `/quiz-attempt?testId=${test.id}`;
                            }
                          }}
                          disabled={
                            !test.canTakeTest || // Add this line - disable if max attempts reached
                            (test.status !== "Complete" &&
                              test.status !== "Published")
                          }
                          className="px-3 py-1 bg-green-600 hover:bg-green-700 text-white rounded text-xs font-medium transition-colors disabled:opacity-50 flex items-center gap-1"
                          title={
                            !test.canTakeTest
                              ? `Maximum attempts reached (${test.currentAttempts}/${test.maxAttempts})`
                              : t("mcq.takeTest")
                          }
                        >
                          <Play className="w-3 h-3" />
                          {!test.canTakeTest
                            ? t("mcq.maxAttempts")
                            : t("mcq.takeTest")}
                        </button>
                      )}
                      {/* <button
                        onClick={() => setCreatedTests(prev => prev.filter(t => t.id !== test.id))}
                        className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-xs font-medium transition-colors flex items-center gap-1"
                        title="Delete Test"
                      >
                        <Trash2 className="w-3 h-3" />
                        Delete
                      </button> */}
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-gray-400 text-center py-4">
                  {t("mcq.noUploads")}
                </p>
              )}
              {mergedTests.length > testsDisplayLimit && (
                <div className="flex justify-center mt-6">
                  <button
                    onClick={handleLoadMoreTests}
                    className="px-6 py-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-semibold transition-colors"
                  >
                    Load More
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
  
        {/* Test Creation Modal */}
        {showTestCreation && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-slate-800 border border-slate-700 p-6 rounded-xl w-full max-w-md space-y-4">
              <h3 className="text-xl font-semibold text-white">
                Create New Test
              </h3>
              
              {/* Test Title Input - Always shown for both text and file upload */}
              <div>
                <label className="block text-sm font-medium mb-2 text-gray-300">
                  Test Title *
                </label>
                <input
                  type="text"
                  value={testTitle}
                  onChange={(e) => setTestTitle(e.target.value)}
                  placeholder={activeInputTab === "text" ? "Enter test title" : "Enter or edit test title"}
                  className="w-full bg-slate-700 border border-slate-600 rounded-md px-3 py-2 text-sm text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
                {activeInputTab !== "text" && fileGeneratedQuestions.length > 0 && fileGeneratedQuestions[0].topic && (
                  <p className="text-xs text-gray-400 mt-1">
                    Auto-generated from: {fileGeneratedQuestions[0].topic}
                  </p>
                )}
              </div>
  
              <div>
                <label className="block text-sm font-medium mb-2 text-gray-300">
                  {t("mcq.durationMinutes")}
                </label>
                <input
                  type="number"
                  min="15"
                  max="180"
                  value={testDuration}
                  onChange={(e) => {
                    const value =
                      e.target.value === "" ? 0 : parseInt(e.target.value);
                    handleTestDurationChange(isNaN(value) ? 0 : value);
                  }}
                  className="w-full bg-slate-700 border border-slate-600 rounded-md px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>
  
              <div className="bg-slate-700/50 border border-slate-600 rounded-md p-3">
                <p className="text-sm text-gray-300 mb-1">
                  Selected Questions:{" "}
                  {activeInputTab === "text"
                    ? selectedQuestions.length
                    : fileGeneratedSelectedQuestions.length}
                </p>
  
                {/* <p className="text-sm text-gray-300">
                  Subject:{" "}
                  {activeInputTab === "text"
                    ? subject
                    : fileGeneratedQuestions[0].subject}
                </p> */}
                <p className="text-sm text-gray-300">
                  Difficulty:{" "}
                  {activeInputTab === "text"
                    ? difficulty
                    : fileGeneratedQuestions[0].difficulty}
                </p>
              </div>
  
              <div className="flex justify-end gap-3 pt-4">
                <button
                  onClick={() => setShowTestCreation(false)}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-md transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={
                    activeInputTab === "text"
                      ? handleCreateTest
                      : handleCreateTestForFileUpload
                  }
                  className="px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-md font-medium hover:opacity-90 transition-opacity"
                >
                  {t("mcq.createTest")}
                </button>
              </div>
            </div>
          </div>
        )}
  
        {/* Auth Modal */}
        <AuthModal
          isOpen={showLoginModal}
          onClose={() => setShowLoginModal(false)}
          onSuccess={() => {
            setShowLoginModal(false);
            // Retry the action that required authentication
            if (textContent.trim() || selectedFile) {
              handleGenerate();
            }
          }}
          title="Login Required"
          message="Please login to generate MCQs and save your progress."
        />
  
        {/* Image Preview */}
        <ImagePreview
          pageImages={filteredPageImages}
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
            <div
              className="relative w-full h-full flex flex-col p-4"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header with close button and page info */}
              <div className="flex items-center justify-between mb-4">
                <div className="text-white">
                  <h3 className="text-lg font-semibold">
                    {selectedFile?.name || "Image Preview"}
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
                    onClick={() =>
                      setCurrentPreviewPage(Math.max(1, currentPreviewPage - 1))
                    }
                    disabled={currentPreviewPage === 1}
                    className="px-6 py-3 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-semibold transition-colors"
                  >
                    Previous
                  </button>
                  <span className="text-white font-semibold">
                    {currentPreviewPage} / {pageImages.length}
                  </span>
                  <button
                    onClick={() =>
                      setCurrentPreviewPage(
                        Math.min(pageImages.length, currentPreviewPage + 1)
                      )
                    }
                    disabled={currentPreviewPage === pageImages.length}
                    className="px-6 py-3 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-semibold transition-colors"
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
  
  export default MCQGenerator;
  