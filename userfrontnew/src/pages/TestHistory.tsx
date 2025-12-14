import { BarChart3, Calendar, Clock, Eye, RefreshCw, Trophy } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import TestResultsDetail from '../components/TestResultsDetail';
import { useAuth } from '../contexts/AuthContext';
import { apiService, type TestResult } from '../services/api';

const TestHistory: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedResult, setSelectedResult] = useState<TestResult | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'detail'>('list');

  useEffect(() => {
    if (isAuthenticated && user) {
      loadTestHistory();
    }
  }, [isAuthenticated, user]);

  const loadTestHistory = async () => {
    try {
      setLoading(true);
      const results = await apiService.getUserTestResults();
      setTestResults(results);
    } catch (error) {
      console.error('Error loading test history:', error);
      
      // Mock data for demonstration
      const mockResults: TestResult[] = [
        {
          id: 'result_1',
          attemptId: 'attempt_1',
          testId: 'test_1',
          testTitle: 'Mock Test 1',  // Add this line
          userId: user!.id,
          score: 8,
          percentage: 80,
          totalQuestions: 10,
          correctAnswers: 8,
          incorrectAnswers: 2,
          unattempted: 0,
          timeTaken: 900,
          detailedResults: [],
          completedAt: '2024-01-15T10:30:00Z'
        },
        {
          id: 'result_2',
          attemptId: 'attempt_2',
          testId: 'test_2',
          userId: user!.id,
          testTitle: 'Mock Test 2',  // Add this line
          score: 6,
          percentage: 60,
          totalQuestions: 10,
          correctAnswers: 6,
          incorrectAnswers: 3,
          unattempted: 1,
          timeTaken: 1200,
          detailedResults: [],
          completedAt: '2024-01-14T14:20:00Z'
        }
      ];
      
      setTestResults(mockResults);
    } finally {
      setLoading(false);
    }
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

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}m ${remainingSeconds}s`;
  };

  const getScoreColor = (percentage: number) => {
    if (percentage >= 80) return 'text-green-400';
    if (percentage >= 60) return 'text-yellow-400';
    return 'text-red-400';
  };

  const getScoreBadgeColor = (percentage: number) => {
    if (percentage >= 80) return 'bg-green-900 text-green-300 border-green-600';
    if (percentage >= 60) return 'bg-yellow-900 text-yellow-300 border-yellow-600';
    return 'bg-red-900 text-red-300 border-red-600';
  };

  const handleViewDetails = async (result: TestResult) => {
    try {
      // Load detailed results if not already loaded
      let detailedResult = result;
      if (!result.detailedResults || result.detailedResults.length === 0) {
        detailedResult = await apiService.getTestResult(result.attemptId);
      }
      setSelectedResult(detailedResult);
      setViewMode('detail');
    } catch (error) {
      console.error('Error loading detailed results:', error);
      // Even if loading fails, show what we have
      setSelectedResult(result);
      setViewMode('detail');
    }
  };

  const handleRetakeTest = (testId: string) => {
    window.location.href = `/quiz-attempt?testId=${testId}`;
  };

  // Show detailed view if selected
  if (viewMode === 'detail' && selectedResult) {
    return (
      <TestResultsDetail
        testResult={selectedResult}
        onBack={() => {
          setViewMode('list');
          setSelectedResult(null);
        }}
        onRetakeTest={() => handleRetakeTest(selectedResult.testId)}
      />
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#0B0A1F] text-white flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Login Required</h1>
          <p className="text-gray-400">Please login to view your test history.</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B0A1F] text-white flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-4" />
          <p>Loading your test history...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0A1F] text-white p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Test History</h1>
          <p className="text-gray-400">Review your past test attempts and performance</p>
        </div>

        {/* Stats Overview */}
        {testResults.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-[#141333] rounded-xl p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-400">Total Tests</p>
                  <p className="text-2xl font-bold">{testResults.length}</p>
                </div>
                <BarChart3 className="w-8 h-8 text-blue-400" />
              </div>
            </div>
            
            <div className="bg-[#141333] rounded-xl p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-400">Average Score</p>
                  <p className="text-2xl font-bold">
                    {Math.round(testResults.reduce((acc, result) => acc + result.percentage, 0) / testResults.length)}%
                  </p>
                </div>
                <Trophy className="w-8 h-8 text-yellow-400" />
              </div>
            </div>
            
            <div className="bg-[#141333] rounded-xl p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-400">Best Score</p>
                  <p className="text-2xl font-bold text-green-400">
                    {Math.max(...testResults.map(r => r.percentage))}%
                  </p>
                </div>
                <Trophy className="w-8 h-8 text-green-400" />
              </div>
            </div>
            
            <div className="bg-[#141333] rounded-xl p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-400">Total Time</p>
                  <p className="text-2xl font-bold">
                    {formatTime(testResults.reduce((acc, result) => acc + result.timeTaken, 0))}
                  </p>
                </div>
                <Clock className="w-8 h-8 text-purple-400" />
              </div>
            </div>
          </div>
        )}

        {/* Test Results List */}
        {testResults.length === 0 ? (
          <div className="bg-[#141333] rounded-xl p-8 text-center">
            <BarChart3 className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">No test history yet</h3>
            <p className="text-gray-400 mb-4">Take your first test to see results here</p>
            <button
              onClick={() => window.location.href = '/mcq-generator'}
              className="px-6 py-2 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg font-medium hover:opacity-90 transition-opacity"
            >
              Generate Test
            </button>
          </div>
        ) : (
          <div className="bg-[#141333] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-[#0B0A1F]">
                  <tr>
                    <th className="text-left py-4 px-6">Test</th>
                    <th className="text-left py-4 px-6">Date</th>
                    <th className="text-left py-4 px-6">Score</th>
                    <th className="text-left py-4 px-6">Questions</th>
                    <th className="text-left py-4 px-6">Time Taken</th>
                    <th className="text-left py-4 px-6">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {testResults.map((result, index) => (
                    <tr key={result.id} className="border-b border-gray-700 hover:bg-gray-800/50">
                      <td className="py-4 px-6">
                        <div>
                          <p className="font-medium">Test #{index + 1}</p>
                          <p className="text-sm text-gray-400">ID: {result.testId}</p>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center text-sm text-gray-400">
                          <Calendar className="w-4 h-4 mr-2" />
                          {formatDate(result.completedAt)}
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center space-x-2">
                          <span className={`text-2xl font-bold ${getScoreColor(result.percentage)}`}>
                            {result.percentage}%
                          </span>
                          <span className={`px-2 py-1 text-xs rounded-full border ${getScoreBadgeColor(result.percentage)}`}>
                            {result.correctAnswers}/{result.totalQuestions}
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="text-sm">
                          <div className="text-green-400">✓ {result.correctAnswers} Correct</div>
                          <div className="text-red-400">✗ {result.incorrectAnswers} Wrong</div>
                          {result.unattempted > 0 && (
                            <div className="text-yellow-400">- {result.unattempted} Skipped</div>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center text-sm text-gray-400">
                          <Clock className="w-4 h-4 mr-2" />
                          {formatTime(result.timeTaken)}
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex space-x-2">
                          <button
                            onClick={() => handleViewDetails(result)}
                            className="px-3 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-sm font-medium transition-colors flex items-center shadow-lg hover:shadow-xl"
                            title="View Detailed Results"
                          >
                            <Eye className="w-4 h-4 mr-1" />
                            View Details
                          </button>
                          <button
                            onClick={() => handleRetakeTest(result.testId)}
                            className="px-3 py-2 bg-green-600 hover:bg-green-700 rounded-lg text-sm font-medium transition-colors shadow-lg hover:shadow-xl"
                            title="Retake This Test"
                          >
                            Retake
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default TestHistory;
