import QuestionAPI from "@/api/question.api";
// import { type Subject } from "@/api/subject.api";
import TestAPI from "@/api/test.api";
// import { SubjectSelector } from "@/components/SubjectSelector";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Brain,
  CheckCircle,
  Eye,
  FileText,
  Loader2,
  Play,
  RefreshCw,
  UploadCloud,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";

interface MCQ {
  _id?: string;
  questionId?: string;
  questionText: string;
  options: Array<{
    text: string;
    isCorrect: boolean;
  }>;
  // subject: string;
  topic: string;
  difficulty: string;
  explanation?: string;
  marks?: number;
}

interface MCQFile {
  _id: string;
  questionText: string;
  options: Array<{
    text: string;
    isCorrect: boolean;
  }>;
  // subject: string;
  topic: string;
  difficulty: string;
  explanation?: string;
}

const McqGenerator = () => {
  // Form state
  const [activeInputTab, setActiveInputTab] = useState<"text" | "file">("text");
  // const [subject, setSubject] = useState("GS1");
  // const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [topic, setTopic] = useState("");
  const [language, setLanguage] = useState<"English" | "Hindi">("English");

  // Handle subject selection
  // const handleSubjectSelect = (subject: Subject) => {
  //   setSelectedSubject(subject);
  //   setSubject(subject.name); // Update the subject string for backward compatibility
  // };
  const [difficulty, setDifficulty] = useState("Medium");
  const [numQuestions, setNumQuestions] = useState(5);
  const [includeCurrentAffairs, setIncludeCurrentAffairs] = useState(true);
  const [singleCorrectOnly, setSingleCorrectOnly] = useState(true);
  const [avoidDuplicate, setAvoidDuplicate] = useState(true);

  // Input content
  const [textContent, setTextContent] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedImages, setSelectedImages] = useState<File[]>([]); // For multiple image uploads
  const [wordCount, setWordCount] = useState(0);

  // Generated questions state
  const [generatedQuestions, setGeneratedQuestions] = useState<MCQ[]>([]);
  const [fileGeneratedQuestions, setFileGeneratedQuestions] = useState<MCQFile[]>([]);

  // File/image previews and processing
  const [pageImages, setPageImages] = useState<Array<{ pageNumber: number; imageUrl: string; language?: string; questionsFound?: number }>>([]);
  const [showImagePreview, setShowImagePreview] = useState(false);
  const [currentS3Url, setCurrentS3Url] = useState<string | null>(null);
  const [currentPdfFilename, setCurrentPdfFilename] = useState<string>("");

  // Test management states
  const [showTestCreation, setShowTestCreation] = useState(false);
  const [testTitle, setTestTitle] = useState("");
  const [testDuration, setTestDuration] = useState(60);
  const [selectedQuestions, setSelectedQuestions] = useState<number[]>([]);
  const [fileGeneratedSelectedQuestions, setFileGeneratedSelectedQuestions] = useState<number[]>([]);

  // Tests display
  const [displayedTests, setDisplayedTests] = useState<any[]>([]); // eslint-disable-line @typescript-eslint/no-explicit-any
  const [testsDisplayLimit, setTestsDisplayLimit] = useState(5);

  const queryClient = useQueryClient();

  // Progress bar state
  const [showProgressBar, setShowProgressBar] = useState(false);
  const [progressPercentage, setProgressPercentage] = useState(0);
  const [progressInterval, setProgressInterval] = useState<NodeJS.Timeout | null>(null);

  // Quick example prompts
  const quickExamples = [
    "Generate MCQs on Indian Constitution",
    "Climate Change in India",
    "Economic Survey 2024",
    "India's Space Program",
    "Fundamental Rights and Duties",
    "Indian Foreign Policy",
  ];

  // Fetch admin's tests
  const { data: myTests, refetch: refetchTests } = useQuery({
    queryKey: ['my-tests'],
    queryFn: async () => {
      try {
        const response = await TestAPI.getMyTests();
        return response.data?.data || response.data || [];
      } catch (error) {
        console.error('Failed to fetch tests:', error);
        return [];
      }
    }
  });

  useEffect(() => {
    if (myTests) {
      setDisplayedTests(myTests.slice(0, testsDisplayLimit));
    }
  }, [myTests, testsDisplayLimit]);

  const handleLoadMoreTests = () => {
    setTestsDisplayLimit((prev) => prev + 5);
  };

  // Generate MCQ from text mutation
  const { mutate: generateFromText, isPending: isGeneratingFromText } = useMutation({
    mutationFn: QuestionAPI.generateMCQFromText,
    onMutate: () => {
      startProgressBar();
    },
    onSuccess: (response) => {
      const questions = response.data?.data?.questions || response.data?.questions || [];
      setGeneratedQuestions(questions);
      toast.success(`Generated ${questions.length} questions successfully! Questions saved to MCQ Bank.`);
      queryClient.invalidateQueries({ queryKey: ['my-questions'] });
    },
    onError: (error: unknown) => {
      const errorMessage = error && typeof error === 'object' && 'response' in error 
        ? (error as { response?: { data?: { message?: string } } }).response?.data?.message || "Failed to generate MCQs"
        : "Failed to generate MCQs";
      toast.error(errorMessage);
    },
    onSettled: () => {
      stopProgressBar();
    }
  });

  // Generate MCQ from file mutation
  const { mutate: generateFromFile, isPending: isGeneratingFromFile } = useMutation({
    mutationFn: QuestionAPI.generateMCQFromFile,
    onSuccess: (response) => {
      const data = response.data?.data || response.data || {};
      const questions = data.questions || [];
      setFileGeneratedQuestions(questions);
      // Capture previews and S3 URL when available
      if (Array.isArray(data.pageImages) && data.pageImages.length > 0) {
        setPageImages(data.pageImages);
      }
      if (typeof data.s3Url === 'string' && data.s3Url.length > 0) {
        setCurrentS3Url(data.s3Url);
      }
      toast.success(`Generated ${questions.length} questions from file! Questions saved to MCQ Bank.`);
      queryClient.invalidateQueries({ queryKey: ['my-questions'] });
    },
    onError: (error: unknown) => {
      const errorMessage = error && typeof error === 'object' && 'response' in error 
        ? (error as { response?: { data?: { message?: string } } }).response?.data?.message || "Failed to generate MCQs from file"
        : "Failed to generate MCQs from file";
      toast.error(errorMessage);
    },
    onSettled: () => {
      stopProgressBar();
      setIsFileGenerating(false);
    }
  });

  const [isFileGenerating, setIsFileGenerating] = useState(false);
  const isGenerating = isGeneratingFromText || isGeneratingFromFile || isFileGenerating;

  // Progress helpers
  const startProgressBar = () => {
    setShowProgressBar(true);
    setProgressPercentage(5);
    if (progressInterval) clearInterval(progressInterval);
    const interval = setInterval(() => {
      setProgressPercentage((prev) => {
        if (prev >= 95) return 95; // cap before completion
        return prev + Math.random() * 8 + 2; // smooth-ish progress
      });
    }, 500);
    setProgressInterval(interval);
  };
  const stopProgressBar = () => {
    if (progressInterval) clearInterval(progressInterval);
    setProgressPercentage(100);
    setTimeout(() => {
      setShowProgressBar(false);
      setProgressPercentage(0);
    }, 800);
  };

  const handleGenerate = async () => {
    const hasTextContent = textContent.trim().length > 0;

    if (!hasTextContent) {
      toast.error("Please enter text content to generate MCQs");
      return;
    }

    if (!topic.trim()) {
      toast.error("Please enter a topic");
      return;
    }

    generateFromText({
      // subject,
      topic,
      difficulty,
      numQuestions,
      sourceContent: textContent,
      includeCurrentAffairs,
      singleCorrectOnly,
      avoidDuplicate
    });
  };

  const handleMultipleFilesSelect = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const maxSize = 30 * 1024 * 1024; // 30MB
    const imageFiles: File[] = [];
    const otherFiles: File[] = [];

    // Separate images from other files
    Array.from(files).forEach(file => {
      if (file.size > maxSize) {
        toast.error(`File ${file.name} is too large (max 30MB)`);
        return;
      }

      if (file.type.startsWith("image/")) {
        imageFiles.push(file);
      } else if (file.type === "application/pdf" || file.type.includes("word") || file.type.includes("document")) {
        otherFiles.push(file);
      } else {
        toast.error(`File ${file.name} has invalid type`);
        return;
      }
    });

    // If PDF/Word files are selected, use single file mode
    if (otherFiles.length > 0) {
      if (otherFiles.length > 1) {
        toast.error("Only one PDF or Word document can be uploaded at a time");
        return;
      }
      setSelectedFile(otherFiles[0]);
      setSelectedImages([]);
      return;
    }

    // Handle multiple images
    if (imageFiles.length > 0) {
      setSelectedImages(imageFiles);
      setSelectedFile(null);
      setPageImages([]);
      setCurrentS3Url(null);
    }
  };

  const removeImage = (index: number) => {
    const remainingImages = selectedImages.filter((_, i) => i !== index);
    setSelectedImages(remainingImages);
  };

  const handleGenerateFromFile = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedFile && selectedImages.length === 0) {
      toast.error("Please select a file or image(s) to upload.");
      return;
    }

    // Handle multiple images
    if (selectedImages.length > 0) {
      startProgressBar();
      setIsFileGenerating(true);
      try {
        const allQuestions: MCQFile[] = [];
        let combinedPageImages: Array<{ pageNumber: number; imageUrl: string; language?: string; questionsFound?: number }> = [];
        let lastS3Url = "";

        // Process each image sequentially
        for (let i = 0; i < selectedImages.length; i++) {
          const imageFile = selectedImages[i];
          console.log(`📸 Processing image ${i + 1}/${selectedImages.length}: ${imageFile.name}`);
          
          try {
            const formData = new FormData();
            formData.append("file", imageFile);

            const response = await QuestionAPI.generateMCQFromFile(formData);
            const data = response.data?.data || response.data || {};
            const questions = data.questions || [];
            
            console.log(`✅ Image ${i + 1}/${selectedImages.length} processed: ${questions?.length || 0} questions found`);
            
            if (questions && questions.length > 0) {
              allQuestions.push(...questions);
            } else {
              console.warn(`⚠️ No questions found in image ${i + 1}: ${imageFile.name}`);
              toast.error(`No questions found in image "${imageFile.name}"`);
            }

            if (Array.isArray(data.pageImages) && data.pageImages.length > 0) {
              combinedPageImages = combinedPageImages.concat(data.pageImages);
            }
            if (typeof data.s3Url === 'string' && data.s3Url.length > 0) {
              lastS3Url = data.s3Url;
            }
          } catch (imageError: unknown) {
            console.error(`❌ Error processing image ${i + 1} (${imageFile.name}):`, imageError);
            const errorMessage = imageError && typeof imageError === 'object' && 'response' in imageError
              ? (imageError as { response?: { data?: { message?: string } } }).response?.data?.message
              : imageError && typeof imageError === 'object' && 'message' in imageError
              ? String(imageError.message)
              : "Unknown error";
            toast.error(
              `Failed to process image "${imageFile.name}": ${errorMessage}`
            );
            // Continue processing other images
          }
        }

        console.log(`✅ Processed ${selectedImages.length} images, found ${allQuestions.length} questions`);
        
        if (allQuestions.length === 0) {
          toast.error(
            "No questions were generated from any of the uploaded images. Please ensure the images contain clear MCQ questions."
          );
          stopProgressBar();
          setIsFileGenerating(false);
          return;
        }
        
        setFileGeneratedQuestions(allQuestions);
        if (combinedPageImages.length > 0) setPageImages(combinedPageImages);
        if (lastS3Url) setCurrentS3Url(lastS3Url);
        stopProgressBar();
        setIsFileGenerating(false);

        const successMessage = `Successfully generated ${allQuestions.length} question${allQuestions.length > 1 ? "s" : ""} from ${selectedImages.length} image${selectedImages.length > 1 ? "s" : ""}!\n\nQuestions have been saved to the database and are ready for use.`;
        toast.success(successMessage);
        queryClient.invalidateQueries({ queryKey: ['my-questions'] });
        return;
      } catch (error: unknown) {
        console.error("Error processing images:", error);
        const errorMessage = error && typeof error === 'object' && 'response' in error
          ? (error as { response?: { data?: { message?: string } } }).response?.data?.message || "Failed to process images"
          : "Failed to process images";
        toast.error(errorMessage);
        stopProgressBar();
        setIsFileGenerating(false);
        return;
      }
    }

    // Handle single file (PDF/Word)
    if (!selectedFile) {
      toast.error("Please select a file to upload.");
      return;
    }

    const formData = new FormData();
    formData.append("file", selectedFile);
    formData.append("language", language);
    formData.append("duration", String(testDuration));
    startProgressBar();
    setIsFileGenerating(true);
    generateFromFile(formData);
  };

  const handleTextContentChange = (text: string) => {
    const words = text
      .trim()
      .split(/\s+/)
      .filter((word) => word.length > 0);
    const currentWordCount = words.length;

    if (currentWordCount <= 100 || text === "") {
      setTextContent(text);
      setTopic(text);
      setWordCount(currentWordCount);
    }
  };

  const handleReset = () => {
    setTextContent("");
    setSelectedFile(null);
    setSelectedImages([]);
    setPageImages([]);
    setCurrentS3Url(null);
    setTopic("");
    setNumQuestions(5);
    setLanguage("English");
    // setSubject("GS1");
    setDifficulty("Medium");
    setIncludeCurrentAffairs(true);
    setSingleCorrectOnly(true);
    setAvoidDuplicate(true);
    setWordCount(0);
    setGeneratedQuestions([]);
    setFileGeneratedQuestions([]);
    setSelectedQuestions([]);
    setFileGeneratedSelectedQuestions([]);
    setActiveInputTab("text");
  };

  const handleCreateTest = async () => {
    if (selectedQuestions.length === 0) {
      toast.error("Please select at least one question for the test");
      return;
    }

    if (!testTitle.trim()) {
      toast.error("Please enter a test title");
      return;
    }

    try {
      const selectedMCQs = selectedQuestions.map((index) => generatedQuestions[index]);

      const testData = {
        title: testTitle,
        // subject: subject,
        difficulty: difficulty,
        duration: testDuration,
        questions: selectedMCQs.map((q: MCQ | MCQFile) => q._id || (q as MCQ).questionId),
        testType: "Practice" as const,
        isPublic: false,
        maxAttempts: 1,
        showResultImmediately: true,
        allowReview: true,
        allowBacktrack: true,
      };

      const savedTestTitle = testTitle;

      // Clear state and close modal
      setShowTestCreation(false);
      setTestTitle("");
      setTestDuration(60);
      setSelectedQuestions([]);
      setGeneratedQuestions([]); // Clear generated questions to prevent modal from reopening

      await TestAPI.createTest(testData);
      toast.success(`Test "${savedTestTitle}" created successfully!`);
      refetchTests();
    } catch (error) {
      console.error("Test creation error:", error);
      toast.error("Failed to create test. Please try again.");
    }
  };

  const handleCreateTestForFileUpload = async () => {
    if (fileGeneratedSelectedQuestions.length === 0) {
      toast.error("Please select at least one question for the test");
      return;
    }

    if (!testTitle.trim()) {
      toast.error("Please enter a test title");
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
        questions: selectedMCQs.map((q: MCQFile) => q._id || (q as MCQ).questionId),
        testType: "Practice" as const,
        isPublic: false,
        maxAttempts: 1,
        showResultImmediately: true,
        allowReview: true,
        allowBacktrack: true,
        sourceType: "PDF" as const,
      };

      const savedTestTitle = testTitle;

      // Clear state and close modal
      setShowTestCreation(false);
      setTestTitle("");
      setTestDuration(60);
      setFileGeneratedSelectedQuestions([]);
      setFileGeneratedQuestions([]); // Clear generated questions to prevent modal from reopening
      setSelectedFile(null);
      setSelectedImages([]);

      await TestAPI.createTest(testData);
      toast.success(`Test "${savedTestTitle}" created successfully!`);
      refetchTests();
    } catch (error) {
      console.error("Test creation error:", error);
      toast.error("Failed to create test. Please try again.");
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

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-start mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              MCQ Generator
            </h1>
            <p className="text-gray-600 text-base">
              Upload your study materials or select a topic to generate UPSC-style questions
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => window.location.href = '/mcq-bank'}
            className="border-gray-300 text-gray-700 hover:bg-gray-50"
          >
            <Brain className="w-4 h-4 mr-2" />
            View MCQ Bank
          </Button>
        </div>

        {/* Main Content Area */}
        <Card className="mb-6 bg-white border border-gray-200">
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-gray-900">Generate MCQs</CardTitle>
          </CardHeader>
          <CardContent>
            {/* Tabbed Input Selection */}
            <div className="flex bg-gray-100 rounded-lg p-1 mb-6">
              <button
                onClick={() => setActiveInputTab("text")}
                className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
                  activeInputTab === "text"
                    ? "bg-blue-600 text-white"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                <FileText size={18} /> Write topic in your words
              </button>
              <button
                onClick={() => setActiveInputTab("file")}
                className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
                  activeInputTab === "file"
                    ? "bg-blue-600 text-white"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                <UploadCloud size={18} /> Upload File
              </button>
            </div>

            {/* Conditional Input Fields based on activeInputTab */}
            <div className="mt-4 space-y-6">
              {activeInputTab === "text" ? (
                <>
                  {/* Language Selection */}
                  <div className="mb-4">
                    <label className="block text-gray-700 text-sm font-medium mb-2">
                      Select Language
                    </label>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setLanguage("English")}
                        className={`px-4 py-2 rounded-lg text-sm font-medium border ${
                          language === 'English' ? 'bg-blue-500 text-white border-blue-500' : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                        }`}
                      >
                        English
                      </button>
                      <button
                        type="button"
                        onClick={() => setLanguage("Hindi")}
                        className={`px-4 py-2 rounded-lg text-sm font-medium border ${
                          language === 'Hindi' ? 'bg-blue-500 text-white border-blue-500' : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                        }`}
                      >
                        Hindi
                      </button>
                    </div>
                  </div>
                  {/* Subject Selection */}
                  {/* <SubjectSelector
                    onSubjectSelect={handleSubjectSelect}
                    selectedSubject={selectedSubject}
                    placeholder="Select a subject for MCQ generation"
                    required={true}
                  /> */}

                  {/* Number of Questions */}
                  <div>
                    <label className="block text-gray-700 text-sm font-medium mb-2">
                      Select Number of Questions
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setNumQuestions(Math.max(1, numQuestions - 1))}
                        className="flex items-center justify-center w-10 h-10 bg-gray-100 hover:bg-gray-200 border border-gray-300 rounded-lg transition-colors"
                        disabled={numQuestions <= 1}
                      >
                        <span className="text-gray-600 font-semibold">-</span>
                      </button>
                      <input
                        type="number"
                        min="1"
                        max="10"
                        value={numQuestions}
                        onChange={(e) =>
                          setNumQuestions(parseInt(e.target.value) || 5)
                        }
                        className="flex-1 bg-white border-gray-300 text-gray-900 border rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 text-center"
                      />
                      <button
                        type="button"
                        onClick={() => setNumQuestions(Math.min(10, numQuestions + 1))}
                        className="flex items-center justify-center w-10 h-10 bg-gray-100 hover:bg-gray-200 border border-gray-300 rounded-lg transition-colors"
                        disabled={numQuestions >= 10}
                      >
                        <span className="text-gray-600 font-semibold">+</span>
                      </button>
                    </div>
                  </div>

                  {/* Difficulty and Time */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-gray-700 text-sm font-medium mb-2">
                        Estimated Time
                      </label>
                      <div className="flex items-center gap-2">
                        <div className="relative flex-1">
                          <input
                            type="number"
                            min="5"
                            max="180"
                            value={testDuration}
                            onChange={(e) =>
                              setTestDuration(parseInt(e.target.value) || 60)
                            }
                            className="w-full bg-white border-gray-300 text-gray-900 border rounded-lg pl-4 pr-20 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">
                            minutes
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setTestDuration(Math.min(180, testDuration + 5))}
                          className="flex items-center justify-center w-10 h-10 bg-blue-100 hover:bg-blue-200 border border-blue-300 rounded-lg transition-colors"
                          disabled={testDuration >= 180}
                        >
                          <span className="text-blue-600 font-semibold">+5</span>
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="block text-gray-700 text-sm font-medium mb-2">
                        Difficulty Type
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {["Easy", "Medium", "Hard"].map((level) => (
                          <button
                            key={level}
                            type="button"
                            onClick={() => setDifficulty(level)}
                            className={`px-3 py-2 text-sm font-medium rounded-lg border transition-colors ${
                              difficulty === level
                                ? "bg-blue-500 text-white border-blue-500"
                                : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
                            }`}
                          >
                            {level}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Prompt Input */}
                  <div className="mb-6">
                    <label className="block text-gray-700 text-sm font-medium mb-2">
                      Please write your topic as a prompt
                    </label>
                    <textarea
                      value={textContent}
                      onChange={(e) => handleTextContentChange(e.target.value)}
                      placeholder="Write here...."
                      className="w-full min-h-[120px] bg-white border-gray-300 text-gray-900 placeholder:text-gray-400 resize-none text-base border rounded-lg p-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <p
                      className={`text-sm text-right mt-1 ${
                        wordCount > 90 ? "text-red-600" : "text-gray-500"
                      }`}
                    >
                      {wordCount}/100 words
                    </p>
                  </div>

                  {/* Quick Examples */}
                  <div className="mt-4">
                    <p className="text-sm text-gray-600 mb-3">Quick Examples:</p>
                    <div className="flex flex-wrap gap-2">
                      {quickExamples.map((example) => (
                        <button
                          key={example}
                          onClick={() => handleTextContentChange(example)}
                          className="px-3 py-1 text-xs bg-gray-100 text-blue-600 rounded-full hover:bg-gray-200 transition-colors border border-gray-300"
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
                        className="mr-2 accent-blue-600"
                      />
                      <span className="text-sm text-gray-700">
                        Include Current Affairs
                      </span>
                    </label>
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={singleCorrectOnly}
                        onChange={(e) => setSingleCorrectOnly(e.target.checked)}
                        className="mr-2 accent-blue-600"
                      />
                      <span className="text-sm text-gray-700">
                        Single Correct Answer Only
                      </span>
                    </label>
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={avoidDuplicate}
                        onChange={(e) => setAvoidDuplicate(e.target.checked)}
                        className="mr-2 accent-blue-600"
                      />
                      <span className="text-sm text-gray-700">
                        Avoid Duplicate Questions
                      </span>
                    </label>
                  </div>

                  {/* Progress Bar */}
                  {showProgressBar && (
                    <div className="mb-6">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm font-medium text-gray-600">
                          Generating questions...
                        </span>
                        <span className="text-sm font-medium text-gray-600">
                          {Math.round(progressPercentage)}%
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-3">
                        <div
                          className="bg-blue-600 h-3 rounded-full transition-all duration-300 ease-out"
                          style={{ width: `${progressPercentage}%` }}
                        ></div>
                      </div>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="flex gap-4 justify-center">
                    <Button
                      onClick={handleGenerate}
                      disabled={isGenerating}
                      className="bg-blue-600 hover:bg-blue-700 text-white px-12 py-3 text-base rounded-lg font-semibold"
                    >
                      {isGenerating ? (
                        <>
                          <Loader2 className="w-5 h-5 mr-2 animate-spin inline" />
                          Generating MCQs...
                        </>
                      ) : (
                        "Generate MCQs"
                      )}
                    </Button>

                    <Button
                      onClick={handleReset}
                      variant="outline"
                      className="px-6 py-3 text-base rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 flex items-center"
                    >
                      <RefreshCw className="w-5 h-5 mr-2" />
                      Reset All
                    </Button>
                  </div>
                </>
              ) : (
                // Upload File Section
                <div className="space-y-4">
                  {/* Language Selection */}
                  <div>
                    <label className="block text-gray-700 text-sm font-medium mb-2">
                      Select Language
                    </label>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setLanguage("English")}
                        className={`px-4 py-2 rounded-lg text-sm font-medium border ${
                          language === 'English' ? 'bg-blue-500 text-white border-blue-500' : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                        }`}
                      >
                        English
                      </button>
                      <button
                        type="button"
                        onClick={() => setLanguage("Hindi")}
                        className={`px-4 py-2 rounded-lg text-sm font-medium border ${
                          language === 'Hindi' ? 'bg-blue-500 text-white border-blue-500' : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                        }`}
                      >
                        Hindi
                      </button>
                    </div>
                  </div>
                  <div
                    className="relative border-2 border-dashed border-gray-300 rounded-xl p-6 text-center text-gray-600 cursor-pointer bg-white hover:border-blue-500 transition-colors"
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
                    <p className="text-gray-700 font-medium">
                      Drag & drop files here
                    </p>
                    <p className="text-gray-500 text-sm">or</p>
                    <label className="mt-2 inline-block px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-sm text-white cursor-pointer">
                      Browse Files
                      <input
                        type="file"
                        className="hidden"
                        multiple={true}
                        onChange={(e) => {
                          if (e.target.files && e.target.files.length > 0) {
                            handleMultipleFilesSelect(e.target.files);
                          }
                        }}
                        accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif"
                      />
                    </label>
                    <p className="text-xs text-gray-500 mt-2">
                      Supported formats: PDF, DOCX, PNG, JPG (Max size: 30MB). Multiple images allowed.
                    </p>
                    {selectedFile && (
                      <div className="flex items-center justify-between p-2 mt-4 bg-blue-50 border border-blue-200 rounded-lg">
                        <div className="flex items-center gap-3">
                          <CheckCircle className="w-5 h-5 text-green-600" />
                          <div className="text-left">
                            <p className="text-sm text-gray-900 truncate">
                              {selectedFile.name}
                            </p>
                            <p className="text-sm text-gray-600 truncate">
                              {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={() => {
                            setSelectedFile(null);
                            setSelectedImages([]);
                          }}
                          className="text-gray-500 hover:text-gray-700"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    )}
                    {selectedImages.length > 0 && (
                      <div className="mt-4 space-y-2">
                        {selectedImages.map((image, index) => (
                          <div key={index} className="flex items-center justify-between p-2 bg-blue-50 border border-blue-200 rounded-lg">
                            <div className="flex items-center gap-3">
                              <CheckCircle className="w-5 h-5 text-green-600" />
                              <div className="text-left">
                                <p className="text-sm text-gray-900 truncate">
                                  {image.name}
                                </p>
                                <p className="text-sm text-gray-600 truncate">
                                  {(image.size / 1024 / 1024).toFixed(2)} MB
                                </p>
                              </div>
                            </div>
                            <button
                              onClick={() => removeImage(index)}
                              className="text-gray-500 hover:text-gray-700"
                            >
                              <X size={16} />
                            </button>
                          </div>
                        ))}
                        {pageImages.length > 0 && (
                          <div className="pt-2">
                            <Button
                              variant="outline"
                              onClick={() => setShowImagePreview(true)}
                              className="border-gray-300 text-gray-700 hover:bg-gray-50"
                            >
                              <Eye className="w-4 h-4 mr-2" />
                              Preview extracted pages
                            </Button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="flex gap-4 justify-center">
                    <Button
                      onClick={handleGenerateFromFile}
                      disabled={isGenerating}
                      className="bg-blue-600 hover:bg-blue-700 text-white px-12 py-3 text-base rounded-lg font-semibold"
                    >
                      {isGenerating ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin inline" />
                          Generating MCQs from File...
                        </>
                      ) : (
                        "Generate MCQs from File"
                      )}
                    </Button>
                    <Button
                      onClick={handleReset}
                      variant="outline"
                      className="px-6 py-3 text-base rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 flex items-center"
                    >
                      <RefreshCw className="w-5 h-5 mr-2" />
                      Reset All
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Previous Uploads Section */}
        <Card className="bg-white border border-gray-200">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg font-semibold text-gray-900">Previous Tests</CardTitle>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => refetchTests()}
                  className="text-gray-600 border-gray-300 hover:bg-gray-50"
                  size="sm"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Refresh
                </Button>
                <Button
                  variant="outline"
                  onClick={() => window.location.href = '/mcq-bank'}
                  className="text-gray-600 border-gray-300 hover:bg-gray-50"
                >
                  View All in MCQ Bank
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {displayedTests.length > 0 ? (
              <div className="space-y-4">
                {displayedTests.map((test, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-4 bg-gray-50 border border-gray-200 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div className="text-gray-600 text-sm">
                        {test.createdAt ? new Date(test.createdAt).toLocaleDateString() : 'N/A'}
                      </div>
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-gray-500" />
                        <span className="text-gray-900 font-medium">
                          {test.title}
                        </span>
                      </div>
                      <div className="text-gray-600 text-sm">
                        {test.totalQuestions} questions
                      </div>
                      <div
                        className={`text-xs px-2 py-1 rounded-full ${
                          test.status === "Published"
                            ? "bg-green-100 text-green-700"
                            : test.status === "Draft"
                            ? "bg-yellow-100 text-yellow-700"
                            : "bg-blue-100 text-blue-700"
                        }`}
                      >
                        {test.status}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {test?.uploadedFileInfo?.url && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setCurrentPdfFilename(test?.uploadedFileInfo?.name || 'document.pdf');
                              window.open(test.uploadedFileInfo.url, '_blank');
                            }}
                            className="text-blue-600 hover:text-blue-700 border-gray-300"
                          >
                            <FileText className="w-4 h-4 mr-1" />
                            View File
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              const link = document.createElement('a');
                              link.href = test.uploadedFileInfo.url;
                              link.download = test?.uploadedFileInfo?.name || 'document.pdf';
                              link.click();
                            }}
                            className="text-green-600 hover:text-green-700 border-gray-300"
                          >
                            Download
                          </Button>
                        </>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => window.location.href = `/test-preview/${test._id}`}
                        className="text-blue-600 hover:text-blue-700 border-gray-300"
                      >
                        <Eye className="w-4 h-4 mr-1" />
                        View
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => {
                          const userfrontUrl = import.meta.env.VITE_USERFRONT_URL || 'http://localhost:5001';
                          window.open(`${userfrontUrl}/quiz-attempt?testId=${test._id}`, '_blank');
                        }}
                        disabled={test.status !== "Published" && test.status !== "Active"}
                        className="bg-green-600 hover:bg-green-700 text-white disabled:opacity-50"
                      >
                        <Play className="w-4 h-4 mr-1" />
                        Start Test
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">No previous tests found</p>
                <p className="text-sm text-gray-500">Create some tests to see them here</p>
              </div>
            )}
            {myTests && myTests.length > testsDisplayLimit && (
              <div className="flex justify-center mt-6">
                <Button
                  onClick={handleLoadMoreTests}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg"
                >
                  Load More
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Test Creation Modal */}
      {showTestCreation && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white border border-gray-200 p-6 rounded-xl w-full max-w-md space-y-4 shadow-lg">
            <h3 className="text-xl font-semibold text-gray-900">
              Create New Test
            </h3>
            {/* Test Title Input - Always shown for both text and file upload */}
            <div>
              <label className="block text-sm font-medium mb-2 text-gray-700">
                Test Title *
              </label>
              <input
                type="text"
                value={testTitle}
                onChange={(e) => setTestTitle(e.target.value)}
                placeholder={activeInputTab === "text" ? "Enter test title" : "Enter or edit test title"}
                className="w-full bg-white border border-gray-300 rounded-md px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {activeInputTab !== "text" && fileGeneratedQuestions.length > 0 && fileGeneratedQuestions[0].topic && (
                <p className="text-xs text-gray-500 mt-1">
                  Auto-generated from: {fileGeneratedQuestions[0].topic}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-2 text-gray-700">
                Duration (minutes)
              </label>
              <input
                type="number"
                min="15"
                max="180"
                value={testDuration}
                onChange={(e) =>
                  setTestDuration(parseInt(e.target.value) || 60)
                }
                className="w-full bg-white border border-gray-300 rounded-md px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-md p-3">
              <p className="text-sm text-gray-700 mb-1">
                Selected Questions:{" "}
                {activeInputTab === "text"
                  ? selectedQuestions.length
                  : fileGeneratedSelectedQuestions.length}
              </p>
              {activeInputTab !== "text" && currentS3Url && (
                <p className="text-sm text-gray-700 truncate">
                  File: {currentPdfFilename || 'uploaded.pdf'}
                </p>
              )}
              {activeInputTab !== "text" && fileGeneratedQuestions.length > 0 && (
                <p className="text-sm text-gray-700">
                  Title: {fileGeneratedQuestions[0].topic}
                </p>
              )}
              {/* <p className="text-sm text-gray-700">
                Subject:{" "}
                {activeInputTab === "text"
                  ? subject
                  : fileGeneratedQuestions.length > 0
                  ? fileGeneratedQuestions[0].subject
                  : 'N/A'}
              </p> */}
              <p className="text-sm text-gray-700">
                Difficulty:{" "}
                {activeInputTab === "text"
                  ? difficulty
                  : fileGeneratedQuestions.length > 0
                  ? fileGeneratedQuestions[0].difficulty
                  : 'N/A'}
              </p>
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <Button
                onClick={() => setShowTestCreation(false)}
                variant="outline"
                className="border-gray-300 text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </Button>
              <Button
                onClick={
                  activeInputTab === "text"
                    ? handleCreateTest
                    : handleCreateTestForFileUpload
                }
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                Create Test
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Image Preview Modal */}
      {showImagePreview && pageImages.length > 0 && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white border border-gray-200 p-4 rounded-xl w-full max-w-3xl space-y-3 shadow-lg">
            <div className="flex items-center justify-between">
              <h4 className="text-lg font-semibold text-gray-900">Image Preview</h4>
              <button onClick={() => setShowImagePreview(false)} className="text-gray-600 hover:text-gray-800">
                <X size={18} />
              </button>
            </div>
            <div className="max-h-[70vh] overflow-auto space-y-4">
              {pageImages.map((img, idx) => (
                <div key={idx} className="border border-gray-200 rounded-lg p-2">
                  <div className="text-sm text-gray-600 mb-2">Page {img.pageNumber}{typeof img.questionsFound === 'number' ? ` • Questions: ${img.questionsFound}` : ''}</div>
                  <img src={img.imageUrl} alt={`Page ${img.pageNumber}`} className="w-full rounded" />
                </div>
              ))}
            </div>
            <div className="flex justify-end">
              <Button onClick={() => setShowImagePreview(false)} className="bg-blue-600 hover:bg-blue-700 text-white">
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default McqGenerator;
