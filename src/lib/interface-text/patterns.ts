import type { LanguageCode } from '../languages';

// Interface phrases that carry a number, a name or a date cannot be stored as
// exact dictionary keys. Each rule below matches the English text node and
// rebuilds it in the selected language, keeping the dynamic parts.
//
// Keep the rules ordered from the most specific to the most general.

interface Rule {
  re: RegExp;
  templates: Record<LanguageCode, string>;
}

const RULES: Rule[] = [
  {
    re: /^Class (\d+) · (.+)$/,
    templates: { en: 'Class $1 · $2', hi: 'कक्षा $1 · $2', kn: 'ತರಗತಿ $1 · $2', te: 'తరగతి $1 · $2', ta: 'வகுப்பு $1 · $2' },
  },
  { re: /^Class (\d+)$/, templates: { en: 'Class $1', hi: 'कक्षा $1', kn: 'ತರಗತಿ $1', te: 'తరగతి $1', ta: 'வகுப்பு $1' } },
  {
    re: /^Progress to level (\d+)$/,
    templates: { en: 'Progress to level $1', hi: 'स्तर $1 की ओर', kn: 'ಹಂತ $1 ಕಡೆಗೆ', te: 'స్థాయి $1 వైపు', ta: 'நிலை $1 நோக்கி' },
  },
  {
    re: /^Level (\d+) · (\d+) XP$/,
    templates: { en: 'Level $1 · $2 XP', hi: 'स्तर $1 · $2 XP', kn: 'ಹಂತ $1 · $2 XP', te: 'స్థాయి $1 · $2 XP', ta: 'நிலை $1 · $2 XP' },
  },
  { re: /^Level (\d+)$/, templates: { en: 'Level $1', hi: 'स्तर $1', kn: 'ಹಂತ $1', te: 'స్థాయి $1', ta: 'நிலை $1' } },
  {
    re: /^(\d+) minutes? · worked examples \+ practice · (.+)$/,
    templates: {
      en: '$1 minutes · worked examples + practice · $2',
      hi: '$1 मिनट · हल किए उदाहरण + अभ्यास · $2',
      kn: '$1 ನಿಮಿಷ · ಬಿಡಿಸಿದ ಉದಾಹರಣೆಗಳು + ಅಭ್ಯಾಸ · $2',
      te: '$1 నిమిషాలు · సాధించిన ఉదాహరణలు + సాధన · $2',
      ta: '$1 நிமிடம் · தீர்க்கப்பட்ட எடுத்துக்காட்டுகள் + பயிற்சி · $2',
    },
  },
  {
    re: /^(\d+) minutes? · worked examples \+ practice$/,
    templates: {
      en: '$1 minutes · worked examples + practice',
      hi: '$1 मिनट · हल किए उदाहरण + अभ्यास',
      kn: '$1 ನಿಮಿಷ · ಬಿಡಿಸಿದ ಉದಾಹರಣೆಗಳು + ಅಭ್ಯಾಸ',
      te: '$1 నిమిషాలు · సాధించిన ఉదాహరణలు + సాధన',
      ta: '$1 நிமிடம் · தீர்க்கப்பட்ட எடுத்துக்காட்டுகள் + பயிற்சி',
    },
  },
    {
    re: /^All \((\d+)\)$/,
    templates: { en: 'All ($1)', hi: 'सभी ($1)', kn: 'ಎಲ್ಲಾ ($1)', te: 'అన్నీ ($1)', ta: 'அனைத்தும் ($1)' },
  },
  {
    re: /^Recommended \((\d+)\)$/,
    templates: { en: 'Recommended ($1)', hi: 'सुझाए ($1)', kn: 'ಸೂಚಿಸಿದ ($1)', te: 'సూచించినవి ($1)', ta: 'பரிந்துரைக்கப்பட்டவை ($1)' },
  },
  {
    re: /^Completed \((\d+)\)$/,
    templates: { en: 'Completed ($1)', hi: 'पूरे ($1)', kn: 'ಪೂರ್ಣಗೊಂಡ ($1)', te: 'పూర్తయినవి ($1)', ta: 'முடிந்தவை ($1)' },
  },
  {
    re: /^Revision · (.+)$/,
    templates: { en: 'Revision · $1', hi: 'पुनरावृत्ति · $1', kn: 'ಪುನರಾವರ್ತನೆ · $1', te: 'పునశ్చరణ · $1', ta: 'மறுபார்வை · $1' },
  },
  {
    re: /^(\d+) resolved by reassessment$/,
    templates: {
      en: '$1 resolved by reassessment',
      hi: '$1 पुनर्मूल्यांकन से हल',
      kn: '$1 ಮರುಮೌಲ್ಯಮಾಪನದಿಂದ ಪರಿಹರಿಸಲಾಗಿದೆ',
      te: '$1 పునర్మూల్యాంకనంతో పరిష్కరించబడింది',
      ta: '$1 மறுமதிப்பீட்டால் தீர்க்கப்பட்டது',
    },
  },
  {
    re: /^(\d+) foundations? still open$/,
    templates: {
      en: '$1 foundations still open',
      hi: '$1 आधार अभी खुले',
      kn: '$1 ಮೂಲಗಳು ಇನ್ನೂ ತೆರೆದಿವೆ',
      te: '$1 పునాదులు ఇంకా తెరిచి ఉన్నాయి',
      ta: '$1 அடிப்படைகள் இன்னும் திறந்துள்ளன',
    },
  },
  {
    re: /^(\d+) lessons? completed$/,
    templates: {
      en: '$1 lessons completed',
      hi: '$1 पाठ पूरे',
      kn: '$1 ಪಾಠಗಳು ಪೂರ್ಣಗೊಂಡಿವೆ',
      te: '$1 పాఠాలు పూర్తయ్యాయి',
      ta: '$1 பாடங்கள் முடிந்தன',
    },
  },
  {
    re: /^(\d+) min$/, templates: { en: '$1 min', hi: '$1 मिनट', kn: '$1 ನಿಮಿಷ', te: '$1 నిమిషాలు', ta: '$1 நிமிடம்' } },
  {
    re: /^Your evidence so far covers (\d+) of (\d+) concepts in “(.+)”\.$/,
    templates: {
      en: 'Your evidence so far covers $1 of $2 concepts in “$3”.',
      hi: 'अब तक आपका साक्ष्य “$3” की $2 अवधारणाओं में से $1 को कवर करता है।',
      kn: 'ಇಲ್ಲಿಯವರೆಗೆ ನಿಮ್ಮ ಸಾಕ್ಷ್ಯ “$3” ನ $2 ಪರಿಕಲ್ಪನೆಗಳಲ್ಲಿ $1 ಅನ್ನು ಒಳಗೊಳ್ಳುತ್ತದೆ.',
      te: 'ఇప్పటివరకు మీ సాక్ష్యం “$3”లోని $2 భావనలలో $1కి ఉంది.',
      ta: 'இதுவரை உங்கள் சான்று “$3” இன் $2 கருத்துகளில் $1 ஐ உள்ளடக்குகிறது.',
    },
  },
  {
    re: /^Start with a short diagnostic on “(.+)”\. We will find the foundation behind any wrong answer — not just mark it wrong\.$/,
    templates: {
      en: 'Start with a short diagnostic on “$1”. We will find the foundation behind any wrong answer — not just mark it wrong.',
      hi: '“$1” पर एक छोटी नैदानिक जाँच से शुरू करें। हम हर गलत उत्तर के पीछे का आधार खोजेंगे — केवल गलत नहीं कहेंगे।',
      kn: '“$1” ಮೇಲೆ ಚಿಕ್ಕ ರೋಗನಿರ್ಣಯದಿಂದ ಪ್ರಾರಂಭಿಸಿ. ಪ್ರತಿ ತಪ್ಪು ಉತ್ತರದ ಹಿಂದಿನ ಮೂಲವನ್ನು ನಾವು ಕಂಡುಕೊಳ್ಳುತ್ತೇವೆ — ಬರೀ ತಪ್ಪೆಂದು ಗುರುತಿಸುವುದಿಲ್ಲ.',
      te: '“$1”పై చిన్న నిర్ధారణ పరీక్షతో ప్రారంభించండి. ప్రతి తప్పు సమాధానం వెనుక ఉన్న పునాదిని మేము కనుగొంటాము — తప్పు అని మాత్రమే గుర్తించము.',
      ta: '“$1” பற்றிய சிறிய கண்டறிதலுடன் தொடங்குங்கள். ஒவ்வொரு தவறான பதிலுக்குப் பின்னுள்ள அடிப்படையை நாங்கள் கண்டுபிடிப்போம் — தவறு எனக் குறிப்பது மட்டுமல்ல.',
    },
  },
  {
    re: /^(\d+) of (\d+) concepts in “(.+)”\.$/,
    templates: {
      en: '$1 of $2 concepts in “$3”.',
      hi: '“$3” की $2 अवधारणाओं में से $1 पर साक्ष्य है।',
      kn: '“$3” ನ $2 ಪರಿಕಲ್ಪನೆಗಳಲ್ಲಿ $1 ಕ್ಕೆ ಸಾಕ್ಷ್ಯವಿದೆ.',
      te: '“$3”లో $2 భావనలలో $1కి సాక్ష్యం ఉంది.',
      ta: '“$3” இன் $2 கருத்துகளில் $1 க்கு சான்று உள்ளது.',
    },
  },
  {
    re: /^(\d+)% confidence$/,
    templates: { en: '$1% confidence', hi: '$1% विश्वास', kn: '$1% ವಿಶ್ವಾಸ', te: '$1% విశ్వాసం', ta: '$1% நம்பகத்தன்மை' },
  },
  {
    re: /^(\d+) core questions$/,
    templates: { en: '$1 core questions', hi: '$1 मुख्य प्रश्न', kn: '$1 ಮುಖ್ಯ ಪ್ರಶ್ನೆಗಳು', te: '$1 ముఖ్య ప్రశ్నలు', ta: '$1 முக்கிய கேள்விகள்' },
  },
  {
    re: /^\+(\d+) XP recorded$/,
    templates: { en: '+$1 XP recorded', hi: '+$1 XP दर्ज', kn: '+$1 XP ದಾಖಲಾಗಿದೆ', te: '+$1 XP నమోదైంది', ta: '+$1 XP பதிவானது' },
  },
  { re: /^\+(\d+) XP$/, templates: { en: '+$1 XP', hi: '+$1 XP', kn: '+$1 XP', te: '+$1 XP', ta: '+$1 XP' } },
  {
    re: /^(\d+) day streak$/,
    templates: { en: '$1 day streak', hi: '$1 दिन की लय', kn: '$1 ದಿನದ ಹರಿವು', te: '$1 రోజుల వరుస', ta: '$1 நாள் தொடர்' },
  },
  {
    re: /^(\d+) of the last 7 days active$/,
    templates: {
      en: '$1 of the last 7 days active',
      hi: 'पिछले 7 दिनों में $1 दिन सक्रिय',
      kn: 'ಕಳೆದ 7 ದಿನಗಳಲ್ಲಿ $1 ದಿನ ಸಕ್ರಿಯ',
      te: 'గత 7 రోజులలో $1 రోజు క్రియాశీలం',
      ta: 'கடந்த 7 நாட்களில் $1 நாள் செயலில்',
    },
  },
  {
    re: /^(\d+) topics read so far$/,
    templates: {
      en: '$1 topics read so far',
      hi: 'अब तक $1 विषय पढ़े',
      kn: 'ಈವರೆಗೆ $1 ವಿಷಯಗಳನ್ನು ಓದಲಾಗಿದೆ',
      te: 'ఇప్పటివరకు $1 అంశాలు చదివారు',
      ta: 'இதுவரை $1 தலைப்புகள் படித்துள்ளீர்கள்',
    },
  },
  { re: /^(\d+) days?$/, templates: { en: '$1 days', hi: '$1 दिन', kn: '$1 ದಿನಗಳು', te: '$1 రోజులు', ta: '$1 நாட்கள்' } },
  {
    re: /^(\d+) open gaps?$/,
    templates: { en: '$1 open gaps', hi: '$1 खुले अंतराल', kn: '$1 ತೆರೆದ ಅಂತರಗಳು', te: '$1 తెరిచిన అంతరాలు', ta: '$1 திறந்த இடைவெளிகள்' },
  },
  {
    re: /^(\d+) open foundations?$/,
    templates: { en: '$1 open foundations', hi: '$1 खुले आधार', kn: '$1 ತೆರೆದ ಮೂಲಗಳು', te: '$1 తెరిచిన పునాదులు', ta: '$1 திறந்த அடிப்படைகள்' },
  },
  {
    re: /^(\d+) gaps?$/,
    templates: { en: '$1 gaps', hi: '$1 अंतराल', kn: '$1 ಅಂತರಗಳು', te: '$1 అంతరాలు', ta: '$1 இடைவெளிகள்' },
  },
  {
    re: /^(\d+) practising$/,
    templates: { en: '$1 practising', hi: '$1 अभ्यासरत', kn: '$1 ಅಭ್ಯಾಸದಲ್ಲಿ', te: '$1 సాధనలో', ta: '$1 பயிற்சியில்' },
  },
  { re: /^(\d+) strong$/, templates: { en: '$1 strong', hi: '$1 मजबूत', kn: '$1 ಬಲವಾದ', te: '$1 బలమైన', ta: '$1 வலுவான' } },
  {
    re: /^(\d+) unassessed$/,
    templates: { en: '$1 unassessed', hi: '$1 अनाकलित', kn: '$1 ಮೌಲ್ಯಮಾಪನವಿಲ್ಲದ', te: '$1 మూల్యాంకనం కాని', ta: '$1 மதிப்பிடப்படாத' },
  },
  {
    re: /^(\d+) concepts?$/,
    templates: { en: '$1 concepts', hi: '$1 अवधारणाएँ', kn: '$1 ಪರಿಕಲ್ಪನೆಗಳು', te: '$1 భావనలు', ta: '$1 கருத்துகள்' },
  },
  {
    re: /^(\d+) validated questions$/,
    templates: { en: '$1 validated questions', hi: '$1 सत्यापित प्रश्न', kn: '$1 ಪರಿಶೀಲಿತ ಪ್ರಶ್ನೆಗಳು', te: '$1 ధృవీకరించిన ప్రశ్నలు', ta: '$1 சரிபார்க்கப்பட்ட கேள்விகள்' },
  },
  {
    re: /^(\d+) answers$/,
    templates: { en: '$1 answers', hi: '$1 उत्तर', kn: '$1 ಉತ್ತರಗಳು', te: '$1 సమాధానాలు', ta: '$1 பதில்கள்' },
  },
  { re: /^(\d+) correct$/, templates: { en: '$1 correct', hi: '$1 सही', kn: '$1 ಸರಿ', te: '$1 సరైనవి', ta: '$1 சரி' } },
  {
    re: /^(\d+) answered$/,
    templates: { en: '$1 answered', hi: '$1 उत्तर दिए', kn: '$1 ಉತ್ತರಿಸಲಾಗಿದೆ', te: '$1 సమాధానాలు ఇచ్చారు', ta: '$1 பதிலளித்தவை' },
  },
  {
    re: /^(\d+) XP earned in total$/,
    templates: { en: '$1 XP earned in total', hi: 'कुल $1 XP अर्जित', kn: 'ಒಟ್ಟು $1 XP ಗಳಿಸಲಾಗಿದೆ', te: 'మొత్తం $1 XP సంపాదించారు', ta: 'மொத்தம் $1 XP ஈட்டியது' },
  },
  { re: /^Question (\d+)$/, templates: { en: 'Question $1', hi: 'प्रश्न $1', kn: 'ಪ್ರಶ್ನೆ $1', te: 'ప్రశ్న $1', ta: 'கேள்வி $1' } },
  {
    re: /^Completed (.+)$/,
    templates: { en: 'Completed $1', hi: 'पूर्ण: $1', kn: 'ಪೂರ್ಣ: $1', te: 'పూర్తయింది: $1', ta: 'முடிந்தது: $1' },
  },
  {
    re: /^Initial diagnostic: (\d+)%$/,
    templates: { en: 'Initial diagnostic: $1%', hi: 'प्रारंभिक जाँच: $1%', kn: 'ಆರಂಭಿಕ ರೋಗನಿರ್ಣಯ: $1%', te: 'ప్రాథమిక పరిశీలన: $1%', ta: 'தொடக்கக் கண்டறிதல்: $1%' },
  },
  {
    re: /^Up to (\d+) questions including confirmations$/,
    templates: {
      en: 'Up to $1 questions including confirmations',
      hi: 'पुष्टि प्रश्नों सहित अधिकतम $1 प्रश्न',
      kn: 'ದೃಢೀಕರಣ ಪ್ರಶ್ನೆಗಳೂ ಸೇರಿ ಗರಿಷ್ಠ $1 ಪ್ರಶ್ನೆಗಳು',
      te: 'నిర్ధారణ ప్రశ్నలతో కలిపి గరిష్ఠం $1 ప్రశ్నలు',
      ta: 'உறுதிப்படுத்தல் கேள்விகளுடன் அதிகபட்சம் $1 கேள்விகள்',
    },
  },
  {
    re: /^(\d+) characters left\. Your note reaches the teacher as an anonymous theme, without your name attached\.$/,
    templates: {
      en: '$1 characters left. Your note reaches the teacher as an anonymous theme, without your name attached.',
      hi: '$1 अक्षर शेष। आपका नोट बिना नाम के एक अनाम विषय के रूप में शिक्षक तक पहुँचता है।',
      kn: '$1 ಅಕ್ಷರಗಳು ಬಾಕಿ. ನಿಮ್ಮ ಟಿಪ್ಪಣಿ ಹೆಸರಿಲ್ಲದೆ ಒಂದು ಅನಾಮಧೇಯ ವಿಷಯವಾಗಿ ಶಿಕ್ಷಕರನ್ನು ತಲುಪುತ್ತದೆ.',
      te: '$1 అక్షరాలు మిగిలాయి. మీ నోట్ పేరు లేకుండా అనామక అంశంగా ఉపాధ్యాయుడికి చేరుతుంది.',
      ta: '$1 எழுத்துகள் மீதம். உங்கள் குறிப்பு உங்கள் பெயர் இல்லாமல் அநாமதேயத் தலைப்பாக ஆசிரியரைச் சென்றடையும்.',
    },
  },
  {
    re: /^Confirmation · (.+)$/,
    templates: { en: 'Confirmation · $1', hi: 'पुष्टि · $1', kn: 'ದೃಢೀಕರಣ · $1', te: 'నిర్ధారణ · $1', ta: 'உறுதிப்படுத்தல் · $1' },
  },
  {
    re: /^New badge: (.+)$/,
    templates: { en: 'New badge: $1', hi: 'नया बैज: $1', kn: 'ಹೊಸ ಬ್ಯಾಡ್ಜ್: $1', te: 'కొత్త బ్యాడ్జ్: $1', ta: 'புதிய பேட்ஜ்: $1' },
  },
  {
    re: /^Builds on: (.+)$/,
    templates: { en: 'Builds on: $1', hi: 'आधार: $1', kn: 'ಆಧಾರ: $1', te: 'ఆధారం: $1', ta: 'அடிப்படை: $1' },
  },
  {
    re: /^Active (\d+) days? ago$/,
    templates: { en: 'Active $1 days ago', hi: '$1 दिन पहले सक्रिय', kn: '$1 ದಿನಗಳ ಹಿಂದೆ ಸಕ್ರಿಯ', te: '$1 రోజుల క్రితం చురుకుగా', ta: '$1 நாட்களுக்கு முன் செயலில்' },
  },
  {
    re: /^Last active (.+)$/,
    templates: { en: 'Last active $1', hi: 'अंतिम सक्रियता: $1', kn: 'ಕೊನೆಯ ಸಕ್ರಿಯತೆ: $1', te: 'చివరి క్రియాశీలత: $1', ta: 'கடைசி செயல்பாடு: $1' },
  },
  {
    re: /^(\d+) needing practice$/,
    templates: { en: '$1 needing practice', hi: '$1 को अभ्यास चाहिए', kn: '$1 ಗೆ ಅಭ್ಯಾಸ ಬೇಕು', te: '$1కి సాధన అవసరం', ta: '$1 க்குப் பயிற்சி தேவை' },
  },
  {
    re: /^(\d+) assessment answers? (?:point|points) to this gap \(confidence (\d+)%\)\.$/,
    templates: {
      en: '$1 assessment answers point to this gap (confidence $2%).',
      hi: '$1 मूल्यांकन उत्तर इस अंतराल की ओर संकेत करते हैं (विश्वास $2%)।',
      kn: '$1 ಮೌಲ್ಯಮಾಪನ ಉತ್ತರಗಳು ಈ ಅಂತರವನ್ನು ಸೂಚಿಸುತ್ತವೆ (ವಿಶ್ವಾಸ $2%).',
      te: '$1 మూల్యాంకన సమాధానాలు ఈ అంతరాన్ని సూచిస్తున్నాయి (విశ్వాసం $2%).',
      ta: '$1 மதிப்பீட்டுப் பதில்கள் இந்த இடைவெளியைச் சுட்டுகின்றன (நம்பகத்தன்மை $2%).',
    },
  },
  {
    re: /^(\d+) of (\d+) badges earned\.$/,
    templates: {
      en: '$1 of $2 badges earned.',
      hi: '$2 में से $1 बैज अर्जित।',
      kn: '$2 ರಲ್ಲಿ $1 ಬ್ಯಾಡ್ಜ್ ಗಳಿಸಲಾಗಿದೆ.',
      te: '$2లో $1 బ్యాడ్జ్ సంపాదించారు.',
      ta: '$2 இல் $1 பேட்ஜ் பெற்றுள்ளீர்கள்.',
    },
  },
  {
    re: /^of (\d+) assessed$/,
    templates: { en: 'of $1 assessed', hi: '$1 में से आँके गए', kn: '$1 ರಲ್ಲಿ ಮೌಲ್ಯಮಾಪನಗೊಂಡವು', te: '$1లో మూల్యాంకనమైనవి', ta: '$1 இல் மதிப்பிடப்பட்டவை' },
  },
  {
    re: /^(\d+) answers? · limited evidence$/,
    templates: {
      en: '$1 answers · limited evidence',
      hi: '$1 उत्तर · सीमित साक्ष्य',
      kn: '$1 ಉತ್ತರಗಳು · ಸೀಮಿತ ಸಾಕ್ಷ್ಯ',
      te: '$1 సమాధానాలు · పరిమిత సాక్ష్యం',
      ta: '$1 பதில்கள் · வரையறுக்கப்பட்ட சான்று',
    },
  },
  {
    re: /^· (\d+)% confidence$/,
    templates: { en: '· $1% confidence', hi: '· $1% विश्वास', kn: '· $1% ವಿಶ್ವಾಸ', te: '· $1% విశ్వాసం', ta: '· $1% நம்பகத்தன்மை' },
  },
  {
    re: /^(\d+)% from (\d+) answers?$/,
    templates: {
      en: '$1% from $2 answers',
      hi: '$2 उत्तरों से $1%',
      kn: '$2 ಉತ್ತರಗಳಿಂದ $1%',
      te: '$2 సమాధానాల నుండి $1%',
      ta: '$2 பதில்களிலிருந்து $1%',
    },
  },
  {
    re: /^Open gap with (\d+)% confidence; build on (.+) first\.$/,
    templates: {
      en: 'Open gap with $1% confidence; build on $2 first.',
      hi: '$1% विश्वास वाला खुला अंतराल; पहले $2 पर आधार बनाएँ।',
      kn: '$1% ವಿಶ್ವಾಸದ ತೆರೆದ ಅಂತರ; ಮೊದಲು $2 ಆಧಾರ ಮಾಡಿ.',
      te: '$1% విశ్వాసంతో తెరిచిన అంతరం; మొదట $2పై పునాది వేయండి.',
      ta: '$1% நம்பகத்தன்மையுடன் திறந்த இடைவெளி; முதலில் $2 அடிப்படையை உருவாக்குங்கள்.',
    },
  },
  {
    re: /^Answer: (.+)$/,
    templates: { en: 'Answer: $1', hi: 'उत्तर: $1', kn: 'ಉತ್ತರ: $1', te: 'సమాధానం: $1', ta: 'விடை: $1' },
  },
  { re: /^foundation$/, templates: { en: 'foundation', hi: 'आधार', kn: 'ಮೂಲ', te: 'పునాది', ta: 'அடிப்படை' } },
  { re: /^bridge$/, templates: { en: 'bridge', hi: 'सेतु', kn: 'ಸೇತುವೆ', te: 'వంతెన', ta: 'பாலம்' } },
  { re: /^current$/, templates: { en: 'current', hi: 'वर्तमान अध्याय', kn: 'ಪ್ರಸ್ತುತ ಅಧ್ಯಾಯ', te: 'ప్రస్తుత అధ్యాయం', ta: 'தற்போதைய அத்தியாயம்' } },
  { re: /^advanced$/, templates: { en: 'advanced', hi: 'उन्नत', kn: 'ಮುಂದುವರಿದ', te: 'ఉన్నత', ta: 'மேம்பட்ட' } },
];

