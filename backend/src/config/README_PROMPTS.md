# Centralized Prompts System

This document explains how to use the centralized prompts system for managing all AI prompts in one place.

## Overview

All AI prompts are now centralized in `/src/config/prompts.js` for better management, consistency, and maintainability.

## File Structure

```
src/config/
├── prompts.js          # Main prompts configuration
└── README_PROMPTS.md   # This documentation

src/utils/
└── promptExamples.js   # Usage examples
```

## Available Prompt Categories

### 1. MCQ_GENERATION
- `FROM_TEXT` - Generate MCQs from text content
- `FROM_FILE` - Generate MCQs from uploaded files
- `CURRENT_AFFAIRS` - Generate current affairs MCQs

### 2. ANSWER_WRITING
- `EVALUATE_ANSWER` - Evaluate student answers
- `GENERATE_QUESTIONS` - Generate answer writing questions

### 3. STUDY_PLANNING
- `GENERATE_PLAN` - Create personalized study plans
- `GENERATE_ROADMAP` - Create subject-specific roadmaps

### 4. CONTENT_ANALYSIS
- `ANALYZE_CONTENT` - Analyze uploaded content for UPSC relevance

### 5. NEWS_ANALYSIS
- `ANALYZE_NEWS` - Analyze daily news for UPSC preparation

## How to Use

### Basic Usage

```javascript
const { getPrompt } = require('../config/prompts');

// Get a prompt with variables
const prompt = getPrompt('MCQ_GENERATION', 'FROM_TEXT', {
  questionCount: 5,
  subject: 'History',
  difficulty: 'Medium',
  content: 'Your content here...'
});
```

### In Services

```javascript
// In question.service.js
const { getPrompt } = require('../../../config/prompts');

class QuestionService {
  static async generateMCQFromContent(contentData, userId, userRole = 'User') {
    // Get centralized prompt
    const prompt = getPrompt('MCQ_GENERATION', 'FROM_TEXT', {
      questionCount: contentData.numQuestions,
      subject: contentData.subject,
      difficulty: contentData.difficulty,
      content: contentData.sourceContent
    });

    // Use with AI service
    const generatedMCQs = await aiService.generateMCQsWithPrompt(prompt, contentData);
    
    // Process results...
  }
}
```

## Variable Substitution

Prompts support variable substitution using `{variableName}` syntax:

```javascript
// Prompt template
"Generate {questionCount} MCQs on {subject} with {difficulty} difficulty"

// Usage
const prompt = getPrompt('MCQ_GENERATION', 'FROM_TEXT', {
  questionCount: 5,
  subject: 'History',
  difficulty: 'Medium'
});

// Result
"Generate 5 MCQs on History with Medium difficulty"
```

## Adding New Prompts

### 1. Add to prompts.js

```javascript
const PROMPTS = {
  // Existing categories...
  
  NEW_CATEGORY: {
    NEW_PROMPT_TYPE: `Your new prompt template here with {variables}...`
  }
};
```

### 2. Use in your service

```javascript
const prompt = getPrompt('NEW_CATEGORY', 'NEW_PROMPT_TYPE', {
  variables: 'values'
});
```

## Best Practices

### 1. Consistent Naming
- Use UPPERCASE for categories: `MCQ_GENERATION`
- Use UPPERCASE for types: `FROM_TEXT`
- Use camelCase for variables: `{questionCount}`

### 2. Clear Variable Names
```javascript
// Good
{questionCount}, {subject}, {difficulty}

// Bad
{num}, {sub}, {diff}
```

### 3. Comprehensive Prompts
- Include clear instructions
- Specify expected output format
- Provide examples when needed
- Include validation criteria

### 4. Error Handling
```javascript
try {
  const prompt = getPrompt('CATEGORY', 'TYPE', variables);
  // Use prompt...
} catch (error) {
  console.error('Prompt error:', error);
  // Handle error...
}
```

## Examples

See `/src/utils/promptExamples.js` for complete usage examples.

### MCQ Generation Example
```javascript
const prompt = getPrompt('MCQ_GENERATION', 'FROM_TEXT', {
  questionCount: 3,
  subject: 'Geography',
  difficulty: 'Hard',
  content: 'The Himalayas are a mountain range...'
});
```

### Answer Evaluation Example
```javascript
const prompt = getPrompt('ANSWER_WRITING', 'EVALUATE_ANSWER', {
  question: 'Discuss climate change impacts',
  answer: 'Climate change affects...'
});
```

### Study Plan Example
```javascript
const prompt = getPrompt('STUDY_PLANNING', 'GENERATE_PLAN', {
  currentLevel: 'Intermediate',
  hoursPerDay: 8,
  examDate: '2024-06-15',
  weakAreas: 'Economics, Environment',
  strongAreas: 'History, Polity',
  duration: 6
});
```

## Testing Prompts

Run the examples file to test prompts:

```bash
node src/utils/promptExamples.js
```

## Migration Guide

### From Old System
```javascript
// Old way
const prompt = `Generate ${numQuestions} MCQs on ${subject}...`;

// New way
const prompt = getPrompt('MCQ_GENERATION', 'FROM_TEXT', {
  questionCount: numQuestions,
  subject: subject,
  // ... other variables
});
```

### Benefits of Migration
- ✅ Centralized management
- ✅ Consistent formatting
- ✅ Easy updates and maintenance
- ✅ Version control for prompts
- ✅ Reusable across services
- ✅ Better testing and validation

## Troubleshooting

### Common Issues

1. **Prompt not found error**
   ```javascript
   // Check category and type names
   const prompt = getPrompt('MCQ_GENERATION', 'FROM_TEXT', variables);
   ```

2. **Variable not replaced**
   ```javascript
   // Ensure variable names match exactly
   // Prompt: "Generate {questionCount} MCQs"
   // Variables: { questionCount: 5 } ✅
   // Variables: { numQuestions: 5 } ❌
   ```

3. **Missing variables**
   ```javascript
   // Provide all required variables
   const variables = {
     questionCount: 5,
     subject: 'History',
     difficulty: 'Medium',
     content: 'Content here...'
   };
   ```

## Contributing

When adding new prompts:
1. Follow the established patterns
2. Include comprehensive documentation
3. Add usage examples
4. Test thoroughly
5. Update this README if needed

## Support

For questions or issues with the centralized prompts system, please check:
1. This documentation
2. `/src/utils/promptExamples.js` for examples
3. Existing usage in services
4. Contact the development team
