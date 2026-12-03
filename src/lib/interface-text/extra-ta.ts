// Tamil phrases added for the whole student interface, including the AP Class 10
// "Learn topics" section. Keys are the English text used in the components.
export const EXTRA_TA: Record<string, string> = {
  // shared
  'Try again': 'மீண்டும் முயற்சிக்கவும்',
  Close: 'மூடு',
  'Something went wrong': 'ஏதோ தவறு நடந்தது',
  'AP Board': 'ஏபி போர்டு',
  Master: 'முதன்மை',
  chapters: 'அத்தியாயங்கள்',

  // status and stage labels
  Bridge: 'பாலம்',
  'Current chapter': 'தற்போதைய அத்தியாயம்',
  Advanced: 'மேம்பட்ட',
  Demonstrated: 'நிரூபிக்கப்பட்டது',
  'Not yet assessed': 'இன்னும் மதிப்பிடப்படவில்லை',
  Practising: 'பயிற்சியில்',
  Gap: 'இடைவெளி',
  Open: 'திறந்துள்ளது',
  'Diagnostic assessment': 'கண்டறிதல் மதிப்பீடு',
  Reassessment: 'மறுமதிப்பீடு',

  // dates
  Mon: 'திங்',
  Tue: 'செவ்',
  Wed: 'புத',
  Thu: 'வியா',
  Fri: 'வெள்',
  Sat: 'சனி',
  Sun: 'ஞாயி',
  'Active today': 'இன்று செயலில்',
  'Active yesterday': 'நேற்று செயலில்',
  'No activity yet': 'இன்னும் செயல்பாடு இல்லை',

  // shell
  'Quory me 2.0 · Prototype for Innovate India Hackathon 2026. Student records are private to each linked account.':
    'Quory me 2.0 · இன்னோவேட் இந்தியா ஹேக்கத்தான் 2026 முன்மாதிரி. மாணவர் பதிவுகள் ஒவ்வொரு இணைக்கப்பட்ட கணக்கிற்கும் தனிப்பட்டவை.',

  // achievements
  'XP and badges are awarded for completed learning work: assessments, foundation lessons and streaks. Opening a page never earns anything.':
    'XP மற்றும் பேட்ஜ்கள் முடித்த கற்றல் வேலைக்கு வழங்கப்படும்: மதிப்பீடுகள், அடிப்படை பாடங்கள் மற்றும் தொடர் நாட்கள். பக்கத்தைத் திறப்பதால் எதுவும் கிடைக்காது.',
  'Consecutive learning days': 'தொடர் கற்றல் நாட்கள்',
  'Evidence-based milestones': 'சான்று அடிப்படையிலான மைல்கற்கள்',
  'Answers answered': 'அளித்த பதில்கள்',
  'Five recorded learning actions each week keeps momentum without pressure.':
    'வாரத்திற்கு ஐந்து பதிவான கற்றல் செயல்கள் அழுத்தமின்றி வேகத்தைத் தக்கவைக்கும்.',

  // assessment result
  '← Assessments': '← மதிப்பீடுகள்',
  'Initial diagnostic → most recent reassessment': 'தொடக்கக் கண்டறிதல் → சமீபத்திய மறுமதிப்பீடு',
  'Your answer:': 'உங்கள் பதில்:',
  'Correct answer:': 'சரியான பதில்:',
  'Start foundation lesson': 'அடிப்படைப் பாடத்தைத் தொடங்கு',
  'Concepts with a single correct answer stay “needs practice” until more evidence exists. A gap only closes after a later assessment shows the concept is usable, never because a lesson was clicked.':
    'ஒரே சரியான பதில் உள்ள கருத்துகள் கூடுதல் சான்று வரும்வரை “பயிற்சி தேவை” எனவே இருக்கும். பிந்தைய மதிப்பீடு கருத்தைப் பயன்படுத்த முடியும் எனக் காட்டினால் மட்டுமே இடைவெளி மூடும், பாடத்தைத் திறந்தால் அல்ல.',
  'Each row shows the question, your answer, the correct answer and the concept involved.':
    'ஒவ்வொரு வரிசையிலும் கேள்வி, உங்கள் பதில், சரியான பதில் மற்றும் தொடர்புடைய கருத்து உள்ளன.',
  'No mistakes in this view': 'இந்தப் பார்வையில் தவறுகள் இல்லை',
  'Every core answer here was correct. Try the reassessment to confirm the understanding holds.':
    'இங்கே ஒவ்வொரு முக்கிய பதிலும் சரியாக இருந்தது. புரிதல் நிலைத்திருப்பதை உறுதிப்படுத்த மறுமதிப்பீட்டை முயற்சிக்கவும்.',
  'A gap is recorded only when assessment evidence supports it.': 'மதிப்பீட்டுச் சான்று ஆதரிக்கும்போது மட்டுமே இடைவெளி பதிவாகும்.',
  'Your answers did not provide enough evidence of a missing foundation in this chapter.':
    'இந்த அத்தியாயத்தில் விடுபட்ட அடிப்படைக்கு உங்கள் பதில்கள் போதுமான சான்று தரவில்லை.',
  'Percentages appear only after at least two answers on a concept.': 'ஒரு கருத்தில் குறைந்தது இரண்டு பதில்களுக்குப் பிறகே சதவீதம் தோன்றும்.',
  'Core questions versus confirmation questions': 'முக்கிய கேள்விகள் vs உறுதிப்படுத்தல் கேள்விகள்',

  // assessments list
  'A diagnostic is short and adaptive. Answer a question wrong and the engine may ask one confirmation question before it records a knowledge gap. Reassessments repeat the same concepts so improvement is comparable.':
    'கண்டறிதல் சுருக்கமானதும் தகவமைக்கப்பட்டதும். பதில் தவறானால், அறிவு இடைவெளியைப் பதிவு செய்வதற்கு முன் இயந்திரம் ஒரு உறுதிப்படுத்தல் கேள்வி கேட்கலாம். மறுமதிப்பீடு அதே கருத்துகளை மீண்டும் கேட்கும், எனவே முன்னேற்றத்தை ஒப்பிடலாம்.',
  'Resume assessment': 'மதிப்பீட்டைத் தொடரவும்',
  'Core answers': 'முக்கிய பதில்கள்',
  'Every score is calculated from your responses to the core questions in that attempt.':
    'ஒவ்வொரு மதிப்பெண்ணும் அந்த முயற்சியின் முக்கிய கேள்விகளுக்கான உங்கள் பதில்களிலிருந்து கணக்கிடப்படுகிறது.',
  'Start a diagnostic above. It takes about six questions, and one confirmation question when an answer goes wrong.':
    'மேலே கண்டறிதலைத் தொடங்குங்கள். சுமார் ஆறு கேள்விகள், பதில் தவறானால் ஒரு உறுதிப்படுத்தல் கேள்வி.',

  // check-in
  'Tell us what actually makes maths harder for you. Your teacher sees class totals for each obstacle, never your name against an answer — so this is the place to be honest. Teaching plans are adjusted from these totals.':
    'கணிதத்தை உங்களுக்கு உண்மையில் கடினமாக்குவது என்ன என்று சொல்லுங்கள். ஆசிரியர் ஒவ்வொரு தடைக்கும் வகுப்பு மொத்தங்களைப் பார்ப்பார், பதிலுடன் உங்கள் பெயரை அல்ல — எனவே இங்கே உண்மையாகச் சொல்லுங்கள். கற்பித்தல் திட்டங்கள் இந்த மொத்தங்களின் அடிப்படையில் மாறும்.',
  'For example: I lose the steps when we move to the next question too quickly.':
    'உதாரணம்: அடுத்த கேள்விக்கு மிக விரைவாகச் செல்லும்போது என் படிகள் தவறுகின்றன.',

  // dashboard
  'Demo data.': 'டெமோ தரவு.',
  'Aarav Sharma and all class records are fictional. Run the hackathon scenario, or reset his records to start clean.':
    'ஆரவ் சர்மா மற்றும் அனைத்து வகுப்புப் பதிவுகளும் கற்பனையானவை. ஹேக்கத்தான் சூழலை இயக்குங்கள், அல்லது அவரது பதிவுகளை மீட்டமைத்து புதிதாகத் தொடங்குங்கள்.',
  'Edit →': 'திருத்து →',
  'Schedule a session →': 'அமர்வைத் திட்டமிடு →',

  // diagnostic runner
  'This attempt has no questions left. Finish it from the assessments page, or start a new attempt.':
    'இந்த முயற்சியில் கேள்விகள் மீதமில்லை. மதிப்பீடுகள் பக்கத்திலிருந்து முடிக்கவும், அல்லது புதிய முயற்சியைத் தொடங்கவும்.',
  'Confirmation question': 'உறுதிப்படுத்தல் கேள்வி',
  'Your last answer suggested a possible gap in': 'உங்கள் கடைசி பதில் சாத்தியமான இடைவெளியைக் காட்டியது:',
  '. This extra question checks whether it is a real foundation issue before the map changes.':
    '. வரைபடம் மாறும் முன் இது உண்மையான அடிப்படைச் சிக்கலா என இந்தக் கூடுதல் கேள்வி சரிபார்க்கிறது.',
  'Fractions can be typed as 3/4. Equations can be answered with just the value of x.':
    'பின்னங்களை 3/4 போலத் தட்டச்சு செய்யலாம். சமன்பாடுகளுக்கு x மதிப்பை மட்டும் எழுதினால் போதும்.',
  'What this tells us': 'இது நமக்கு என்ன சொல்கிறது',
  'Concept:': 'கருத்து:',
  'Likely slip:': 'சாத்தியமான தவறு:',
  'Foundation involved:': 'தொடர்புடைய அடிப்படை:',
  'Submit answer': 'பதிலைச் சமர்ப்பி',
  'Next question': 'அடுத்த கேள்வி',
  'Validated on the server, not by an AI guess': 'சர்வரில் சரிபார்க்கப்பட்டது, AI ஊகத்தால் அல்ல',
  'How scoring works.': 'மதிப்பெண் எவ்வாறு கணக்கிடப்படுகிறது.',
  'Only core questions count towards the score. Confirmation questions add evidence for the gap map, so a wrong answer can never inflate or deflate your percentage artificially. Answers are checked with exact fraction comparison and algebraic equivalence.':
    'முக்கிய கேள்விகள் மட்டுமே மதிப்பெண்ணில் சேர்க்கப்படும். உறுதிப்படுத்தல் கேள்விகள் இடைவெளி வரைபடத்திற்கு சான்று சேர்க்கின்றன, எனவே தவறான பதில் உங்கள் சதவீதத்தைச் செயற்கையாக உயர்த்தவோ தாழ்த்தவோ முடியாது. பதில்கள் துல்லியமான பின்ன ஒப்பீடு மற்றும் இயற்கணிதச் சமன்பாட்டால் சரிபார்க்கப்படுகின்றன.',
  'No question waiting': 'எந்தக் கேள்வியும் காத்திருக்கவில்லை',
  'Type your answer, e.g. 7 or 3/4': 'உங்கள் பதிலை எழுதுங்கள், எ.கா. 7 அல்லது 3/4',

  // knowledge map
  'Each concept is coloured by your recorded answers. Connections show prerequisites: a gap is easier to rebuild when its foundations are already strong.':
    'ஒவ்வொரு கருத்தும் உங்கள் பதிவான பதில்களால் நிறமிடப்படுகிறது. இணைப்புகள் முன்தேவைகளைக் காட்டுகின்றன: அடிப்படைகள் வலுவாக இருந்தால் இடைவெளியை நிரப்புவது எளிது.',
  'Grey means “not yet assessed”: the map never invents a mastery percentage. A percentage is shown only after at least two answers on that concept.':
    'சாம்பல் நிறம் என்பது “இன்னும் மதிப்பிடப்படவில்லை”: வரைபடம் ஒருபோதும் தேர்ச்சி சதவீதத்தைக் கற்பனை செய்யாது. அந்தக் கருத்தில் குறைந்தது இரண்டு பதில்களுக்குப் பிறகே சதவீதம் காட்டப்படும்.',
  'No answers recorded on this concept yet.': 'இந்தக் கருத்தில் இன்னும் பதில்கள் பதிவாகவில்லை.',
  'A lesson or practice answer does not close a gap. Only a later assessment with enough evidence can mark a concept as demonstrated.':
    'பாடம் அல்லது பயிற்சிப் பதில் இடைவெளியை மூடாது. போதுமான சான்றுடன் பிந்தைய மதிப்பீடு மட்டுமே கருத்தை நிரூபிக்கப்பட்டதாகக் குறிக்கும்.',
  'Drawing your knowledge map': 'உங்கள் அறிவு வரைபடம் வரையப்படுகிறது',
  'Choose a node on the map (for example “Negative Signs in Brackets”) to inspect the evidence behind it.':
    'அதன் பின்னுள்ள சான்றைப் பார்க்க வரைபடத்தில் ஒரு புள்ளியைத் தேர்ந்தெடுங்கள் (எ.கா. “அடைப்புக்குறிகளில் எதிர்மறைக் குறிகள்”).',

  // lesson view
  '← Foundation lessons': '← அடிப்படை பாடங்கள்',
  'Big idea': 'முக்கிய யோசனை',
  Check: 'சரிபார்',
  'Take the reassessment': 'மறுமதிப்பீட்டை எடு',
  'Ask me a question': 'என்னிடம் கேள்வி கேள்',
  'Mark lesson complete': 'பாடத்தை முடிந்ததாகக் குறி',
  'Opening the lesson': 'பாடம் திறக்கிறது',
  'Write one sentence about what you can now explain, then mark it complete.':
    'இப்போது நீங்கள் விளக்கக்கூடியதைப் பற்றி ஒரு வாக்கியம் எழுதுங்கள், பிறகு பாடத்தை முடிந்ததாகக் குறியுங்கள்.',
  'I can now explain…': 'இப்போது என்னால் விளக்க முடியும்…',

  // lessons list
  'Short, focused lessons on the concepts behind your mistakes. Recommended lessons are those with an open, evidence-backed gap.':
    'உங்கள் தவறுகளுக்குப் பின்னுள்ள கருத்துகளில் சிறிய, கவனம் செலுத்திய பாடங்கள். பரிந்துரைக்கப்பட்ட பாடங்கள் திறந்த, சான்று அடிப்படையிலான இடைவெளி உள்ளவை.',
  'If fractions are shaky, pushing ahead with multi-step equations usually produces new mistakes rather than learning. Quory me orders the path by prerequisites, so each lesson depends only on concepts your evidence already supports.':
    'பின்னங்கள் பலவீனமாக இருந்தால், பல படி சமன்பாடுகளுக்கு முன்னேறுவது கற்றலுக்குப் பதிலாகப் புதிய தவறுகளை உருவாக்கும். Quory me முன்தேவைகளின் வரிசையில் பாதையை வைக்கிறது, எனவே ஒவ்வொரு பாடமும் உங்கள் சான்று ஆதரிக்கும் கருத்துகளில் மட்டுமே தங்கியுள்ளது.',
  'Switch to “All” to see every lesson in the chapter.': 'அத்தியாயத்தின் அனைத்துப் பாடங்களையும் பார்க்க “அனைத்தும்” தேர்ந்தெடுக்கவும்.',

  // planner
  'Your school timetable plus revision sessions generated from open gaps. Sessions never overlap; you can edit any of them.':
    'உங்கள் பள்ளி நேர அட்டவணை மற்றும் திறந்த இடைவெளிகளிலிருந்து உருவான மறுபார்வை அமர்வுகள். அமர்வுகள் ஒன்றின் மேல் ஒன்று வராது; எதையும் திருத்தலாம்.',
  'Auto-schedule revisions': 'மறுபார்வைகளைத் தானாகத் திட்டமிடு',
  Auto: 'தானியங்கி',
  'Add to timetable': 'நேர அட்டவணையில் சேர்',
  'No new revision sessions are suggested right now — either no gaps are open, or each open gap already has a scheduled session.':
    'இப்போது புதிய மறுபார்வை அமர்வுகள் பரிந்துரைக்கப்படவில்லை — இடைவெளிகள் திறந்தில்லை, அல்லது ஒவ்வொரு திறந்த இடைவெளிக்கும் ஏற்கனவே அமர்வு திட்டமிடப்பட்டுள்ளது.',
  'A scheduled revision does not change your mastery. Only your recorded assessment answers do.':
    'திட்டமிட்ட மறுபார்வை தேர்ச்சியை மாற்றாது. பதிவான மதிப்பீட்டுப் பதில்கள் மட்டுமே மாற்றும்.',
  Cancel: 'ரத்து செய்',
  'Recommended revision sessions': 'பரிந்துரைக்கப்பட்ட மறுபார்வை அமர்வுகள்',
  'Built from open gaps, prioritising foundations and avoiding existing commitments.':
    'திறந்த இடைவெளிகளிலிருந்து, அடிப்படைகளுக்கு முன்னுரிமை தந்து, ஏற்கனவே உள்ள ஈடுபாடுகளைத் தவிர்த்து உருவாக்கப்பட்டது.',
  'How suggestions work': 'பரிந்துரைகள் எப்படி வேலை செய்கின்றன',
  'Concept (optional)': 'கருத்து (விருப்பம்)',
  'Revision session': 'மறுபார்வை அமர்வு',

  // progress
  'Improvement is measured by comparing a comparable reassessment with your initial diagnostic. Nothing on this page is estimated or generated for display.':
    'முன்னேற்றம் ஒப்பிடத்தக்க மறுமதிப்பீட்டை உங்கள் தொடக்கக் கண்டறிதலுடன் ஒப்பிட்டு அளவிடப்படுகிறது. இந்தப் பக்கத்தில் எதுவும் மதிப்பிடப்படவில்லை அல்லது காட்சிக்காக உருவாக்கப்படவில்லை.',
  'Start the diagnostic': 'கண்டறிதலைத் தொடங்கு',
  'Latest reassessment': 'சமீபத்திய மறுமதிப்பீடு',
  'Reassessment results will list concepts you have mastered. A lesson completion alone does not qualify.':
    'மறுமதிப்பீட்டு முடிவுகள் நீங்கள் தேர்ச்சி பெற்ற கருத்துகளைப் பட்டியலிடும். பாடத்தை முடிப்பது மட்டும் போதாது.',
  'Practise →': 'பயிற்சி செய் →',
  Stage: 'நிலை',
  'Complete the initial diagnostic first. After your personalised lessons, a reassessment produces the score comparison.':
    'முதலில் தொடக்கக் கண்டறிதலை முடிக்கவும். உங்கள் தனிப்பயன் பாடங்களுக்குப் பிறகு மறுமதிப்பீடு மதிப்பெண் ஒப்பீட்டைத் தரும்.',
  'Assessment trend': 'மதிப்பீட்டுப் போக்கு',
  'Every completed attempt in this chapter.': 'இந்த அத்தியாயத்தில் ஒவ்வொரு முடிந்த முயற்சியும்.',
  'Demonstrated understanding with at least two correct answers.': 'குறைந்தது இரண்டு சரியான பதில்களுடன் நிரூபிக்கப்பட்ட புரிதல்.',
  'Concepts assessed': 'மதிப்பிடப்பட்ட கருத்துகள்',
  'Grey concepts have no evidence yet': 'சாம்பல் கருத்துகளுக்கு இன்னும் சான்று இல்லை',
  'Lessons completed': 'முடிந்த பாடங்கள்',
  'Recorded learning effort': 'பதிவான கற்றல் முயற்சி',
  'Concept evidence': 'கருத்துச் சான்று',
  'Percentages are shown only after two or more answers.': 'இரண்டு அல்லது அதற்கு மேற்பட்ட பதில்களுக்குப் பிறகே சதவீதங்கள் காட்டப்படும்.',

  // tutor
  'Class-level explanations · reads your gap map': 'வகுப்பு அளவிலான விளக்கங்கள் · உங்கள் இடைவெளி வரைபடத்தைப் படிக்கிறது',
  "The tutor never replaces your teacher. It is grounded in this chapter's curriculum and your recorded evidence.":
    'துணை உங்கள் ஆசிரியருக்குப் பதிலாகாது. இது இந்த அத்தியாயப் பாடத்திட்டம் மற்றும் உங்கள் பதிவான சான்றின் அடிப்படையில் உள்ளது.',
  'Already knows from your evidence': 'உங்கள் சான்றுகளிலிருந்து ஏற்கனவே தெரியும்',
  'Only evidence-backed gaps are passed as context.': 'சான்று அடிப்படையிலான இடைவெளிகள் மட்டுமே சூழலாக வழங்கப்படுகின்றன.',
  'How the tutor is built': 'துணை எப்படி உருவாக்கப்பட்டது',
  'The model is called from the server only. No API key ever reaches your browser.':
    'மாடல் சர்வரிலிருந்து மட்டுமே அழைக்கப்படுகிறது. API விசை உங்கள் உலாவிக்கு ஒருபோதும் செல்லாது.',
  "Answers are grounded in the chapter's concept content, not open-ended guessing.":
    'பதில்கள் அத்தியாயக் கருத்து உள்ளடக்கத்தின் அடிப்படையில் உள்ளன, திறந்த ஊகத்தில் அல்ல.',
  'The tutor never decides a diagnosis. That comes from validated answers and the diagnostic engine.':
    'துணை ஒருபோதும் கண்டறிதலை முடிவு செய்யாது. அது சரிபார்க்கப்பட்ட பதில்கள் மற்றும் கண்டறிதல் இயந்திரத்திலிருந்து வருகிறது.',
  'Message the tutor': 'துணைக்கு செய்தி',

  // learn topics
  'Learn topics': 'தலைப்புகளைக் கற்க',
  'Loading topics': 'தலைப்புகள் ஏற்றப்படுகின்றன',
  'Open topic': 'தலைப்பைத் திற',
  '← Learn topics': '← தலைப்புகளைக் கற்க',
  'Opening the topic': 'தலைப்பு திறக்கிறது',
  'What this chapter covers': 'இந்த அத்தியாயத்தில் என்ன உள்ளது',
  'Easy explanation': 'எளிய விளக்கம்',
  'Key points to remember': 'நினைவில் கொள்ள வேண்டிய முக்கியக் குறிப்புகள்',
  'Worked example': 'தீர்க்கப்பட்ட எடுத்துக்காட்டு',
  'Start the lesson': 'பாடத்தைத் தொடங்கு',
  'Ask me about this concept': 'இந்தக் கருத்தைப் பற்றி என்னிடம் கேள்',
  'Previous chapter': 'முந்தைய அத்தியாயம்',
  'Next chapter': 'அடுத்த அத்தியாயம்',
  'Read slowly. Nothing here is timed, and reading does not change your mastery map.':
    'மெதுவாகப் படியுங்கள். இங்கே நேர வரம்பு இல்லை, படிப்பது உங்கள் தேர்ச்சி வரைபடத்தை மாற்றாது.',
  'Every chapter of the AP Board Class 10 maths syllabus, explained in plain words. Open a topic to read each concept slowly, with its key points and a worked example.':
    'ஏபி போர்டு 10ஆம் வகுப்பு கணித பாடத்திட்டத்தின் ஒவ்வொரு அத்தியாயமும், எளிய வார்த்தைகளில். எந்தத் தலைப்பையும் திறந்து ஒவ்வொரு கருத்தையும் மெதுவாகப் படியுங்கள் — முக்கியக் குறிப்புகள் மற்றும் ஒரு தீர்க்கப்பட்ட எடுத்துக்காட்டுடன்.',

  // day streak
  'Read a Learn topic or finish a lesson and the flame keeps burning.':
    'ஒரு தலைப்பைப் படியுங்கள் அல்லது பாடத்தை முடியுங்கள் — உங்கள் நாள் தொடர் தொடரும்.',
  'Read a topic today': 'இன்று ஒரு தலைப்பைப் படியுங்கள்',
  'Read another topic': 'இன்னொரு தலைப்பைப் படியுங்கள்',

  // continuous run ("reels")
  'Up next': 'அடுத்தது',
  'Start now': 'இப்போதே தொடங்கு',
  Stop: 'நிறுத்து',
  'It starts on its own in a moment.': 'சிறிது நேரத்தில் தானாகவே தொடங்கும்.',
  'Chapter diagnostic': 'அத்தியாயக் கண்டறிதல்',
  'Next lesson': 'அடுத்த பாடம்',
  'Assessment complete.': 'மதிப்பீடு முடிந்தது.',
  'See the full report →': 'முழு அறிக்கையைப் பார்க்க →',
  'Every answer is saved. The run keeps going — or open the report to see the evidence.':
    'ஒவ்வொரு பதிலும் சேமிக்கப்பட்டது. இந்தத் தொடர் தொடர்கிறது — அல்லது ஆதாரங்களைக் காண அறிக்கையைத் திறக்கவும்.',
};