// Dates and clock times are formatted with en-IN in the data layer, so their
// month and weekday abbreviations are rebuilt here for the selected language.
const MONTHS: Record<LanguageCode, string[]> = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  hi: ['जन॰', 'फ़र॰', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुल॰', 'अग॰', 'सित॰', 'अक्तू॰', 'नव॰', 'दिस॰'],
  kn: ['ಜನ', 'ಫೆಬ್ರ', 'ಮಾರ್ಚ್', 'ಏಪ್ರಿ', 'ಮೇ', 'ಜೂನ್', 'ಜುಲೈ', 'ಆಗ', 'ಸೆಪ್ಟೆಂ', 'ಅಕ್ಟೋ', 'ನವೆಂ', 'ಡಿಸೆಂ'],
  te: ['జన', 'ఫిబ్ర', 'మార్చి', 'ఏప్రి', 'మే', 'జూన్', 'జులై', 'ఆగ', 'సెప్టెం', 'అక్టో', 'నవం', 'డిసెం'],
  ta: ['ஜன.', 'பிப்.', 'மார்.', 'ஏப்.', 'மே', 'ஜூன்', 'ஜூலை', 'ஆக.', 'செப்.', 'அக்.', 'நவ.', 'டிச.'],
};
const WEEKDAYS: Record<LanguageCode, string[]> = {
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  hi: ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'],
  kn: ['ಭಾನು', 'ಸೋಮ', 'ಮಂಗಳ', 'ಬುಧ', 'ಗುರು', 'ಶುಕ್ರ', 'ಶನಿ'],
  te: ['ఆది', 'సోమ', 'మంగళ', 'బుధ', 'గురు', 'శుక్ర', 'శని'],
  ta: ['ஞாயி.', 'திங்.', 'செவ்.', 'புத.', 'வியா.', 'வெள்.', 'சனி'],
};

