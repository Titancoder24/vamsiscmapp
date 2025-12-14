/**
 * Language detection utility for backend
 */

/**
 * Detects if text content is primarily in Hindi (Devanagari script)
 * @param {string} text - The text to analyze
 * @returns {boolean} true if text is primarily Hindi, false if primarily English
 */
function isHindiText(text) {
  if (!text || text.trim().length === 0) return false;

  const normalized = text
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/[0-9]/g, '')
    .replace(/[\s]+/g, ' ')
    .trim();

  if (normalized.length === 0) return false;

  const devanagariRegex = /[\u0900-\u097F]/g;
  const latinRegex = /[A-Za-z]/g;
  const hindiCount = (normalized.match(devanagariRegex) || []).length;
  const englishCount = (normalized.match(latinRegex) || []).length;

  if (hindiCount >= 12) return true;

  const totalTracked = hindiCount + englishCount;
  if (totalTracked === 0) return false;
  const hindiPercentage = (hindiCount / totalTracked) * 100;
  if (hindiPercentage >= 30) return true;

  const lower = normalized.toLowerCase();
  const hindiWords = [
    'है', 'थे', 'हैं', 'था', 'की', 'का', 'के', 'से', 'और', 'या', 'में', 'पर', 'नहीं', 'भी', 'इस', 'उन', 'इन', 'जो', 'जिस', 'कौन', 'क्यों', 'क्या', 'कब', 'कहाँ', 'किस', 'यदि', 'तो'
  ];
  if (hindiWords.some(w => lower.includes(w))) return true;

  return false;
}

/**
 * Detects if text content is primarily in English (Latin script)
 * @param {string} text - The text to analyze
 * @returns {boolean} true if text is primarily English, false if primarily Hindi
 */
function isEnglishText(text) {
  if (!text || text.trim().length === 0) return false;

  const normalized = text
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/[0-9]/g, '')
    .replace(/[\s]+/g, ' ')
    .trim();

  if (normalized.length === 0) return false;

  const devanagariRegex = /[\u0900-\u097F]/g;
  const latinRegex = /[A-Za-z]/g;
  const hindiCount = (normalized.match(devanagariRegex) || []).length;
  const englishCount = (normalized.match(latinRegex) || []).length;

  if (englishCount >= 12) return true;
  const totalTracked = hindiCount + englishCount;
  if (totalTracked === 0) return false;
  const englishPercentage = (englishCount / totalTracked) * 100;
  return englishPercentage >= 30;
}

/**
 * Validates if the content language matches the expected evaluation language
 * @param {string} content - The text content to validate
 * @param {string} expectedLanguage - The expected language ('English' or 'Hindi')
 * @returns {Object} Object with isValid boolean and message string
 */
function validateContentLanguage(content, expectedLanguage) {
  if (!content || content.trim().length === 0) {
    return {
      isValid: true, // Empty content is valid
      message: ''
    };
  }

  const isHindi = isHindiText(content);
  const isEnglish = isEnglishText(content);

  if (expectedLanguage === 'Hindi') {
    if (isEnglish) {
      return {
        isValid: false,
        message: 'Content appears to be in English. Please provide Hindi content for Hindi evaluation.'
      };
    }
    if (!isHindi && !isEnglish) {
      return {
        isValid: false,
        message: 'Unable to detect language. Please ensure content is in Hindi for Hindi evaluation.'
      };
    }
  } else if (expectedLanguage === 'English') {
    if (isHindi) {
      return {
        isValid: false,
        message: 'Content appears to be in Hindi. Please provide English content for English evaluation.'
      };
    }
    if (!isHindi && !isEnglish) {
      return {
        isValid: false,
        message: 'Unable to detect language. Please ensure content is in English for English evaluation.'
      };
    }
  }

  return {
    isValid: true,
    message: ''
  };
}

module.exports = {
  isHindiText,
  isEnglishText,
  validateContentLanguage
};
