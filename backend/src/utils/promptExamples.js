/**
 * Examples of how to use the centralized prompts system
 */

const { getPrompt } = require('../config/prompts');

// Example 1: Generate MCQs from text content
const generateMCQFromText = () => {
  const prompt = getPrompt('MCQ_GENERATION', 'FROM_TEXT', {
    questionCount: 5,
    subject: 'History',
    difficulty: 'Medium',
    content: 'The Mughal Empire was founded by Babur in 1526...'
  });
  
  console.log('MCQ Generation Prompt:', prompt);
  return prompt;
};

// Example 2: Generate current affairs MCQs
const generateCurrentAffairsMCQ = () => {
  const prompt = getPrompt('MCQ_GENERATION', 'CURRENT_AFFAIRS', {
    questionCount: 3,
    subject: 'Current Affairs',
    difficulty: 'Hard',
    timeframe: 'last 3 months',
    topics: 'government policies, international relations, economic reforms'
  });
  
  console.log('Current Affairs MCQ Prompt:', prompt);
  return prompt;
};

// Example 3: Evaluate an answer
const evaluateAnswer = () => {
  const prompt = getPrompt('ANSWER_WRITING', 'EVALUATE_ANSWER', {
    question: 'Discuss the impact of globalization on Indian agriculture.',
    answer: 'Globalization has both positive and negative impacts on Indian agriculture...'
  });
  
  console.log('Answer Evaluation Prompt:', prompt);
  return prompt;
};

// Example 4: Generate study plan
const generateStudyPlan = () => {
  const prompt = getPrompt('STUDY_PLANNING', 'GENERATE_PLAN', {
    currentLevel: 'Beginner',
    hoursPerDay: 6,
    examDate: '2024-06-15',
    weakAreas: 'History, Geography',
    strongAreas: 'Current Affairs, Polity',
    studyStyle: 'Visual learner',
    duration: 12,
    focusAreas: 'Prelims preparation',
    stage: 'Foundation'
  });
  
  console.log('Study Plan Prompt:', prompt);
  return prompt;
};

// Example 5: Analyze news content
const analyzeNews = () => {
  const prompt = getPrompt('NEWS_ANALYSIS', 'ANALYZE_NEWS', {
    newsContent: 'The government announced new agricultural reforms...',
    date: '2024-01-15'
  });
  
  console.log('News Analysis Prompt:', prompt);
  return prompt;
};

// Export examples for testing
module.exports = {
  generateMCQFromText,
  generateCurrentAffairsMCQ,
  evaluateAnswer,
  generateStudyPlan,
  analyzeNews
};

// If running this file directly, show examples
if (require.main === module) {
  console.log('=== Centralized Prompts Examples ===\n');
  
  console.log('1. MCQ from Text:');
  generateMCQFromText();
  
  console.log('\n2. Current Affairs MCQ:');
  generateCurrentAffairsMCQ();
  
  console.log('\n3. Answer Evaluation:');
  evaluateAnswer();
  
  console.log('\n4. Study Plan Generation:');
  generateStudyPlan();
  
  console.log('\n5. News Analysis:');
  analyzeNews();
}