function translateDate(language: LanguageCode, text: string): string | null {
  if (language === 'en') return null;
  const months = MONTHS[language];
  const days = WEEKDAYS[language];
  const full = /^(\d{1,2}) ([A-Z][a-z]{2}) (\d{4})$/.exec(text);
  if (full) {
    const index = MONTHS.en.indexOf(full[2]);
    return index >= 0 ? `${full[1]} ${months[index]} ${full[3]}` : null;
  }
  const short = /^(\d{1,2}) ([A-Z][a-z]{2})$/.exec(text);
  if (short) {
    const index = MONTHS.en.indexOf(short[2]);
    return index >= 0 ? `${short[1]} ${months[index]}` : null;
  }
  const clock = /^([A-Z][a-z]{2}) (\d{1,2}:\d{2}) (AM|PM)$/.exec(text);
  if (clock) {
    const index = WEEKDAYS.en.indexOf(clock[1]);
    if (index < 0) return null;
    const period = clock[3] === 'AM' ? (language === 'hi' ? 'पूर्वाह्न' : language === 'kn' ? 'ಪೂರ್ವಾಹ್ನ' : language === 'te' ? 'ఉదయం' : 'மு.ப') : language === 'hi' ? 'अपराह्न' : language === 'kn' ? 'ಅಪರಾಹ್ನ' : language === 'te' ? 'సాయంత్రం' : 'பி.ப';
    return `${days[index]} ${clock[2]} ${period}`;
  }
  return null;
}

export function matchPattern(language: LanguageCode, text: string): string | null {
  if (language === 'en') return null;
  const date = translateDate(language, text);
  if (date) return date;
  for (const rule of RULES) {
    const match = rule.re.exec(text);
    if (!match) continue;
    const template = rule.templates[language];
    if (!template) return null;
    return template.replace(/\$(\d)/g, (_, index: string) => match[Number(index)] ?? '');
  }
  return null;
}
