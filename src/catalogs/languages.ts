export interface LanguageCapability {
  code: string;
  name: string;
  nativeName: string;
  region: 'Indian' | 'International';
  autoTranscribe: boolean;
  manualCaptions: boolean;
  translation: boolean;
  transliteration: boolean;
  textRendering: boolean;
  fontHint: string;
}

export const LANGUAGES_CATALOG: LanguageCapability[] = [
  // Indian Languages (32)
  { code: 'hi-Latn', name: 'Hinglish (Hindi in English Letters)', nativeName: 'Hinglish', region: 'Indian', autoTranscribe: true, manualCaptions: true, translation: false, transliteration: true, textRendering: true, fontHint: 'Plus Jakarta Sans' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', region: 'Indian', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: true, textRendering: true, fontHint: 'Noto Sans Devanagari' },
  { code: 'en-IN', name: 'English (India)', nativeName: 'English (IN)', region: 'Indian', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: false, textRendering: true, fontHint: 'Plus Jakarta Sans' },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو', region: 'Indian', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: true, textRendering: true, fontHint: 'Noto Sans Arabic' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', region: 'Indian', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: true, textRendering: true, fontHint: 'Noto Sans Gurmukhi' },
  { code: 'doi', name: 'Dogri', nativeName: 'डोगरी', region: 'Indian', autoTranscribe: false, manualCaptions: true, translation: true, transliteration: true, textRendering: true, fontHint: 'Noto Sans Devanagari' },
  { code: 'ks', name: 'Kashmiri', nativeName: 'कॉशुर / کٲشُر', region: 'Indian', autoTranscribe: false, manualCaptions: true, translation: false, transliteration: false, textRendering: true, fontHint: 'Noto Sans Arabic' },
  { code: 'sa', name: 'Sanskrit', nativeName: 'संस्कृतम्', region: 'Indian', autoTranscribe: false, manualCaptions: true, translation: true, transliteration: true, textRendering: true, fontHint: 'Tiro Devanagari Sanskrit' },
  { code: 'bho', name: 'Bhojpuri', nativeName: 'भोजपुरी', region: 'Indian', autoTranscribe: false, manualCaptions: true, translation: true, transliteration: true, textRendering: true, fontHint: 'Noto Sans Devanagari' },
  { code: 'mai', name: 'Maithili', nativeName: 'मैथिली', region: 'Indian', autoTranscribe: false, manualCaptions: true, translation: true, transliteration: true, textRendering: true, fontHint: 'Noto Sans Devanagari' },
  { code: 'mag', name: 'Magahi', nativeName: 'मगही', region: 'Indian', autoTranscribe: false, manualCaptions: true, translation: true, transliteration: true, textRendering: true, fontHint: 'Noto Sans Devanagari' },
  { code: 'awa', name: 'Awadhi', nativeName: 'अवधी', region: 'Indian', autoTranscribe: false, manualCaptions: true, translation: true, transliteration: true, textRendering: true, fontHint: 'Noto Sans Devanagari' },
  { code: 'bgc', name: 'Haryanvi', nativeName: 'हरियाणवी', region: 'Indian', autoTranscribe: false, manualCaptions: true, translation: true, transliteration: true, textRendering: true, fontHint: 'Noto Sans Devanagari' },
  { code: 'raj', name: 'Rajasthani', nativeName: 'राजस्थानी', region: 'Indian', autoTranscribe: false, manualCaptions: true, translation: true, transliteration: true, textRendering: true, fontHint: 'Noto Sans Devanagari' },
  { code: 'hne', name: 'Chhattisgarhi', nativeName: 'छत्तीसगढ़ी', region: 'Indian', autoTranscribe: false, manualCaptions: true, translation: true, transliteration: true, textRendering: true, fontHint: 'Noto Sans Devanagari' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', region: 'Indian', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: true, textRendering: true, fontHint: 'Noto Sans Gujarati' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', region: 'Indian', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: true, textRendering: true, fontHint: 'Noto Sans Devanagari' },
  { code: 'kok', name: 'Konkani', nativeName: 'कोंकणी', region: 'Indian', autoTranscribe: false, manualCaptions: true, translation: true, transliteration: true, textRendering: true, fontHint: 'Noto Sans Devanagari' },
  { code: 'sd', name: 'Sindhi', nativeName: 'سنڌي / सिन्धी', region: 'Indian', autoTranscribe: false, manualCaptions: true, translation: true, transliteration: false, textRendering: true, fontHint: 'Noto Sans Arabic' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', region: 'Indian', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: true, textRendering: true, fontHint: 'Noto Sans Bengali' },
  { code: 'as', name: 'Assamese', nativeName: 'অসমীয়া', region: 'Indian', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: false, textRendering: true, fontHint: 'Noto Sans Bengali' },
  { code: 'or', name: 'Odia', nativeName: 'ଓଡ଼ିଆ', region: 'Indian', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: false, textRendering: true, fontHint: 'Noto Sans' },
  { code: 'sat', name: 'Santali', nativeName: 'संताली', region: 'Indian', autoTranscribe: false, manualCaptions: true, translation: false, transliteration: false, textRendering: true, fontHint: 'Noto Sans' },
  { code: 'brx', name: 'Bodo', nativeName: 'बड़ो', region: 'Indian', autoTranscribe: false, manualCaptions: true, translation: false, transliteration: true, textRendering: true, fontHint: 'Noto Sans Devanagari' },
  { code: 'mni', name: 'Manipuri / Meitei', nativeName: 'মৈতৈলোন্', region: 'Indian', autoTranscribe: false, manualCaptions: true, translation: true, transliteration: false, textRendering: true, fontHint: 'Noto Sans Bengali' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', region: 'Indian', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: true, textRendering: true, fontHint: 'Noto Sans Tamil' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', region: 'Indian', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: true, textRendering: true, fontHint: 'Noto Sans Telugu' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', region: 'Indian', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: true, textRendering: true, fontHint: 'Noto Sans Kannada' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', region: 'Indian', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: true, textRendering: true, fontHint: 'Noto Sans Malayalam' },
  { code: 'tcy', name: 'Tulu', nativeName: 'ತುಳು', region: 'Indian', autoTranscribe: false, manualCaptions: true, translation: false, transliteration: false, textRendering: true, fontHint: 'Noto Sans Kannada' },
  { code: 'ne', name: 'Nepali', nativeName: 'नेपाली', region: 'Indian', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: true, textRendering: true, fontHint: 'Noto Sans Devanagari' },
  { code: 'kha', name: 'Khasi', region: 'Indian', nativeName: 'Ka Ktien Khasi', autoTranscribe: false, manualCaptions: true, translation: false, transliteration: false, textRendering: true, fontHint: 'Plus Jakarta Sans' },
  { code: 'lus', name: 'Mizo', region: 'Indian', nativeName: 'Mizo ṭawng', autoTranscribe: false, manualCaptions: true, translation: true, transliteration: false, textRendering: true, fontHint: 'Plus Jakarta Sans' },

  // International Languages (33)
  { code: 'en', name: 'English', nativeName: 'English', region: 'International', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: false, textRendering: true, fontHint: 'Plus Jakarta Sans' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', region: 'International', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: false, textRendering: true, fontHint: 'Plus Jakarta Sans' },
  { code: 'fr', name: 'French', nativeName: 'Français', region: 'International', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: false, textRendering: true, fontHint: 'Plus Jakarta Sans' },
  { code: 'es', name: 'Spanish', nativeName: 'Español', region: 'International', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: false, textRendering: true, fontHint: 'Plus Jakarta Sans' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', region: 'International', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: false, textRendering: true, fontHint: 'Plus Jakarta Sans' },
  { code: 'it', name: 'Italian', nativeName: 'Italiano', region: 'International', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: false, textRendering: true, fontHint: 'Plus Jakarta Sans' },
  { code: 'nl', name: 'Dutch', nativeName: 'Nederlands', region: 'International', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: false, textRendering: true, fontHint: 'Plus Jakarta Sans' },
  { code: 'sv', name: 'Swedish', nativeName: 'Svenska', region: 'International', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: false, textRendering: true, fontHint: 'Plus Jakarta Sans' },
  { code: 'no', name: 'Norwegian', nativeName: 'Norsk', region: 'International', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: false, textRendering: true, fontHint: 'Plus Jakarta Sans' },
  { code: 'da', name: 'Danish', nativeName: 'Dansk', region: 'International', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: false, textRendering: true, fontHint: 'Plus Jakarta Sans' },
  { code: 'fi', name: 'Finnish', nativeName: 'Suomi', region: 'International', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: false, textRendering: true, fontHint: 'Plus Jakarta Sans' },
  { code: 'pl', name: 'Polish', nativeName: 'Polski', region: 'International', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: false, textRendering: true, fontHint: 'Plus Jakarta Sans' },
  { code: 'cs', name: 'Czech', nativeName: 'Čeština', region: 'International', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: false, textRendering: true, fontHint: 'Plus Jakarta Sans' },
  { code: 'sk', name: 'Slovak', nativeName: 'Slovenčina', region: 'International', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: false, textRendering: true, fontHint: 'Plus Jakarta Sans' },
  { code: 'ro', name: 'Romanian', nativeName: 'Română', region: 'International', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: false, textRendering: true, fontHint: 'Plus Jakarta Sans' },
  { code: 'hu', name: 'Hungarian', nativeName: 'Magyar', region: 'International', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: false, textRendering: true, fontHint: 'Plus Jakarta Sans' },
  { code: 'el', name: 'Greek', nativeName: 'Ελληνικά', region: 'International', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: false, textRendering: true, fontHint: 'Noto Sans' },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', region: 'International', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: false, textRendering: true, fontHint: 'Noto Sans' },
  { code: 'uk', name: 'Ukrainian', nativeName: 'Українська', region: 'International', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: false, textRendering: true, fontHint: 'Noto Sans' },
  { code: 'tr', name: 'Turkish', nativeName: 'Türkçe', region: 'International', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: false, textRendering: true, fontHint: 'Plus Jakarta Sans' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', region: 'International', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: false, textRendering: true, fontHint: 'Noto Sans Arabic' },
  { code: 'fa', name: 'Persian', nativeName: 'فارسی', region: 'International', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: false, textRendering: true, fontHint: 'Noto Sans Arabic' },
  { code: 'he', name: 'Hebrew', nativeName: 'עברית', region: 'International', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: false, textRendering: true, fontHint: 'Noto Sans Hebrew' },
  { code: 'zh', name: 'Chinese', nativeName: '中文', region: 'International', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: false, textRendering: true, fontHint: 'Noto Sans SC' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', region: 'International', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: false, textRendering: true, fontHint: 'Noto Sans JP' },
  { code: 'ko', name: 'Korean', nativeName: '한국어', region: 'International', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: false, textRendering: true, fontHint: 'Noto Sans KR' },
  { code: 'th', name: 'Thai', nativeName: 'ไทย', region: 'International', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: false, textRendering: true, fontHint: 'Noto Sans Thai' },
  { code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt', region: 'International', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: false, textRendering: true, fontHint: 'Plus Jakarta Sans' },
  { code: 'id', name: 'Indonesian', nativeName: 'Bahasa Indonesia', region: 'International', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: false, textRendering: true, fontHint: 'Plus Jakarta Sans' },
  { code: 'ms', name: 'Malay', nativeName: 'Bahasa Melayu', region: 'International', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: false, textRendering: true, fontHint: 'Plus Jakarta Sans' },
  { code: 'fil', name: 'Filipino', nativeName: 'Filipino', region: 'International', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: false, textRendering: true, fontHint: 'Plus Jakarta Sans' },
  { code: 'sw', name: 'Swahili', nativeName: 'Kiswahili', region: 'International', autoTranscribe: true, manualCaptions: true, translation: true, transliteration: false, textRendering: true, fontHint: 'Plus Jakarta Sans' },
];

export const LANGUAGE_CATALOG = LANGUAGES_CATALOG.map((l) => ({
  ...l,
  id: l.code,
  group: l.region,
}));

