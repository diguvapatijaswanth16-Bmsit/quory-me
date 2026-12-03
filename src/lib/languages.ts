// Client-side language metadata and tutor page copy. The reply itself is
// produced by the Worker; these strings keep the language surface around the
// conversation in the student's chosen language too.

export type LanguageCode = 'en' | 'hi' | 'kn' | 'te' | 'ta';

export const LANGUAGES: { code: LanguageCode; name: string; native: string }[] = [
  { code: 'en', name: 'English', native: 'English' },
  { code: 'hi', name: 'Hindi', native: 'हिन्दी' },
  { code: 'kn', name: 'Kannada', native: 'ಕನ್ನಡ' },
  { code: 'te', name: 'Telugu', native: 'తెలుగు' },
  { code: 'ta', name: 'Tamil', native: 'தமிழ்' },
];

export function nativeName(code: string): string {
  return LANGUAGES.find((language) => language.code === code)?.native ?? 'English';
}

export function isLanguageCode(value: unknown): value is LanguageCode {
  return typeof value === 'string' && LANGUAGES.some((language) => language.code === value);
}

export interface TutorCopy {
  title: string;
  subtitle: string;
  focusConcept: string;
  autoConcept: string;
  replyLanguage: string;
  mirrors: string;
  emptyTitle: string;
  emptyBody: string;
  placeholder: string;
  photoCta: string;
  removePhoto: string;
  photoError: string;
  speakCta: string;
  listening: string;
  micUnsupported: string;
  photoOnlyMessage: string;
  send: string;
  thinking: string;
  starters: string[];
  errorFallback: string;
  saved: string;
  menuLanguage: string;
}

