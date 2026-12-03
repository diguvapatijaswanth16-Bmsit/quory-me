// Hindi phrases added for the whole student interface, including the AP Class 10
// "Learn topics" section. Keys are the English text used in the components.
export const EXTRA_HI: Record<string, string> = {
  // shared
  'Try again': 'फिर कोशिश करें',
  Close: 'बंद करें',
  'Something went wrong': 'कुछ गलत हो गया',
  'AP Board': 'एपी बोर्ड',
  chapters: 'अध्याय',

  // status and stage labels
  Bridge: 'सेतु',
  'Current chapter': 'वर्तमान अध्याय',
  Advanced: 'उन्नत',
  Demonstrated: 'प्रमाणित',
  'Not yet assessed': 'अभी आकलन नहीं',
  Practising: 'अभ्यास में',
  Gap: 'अंतराल',
  Open: 'खुला',
  'Diagnostic assessment': 'नैदानिक आकलन',
  Reassessment: 'पुनर्मूल्यांकन',

  // dates
  Mon: 'सोम',
  Tue: 'मंगल',
  Wed: 'बुध',
  Thu: 'गुरु',
  Fri: 'शुक्र',
  Sat: 'शनि',
  Sun: 'रवि',
  'Active today': 'आज सक्रिय',
  'Active yesterday': 'कल सक्रिय',
  'No activity yet': 'अभी कोई गतिविधि नहीं',

  // shell
  'Quory me 2.0 · Prototype for Innovate India Hackathon 2026. Student records are private to each linked account.':
    'Quory me 2.0 · इनोवेट इंडिया हैकाथॉन 2026 का प्रोटोटाइप। छात्र रिकॉर्ड हर जुड़े खाते के लिए निजी हैं।',

  // achievements
  'XP and badges are awarded for completed learning work: assessments, foundation lessons and streaks. Opening a page never earns anything.':
    'XP और बैज पूरे किए गए सीखने के काम से मिलते हैं: आकलन, आधार पाठ और लगातार दिन। केवल पेज खोलने से कुछ नहीं मिलता।',
  'Consecutive learning days': 'लगातार सीखने के दिन',
  'Evidence-based milestones': 'साक्ष्य-आधारित पड़ाव',
  'Answers answered': 'दिए गए उत्तर',
  'Five recorded learning actions each week keeps momentum without pressure.':
    'हर सप्ताह पाँच दर्ज सीखने की गतिविधियाँ बिना दबाव गति बनाए रखती हैं।',

  // assessment result
  '← Assessments': '← आकलन',
  'Initial diagnostic → most recent reassessment': 'प्रारंभिक जाँच → नवीनतम पुनर्मूल्यांकन',
  'Your answer:': 'आपका उत्तर:',
  'Correct answer:': 'सही उत्तर:',
  'Start foundation lesson': 'आधार पाठ शुरू करें',
  'Concepts with a single correct answer stay “needs practice” until more evidence exists. A gap only closes after a later assessment shows the concept is usable, never because a lesson was clicked.':
    'एक ही सही उत्तर वाली अवधारणाएँ अधिक साक्ष्य आने तक “अभ्यास चाहिए” रहती हैं। अंतराल तभी बंद होता है जब बाद का आकलन दिखाए कि अवधारणा काम में आ सकती है — पाठ खोलने से नहीं।',
  'Each row shows the question, your answer, the correct answer and the concept involved.':
    'हर पंक्ति में प्रश्न, आपका उत्तर, सही उत्तर और संबंधित अवधारणा है।',
  'No mistakes in this view': 'इस दृश्य में कोई गलती नहीं',
  'Every core answer here was correct. Try the reassessment to confirm the understanding holds.':
    'यहाँ हर मुख्य उत्तर सही था। समझ बनी रहे, यह पुष्ट करने के लिए पुनर्मूल्यांकन दें।',
  'A gap is recorded only when assessment evidence supports it.': 'अंतराल केवल तब दर्ज होता है जब आकलन साक्ष्य उसका समर्थन करे।',
  'Your answers did not provide enough evidence of a missing foundation in this chapter.':
    'आपके उत्तरों ने इस अध्याय में छूटे आधार का पर्याप्त साक्ष्य नहीं दिया।',
  'Percentages appear only after at least two answers on a concept.': 'प्रतिशत केवल किसी अवधारणा पर कम से कम दो उत्तरों के बाद दिखता है।',
  'Core questions versus confirmation questions': 'मुख्य प्रश्न बनाम पुष्टि प्रश्न',

  // assessments list
  'A diagnostic is short and adaptive. Answer a question wrong and the engine may ask one confirmation question before it records a knowledge gap. Reassessments repeat the same concepts so improvement is comparable.':
    'नैदानिक जाँच छोटी और अनुकूली होती है। उत्तर गलत होने पर इंजन ज्ञान-अंतराल दर्ज करने से पहले एक पुष्टि प्रश्न पूछ सकता है। पुनर्मूल्यांकन वही अवधारणाएँ दोहराता है, इसलिए सुधार की तुलना हो सकती है।',
  'Resume assessment': 'आकलन फिर शुरू करें',
  'Core answers': 'मुख्य उत्तर',
  'Every score is calculated from your responses to the core questions in that attempt.':
    'हर अंक उस प्रयास के मुख्य प्रश्नों के आपके उत्तरों से बनता है।',
  'Start a diagnostic above. It takes about six questions, and one confirmation question when an answer goes wrong.':
    'ऊपर से जाँच शुरू करें। इसमें लगभग छह प्रश्न होते हैं, और उत्तर गलत होने पर एक पुष्टि प्रश्न।',

  // check-in
  'Tell us what actually makes maths harder for you. Your teacher sees class totals for each obstacle, never your name against an answer — so this is the place to be honest. Teaching plans are adjusted from these totals.':
    'बताइए गणित को आपके लिए वास्तव में कठिन क्या बनाता है। शिक्षक हर बाधा की कक्षा-कुल संख्या देखते हैं, उत्तर के साथ आपका नाम नहीं — इसलिए यहाँ सच बोलें। पढ़ाने की योजना इन्हीं संख्याओं से बदलती है।',
  'For example: I lose the steps when we move to the next question too quickly.':
    'उदाहरण: जब अगले प्रश्न पर बहुत जल्दी बढ़ते हैं तो मेरे कदम छूट जाते हैं।',

  // dashboard
  'Demo data.': 'डेमो डेटा।',
  'Aarav Sharma and all class records are fictional. Run the hackathon scenario, or reset his records to start clean.':
    'आरव शर्मा और सभी कक्षा रिकॉर्ड काल्पनिक हैं। हैकाथॉन परिदृश्य चलाएँ, या उनके रिकॉर्ड रीसेट करके नई शुरुआत करें।',
  'Edit →': 'संपादित करें →',
  'Schedule a session →': 'सत्र निर्धारित करें →',

  // diagnostic runner
  'This attempt has no questions left. Finish it from the assessments page, or start a new attempt.':
    'इस प्रयास में कोई प्रश्न नहीं बचा। इसे आकलन पेज से पूरा करें, या नया प्रयास शुरू करें।',
  'Confirmation question': 'पुष्टि प्रश्न',
  'Your last answer suggested a possible gap in': 'आपके पिछले उत्तर ने संभावित अंतराल दिखाया:',
  '. This extra question checks whether it is a real foundation issue before the map changes.':
    '। यह अतिरिक्त प्रश्न जाँचता है कि मानचित्र बदलने से पहले यह वास्तविक आधार-समस्या है या नहीं।',
  'Fractions can be typed as 3/4. Equations can be answered with just the value of x.':
    'भिन्न 3/4 की तरह लिखें। समीकरणों का उत्तर केवल x का मान देकर दें।',
  'What this tells us': 'इससे क्या पता चलता है',
  'Concept:': 'अवधारणा:',
  'Likely slip:': 'संभावित चूक:',
  'Foundation involved:': 'संबंधित आधार:',
  'Submit answer': 'उत्तर जमा करें',
  'Next question': 'अगला प्रश्न',
  'Validated on the server, not by an AI guess': 'सर्वर पर सत्यापित, AI अनुमान से नहीं',
  'How scoring works.': 'अंक कैसे बनते हैं।',
  'Only core questions count towards the score. Confirmation questions add evidence for the gap map, so a wrong answer can never inflate or deflate your percentage artificially. Answers are checked with exact fraction comparison and algebraic equivalence.':
    'केवल मुख्य प्रश्न अंक में गिने जाते हैं। पुष्टि प्रश्न अंतराल मानचित्र के लिए साक्ष्य जोड़ते हैं, इसलिए गलत उत्तर आपका प्रतिशत कृत्रिम रूप से न बढ़ा सकता है न घटा सकता है। उत्तर सटीक भिन्न तुलना और बीजगणितीय समतुल्यता से जाँचे जाते हैं।',
  'No question waiting': 'कोई प्रश्न प्रतीक्षा में नहीं',
  'Type your answer, e.g. 7 or 3/4': 'अपना उत्तर लिखें, जैसे 7 या 3/4',

  // knowledge map
  'Each concept is coloured by your recorded answers. Connections show prerequisites: a gap is easier to rebuild when its foundations are already strong.':
    'हर अवधारणा आपके दर्ज उत्तरों से रंगी है। जोड़ पूर्वापेक्षाएँ दिखाते हैं: जब आधार मजबूत हों तो अंतराल भरना आसान होता है।',
  'Grey means “not yet assessed”: the map never invents a mastery percentage. A percentage is shown only after at least two answers on that concept.':
    'धूसर का अर्थ “अभी आकलन नहीं”: मानचित्र कभी दक्षता का प्रतिशत नहीं गढ़ता। प्रतिशत उस अवधारणा पर कम से कम दो उत्तरों के बाद ही दिखता है।',
  'No answers recorded on this concept yet.': 'इस अवधारणा पर अभी कोई उत्तर दर्ज नहीं।',
  'A lesson or practice answer does not close a gap. Only a later assessment with enough evidence can mark a concept as demonstrated.':
    'पाठ या अभ्यास का उत्तर अंतराल नहीं बंद करता। केवल पर्याप्त साक्ष्य वाला बाद का आकलन अवधारणा को प्रमाणित कर सकता है।',
  'Drawing your knowledge map': 'आपका ज्ञान-मानचित्र बन रहा है',
  'Choose a node on the map (for example “Negative Signs in Brackets”) to inspect the evidence behind it.':
    'साक्ष्य देखने के लिए मानचित्र पर कोई बिंदु चुनें (जैसे “कोष्ठक में ऋण चिह्न”)।',

  // lesson view
  '← Foundation lessons': '← आधार पाठ',
  'Big idea': 'मुख्य विचार',
  Check: 'जाँचें',
  'Take the reassessment': 'पुनर्मूल्यांकन दें',
  'Ask me a question': 'मुझसे प्रश्न पूछें',
  'Mark lesson complete': 'पाठ पूर्ण करें',
  'Opening the lesson': 'पाठ खुल रहा है',
  'Write one sentence about what you can now explain, then mark it complete.':
    'जो अब समझा सकते हैं उस पर एक वाक्य लिखें, फिर पाठ पूर्ण करें।',
  'I can now explain…': 'अब मैं समझा सकता/सकती हूँ…',

  // lessons list
  'Short, focused lessons on the concepts behind your mistakes. Recommended lessons are those with an open, evidence-backed gap.':
    'आपकी गलतियों के पीछे की अवधारणाओं पर छोटे, केंद्रित पाठ। सुझाए पाठ वे हैं जिनका अंतराल खुला और साक्ष्य-समर्थित है।',
  'If fractions are shaky, pushing ahead with multi-step equations usually produces new mistakes rather than learning. Quory me orders the path by prerequisites, so each lesson depends only on concepts your evidence already supports.':
    'यदि भिन्न कमजोर हैं, तो बहु-चरणीय समीकरणों में आगे बढ़ने से सीखने के बजाय नई गलतियाँ बनती हैं। Quory me पूर्वापेक्षाओं के क्रम में रास्ता रखता है, इसलिए हर पाठ केवल उन्हीं अवधारणाओं पर टिका है जिन्हें आपका साक्ष्य संभालता है।',
  'Switch to “All” to see every lesson in the chapter.': 'अध्याय के सभी पाठ देखने के लिए “सभी” चुनें।',

  // planner
  'Your school timetable plus revision sessions generated from open gaps. Sessions never overlap; you can edit any of them.':
    'आपकी स्कूल समय-सारणी और खुले अंतरालों से बने पुनरावृत्ति सत्र। सत्र कभी नहीं टकराते; आप किसी को भी बदल सकते हैं।',
  'Auto-schedule revisions': 'पुनरावृत्ति स्वतः तय करें',
  Auto: 'स्वतः',
  'Add to timetable': 'समय-सारणी में जोड़ें',
  'No new revision sessions are suggested right now — either no gaps are open, or each open gap already has a scheduled session.':
    'अभी कोई नया पुनरावृत्ति सत्र सुझाया नहीं गया — या कोई अंतराल खुला नहीं, या हर खुले अंतराल का सत्र पहले से तय है।',
  'A scheduled revision does not change your mastery. Only your recorded assessment answers do.':
    'निर्धारित पुनरावृत्ति दक्षता नहीं बदलती। केवल दर्ज आकलन उत्तर बदलते हैं।',
  Cancel: 'रद्द करें',
  'Recommended revision sessions': 'सुझाए पुनरावृत्ति सत्र',
  'Built from open gaps, prioritising foundations and avoiding existing commitments.':
    'खुले अंतरालों से बने, पहले आधार, और मौजूदा व्यस्तताओं से बचते हुए।',
  'How suggestions work': 'सुझाव कैसे बनते हैं',
  'Concept (optional)': 'अवधारणा (वैकल्पिक)',
  'Revision session': 'पुनरावृत्ति सत्र',

  // progress
  'Improvement is measured by comparing a comparable reassessment with your initial diagnostic. Nothing on this page is estimated or generated for display.':
    'सुधार तुलनीय पुनर्मूल्यांकन की तुलना आपकी प्रारंभिक जाँच से करके मापा जाता है। इस पेज पर कुछ भी अनुमानित या दिखावे के लिए बनाया नहीं गया।',
  'Start the diagnostic': 'नैदानिक जाँच शुरू करें',
  'Latest reassessment': 'नवीनतम पुनर्मूल्यांकन',
  'Reassessment results will list concepts you have mastered. A lesson completion alone does not qualify.':
    'पुनर्मूल्यांकन के परिणाम आपकी महारत वाली अवधारणाएँ दिखाएँगे। केवल पाठ पूरा करना पर्याप्त नहीं।',
  'Practise →': 'अभ्यास करें →',
  Stage: 'चरण',
  'Complete the initial diagnostic first. After your personalised lessons, a reassessment produces the score comparison.':
    'पहले प्रारंभिक जाँच पूरी करें। आपके व्यक्तिगत पाठों के बाद पुनर्मूल्यांकन अंकों की तुलना देता है।',
  'Assessment trend': 'आकलन की प्रवृत्ति',
  'Every completed attempt in this chapter.': 'इस अध्याय का हर पूरा प्रयास।',
  'Demonstrated understanding with at least two correct answers.': 'कम से कम दो सही उत्तरों से प्रमाणित समझ।',
  'Concepts assessed': 'आकलित अवधारणाएँ',
  'Grey concepts have no evidence yet': 'धूसर अवधारणाओं पर अभी साक्ष्य नहीं',
  'Lessons completed': 'पूरे किए पाठ',
  'Recorded learning effort': 'दर्ज सीखने का प्रयास',
  'Concept evidence': 'अवधारणा साक्ष्य',
  'Percentages are shown only after two or more answers.': 'प्रतिशत दो या अधिक उत्तरों के बाद ही दिखता है।',

  // tutor
  'Class-level explanations · reads your gap map': 'कक्षा-स्तरीय व्याख्या · आपका अंतराल मानचित्र पढ़ता है',
  'The tutor never replaces your teacher. It is grounded in this chapter\'s curriculum and your recorded evidence.':
    'ट्यूटर आपके शिक्षक की जगह नहीं लेता। यह इस अध्याय के पाठ्यक्रम और आपके दर्ज साक्ष्य पर आधारित है।',
  'Already knows from your evidence': 'आपके साक्ष्य से पहले से जानता है',
  'Only evidence-backed gaps are passed as context.': 'संदर्भ के रूप में केवल साक्ष्य-समर्थित अंतराल दिए जाते हैं।',
  'How the tutor is built': 'ट्यूटर कैसे बना है',
  'The model is called from the server only. No API key ever reaches your browser.':
    'मॉडल केवल सर्वर से बुलाया जाता है। कोई API कुंजी आपके ब्राउज़र तक नहीं पहुँचती।',
  "Answers are grounded in the chapter's concept content, not open-ended guessing.":
    'उत्तर अध्याय की अवधारणा सामग्री पर आधारित हैं, खुले अनुमान पर नहीं।',
  'The tutor never decides a diagnosis. That comes from validated answers and the diagnostic engine.':
    'ट्यूटर कभी निदान तय नहीं करता। वह सत्यापित उत्तरों और नैदानिक इंजन से आता है।',
  'Message the tutor': 'ट्यूटर को संदेश',

  // learn topics
  'Learn topics': 'विषय सीखें',
  'Loading topics': 'विषय लोड हो रहे हैं',
  'Open topic': 'विषय खोलें',
  '← Learn topics': '← विषय सीखें',
  'Opening the topic': 'विषय खुल रहा है',
  'What this chapter covers': 'इस अध्याय में क्या है',
  'Easy explanation': 'आसान व्याख्या',
  'Key points to remember': 'याद रखने योग्य मुख्य बातें',
  'Worked example': 'हल किया उदाहरण',
  'Start the lesson': 'पाठ शुरू करें',
  'Ask me about this concept': 'इस अवधारणा पर मुझसे पूछें',
  'Previous chapter': 'पिछला अध्याय',
  'Next chapter': 'अगला अध्याय',
  'Read slowly. Nothing here is timed, and reading does not change your mastery map.':
    'धीरे पढ़ें। यहाँ कुछ समयबद्ध नहीं है, और पढ़ने से आपका दक्षता मानचित्र नहीं बदलता।',
  'Every chapter of the AP Board Class 10 maths syllabus, explained in plain words. Open a topic to read each concept slowly, with its key points and a worked example.':
    'एपी बोर्ड कक्षा 10 गणित पाठ्यक्रम का हर अध्याय, आसान शब्दों में। किसी विषय को खोलकर हर अवधारणा धीरे-धीरे पढ़ें — मुख्य बातों और एक हल किए उदाहरण के साथ।',

  // day streak
  'Read a Learn topic or finish a lesson and the flame keeps burning.':
    'कोई विषय पढ़ें या पाठ पूरा करें — आपकी दिन-लय चलती रहती है।',
  'Read a topic today': 'आज एक विषय पढ़ें',
  'Read another topic': 'एक और विषय पढ़ें',

  // continuous run ("reels")
  'Up next': 'अगला',
  'Start now': 'अभी शुरू करें',
  Stop: 'रोकें',
  'It starts on its own in a moment.': 'यह कुछ ही पल में अपने आप शुरू हो जाएगा।',
  'Chapter diagnostic': 'अध्याय नैदानिक जाँच',
  'Next lesson': 'अगला पाठ',
  'Assessment complete.': 'मूल्यांकन पूरा हुआ।',
  'See the full report →': 'पूरी रिपोर्ट देखें →',
  'Every answer is saved. The run keeps going — or open the report to see the evidence.':
    'हर उत्तर सुरक्षित है। यह क्रम चलता रहता है — या साक्ष्य देखने के लिए रिपोर्ट खोलें।',
};
