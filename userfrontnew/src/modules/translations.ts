export type Language = 'English' | 'Hindi';

// Translation keys and their values
export const translations = {
  // Common UI elements
  'common.loading': {
    English: 'Loading...',
    Hindi: 'लोड हो रहा है...'
  },
  'common.error': {
    English: 'Error',
    Hindi: 'त्रुटि'
  },
  'common.success': {
    English: 'Success',
    Hindi: 'सफलता'
  },
  'common.warning': {
    English: 'Warning',
    Hindi: 'चेतावनी'
  },
  'common.info': {
    English: 'Info',
    Hindi: 'जानकारी'
  },
  'common.save': {
    English: 'Save',
    Hindi: 'सहेजें'
  },
  'common.cancel': {
    English: 'Cancel',
    Hindi: 'रद्द करें'
  },
  'common.delete': {
    English: 'Delete',
    Hindi: 'हटाएं'
  },
  'common.edit': {
    English: 'Edit',
    Hindi: 'संपादित करें'
  },
  'common.close': {
    English: 'Close',
    Hindi: 'बंद करें'
  },
  'common.next': {
    English: 'Next',
    Hindi: 'अगला'
  },
  'common.previous': {
    English: 'Previous',
    Hindi: 'पिछला'
  },
  'common.submit': {
    English: 'Submit',
    Hindi: 'जमा करें'
  },
  'common.upload': {
    English: 'Upload',
    Hindi: 'अपलोड करें'
  },
  'common.download': {
    English: 'Download',
    Hindi: 'डाउनलोड करें'
  },
  'common.view': {
    English: 'View',
    Hindi: 'देखें'
  },
  'common.generate': {
    English: 'Generate',
    Hindi: 'उत्पन्न करें'
  },
  'common.evaluate': {
    English: 'Evaluate',
    Hindi: 'मूल्यांकन करें'
  },
  'common.select': {
    English: 'Select',
    Hindi: 'चुनें'
  },
  'common.all': {
    English: 'All',
    Hindi: 'सभी'
  },
  'common.none': {
    English: 'None',
    Hindi: 'कोई नहीं'
  },
  'common.language': {
    English: 'Language',
    Hindi: 'भाषा'
  },
  'common.yes': {
    English: 'Yes',
    Hindi: 'हाँ'
  },
  // Navigation
  'nav.home': {
    English: 'Home',
    Hindi: 'होम'
  },
  'nav.mcq': {
    English: 'MCQ',
    Hindi: 'MCQ'
  },
  'nav.answerWriting': {
    English: 'Answer Writing',
    Hindi: 'उत्तर लेखन'
  },
  'nav.dailyNews': {
    English: 'Daily News',
    Hindi: 'दैनिक समाचार'
  },
  'nav.studyRoadmap': {
    English: 'Study Roadmap',
    Hindi: 'अध्ययन रोडमैप'
  },
  'nav.testHistory': {
    English: 'Test History',
    Hindi: 'टेस्ट इतिहास'
  },

  // MCQ Generator specific
  'mcq.title': {
    English: 'MCQ Generator',
    Hindi: 'MCQ जेनरेटर'
  },
  'mcq.description': {
    English: 'Upload your study materials or write a topic to generate any kind of questions',
    Hindi: 'अपनी अध्ययन सामग्री अपलोड करें या प्रश्न उत्पन्न करने के लिए एक विषय लिखें'
  },
  'mcq.loginRequired': {
    English: 'Please login to generate and save MCQs to your account',
    Hindi: 'कृपया अपने खाते में MCQ उत्पन्न करने और सहेजने के लिए लॉगिन करें'
  },
  'mcq.textInput': {
    English: 'Text Input',
    Hindi: 'टेक्स्ट इनपुट'
  },
  'mcq.selectLanguage': {
    English: 'Select Language for MCQ Generation',
    Hindi: 'MCQ उत्पादन के लिए भाषा चुनें'
  },
  'mcq.fileUpload': {
    English: 'File Upload',
    Hindi: 'फ़ाइल अपलोड'
  },
  'mcq.enterText': {
    English: 'Enter your text content here...',
    Hindi: 'अपना टेक्स्ट यहाँ दर्ज करें...'
  },
  'mcq.selectFile': {
    English: 'Select File',
    Hindi: 'फ़ाइल चुनें'
  },
  'mcq.dragDrop': {
    English: 'Click to upload or drag & drop',
    Hindi: 'अपलोड करने के लिए क्लिक करें या खींचें और छोड़ें'
  },
  'mcq.supportedFormats': {
    English: 'Supported formats: PDF, DOCX, PNG, JPG (Max size: 30MB)',
    Hindi: 'समर्थित प्रारूप: PDF, DOCX, PNG, JPG (अधिकतम आकार: 30MB)'
  },
  'mcq.generateQuestions': {
    English: 'Generate MCQs',
    Hindi: 'MCQ उत्पन्न करें'
  },
  'mcq.writeTopic': {
    English: 'Text Input',
    Hindi: 'टेक्स्ट इनपुट'
  },
  'mcq.writeTopicPrompt': {
    English: 'Please write your topic as a prompt *',
    Hindi: 'कृपया अपना विषय एक प्रॉम्प्ट के रूप में लिखें *'
  },
  'mcq.numberOfQuestions': {
    English: 'Number of Questions',
    Hindi: 'प्रश्नों की संख्या'
  },
  'mcq.difficulty': {
    English: 'Difficulty',
    Hindi: 'कठिनाई'
  },
  'mcq.easy': {
    English: 'Easy',
    Hindi: 'आसान'
  },
  'mcq.medium': {
    English: 'Medium',
    Hindi: 'मध्यम'
  },
  'mcq.hard': {
    English: 'Hard',
    Hindi: 'कठिन'
  },
  'mcq.topic': {
    English: 'Topic',
    Hindi: 'विषय'
  },
  'mcq.subject': {
    English: 'Subject',
    Hindi: 'विषय'
  },
  'mcq.previousUploads': {
    English: 'Previous Uploads',
    Hindi: 'पिछले अपलोड'
  },
  'mcq.noUploads': {
    English: 'No previous uploads found.',
    Hindi: 'कोई पिछला अपलोड नहीं मिला।'
  },
  'mcq.takeTest': {
    English: 'Take Test',
    Hindi: 'टेस्ट दें'
  },
  'mcq.viewResults': {
    English: 'View Results',
    Hindi: 'परिणाम देखें'
  },
  'mcq.viewFile': {
    English: 'View File',
    Hindi: 'फ़ाइल देखें'
  },
  'mcq.createTest': {
    English: 'Create Test',
    Hindi: 'टेस्ट बनाएं'
  },
  'mcq.testTitle': {
    English: 'Test Title',
    Hindi: 'टेस्ट शीर्षक'
  },
  'mcq.testDuration': {
    English: 'Duration (minutes)',
    Hindi: 'अवधि (मिनट)'
  },
  'mcq.selectQuestions': {
    English: 'Select Questions',
    Hindi: 'प्रश्न चुनें'
  },
  'mcq.generatedQuestions': {
    English: 'Generated Questions',
    Hindi: 'उत्पन्न प्रश्न'
  },
  'mcq.generatingQuestions': {
    English: 'Generating Questions',
    Hindi: 'प्रश्न उत्पन्न हो रहे हैं'
  },
  'mcq.selectAll': {
    English: 'Select All',
    Hindi: 'सभी चुनें'
  },
  'mcq.deselectAll': {
    English: 'Deselect All',
    Hindi: 'सभी अचयनित करें'
  },

  // Answer Writing specific
  'answer.title': {
    English: 'Answer Writing',
    Hindi: 'उत्तर लेखन'
  },
  'answer.description': {
    English: 'Submit your answers for AI-powered evaluation and feedback',
    Hindi: 'AI-संचालित मूल्यांकन और फीडबैक के लिए अपने उत्तर जमा करें'
  },
  'answer.typeAnswer': {
    English: 'Type Answer',
    Hindi: 'उत्तर टाइप करें'
  },
  'answer.uploadFile': {
    English: 'Upload File',
    Hindi: 'फ़ाइल अपलोड करें'
  },
  'answer.questionMarks': {
    English: 'Question Marks (Optional)',
    Hindi: 'प्रश्न अंक (वैकल्पिक)'
  },
  'answer.writeAnswer': {
    English: 'Write your answer here....',
    Hindi: 'अपना उत्तर यहाँ लिखें....'
  },
  'answer.answerText': {
    English: 'Answer Text',
    Hindi: 'उत्तर टेक्स्ट'
  },
  'answer.enterAnswer': {
    English: 'Enter your answer here...',
    Hindi: 'अपना उत्तर यहाँ दर्ज करें...'
  },
  'answer.evaluateAnswer': {
    English: 'Evaluate Answer',
    Hindi: 'उत्तर मूल्यांकन करें'
  },
  'answer.evaluating': {
    English: 'Evaluating...',
    Hindi: 'मूल्यांकन हो रहा है...'
  },
  'answer.previousEvaluations': {
    English: 'Previous Evaluations',
    Hindi: 'पिछले मूल्यांकन'
  },
  'answer.noEvaluations': {
    English: 'No previous evaluations found.',
    Hindi: 'कोई पिछला मूल्यांकन नहीं मिला।'
  },
  'answer.viewEvaluation': {
    English: 'View Evaluation',
    Hindi: 'मूल्यांकन देखें'
  },
  'answer.deleteEvaluation': {
    English: 'Delete Evaluation',
    Hindi: 'मूल्यांकन हटाएं'
  },
  'answer.backToForm': {
    English: 'Back to Form',
    Hindi: 'फॉर्म पर वापस जाएं'
  },
  'answer.pdfPreview': {
    English: 'PDF Preview',
    Hindi: 'PDF पूर्वावलोकन'
  },
  'answer.imagePreview': {
    English: 'Image Preview',
    Hindi: 'छवि पूर्वावलोकन'
  },
  'answer.viewPreview': {
    English: 'View Preview',
    Hindi: 'पूर्वावलोकन देखें'
  },
  'answer.hidePreview': {
    English: 'Hide Preview',
    Hindi: 'पूर्वावलोकन छुपाएं'
  },
  'answer.pageOf': {
    English: 'Page {current} of {total}',
    Hindi: 'पृष्ठ {current} का {total}'
  },

  // File processing
  'file.processing': {
    English: 'Processing...',
    Hindi: 'प्रसंस्करण हो रहा है...'
  },
  'file.uploading': {
    English: 'Uploading...',
    Hindi: 'अपलोड हो रहा है...'
  },
  'file.converting': {
    English: 'Converting...',
    Hindi: 'रूपांतरण हो रहा है...'
  },
  'file.extracting': {
    English: 'Extracting...',
    Hindi: 'निकाला जा रहा है...'
  },
  'file.generating': {
    English: 'Generating...',
    Hindi: 'उत्पन्न हो रहा है...'
  },

  // Error messages
  'error.fileTooLarge': {
    English: 'File size must be less than 30MB',
    Hindi: 'फ़ाइल का आकार 30MB से कम होना चाहिए'
  },
  'error.invalidFileType': {
    English: 'Please select a valid file type',
    Hindi: 'कृपया एक वैध फ़ाइल प्रकार चुनें'
  },
  'error.networkError': {
    English: 'Network error. Please check your connection.',
    Hindi: 'नेटवर्क त्रुटि। कृपया अपना कनेक्शन जांचें।'
  },
  'error.unauthorized': {
    English: 'Please login to continue',
    Hindi: 'जारी रखने के लिए कृपया लॉगिन करें'
  },
  'error.serverError': {
    English: 'Server error. Please try again later.',
    Hindi: 'सर्वर त्रुटि। कृपया बाद में पुनः प्रयास करें।'
  },
  'error.validationError': {
    English: 'Please check your input and try again',
    Hindi: 'कृपया अपना इनपुट जांचें और पुनः प्रयास करें'
  },
  'error.textContentRequired': {
    English: 'Please enter text content to generate MCQs',
    Hindi: 'MCQ उत्पन्न करने के लिए कृपया टेक्स्ट सामग्री दर्ज करें'
  },
  'error.fileRequired': {
    English: 'Please select a file to upload.',
    Hindi: 'अपलोड करने के लिए कृपया एक फ़ाइल चुनें।'
  },
  'error.questionRequired': {
    English: 'Please enter the question to evaluate answers.',
    Hindi: 'उत्तरों का मूल्यांकन करने के लिए कृपया प्रश्न दर्ज करें।'
  },
  'error.answerRequired': {
    English: 'Please provide either text answer or upload a file.',
    Hindi: 'कृपया या तो टेक्स्ट उत्तर दें या फ़ाइल अपलोड करें।'
  },
  'error.selectionRequired': {
    English: 'Please select at least one question for the test',
    Hindi: 'टेस्ट के लिए कृपया कम से कम एक प्रश्न चुनें'
  },
  'error.titleRequired': {
    English: 'Please enter a test title',
    Hindi: 'कृपया एक टेस्ट शीर्षक दर्ज करें'
  },
  'error.languageMismatch': {
    English: 'Content language does not match evaluation language. Please provide content in the selected language.',
    Hindi: 'सामग्री की भाषा मूल्यांकन भाषा से मेल नहीं खाती। कृपया चयनित भाषा में सामग्री प्रदान करें।'
  },
  'error.hindiContentRequired': {
    English: 'Hindi content is required for Hindi evaluation. Please provide Hindi question and answer.',
    Hindi: 'हिंदी मूल्यांकन के लिए हिंदी सामग्री आवश्यक है। कृपया हिंदी प्रश्न और उत्तर प्रदान करें।'
  },
  'error.englishContentRequired': {
    English: 'English content is required for English evaluation. Please provide English question and answer.',
    Hindi: 'अंग्रेजी मूल्यांकन के लिए अंग्रेजी सामग्री आवश्यक है। कृपया अंग्रेजी प्रश्न और उत्तर प्रदान करें।'
  },

  // Success messages
  'success.fileUploaded': {
    English: 'File uploaded successfully',
    Hindi: 'फ़ाइल सफलतापूर्वक अपलोड हो गई'
  },
  'success.mcqGenerated': {
    English: 'MCQs generated successfully',
    Hindi: 'MCQ सफलतापूर्वक उत्पन्न हो गए'
  },
  'success.answerEvaluated': {
    English: 'Answer evaluated successfully',
    Hindi: 'उत्तर सफलतापूर्वक मूल्यांकित हो गया'
  },
  'success.testCreated': {
    English: 'Test created successfully',
    Hindi: 'टेस्ट सफलतापूर्वक बनाया गया'
  },
  'success.loginSuccess': {
    English: 'Logged in successfully',
    Hindi: 'सफलतापूर्वक लॉगिन हो गए'
  },
  'success.logoutSuccess': {
    English: 'Logged out successfully',
    Hindi: 'सफलतापूर्वक लॉगआउट हो गए'
  },
  'success.registrationSuccess': {
    English: 'Account created successfully',
    Hindi: 'खाता सफलतापूर्वक बनाया गया'
  },
  'success.profileUpdated': {
    English: 'Profile updated successfully',
    Hindi: 'प्रोफ़ाइल सफलतापूर्वक अपडेट हो गई'
  },

  // Additional translations for remaining English text
  'mcq.generalTopic': {
    English: 'General Topic',
    Hindi: 'सामान्य विषय'
  },
  'mcq.generatedContent': {
    English: 'Generated Content',
    Hindi: 'उत्पन्न सामग्री'
  },
  'mcq.uploadedFile': {
    English: 'Uploaded File',
    Hindi: 'अपलोड की गई फ़ाइल'
  },
  'mcq.maxAttempts': {
    English: 'Max Attempts',
    Hindi: 'अधिकतम प्रयास'
  },
  'mcq.viewAll': {
    English: 'View All',
    Hindi: 'सभी देखें'
  },
  'mcq.resetAll': {
    English: 'Reset All',
    Hindi: 'सभी रीसेट करें'
  },
  'mcq.browseFiles': {
    English: 'Browse Files',
    Hindi: 'फ़ाइलें ब्राउज़ करें'
  },
  'mcq.clickToUpload': {
    English: 'Click to upload or drag & drop',
    Hindi: 'अपलोड करने के लिए क्लिक करें या खींचें और छोड़ें'
  },
  'mcq.supports': {
    English: 'Supports JPG, PNG, PDF (Max 25 files, 20MB each)',
    Hindi: 'JPG, PNG, PDF समर्थित (अधिकतम 25 फ़ाइलें, प्रत्येक 20MB)'
  },
  'mcq.pdf': {
    English: 'PDF',
    Hindi: 'PDF'
  },
  'mcq.image': {
    English: 'Image',
    Hindi: 'छवि'
  },
  'mcq.uploaded': {
    English: 'Uploaded',
    Hindi: 'अपलोड किया गया'
  },
  'mcq.evaluationLanguage': {
    English: 'Evaluation Language',
    Hindi: 'मूल्यांकन भाषा'
  },
  'mcq.english': {
    English: 'English',
    Hindi: 'अंग्रेजी'
  },
  'mcq.hindi': {
    English: 'हिंदी',
    Hindi: 'हिंदी'
  },
  'mcq.marks': {
    English: 'Marks',
    Hindi: 'अंक'
  },
  'mcq.score': {
    English: 'Score',
    Hindi: 'स्कोर'
  },
  'mcq.test': {
    English: 'Test',
    Hindi: 'टेस्ट'
  },
  'mcq.question': {
    English: 'Question',
    Hindi: 'प्रश्न'
  },
  'mcq.duration': {
    English: 'Duration',
    Hindi: 'अवधि'
  },
  // Answer Writing additional translations
  'answer.questionOptional': {
    English: 'Question (Optional)',
    Hindi: 'प्रश्न (वैकल्पिक)'
  },
  'answer.questionPlaceholder': {
    English: 'Enter your question here...',
    Hindi: 'अपना प्रश्न यहाँ दर्ज करें...'
  },
  'answer.selectSubject': {
    English: 'Select Subject',
    Hindi: 'विषय चुनें'
  },
  'answer.chooseSubject': {
    English: 'Choose a subject for your answer',
    Hindi: 'अपने उत्तर के लिए एक विषय चुनें'
  },
  'answer.evaluationLanguage': {
    English: 'Evaluation Language',
    Hindi: 'मूल्यांकन भाषा'
  },
  'answer.english': {
    English: 'English',
    Hindi: 'अंग्रेजी'
  },
  'answer.hindi': {
    English: 'हिंदी',
    Hindi: 'हिंदी'
  },
  'answer.marks': {
    English: 'marks',
    Hindi: 'अंक'
  },
  'answer.hard': {
    English: 'Hard',
    Hindi: 'कठिन'
  },
  'answer.easy': {
    English: 'Easy',
    Hindi: 'आसान'
  },
  'answer.pdf': {
    English: 'PDF',
    Hindi: 'PDF'
  },
  'answer.image': {
    English: 'Image',
    Hindi: 'छवि'
  },
  'answer.uploaded': {
    English: 'Uploaded',
    Hindi: 'अपलोड किया गया'
  },
  'answer.showPreview': {
    English: 'Show Preview',
    Hindi: 'पूर्वावलोकन दिखाएं'
  },
  'answer.clickToView': {
    English: 'Click to view fullscreen',
    Hindi: 'पूर्ण स्क्रीन देखने के लिए क्लिक करें'
  },
  'answer.closeFullscreen': {
    English: 'Close fullscreen',
    Hindi: 'पूर्ण स्क्रीन बंद करें'
  },
  'answer.viewAll': {
    English: 'View All',
    Hindi: 'सभी देखें'
  },
  'answer.loginRequired': {
    English: 'Login Required',
    Hindi: 'लॉगिन आवश्यक'
  },
  'answer.loginMessage': {
    English: 'Please login to evaluate answers and save your progress.',
    Hindi: 'उत्तरों का मूल्यांकन करने और अपनी प्रगति सहेजने के लिए कृपया लॉगिन करें।'
  },
  'answer.evaluatorQuestion': {
    English: 'How do you want your evaluator to be?',
    Hindi: 'आप चाहते हैं कि आपका मूल्यांकनकर्ता कैसा हो?'
  },

  // Additional MCQ translations for remaining English text
  'mcq.minutes': {
    English: 'minutes',
    Hindi: 'मिनट'
  },
  'mcq.estimatedTime': {
    English: 'Estimated Time',
    Hindi: 'अनुमानित समय'
  },
  'mcq.quickExamples': {
    English: 'Quick Examples:',
    Hindi: 'त्वरित उदाहरण:'
  },
  'mcq.indianConstitution': {
    English: 'Generate MCQs on Indian Constitution',
    Hindi: 'भारतीय संविधान पर MCQ उत्पन्न करें'
  },
  'mcq.climateChange': {
    English: 'Climate Change in India',
    Hindi: 'भारत में जलवायु परिवर्तन'
  },
  'mcq.economicSurvey': {
    English: 'Economic Survey 2024',
    Hindi: 'आर्थिक सर्वेक्षण 2024'
  },
  'mcq.spaceProgram': {
    English: 'India\'s Space Program',
    Hindi: 'भारत का अंतरिक्ष कार्यक्रम'
  },
  'mcq.fundamentalRights': {
    English: 'Fundamental Rights and Duties',
    Hindi: 'मौलिक अधिकार और कर्तव्य'
  },
  'mcq.foreignPolicy': {
    English: 'Indian Foreign Policy',
    Hindi: 'भारतीय विदेश नीति'
  },
  'mcq.durationMinutes': {
    English: 'Duration (minutes)',
    Hindi: 'अवधि (मिनट)'
  },
  'mcq.durationMustBeAtLeast': {
    English: 'Duration must be at least 5 minutes',
    Hindi: 'अवधि कम से कम 5 मिनट होनी चाहिए'
  },
  'mcq.durationCannotExceed': {
    English: 'Duration cannot exceed 180 minutes',
    Hindi: 'अवधि 180 मिनट से अधिक नहीं हो सकती'
  },
  'mcq.processingPdf': {
    English: 'Processing PDF',
    Hindi: 'PDF प्रसंस्करण'
  },
  'mcq.uploadingFile': {
    English: 'Uploading file...',
    Hindi: 'फ़ाइल अपलोड हो रही है...'
  },
  'mcq.convertingPdf': {
    English: 'Converting PDF to images...',
    Hindi: 'PDF को छवियों में बदल रहे हैं...'
  },
  'mcq.processingPages': {
    English: 'Processing pages with AI...',
    Hindi: 'AI के साथ पृष्ठों का प्रसंस्करण...'
  },
  'mcq.finalizingQuestions': {
    English: 'Finalizing questions...',
    Hindi: 'प्रश्नों को अंतिम रूप दे रहे हैं...'
  },
  'mcq.stepOf': {
    English: 'Step {current} of {total}',
    Hindi: 'चरण {current} का {total}'
  },
  'mcq.pleaseEnterTextContent': {
    English: 'Please enter text content to generate MCQs',
    Hindi: 'MCQ उत्पन्न करने के लिए कृपया टेक्स्ट सामग्री दर्ज करें'
  },
  'mcq.pleaseSelectFile': {
    English: 'Please select a file to upload',
    Hindi: 'अपलोड करने के लिए कृपया एक फ़ाइल चुनें'
  },
  'mcq.numberOfQuestionsMustBe': {
    English: 'Number of questions must be at least 1',
    Hindi: 'प्रश्नों की संख्या कम से कम 1 होनी चाहिए'
  },
  'mcq.numberOfQuestionsCannotExceed': {
    English: 'Number of questions cannot exceed 10',
    Hindi: 'प्रश्नों की संख्या 10 से अधिक नहीं हो सकती'
  },
  'mcq.showPreview': {
    English: 'Show Preview',
    Hindi: 'पूर्वावलोकन दिखाएं'
  },
  'mcq.hidePreview': {
    English: 'Hide Preview',
    Hindi: 'पूर्वावलोकन छुपाएं'
  }
};