export const TUTOR_COPY: Record<LanguageCode, TutorCopy> = {
  en: {
    title: 'Ask me',
    subtitle:
      'Your AI learning companion. It uses your assessment gaps as context, explains in steps and asks you questions instead of just handing over answers.',
    focusConcept: 'Focus concept',
    autoConcept: 'Auto (from my gaps)',
    replyLanguage: 'Reply language',
    mirrors: 'Write in any supported language and it replies in that language.',
    emptyTitle: "Let's think it through together.",
    emptyBody: 'Ask about any concept in this chapter. If you are stuck on a question, paste it here and I will give you a hint, not the answer.',
    placeholder: 'Ask a question about your chapter…',
    photoCta: 'Photo',
    removePhoto: 'Remove photo',
    photoError: 'That photo could not be read. Try another picture.',
    speakCta: 'Speak',
    listening: 'Listening…',
    micUnsupported: 'This browser cannot take voice input — type your question instead.',
    photoOnlyMessage: 'Please help me with the question in this photo.',
    send: 'Send',
    thinking: 'Thinking',
    starters: [
      'Why does a minus in front of a bracket flip every sign?',
      'Explain linear equations like I am new to algebra',
      'Give me a practice question on fractions',
      'I do not understand how to move terms across the equals sign',
    ],
    errorFallback: 'The tutor could not answer just now.',
    saved: 'Replies in {lang}.',
    menuLanguage: 'Language',
  },
  hi: {
    title: 'मुझसे पूछें',
    subtitle:
      'आपका AI सीखने का साथी। यह आपके आकलन के आधार पर कदम-दर-कदम समझाता है और सीधे उत्तर देने के बजाय आपसे प्रश्न पूछता है।',
    focusConcept: 'केंद्रित अवधारणा',
    autoConcept: 'स्वचालित (मेरे अंतरालों से)',
    replyLanguage: 'उत्तर की भाषा',
    mirrors: 'किसी भी समर्थित भाषा में लिखें, यह उसी भाषा में उत्तर देगा।',
    emptyTitle: 'चलिए साथ में सोचें।',
    emptyBody: 'इस अध्याय की किसी भी अवधारणा के बारे में पूछें। किसी प्रश्न पर अटक गए हों तो यहाँ लिखें — मैं संकेत दूँगा, उत्तर नहीं।',
    placeholder: 'अपने अध्याय के बारे में प्रश्न लिखें…',
    photoCta: 'फ़ोटो',
    removePhoto: 'फ़ोटो हटाएँ',
    photoError: 'यह फ़ोटो पढ़ी नहीं जा सकी। दूसरी फ़ोटो आज़माएँ।',
    speakCta: 'बोलें',
    listening: 'सुन रहा है…',
    micUnsupported: 'यह ब्राउज़र आवाज़ नहीं ले सकता — अपना प्रश्न लिखें।',
    photoOnlyMessage: 'कृपया इस फ़ोटो में दिए प्रश्न में मेरी मदद करें।',
    send: 'भेजें',
    thinking: 'सोच रहा है',
    starters: [
      'कोष्ठक के आगे ऋण चिह्न से हर चिह्न क्यों बदल जाता है?',
      'रैखिक समीकरण ऐसे समझाएँ जैसे मैं बीजगणित में नया हूँ',
      'भिन्न पर एक अभ्यास प्रश्न दें',
      'मुझे समझ नहीं आ रहा कि पद बराबर चिह्न के पार कैसे जाते हैं',
    ],
    errorFallback: 'अभी उत्तर नहीं दे सका।',
    saved: 'उत्तर {lang} में मिलेंगे।',
    menuLanguage: 'भाषा',
  },
  kn: {
    title: 'ನನ್ನನ್ನು ಕೇಳಿ',
    subtitle:
      'ನಿಮ್ಮ AI ಕಲಿಕಾ ಸಂಗಾತಿ. ಇದು ನಿಮ್ಮ ಮೌಲ್ಯಮಾಪನದ ಆಧಾರದ ಮೇಲೆ ಹಂತ ಹಂತವಾಗಿ ವಿವರಿಸಿ, ನೇರ ಉತ್ತರ ಕೊಡುವ ಬದಲು ಪ್ರಶ್ನೆಗಳನ್ನು ಕೇಳುತ್ತದೆ.',
    focusConcept: 'ಗಮನದ ಪರಿಕಲ್ಪನೆ',
    autoConcept: 'ಸ್ವಯಂ (ನನ್ನ ಅಂತರಗಳಿಂದ)',
    replyLanguage: 'ಉತ್ತರದ ಭಾಷೆ',
    mirrors: 'ಯಾವುದೇ ಬೆಂಬಲಿತ ಭಾಷೆಯಲ್ಲಿ ಬರೆಯಿರಿ, ಅದೇ ಭಾಷೆಯಲ್ಲಿ ಉತ್ತರಿಸುತ್ತದೆ.',
    emptyTitle: 'ಒಟ್ಟಿಗೆ ಯೋಚಿಸೋಣ.',
    emptyBody: 'ಈ ಅಧ್ಯಾಯದ ಯಾವುದೇ ಪರಿಕಲ್ಪನೆ ಬಗ್ಗೆ ಕೇಳಿ. ಪ್ರಶ್ನೆಯಲ್ಲಿ ಸಿಕ್ಕಿಹಾಕಿಕೊಂಡಿದ್ದರೆ ಇಲ್ಲಿ ಬರೆಯಿರಿ — ನಾನು ಸುಳಿವು ಕೊಡುತ್ತೇನೆ, ಉತ್ತರವಲ್ಲ.',
    placeholder: 'ನಿಮ್ಮ ಅಧ್ಯಾಯದ ಬಗ್ಗೆ ಪ್ರಶ್ನೆ ಬರೆಯಿರಿ…',
    photoCta: 'ಫೋಟೋ',
    removePhoto: 'ಫೋಟೋ ತೆಗೆದುಹಾಕಿ',
    photoError: 'ಈ ಫೋಟೋ ಓದಲಾಗಲಿಲ್ಲ. ಇನ್ನೊಂದು ಫೋಟೋ ಪ್ರಯತ್ನಿಸಿ.',
    speakCta: 'ಮಾತನಾಡಿ',
    listening: 'ಕೇಳುತ್ತಿದೆ…',
    micUnsupported: 'ಈ ಬ್ರೌಸರ್ ಧ್ವನಿ ತೆಗೆದುಕೊಳ್ಳಲಾರದು — ನಿಮ್ಮ ಪ್ರಶ್ನೆಯನ್ನು ಬರೆಯಿರಿ.',
    photoOnlyMessage: 'ಈ ಫೋಟೋದಲ್ಲಿರುವ ಪ್ರಶ್ನೆಗೆ ಸಹಾಯ ಮಾಡಿ.',
    send: 'ಕಳುಹಿಸಿ',
    thinking: 'ಯೋಚಿಸುತ್ತಿದೆ',
    starters: [
      'ಆವರಣದ ಮುಂದೆ ಋಣ ಚಿಹ್ನೆ ಇದ್ದರೆ ಎಲ್ಲಾ ಚಿಹ್ನೆಗಳು ಏಕೆ ಬದಲಾಗುತ್ತವೆ?',
      'ನಾನು ಬೀಜಗಣಿತಕ್ಕೆ ಹೊಸಬ ಎಂಬಂತೆ ರೇಖೀಯ ಸಮೀಕರಣಗಳನ್ನು ವಿವರಿಸಿ',
      'ಭಿನ್ನರಾಶಿಗಳ ಬಗ್ಗೆ ಒಂದು ಅಭ್ಯಾಸ ಪ್ರಶ್ನೆ ಕೊಡಿ',
      'ಸಮ ಚಿಹ್ನೆಯ ಆಚೆ ಪದಗಳನ್ನು ಹೇಗೆ ಸಾಗಿಸುವುದು ಎಂದು ನನಗೆ ಅರ್ಥವಾಗುತ್ತಿಲ್ಲ',
    ],
    errorFallback: 'ಈಗ ಉತ್ತರಿಸಲಾಗಲಿಲ್ಲ.',
    saved: 'ಉತ್ತರಗಳು {lang} ನಲ್ಲಿ.',
    menuLanguage: 'ಭಾಷೆ',
  },
  te: {
    title: 'నన్ను అడగండి',
    subtitle:
      'మీ AI అభ్యాస సహచరుడు. ఇది మీ మూల్యాంకన ఆధారాలతో అడుగు అడుగుగా వివరిస్తుంది, నేరుగా సమాధానం ఇవ్వకుండా ప్రశ్నలు అడుగుతుంది.',
    focusConcept: 'దృష్టి భావన',
    autoConcept: 'స్వయంచాలకం (నా అంతరాల నుండి)',
    replyLanguage: 'సమాధాన భాష',
    mirrors: 'ఏదైనా మద్దతు ఉన్న భాషలో రాయండి, అదే భాషలో సమాధానం ఇస్తుంది.',
    emptyTitle: 'కలిసి ఆలోచిద్దాం.',
    emptyBody: 'ఈ అధ్యాయంలోని ఏ భావన గురించైనా అడగండి. ప్రశ్నలో చిక్కుకుపోతే ఇక్కడ రాయండి — నేను సూచన ఇస్తాను, సమాధానం కాదు.',
    placeholder: 'మీ అధ్యాయం గురించి ప్రశ్న రాయండి…',
    photoCta: 'ఫోటో',
    removePhoto: 'ఫోటో తీసివేయండి',
    photoError: 'ఈ ఫోటో చదవలేకపోయాం. మరో ఫోటో ప్రయత్నించండి.',
    speakCta: 'మాట్లాడండి',
    listening: 'వినిపిస్తోంది…',
    micUnsupported: 'ఈ బ్రౌజర్ వాయిస్ తీసుకోలేదు — మీ ప్రశ్నను టైప్ చేయండి.',
    photoOnlyMessage: 'ఈ ఫోటోలోని ప్రశ్నకు సహాయం చేయండి.',
    send: 'పంపండి',
    thinking: 'ఆలోచిస్తోంది',
    starters: [
      'బ్రాకెట్ ముందు ఋణ గుర్తు ఉంటే అన్ని గుర్తులు ఎందుకు మారుతాయి?',
      'నేను బీజగణితానికి కొత్తవాడిని అన్నట్టు రేఖీయ సమీకరణాలు వివరించండి',
      'భిన్నాలపై ఒక సాధన ప్రశ్న ఇవ్వండి',
      'సమాన గుర్తు ఆవైపు పదాలను ఎలా తరలించాలో నాకు అర్థం కావడం లేదు',
    ],
    errorFallback: 'ఇప్పుడు సమాధానం ఇవ్వలేకపోయింది.',
    saved: 'సమాధానాలు {lang} లో.',
    menuLanguage: 'భాష',
  },
  ta: {
    title: 'என்னிடம் கேளுங்கள்',
    subtitle:
      'உங்கள் AI கற்றல் துணை. இது உங்கள் மதிப்பீட்டுச் சான்றுகளைக் கொண்டு படிப்படியாக விளக்கி, நேரடி விடை தராமல் கேள்விகள் கேட்கும்.',
    focusConcept: 'கவனக் கருத்து',
    autoConcept: 'தானியங்கி (என் இடைவெளிகளிலிருந்து)',
    replyLanguage: 'பதில் மொழி',
    mirrors: 'ஆதரிக்கப்படும் எந்த மொழியிலும் எழுதுங்கள், அதே மொழியில் பதிலளிக்கும்.',
    emptyTitle: 'சேர்ந்து சிந்திப்போம்.',
    emptyBody: 'இந்த அத்தியாயத்தின் எந்தக் கருத்து பற்றியும் கேளுங்கள். ஒரு கேள்வியில் சிக்கினால் இங்கே எழுதுங்கள் — நான் குறிப்பு தருவேன், விடை அல்ல.',
    placeholder: 'உங்கள் அத்தியாயம் பற்றிக் கேள்வி எழுதுங்கள்…',
    photoCta: 'புகைப்படம்',
    removePhoto: 'புகைப்படத்தை நீக்கு',
    photoError: 'இந்தப் புகைப்படத்தைப் படிக்க முடியவில்லை. வேறொரு புகைப்படத்தை முயற்சிக்கவும்.',
    speakCta: 'பேசுங்கள்',
    listening: 'கேட்கிறது…',
    micUnsupported: 'இந்த உலாவி குரலை ஏற்காது — உங்கள் கேள்வியை எழுதுங்கள்.',
    photoOnlyMessage: 'இந்தப் புகைப்படத்தில் உள்ள கேள்விக்கு உதவுங்கள்.',
    send: 'அனுப்பு',
    thinking: 'சிந்திக்கிறது',
    starters: [
      'அடைப்புக்குறிக்கு முன் எதிர்மறைக் குறி இருந்தால் எல்லாக் குறிகளும் ஏன் மாறுகின்றன?',
      'நான் இயற்கணிதத்திற்குப் புதியவன் என்பது போல் நேரியல் சமன்பாடுகளை விளக்குங்கள்',
      'பின்னங்கள் பற்றி ஒரு பயிற்சிக் கேள்வி தாருங்கள்',
      'சமக்குறிக்கு அப்பால் உறுப்புகளை எப்படி நகர்த்துவது என்று எனக்குப் புரியவில்லை',
    ],
    errorFallback: 'இப்போது பதிலளிக்க முடியவில்லை.',
    saved: 'பதில்கள் {lang}-இல்.',
    menuLanguage: 'மொழி',
  },
};
