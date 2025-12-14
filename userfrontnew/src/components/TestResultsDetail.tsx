import {
  AlertCircle,
  ArrowLeft,
  CheckCircle,
  Clock,
  Trophy,
  XCircle
} from 'lucide-react';
import React, { useState } from 'react';

interface QuestionResult {
  questionIndex: number;
  question: string;
  userAnswer?: number;
  correctAnswer: number;
  isCorrect: boolean;
  options: { text: string; isCorrect: boolean }[];
  // subject?: string;
  difficulty?: string;
  explanation?: string;
  topic?: string;
}

interface TestResultsDetailProps {
  testResult: {
    id?: string;
    attemptId: string;
    testId: string;
    testTitle?: string;
    userId: string;
    score: number;
    percentage: number;
    totalQuestions: number;
    correctAnswers: number;
    incorrectAnswers: number;
    unattempted: number;
    timeTaken: number;
    detailedResults: QuestionResult[];
    completedAt: string;
    // subjectWiseScore?: any;
    difficultyWiseScore?: any;
  };
  onBack?: () => void;
  onRetakeTest?: () => void;
}

const TestResultsDetail: React.FC<TestResultsDetailProps> = ({ 
  testResult, 
  onBack, 
  // onRetakeTest 
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  const questionsPerPage = 10;
  const totalPages = Math.ceil(testResult.detailedResults.length / questionsPerPage);

  const indexOfLastQuestion = currentPage * questionsPerPage;
  const indexOfFirstQuestion = indexOfLastQuestion - questionsPerPage;
  const currentQuestions = testResult.detailedResults.slice(indexOfFirstQuestion, indexOfLastQuestion);

  const paginate = (pageNumber: number) => setCurrentPage(pageNumber);

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}m ${remainingSeconds}s`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getScoreColor = (percentage: number) => {
    if (percentage >= 80) return 'text-green-600';
    if (percentage >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };
  
  const getQuestionIconAndColor = (result: QuestionResult) => {
    if (result.userAnswer === undefined) {
      return { icon: AlertCircle, color: 'text-yellow-600', bgColor: 'bg-yellow-100', borderColor: 'border-yellow-300' };
    }
    return result.isCorrect ? 
      { icon: CheckCircle, color: 'text-green-600', bgColor: 'bg-green-100', borderColor: 'border-green-300' } : 
      { icon: XCircle, color: 'text-red-600', bgColor: 'bg-red-100', borderColor: 'border-red-300' };
  };

  return (
    <div className="min-h-screen bg-[#0B0B23] text-white p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header and Test Info */}
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-4">
            {onBack && (
              <button
                onClick={onBack}
                className="p-2 hover:bg-[#111132] rounded-full transition-colors"
              >
                <ArrowLeft className="w-6 h-6 text-gray-300" />
              </button>
            )}
            <div>
              <h1 className="text-2xl font-bold">{testResult.testTitle || `Test Results`}</h1>
              <p className="text-gray-400">Completed on {formatDate(testResult.completedAt)}</p>
            </div>
          </div>
          {/* {onRetakeTest && (
            <button
              onClick={onRetakeTest}
              className="px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 hover:opacity-90 transition-opacity rounded-xl font-medium flex items-center gap-2"
            >
              <Play className="w-4 h-4" />
              Retake Test
            </button>
          )} */}
        </div>

        {/* Overall Performance Summary */}
        <div className="bg-white rounded-2xl p-8 border border-gray-200 text-gray-800 shadow-xl">
          <div className="flex items-center justify-center mb-6">
            <Trophy className="w-10 h-10 text-yellow-500" />
          </div>
          <div className="flex flex-col items-center">
            <span className={`text-7xl font-extrabold ${getScoreColor(testResult.percentage)}`}>
              {testResult.percentage.toFixed(0)}%
            </span>
            <span className="text-xl font-medium text-gray-600">Your Score</span>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-8 text-center">
            <div className="flex flex-col items-center">
              <span className="text-3xl font-bold text-green-600 flex items-center">
                <CheckCircle className="w-5 h-5 mr-1" /> {testResult.correctAnswers}
              </span>
              <span className="text-sm text-gray-600 mt-1">Correct Answers</span>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-3xl font-bold text-red-600 flex items-center">
                <XCircle className="w-5 h-5 mr-1" /> {testResult.incorrectAnswers}
              </span>
              <span className="text-sm text-gray-600 mt-1">Incorrect Answers</span>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-3xl font-bold text-yellow-600 flex items-center">
                <AlertCircle className="w-5 h-5 mr-1" /> {testResult.unattempted}
              </span>
              <span className="text-sm text-gray-600 mt-1">Skipped Questions</span>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-3xl font-bold text-blue-600 flex items-center">
                <Clock className="w-5 h-5 mr-1" /> {formatTime(testResult.timeTaken)}
              </span>
              <span className="text-sm text-gray-600 mt-1">Time Spent</span>
            </div>
          </div>
        </div>

        {/* Question-wise Analysis */}
        <div className="bg-white rounded-2xl p-8 border border-gray-200 text-gray-800 shadow-xl">
          <h2 className="text-xl font-bold">Question-wise Analysis</h2>
          <p className="text-gray-600 text-sm mb-6">Review each question with explanations</p>
          
          <div className="space-y-8">
            {currentQuestions.map((result) => {
              // const { icon: StatusIcon, color: statusColor, bgColor, borderColor } = getQuestionIconAndColor(result);
              const { bgColor, borderColor } = getQuestionIconAndColor(result);
              return (
                <div 
                  key={result.questionIndex} 
                  className={`p-6 border rounded-xl space-y-4 shadow-sm ${bgColor} ${borderColor}`}
                >
                  {/* Question Header */}
                  <div className="flex items-start gap-4">
                    <div className="flex items-center gap-3">
                      <div className="bg-gray-100 text-gray-800 px-3 py-1 rounded-full text-sm font-bold">
                        Q{result.questionIndex + 1}
                      </div>
                      {/* <StatusIcon className={`w-6 h-6 ${statusColor} flex-shrink-0`} /> */}
                    </div>
                    <div className="flex-1">
                      <p className="font-bold text-lg leading-relaxed whitespace-pre-line">{result.question}</p>
                      {/* <div className="flex flex-wrap gap-2 mt-2">
                         {result.subject && (
                          <span className="bg-purple-600 text-white px-2 py-1 rounded-full text-xs">
                            {result.subject}
                          </span>
                        )}
                      </div> */}
                    </div>
                  </div>

                  {/* Options */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                    {result.options.map((option, optIndex) => {
                      const isUserAnswer = result.userAnswer === optIndex;
                      const isCorrectAnswer = option.isCorrect;
                      
                      const optionClass = isCorrectAnswer && !isUserAnswer ? 
                        "bg-green-100 border-2 border-green-400" :
                        isUserAnswer && !isCorrectAnswer ?
                        "bg-white border-2 border-red-400" : isCorrectAnswer && isUserAnswer ?
                        "bg-white border-2 text-green-800 font-bold border-green-400" :
                        "bg-gray-100 border-2 border-gray-300 hover:bg-gray-200";

                      const textColor = isCorrectAnswer && !isUserAnswer ? 
                        "font-bold text-green-700" :
                        isUserAnswer && !isCorrectAnswer ?
                        "font-bold text-red-700" : isCorrectAnswer && isUserAnswer ?
                        "text-green-700 font-bold border-green-400" :
                        "text-gray-700 font-medium";

                      return (
                        <div 
                          key={optIndex} 
                          className={`flex items-center justify-between p-4 rounded-lg border transition-colors ${optionClass}`}
                        >
                          <span className={`${textColor}`}>
                            {String.fromCharCode(65 + optIndex)}. {option.text}
                          </span>
                          {isCorrectAnswer && <CheckCircle className="w-5 h-5 text-green-600" />}
                          {isUserAnswer && !isCorrectAnswer && <XCircle className="w-5 h-5 text-red-600" />}
                        </div>
                      );
                    })}
                  </div>

                  {/* Explanation */}
                  {result.explanation && (
                    <div className="bg-white rounded-xl p-4 border border-gray-200 mt-4">
                      <h4 className="font-semibold text-gray-800 mb-2">Explanation:</h4>
                      <p className="text-gray-800 font-medium text-base leading-relaxed">{result.explanation}</p>
                      <p className="text-sm text-gray-600 font-medium mt-2">
                        {/* Subject: {result.subject}  */}
                        <span className='font-bold'>• Topic:</span> {result.topic}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-center items-center space-x-4 mt-8">
              <button
                onClick={() => paginate(currentPage - 1)}
                disabled={currentPage === 1}
                className="px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded-lg text-gray-800 disabled:opacity-50 transition-colors"
              >
                Previous
              </button>
              <span className="text-sm text-gray-800">
                Page {currentPage} of {totalPages}
              </span>
              <button
                onClick={() => paginate(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded-lg text-gray-800 disabled:opacity-50 transition-colors"
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TestResultsDetail;
