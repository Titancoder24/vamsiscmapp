import React from 'react';
import { useLanguage } from '../contexts/LanguageContext';

const LanguageSwitcher: React.FC = () => {
  const { language, setLanguage, t } = useLanguage();

  return (
    <div className="flex items-center gap-2">
      <span className="text-sm text-gray-300">{t('common.language')}:</span>
      <div className="flex bg-slate-700/50 rounded-lg p-1">
        <button
          onClick={() => setLanguage('English')}
          className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
            language === 'English'
              ? 'bg-purple-600 text-white'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          English
        </button>
        <button
          onClick={() => setLanguage('Hindi')}
          className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
            language === 'Hindi'
              ? 'bg-purple-600 text-white'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          हिंदी
        </button>
      </div>
    </div>
  );
};

export default LanguageSwitcher;
