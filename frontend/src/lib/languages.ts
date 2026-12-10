import { TargetLanguage } from "@/types/clipforge";

export interface LanguageSpec {
  code: TargetLanguage;
  label: string;
  nativeLabel: string;
  region: "indian" | "global";
  scriptName: string;
  asrLocale: string;
  heroHook: string;
  heroWords: string[];
  studioSampleLines: [string, string, string];
}

export const INDIC_SCRIPT_REGEX = /[\u0900-\u0D7F]/;

export const INDIC_FONT_STACK =
  '"Noto Sans Devanagari", "Kohinoor Devanagari", "Kohinoor Telugu", "Tamil Sangam MN", "Kannada Sangam MN", "Malayalam Sangam MN", "Kohinoor Bangla", "Kohinoor Gujarati", "Gurmukhi MN", "Noto Sans Oriya", system-ui, -apple-system, sans-serif';

export function hasIndicScript(text: string): boolean {
  return INDIC_SCRIPT_REGEX.test(text);
}

export const SUPPORTED_LANGUAGES: LanguageSpec[] = [
  {
    code: "en",
    label: "English",
    nativeLabel: "English",
    region: "global",
    scriptName: "Latin",
    asrLocale: "en-IN",
    heroHook: "Why 90% of Founders Waste Their First 3 Seconds",
    heroWords: [
      "Retention",
      "jumped",
      "from",
      "38%",
      "to",
      "74%",
      "once",
      "we",
      "cut",
      "every",
      "dead",
      "pause",
    ],
    studioSampleLines: [
      "Most creators lose 70% of viewers in the first three seconds because they open with a slow intro.",
      "Retention jumped from 38% to 74% the week we cut every dead pause and led with the outcome.",
      "Ship ten high-conviction vertical clips from every podcast episode without touching keyframes.",
    ],
  },
  {
    code: "hi",
    label: "Hindi",
    nativeLabel: "हिन्दी",
    region: "indian",
    scriptName: "Devanagari",
    asrLocale: "hi-IN",
    heroHook: "90% क्रिएटर्स पहले 3 सेकंड में ही दर्शकों को खो देते हैं",
    heroWords: [
      "हर",
      "पॉज़",
      "हटाते",
      "ही",
      "रिटेंशन",
      "38%",
      "से",
      "सीधा",
      "74%",
      "पहुँच",
      "गया",
    ],
    studioSampleLines: [
      "ज़्यादातर क्रिएटर्स पहले तीन सेकंड में 70% दर्शक खो देते हैं क्योंकि शुरुआत धीमी होती है।",
      "हर खाली पॉज़ हटाते ही हमारा रिटेंशन 38% से सीधा 74% तक पहुँच गया।",
      "हर पॉडकास्ट एपिसोड से बिना मैनुअल एडिटिंग के 10 वायरल रील्स तैयार करें।",
    ],
  },
  {
    code: "hinglish",
    label: "Hinglish",
    nativeLabel: "Hinglish",
    region: "indian",
    scriptName: "Romanized Hindi-English",
    asrLocale: "hi-Latn",
    heroHook: "90% Creators Pehle 3 Seconds Mein Audience Kho Dete Hain",
    heroWords: [
      "Dead",
      "pauses",
      "hatate",
      "hi",
      "retention",
      "38%",
      "se",
      "seedha",
      "74%",
      "pahunch",
      "gaya",
    ],
    studioSampleLines: [
      "Zyadatar creators pehle 3 seconds mein 70% viewers kho dete hain kyunki intro slow hota hai.",
      "Dead pauses cut karte hi humara retention 38% se seedha 74% pahunch gaya.",
      "Har podcast episode se bina manual keyframes ke 10 viral Reels aur Shorts nikalo.",
    ],
  },
  {
    code: "te",
    label: "Telugu",
    nativeLabel: "తెలుగు",
    region: "indian",
    scriptName: "Telugu",
    asrLocale: "te-IN",
    heroHook: "మొదటి 3 సెకన్లలోనే 90% క్రియేటర్లు వ్యూయర్స్‌ను కోల్పోతారు",
    heroWords: [
      "ప్రతి",
      "పాజ్",
      "తొలగించగానే",
      "రిటెన్షన్",
      "38%",
      "నుండి",
      "74%",
      "కి",
      "పెరిగింది",
    ],
    studioSampleLines: [
      "చాలామంది క్రియేటర్లు స్లో ఇంట్రో వల్ల మొదటి మూడు సెకన్లలోనే 70% వ్యూయర్స్‌ను కోల్పోతారు.",
      "నిశ్శబ్ద విరామాలను కట్ చేసిన వెంటనే రిటెన్షన్ 38% నుండి 74% కి పెరిగింది.",
      "ప్రతి పాడ్‌కాస్ట్ నుండి కీఫ్రేమ్స్ లేకుండానే 10 వైరల్ రీల్స్ సిద్ధం చేయండి.",
    ],
  },
  {
    code: "ta",
    label: "Tamil",
    nativeLabel: "தமிழ்",
    region: "indian",
    scriptName: "Tamil",
    asrLocale: "ta-IN",
    heroHook: "முதல் 3 நொடிகளில் 90% கிரியேட்டர்கள் பார்வையாளர்களை இழக்கிறார்கள்",
    heroWords: [
      "இடைவெளிகளை",
      "நீக்கியதும்",
      "ரிடென்ஷன்",
      "38%",
      "இருந்து",
      "74%",
      "ஆக",
      "உயர்ந்தது",
    ],
    studioSampleLines: [
      "மெதுவான தொடக்கத்தால் முதல் மூன்று நொடிகளிலேயே 70% பார்வையாளர்கள் விலகிவிடுகிறார்கள்.",
      "தேவையற்ற இடைவெளிகளை நீக்கியதும் ரிடென்ஷன் 38% இலிருந்து 74% ஆக உயர்ந்தது.",
      "ஒவ்வொரு பாட்காஸ்ட் எபிசோடிலிருந்தும் உடனடியாக 10 வைரல் ரீல்ஸ்களை உருவாக்குங்கள்.",
    ],
  },
  {
    code: "kn",
    label: "Kannada",
    nativeLabel: "ಕನ್ನಡ",
    region: "indian",
    scriptName: "Kannada",
    asrLocale: "kn-IN",
    heroHook: "ಮೊದಲ 3 ಸೆಕೆಂಡುಗಳಲ್ಲಿ 90% ಕ್ರಿಯೇಟರ್‌ಗಳು ವೀಕ್ಷಕರನ್ನು ಕಳೆದುಕೊಳ್ಳುತ್ತಾರೆ",
    heroWords: [
      "ಪ್ರತಿ",
      "ವಿರಾಮ",
      "ತೆಗೆದ",
      "ತಕ್ಷಣ",
      "ರಿಟೆನ್ಷನ್",
      "38%",
      "ರಿಂದ",
      "74%",
      "ಕ್ಕೇರಿತು",
    ],
    studioSampleLines: [
      "ನಿಧಾನವಾದ ಇಂಟ್ರೊದಿಂದಾಗಿ ಮೊದಲ ಮೂರು ಸೆಕೆಂಡುಗಳಲ್ಲಿ 70% ವೀಕ್ಷಕರು ಸ್ಕ್ರಾಲ್ ಮಾಡುತ್ತಾರೆ.",
      "ಖಾಲಿ ವಿರಾಮಗಳನ್ನು ಕಟ್ ಮಾಡಿದ ತಕ್ಷಣ ರಿಟೆನ್ಷನ್ 38% ರಿಂದ 74% ಕ್ಕೆ ಏರಿತು.",
      "ಪ್ರತಿ ಪಾಡ್‌ಕಾಸ್ಟ್ ಸಂಚಿಕೆಯಿಂದ 10 ವೈರಲ್ ರೀಲ್ಸ್‌ಗಳನ್ನು ಸುಲಭವಾಗಿ ರಚಿಸಿ.",
    ],
  },
  {
    code: "ml",
    label: "Malayalam",
    nativeLabel: "മലയാളം",
    region: "indian",
    scriptName: "Malayalam",
    asrLocale: "ml-IN",
    heroHook: "ആദ്യ 3 സെക്കൻഡിൽ 90% ക്രിയേറ്റർമാരും പ്രേക്ഷകരെ നഷ്ടപ്പെടുത്തുന്നു",
    heroWords: [
      "നിശബ്ദത",
      "നീക്കിയപ്പോൾ",
      "റിറ്റൻഷൻ",
      "38%",
      "നിന്ന്",
      "74%",
      "ആയി",
      "ഉയർന്നു",
    ],
    studioSampleLines: [
      "പതുക്കെയുള്ള തുടക്കം കാരണം ആദ്യ മൂന്ന് സെക്കൻഡിൽ തന്നെ 70% പ്രേക്ഷകരും നഷ്ടമാകുന്നു.",
      "അനാവശ്യ പോസുകൾ നീക്കിയതോടെ റിറ്റൻഷൻ 38%ൽ നിന്ന് 74% ആയി ഉയർന്നു.",
      "ഓരോ പോഡ്‌കാസ്റ്റിൽ നിന്നും മിനിറ്റുകൾക്കുള്ളിൽ 10 വൈറൽ റീലുകൾ നിർമ്മിക്കാം.",
    ],
  },
  {
    code: "mr",
    label: "Marathi",
    nativeLabel: "मराठी",
    region: "indian",
    scriptName: "Devanagari",
    asrLocale: "mr-IN",
    heroHook: "पहिले 3 सेकंद संथ असल्यास 90% क्रिएटर्स प्रेक्षक गमावतात",
    heroWords: [
      "प्रत्येक",
      "पॉझ",
      "काढताच",
      "रिटेन्शन",
      "38%",
      "वरून",
      "थेट",
      "74%",
      "वर",
      "गेले",
    ],
    studioSampleLines: [
      "सुरुवात संथ असल्यामुळे बहुतेक क्रिएटर्स पहिल्या तीन सेकंदात 70% प्रेक्षक गमावतात.",
      "प्रत्येक रिकामा पॉझ कट करताच आमचे रिटेन्शन 38% वरून थेट 74% वर पोहोचले.",
      "प्रत्येक पॉडकास्ट एपिसोडमधून काही मिनिटांत 10 व्हायरल रील्स तयार करा.",
    ],
  },
  {
    code: "bn",
    label: "Bengali",
    nativeLabel: "বাংলা",
    region: "indian",
    scriptName: "Bengali",
    asrLocale: "bn-IN",
    heroHook: "প্রথম ৩ সেকেন্ডেই ৯০% ক্রিয়েটর দর্শক হারিয়ে ফেলেন",
    heroWords: [
      "নীরব",
      "বিরতি",
      "সরানোতেই",
      "রিটেনশন",
      "38%",
      "থেকে",
      "74%",
      "এ",
      "পৌঁছাল",
    ],
    studioSampleLines: [
      "ধীরগতির ইন্ট্রোর কারণে প্রথম তিন সেকেন্ডেই ৭০% দর্শক স্ক্রল করে চলে যান।",
      "প্রতিটি অপ্রয়োজনীয় পজ কেটে দিতেই রিটেনশন 38% থেকে সোজা 74%-এ পৌঁছে গেল।",
      "প্রতিটি পডকাস্ট পর্ব থেকে মুহূর্তেই ১০টি ভাইরাল রিলস তৈরি করুন।",
    ],
  },
  {
    code: "gu",
    label: "Gujarati",
    nativeLabel: "ગુજરાતી",
    region: "indian",
    scriptName: "Gujarati",
    asrLocale: "gu-IN",
    heroHook: "પ્રથમ 3 સેકન્ડમાં જ 90% ક્રિએટર્સ દર્શકો ગુમાવી દે છે",
    heroWords: [
      "દરેક",
      "પોઝ",
      "દૂર",
      "કરતા",
      "રિટેન્શન",
      "38%",
      "થી",
      "74%",
      "થયું",
    ],
    studioSampleLines: [
      "ધીમી શરૂઆતને કારણે મોટાભાગના ક્રિએટર્સ પ્રથમ ત્રણ સેકન્ડમાં 70% દર્શકો ગુમાવે છે.",
      "દરેક ખાલી પોઝ દૂર કરતા જ અમારું રિટેન્શન 38% થી સીધું 74% પર પહોંચી ગયું.",
      "દરેક પોડકાસ્ટ એપિસોડમાંથી મિનિટોમાં 10 વાયરલ રીલ્સ તૈયાર કરો.",
    ],
  },
  {
    code: "pa",
    label: "Punjabi",
    nativeLabel: "ਪੰਜਾਬੀ",
    region: "indian",
    scriptName: "Gurmukhi",
    asrLocale: "pa-IN",
    heroHook: "ਪਹਿਲੇ 3 ਸਕਿੰਟਾਂ ਵਿੱਚ 90% ਕ੍ਰਿਏਟਰ ਦਰਸ਼ਕ ਗੁਆ ਦਿੰਦੇ ਹਨ",
    heroWords: [
      "ਹਰ",
      "ਪੌਜ਼",
      "ਹਟਾਉਂਦੇ",
      "ਹੀ",
      "ਰਿਟੈਂਸ਼ਨ",
      "38%",
      "ਤੋਂ",
      "74%",
      "ਪਹੁੰਚਿਆ",
    ],
    studioSampleLines: [
      "ਹੌਲੀ ਸ਼ੁਰੂਆਤ ਕਾਰਨ ਜ਼ਿਆਦਾਤਰ ਕ੍ਰਿਏਟਰ ਪਹਿਲੇ ਤਿੰਨ ਸਕਿੰਟਾਂ ਵਿੱਚ 70% ਦਰਸ਼ਕ ਗੁਆ ਦਿੰਦੇ ਹਨ।",
      "ਹਰ ਖਾਲੀ ਪੌਜ਼ ਕੱਟਦੇ ਹੀ ਸਾਡਾ ਰਿਟੈਂਸ਼ਨ 38% ਤੋਂ ਸਿੱਧਾ 74% ਤੱਕ ਪਹੁੰਚ ਗਿਆ।",
      "ਹਰ ਪੌਡਕਾਸਟ ਐਪੀਸੋਡ ਤੋਂ ਬਿਨਾਂ ਮੈਨੁਅਲ ਐਡੀਟਿੰਗ ਦੇ 10 ਵਾਇਰਲ ਰੀਲਜ਼ ਬਣਾਓ।",
    ],
  },
  {
    code: "or",
    label: "Odia",
    nativeLabel: "ଓଡ଼ିଆ",
    region: "indian",
    scriptName: "Odia",
    asrLocale: "or-IN",
    heroHook: "ପ୍ରଥମ 3 ସେକେଣ୍ଡରେ 90% କ୍ରିଏଟର ଦର୍ଶକଙ୍କୁ ହରାଇଥାନ୍ତି",
    heroWords: [
      "ପ୍ରତି",
      "ପଜ୍",
      "କାଟିବା",
      "ପରେ",
      "ରିଟେନସନ୍",
      "38%",
      "ରୁ",
      "74%",
      "ହେଲା",
    ],
    studioSampleLines: [
      "ଧୀର ଆରମ୍ଭ ଯୋଗୁଁ ପ୍ରଥମ ତିନି ସେକେଣ୍ଡରେ 70% ଦର୍ଶକ ଭିଡିଓ ଛାଡ଼ି ଚାଲିଯାଆନ୍ତି।",
      "ପ୍ରତିଟି ଖାଲି ବିରତି ହଟାଇବା ମାତ୍ରେ ରିଟେନସନ୍ 38% ରୁ ସିଧା 74% କୁ ବଢ଼ିଗଲା।",
      "ପ୍ରତି ପଡକାଷ୍ଟ ଏପିସୋଡରୁ ସହଜରେ 10ଟି ଭାଇରାଲ୍ ରିଲ୍ସ ପ୍ରସ୍ତୁତ କରନ୍ତୁ।",
    ],
  },
  {
    code: "es",
    label: "Spanish",
    nativeLabel: "Español",
    region: "global",
    scriptName: "Latin",
    asrLocale: "es-ES",
    heroHook: "Por Qué el 90% Pierde a su Audiencia en 3 Segundos",
    heroWords: [
      "La",
      "retención",
      "subió",
      "del",
      "38%",
      "al",
      "74%",
      "sin",
      "pausas",
      "muertas",
    ],
    studioSampleLines: [
      "La mayoría pierde el 70% de espectadores en los primeros tres segundos por una intro lenta.",
      "La retención subió del 38% al 74% en cuanto eliminamos cada pausa silenciosa.",
      "Genera diez clips verticales virales de cada episodio sin tocar fotogramas clave.",
    ],
  },
  {
    code: "fr",
    label: "French",
    nativeLabel: "Français",
    region: "global",
    scriptName: "Latin",
    asrLocale: "fr-FR",
    heroHook: "Pourquoi 90% Perdent Leur Audience dès 3 Secondes",
    heroWords: [
      "La",
      "rétention",
      "a",
      "bondi",
      "de",
      "38%",
      "à",
      "74%",
      "sans",
      "blancs",
    ],
    studioSampleLines: [
      "La plupart des créateurs perdent 70% d'audience dès trois secondes à cause d'une intro lente.",
      "La rétention est passée de 38% à 74% dès que chaque silence inutile a été coupé.",
      "Publiez dix Shorts verticaux par épisode de podcast sans montage manuel.",
    ],
  },
  {
    code: "ja",
    label: "Japanese",
    nativeLabel: "日本語",
    region: "global",
    scriptName: "Kanji / Kana",
    asrLocale: "ja-JP",
    heroHook: "最初の3秒で視聴者の90%が離脱する本当の理由",
    heroWords: [
      "無音を",
      "カットし",
      "維持率が",
      "38%から",
      "74%へ",
      "急上昇",
    ],
    studioSampleLines: [
      "導入が遅いと、最初の3秒で視聴者の70%がスクロールして離脱します。",
      "無音の間をすべて自動カットした週に視聴維持率が38%から74%へ急上昇しました。",
      "ポッドキャスト1本からキーフレーム操作なしで10本のショート動画を生成します。",
    ],
  },
];

export const INDIAN_LANGUAGES = SUPPORTED_LANGUAGES.filter(
  (lang) => lang.region === "indian"
);

export const GLOBAL_LANGUAGES = SUPPORTED_LANGUAGES.filter(
  (lang) => lang.region === "global"
);

export function getLanguageSpec(code?: string | null): LanguageSpec {
  const normalized = (code || "en").toLowerCase();
  return (
    SUPPORTED_LANGUAGES.find((item) => item.code === normalized) ||
    SUPPORTED_LANGUAGES[0]
  );
}
