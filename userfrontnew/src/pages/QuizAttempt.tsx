import React, { useEffect, useState } from "react";
import TestResultsDetail from '../components/TestResultsDetail';
import type { TestAttempt, TestResult } from "../services/api";
import { apiService } from "../services/api";

interface Question {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
  difficulty: string;
  explanation?: string;
  topic?: string;
}

interface TestData {
  id: string;
  title: string;
  // subject: string;
  difficulty: string;
  questionCount: number;
  duration: number;
  questions: Question[];
}

const QuizAttempt: React.FC = () => {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<{[key: number]: number}>({});
  const [showEndModal, setShowEndModal] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [testData, setTestData] = useState<TestData | null>(null);
  const [markedForReview, setMarkedForReview] = useState<Set<number>>(new Set());
  const [testSubmitted, setTestSubmitted] = useState(false);
  const [testResults, setTestResults] = useState<TestResult | null>(null);
  const [testAttempt, setTestAttempt] = useState<TestAttempt | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load test data and start attempt
  useEffect(() => {
    const loadTestAndStartAttempt = async () => {
      try {
        // Get testId from URL params
        const urlParams = new URLSearchParams(window.location.search);
        const testId = urlParams.get('testId') || 'test-1';
        
        // Fetch test data from API
        const test = await apiService.getTest(testId);
        
        // Convert API test to local format
        const testData: TestData = {
          id: test._id!,
          title: test.title,
          // subject: test.subject,
          difficulty: test.difficulty,
          questionCount: test.totalQuestions || 0,
          duration: test.duration,
          questions: test.questions?.map((q, index) => ({
            id: q.question._id || q.question.questionId || `q-${index}`,
            question: q.question.questionText,
            // Extract just the option text, remove a), b), c), d) prefixes
            options: q.question.options?.map(option => {
              // Remove "a)", "b)", "c)", "d)" prefixes if they exist
              return option.text.replace(/^[a-d]\)\s*/i, '').trim();
            }) || [],
            correctAnswer: q.question.options?.findIndex(opt => opt.isCorrect) || 0,
            difficulty: q.question.difficulty,
            // subject: q.question.subject
          })) || []
        };
        
        setTestData(testData);
        setTimeLeft(testData.duration * 60);
        
        // Start test attempt
        const attempt = await apiService.startTestAttempt(testId);
        setTestAttempt(attempt);
        
        setLoading(false);
        
      } catch (error) {
        console.error('Error loading test:', error);
        setError(error instanceof Error ? error.message : 'Failed to load test data');
        setLoading(false);
      }
    };

    loadTestAndStartAttempt();
  }, []);

  // Timer effect
  useEffect(() => {
    if (timeLeft > 0 && !testSubmitted) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    } else if (timeLeft === 0 && !testSubmitted) {
      handleSubmitTest();
    }
  }, [timeLeft, testSubmitted]);

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}m ${remainingSeconds}s`;
  };

  const handleAnswerSelect = (answerIndex: number) => {
    setSelectedAnswers(prev => ({
      ...prev,
      [currentQuestionIndex]: answerIndex
    }));
  };

  const handleNextQuestion = () => {
    if (testData && currentQuestionIndex < testData.questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    }
  };

  const handlePreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  };

  const handleMarkForReview = () => {
    setMarkedForReview(prev => {
      const newSet = new Set(prev);
      if (newSet.has(currentQuestionIndex)) {
        newSet.delete(currentQuestionIndex);
      } else {
        newSet.add(currentQuestionIndex);
      }
      return newSet;
    });
  };

  const handleClearAnswer = () => {
    setSelectedAnswers(prev => {
      const newAnswers = { ...prev };
      delete newAnswers[currentQuestionIndex];
      return newAnswers;
    });
  };

  const handleSubmitTest = async () => {
    if (!testData) return;

    let correctCount = 0;
    const detailedResults = testData.questions.map((question, index) => {
      const userAnswer = selectedAnswers[index];
      const isCorrect = userAnswer === question.correctAnswer;
      if (isCorrect) correctCount++;

      return {
        questionIndex: index,
        question: question.question,
        userAnswer,
        correctAnswer: question.correctAnswer,
        isCorrect,
        options: question.options.map((optionText, optionIndex) => ({
          text: optionText,
          isCorrect: optionIndex === question.correctAnswer
        })),
        topic: question.topic || 'General',
        difficulty: question.difficulty || 'Medium',
        explanation: question.explanation || 'No explanation available'
      };
    });

    const timeTaken = testData.duration * 60 - timeLeft;
    const score = (correctCount / testData.questions.length) * 100;

    try {
      // Save test attempt if we have one
      if (testAttempt) {
        const updatedAttempt: TestAttempt = {
          ...testAttempt,
          answers: selectedAnswers,
          markedForReview: Array.from(markedForReview),
          endTime: new Date().toISOString(),
          score,
          totalQuestions: testData.questions.length,
          correctAnswers: correctCount,
          status: 'Completed'
        };

        await apiService.saveTestAttempt(updatedAttempt);
      }

      // Create and save test result
      const attemptId = testAttempt?.attemptId || testAttempt?._id;
      if (!attemptId) {
        throw new Error('No valid attempt ID found');
      }

      const resultData = {
        answers: selectedAnswers,
        markedForReview: Array.from(markedForReview),
        timeTaken,
        detailedResults: detailedResults,
        totalQuestions: testData.questions.length,
        correctAnswers: correctCount,
        incorrectAnswers: Object.keys(selectedAnswers).length - correctCount,
        unattempted: testData.questions.length - Object.keys(selectedAnswers).length,
        percentage: score
      };

      const savedResult = await apiService.submitTestAttempt(attemptId, resultData);
      setTestResults(savedResult);
      setTestSubmitted(true);

    } catch (error) {
      console.error('Error submitting test:', error);
      
      // Fallback to local results if API fails
      const localResults: TestResult = {
        id: 'local-result',
        attemptId: testAttempt?.attemptId || 'mock-attempt',
        testId: testData.id,
        testTitle: testData.title, // ADD THIS LINE
        userId: 'user_1',
        score: correctCount,
        percentage: score,
        totalQuestions: testData.questions.length,
        correctAnswers: correctCount,
        incorrectAnswers: Object.keys(selectedAnswers).length - correctCount,
        unattempted: testData.questions.length - Object.keys(selectedAnswers).length,
        timeTaken,
        detailedResults,
        completedAt: new Date().toISOString()
      };

      setTestResults(localResults);
      setTestSubmitted(true);
    }
  };

  const getQuestionStatus = (index: number) => {
    if (selectedAnswers[index] !== undefined) {
      return markedForReview.has(index) ? 'answered-review' : 'answered';
    } else if (markedForReview.has(index)) {
      return 'review';
    } else if (index === currentQuestionIndex) {
      return 'current';
    }
    return 'unanswered';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B0B23] text-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p>Loading test...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#0B0B23] text-white flex items-center justify-center">
        <div className="text-center max-w-md">
          <div className="text-red-500 text-6xl mb-4">⚠️</div>
          <h2 className="text-xl font-bold mb-4">Failed to Load Test</h2>
          <p className="text-gray-300 mb-6">{error}</p>
          <div className="space-y-3">
            <button 
              onClick={() => window.location.reload()}
              className="bg-blue-600 hover:bg-blue-700 px-6 py-2 rounded-lg font-medium w-full"
            >
              Try Again
            </button>
            <button 
              onClick={() => window.history.back()}
              className="bg-gray-600 hover:bg-gray-700 px-6 py-2 rounded-lg font-medium w-full"
            >
              Go Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!testData) {
    return (
      <div className="min-h-screen bg-[#0B0B23] text-white flex items-center justify-center">
        <div className="text-center">
          <div className="text-yellow-500 text-6xl mb-4">📝</div>
          <h2 className="text-xl font-bold mb-4">No Test Data</h2>
          <p className="text-gray-300 mb-6">Unable to load test data. Please try again.</p>
          <button 
            onClick={() => window.history.back()}
            className="bg-gray-600 hover:bg-gray-700 px-6 py-2 rounded-lg font-medium"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  if (testSubmitted && testResults) {
    return (
      <TestResultsDetail
        testResult={{
          ...testResults,
          testTitle: testData?.title || `Test #${testData?.id}`,
          percentage: testResults.score
        }}
        onBack={() => window.location.href = '/'}
        onRetakeTest={() => window.location.href = '/mcq-generator'}
      />
    );
  }

  const currentQuestion = testData.questions[currentQuestionIndex];

  return (
    <div className="min-h-screen bg-[#0B0B23] text-white p-6 flex flex-col gap-6">
      {/* Top Bar */}
      <div className="flex justify-between items-center text-sm">
        <div>
          <p className="font-medium">Test: {testData.title}</p>
        </div>
        <div className="flex items-center gap-6">
          <p className="text-gray-400">
            Time Left: <span className={`text-white ${timeLeft < 300 ? 'text-red-400' : ''}`}>
              {formatTime(timeLeft)}
            </span>
          </p>
          <button
            onClick={() => setShowEndModal(true)}
            className="bg-red-500 hover:bg-red-600 px-4 py-2 rounded-lg text-white font-medium"
          >
            End Test Early
          </button>
        </div>
      </div>

      {/* Question Card */}
      <div className="flex gap-6">
        <div className="flex-1 bg-[#111132] rounded-xl p-6 space-y-4">
          <p className="text-sm text-gray-400">Question {currentQuestionIndex + 1} of {testData.questions.length}</p>
          <div 
            className="text-lg font-medium whitespace-pre-line question-content"
            dangerouslySetInnerHTML={{ __html: currentQuestion.question }}
          />

          {/* Options */}
          <div className="space-y-3">
            {currentQuestion.options.map((option, index) => (
              <div
                key={index}
                onClick={() => handleAnswerSelect(index)}
                className={`p-5 rounded-lg border cursor-pointer transition ${
                  selectedAnswers[currentQuestionIndex] === index
                    ? "border-blue-500 bg-blue-500/20"
                    : "border-gray-600 hover:border-gray-400"
                }`}
              >
                <span className="font-semibold mr-2">{String.fromCharCode(65 + index)}.</span>
                {option}
              </div>
            ))}
          </div>

          <button 
            onClick={handleClearAnswer}
            className="text-sm text-blue-400 cursor-pointer hover:underline"
          >
            Clear Answer
          </button>
        </div>

        {/* Question Navigation */}
        <div className="w-80 bg-[#111132] rounded-xl p-4">
          <h3 className="font-medium mb-4">Question Palette</h3>
          <div className="grid grid-cols-5 gap-2 mb-4">
            {testData.questions.map((_, index) => {
              const status = getQuestionStatus(index);
              return (
                <div
                  key={index}
                  onClick={() => setCurrentQuestionIndex(index)}
                  className={`w-12 h-10 flex items-center justify-center rounded cursor-pointer text-sm font-medium ${
                    status === 'current' ? 'bg-blue-500' :
                    status === 'answered' ? 'bg-green-500' :
                    status === 'answered-review' ? 'bg-orange-500' :
                    status === 'review' ? 'bg-yellow-500' :
                    'bg-gray-700'
                  }`}
                >
                  {index + 1}
                </div>
              );
            })}
          </div>
          
          {/* Legend */}
          <div className="text-xs space-y-1 mb-4">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-green-500 rounded"></div>
              <span>Answered</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-orange-500 rounded"></div>
              <span>Answered & Marked</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-yellow-500 rounded"></div>
              <span>Marked for Review</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-gray-700 rounded"></div>
              <span>Not Attempted</span>
              </div>
          </div>

          <div className="flex justify-center">
            <button 
              onClick={() => setShowEndModal(true)}
              className="bg-gradient-to-r from-pink-500 to-purple-500 px-6 py-2 rounded-lg font-medium w-full"
            >
              Submit Test
            </button>
          </div>
        </div>
      </div>

      {/* Navigation Buttons */}
      <div className="flex justify-between">
        <button 
          onClick={handlePreviousQuestion}
          disabled={currentQuestionIndex === 0}
          className="bg-[#111132] px-6 py-2 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Previous
        </button>
        <div className="flex gap-4">
          <button 
            onClick={handleMarkForReview}
            className={`px-6 py-2 rounded-lg ${
              markedForReview.has(currentQuestionIndex) 
                ? 'bg-yellow-600 hover:bg-yellow-700' 
                : 'bg-[#111132] hover:bg-gray-700'
            }`}
          >
            {markedForReview.has(currentQuestionIndex) ? 'Unmark Review' : 'Mark for Review'}
          </button>
          <button 
            onClick={handleNextQuestion}
            disabled={currentQuestionIndex === testData.questions.length - 1}
            className="bg-[#111132] px-6 py-2 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>
      </div>

      {/* End Test Modal */}
      {showEndModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-[#111132] p-6 rounded-xl w-96 space-y-4">
            <h3 className="text-lg font-medium">Submit Test?</h3>
            <div className="space-y-2 text-sm">
              <p className="text-gray-400">
                Are you sure you want to submit the test? 
              </p>
              <div className="bg-[#0B0B23] p-3 rounded">
                <p>Answered: {Object.keys(selectedAnswers).length} / {testData.questions.length}</p>
                <p>Marked for Review: {markedForReview.size}</p>
                <p>Time Remaining: {formatTime(timeLeft)}</p>
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowEndModal(false)}
                className="bg-gray-700 hover:bg-gray-600 px-4 py-2 rounded-lg transition-colors"
              >
                Continue Test
              </button>
              <button 
                onClick={handleSubmitTest}
                className="bg-red-500 hover:bg-red-600 px-4 py-2 rounded-lg transition-colors"
              >
                Submit Test
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default QuizAttempt;
