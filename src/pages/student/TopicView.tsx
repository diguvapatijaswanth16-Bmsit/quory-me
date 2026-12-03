import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useApi } from '../../lib/useApi';
import { post } from '../../lib/api';
import { useLanguage } from '../../lib/language';
import { Button, Card, Chip, ErrorBox, Loading, SectionHeading } from '../../components/ui';
import { Icon } from '../../components/icons';
import { ContinueRail, type ContinueStep } from '../../components/ContinueRail';
import type { LanguageCode } from '../../lib/languages';

interface ConceptView {
  id: string;
  name: string;
  idea: string;
  minutes: number;
  lessonId: string | null;
  explain: string[];
  keyPoints: string[];
  example: { problem: string; work: string[]; answer: string } | null;
  translations: Record<
    string,
    { name: string; idea: string; explain: string[]; keyPoints: string[]; example: { problem: string; work: string[]; answer: string } | null }
  >;
}

interface TopicResponse {
  topic: {
    id: string;
    number: number;
    name: string;
    description: string;
    tagline: string;
    overview: string;
    names: Record<string, string>;
    texts: Record<string, { tagline: string; overview: string }>;
    concepts: ConceptView[];
  };
  previous: { id: string; name: string; number: number; names: Record<string, string> } | null;
  next: { id: string; name: string; number: number; names: Record<string, string> } | null;
  readToday: boolean;
  streak: number;
}

// Reader chrome, written out per language so the whole page switches with the
// selector — the chapter content itself carries its own translations.
const LABELS: Record<LanguageCode, Record<string, string>> = {
  en: {
    back: 'Learn topics',
    board: 'AP Board',
    classLevel: 'Class 10',
    chapter: 'Chapter',
    covers: 'What this chapter covers',
    note: 'Read slowly. Nothing here is timed, and reading does not change your mastery map.',
    explain: 'Easy explanation',
    keyPoints: 'Key points to remember',
    example: 'Worked example',
    answer: 'Answer',
    lesson: 'Start the lesson',
    ask: 'Ask me about this concept',
    prev: 'Previous chapter',
    next: 'Next chapter',
    concept: 'Concept',
    min: 'min',
    opening: 'Opening the topic',
    readCta: 'I read this chapter',
    readDoneCta: 'Read today',
    readNote: 'Mark it read to keep your day streak alive. The first read of each day earns 10 XP.',
    streak: 'day streak',
    readError: 'Could not save that. Try again.',
  },
  hi: {
    back: 'अंश सीखें',
    board: 'एपी बोर्ड',
    classLevel: 'कक्षा 10',
    chapter: 'अध्याय',
    covers: 'इस अध्याय में क्या है',
    note: 'आराम से पढ़ें। यहाँ कुछ भी समयबद्ध नहीं है, और पढ़ने से आपका मास्टरी नक्शा नहीं बदलता।',
    explain: 'आसान व्याख्या',
    keyPoints: 'याद रखने योग्य मुख्य बातें',
    example: 'हल किया उदाहरण',
    answer: 'उत्तर',
    lesson: 'पाठ शुरू करें',
    ask: 'इस अवधारणा पर ट्यूटर से पूछें',
    prev: 'पिछला अध्याय',
    next: 'अगला अध्याय',
    concept: 'अवधारणा',
    min: 'मिनट',
    opening: 'अध्याय खुल रहा है',
    readCta: 'मैंने यह अध्याय पढ़ा',
    readDoneCta: 'आज पढ़ लिया',
    readNote: 'इसे पढ़ा हुआ चिह्नित करें और अपनी दिन-लय बनाए रखें। हर दिन का पहला पठन 10 XP देता है।',
    streak: 'दिन की लय',
    readError: 'सहेजा नहीं जा सका। फिर प्रयास करें।',
  },
  kn: {
    back: 'ವಿಷಯಗಳನ್ನು ಕಲಿಯಿರಿ',
    board: 'ಎಪಿ ಮಂಡಳಿ',
    classLevel: '10ನೇ ತರಗತಿ',
    chapter: 'ಅಧ್ಯಾಯ',
    covers: 'ಈ ಅಧ್ಯಾಯದಲ್ಲಿ ಏನಿದೆ',
    note: 'ನಿಧಾನವಾಗಿ ಓದಿ. ಇಲ್ಲಿ ಯಾವುದೂ ಸಮಯಬದ್ಧವಲ್ಲ, ಓದುವುದರಿಂದ ನಿಮ್ಮ ಮಾಸ್ಟರಿ ನಕ್ಷೆ ಬದಲಾಗುವುದಿಲ್ಲ.',
    explain: 'ಸುಲಭ ವಿವರಣೆ',
    keyPoints: 'ನೆನಪಿಡಬೇಕಾದ ಮುಖ್ಯ ಅಂಶಗಳು',
    example: 'ಬಿಡಿಸಿದ ಉದಾಹರಣೆ',
    answer: 'ಉತ್ತರ',
    lesson: 'ಪಾಠ ಪ್ರಾರಂಭಿಸಿ',
    ask: 'ಈ ಪರಿಕಲ್ಪನೆ ಬಗ್ಗೆ ಟ್ಯೂಟರ್‌ಗೆ ಕೇಳಿ',
    prev: 'ಹಿಂದಿನ ಅಧ್ಯಾಯ',
    next: 'ಮುಂದಿನ ಅಧ್ಯಾಯ',
    concept: 'ಪರಿಕಲ್ಪನೆ',
    min: 'ನಿಮಿಷ',
    opening: 'ಅಧ್ಯಾಯ ತೆರೆಯುತ್ತಿದೆ',
    readCta: 'ಈ ಅಧ್ಯಾಯ ಓದಿದೆ',
    readDoneCta: 'ಇಂದು ಓದಲಾಗಿದೆ',
    readNote: 'ಓದಿದೆ ಎಂದು ಗುರುತಿಸಿ ನಿಮ್ಮ ದಿನದ ಸರಣಿ ಉಳಿಸಿ. ಪ್ರತಿದಿನದ ಮೊದಲ ಓದಿಗೆ 10 XP ಸಿಗುತ್ತದೆ.',
    streak: 'ದಿನದ ಸರಣಿ',
    readError: 'ಉಳಿಸಲಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
  },
  te: {
    back: 'అంశాలు నేర్చుకోండి',
    board: 'ఏపీ బోర్డు',
    classLevel: '10వ తరగతి',
    chapter: 'అధ్యాయం',
    covers: 'ఈ అధ్యాయంలో ఏమి ఉంది',
    note: 'నెమ్మదిగా చదవండి. ఇక్కడ ఏదీ సమయబద్ధం కాదు, చదవడం మీ మాస్టరీ పటాన్ని మార్చదు.',
    explain: 'సులభ వివరణ',
    keyPoints: 'గుర్తుంచుకోవాల్సిన ముఖ్యాంశాలు',
    example: 'సాధించిన ఉదాహరణ',
    answer: 'సమాధానం',
    lesson: 'పాఠం ప్రారంభించండి',
    ask: 'ఈ భావన గురించి ట్యూటర్‌ను అడగండి',
    prev: 'మునుపటి అధ్యాయం',
    next: 'తదుపరి అధ్యాయం',
    concept: 'భావన',
    min: 'నిమిషాలు',
    opening: 'అధ్యాయం తెరుస్తోంది',
    readCta: 'ఈ అధ్యాయం చదివాను',
    readDoneCta: 'ఈరోజు చదివారు',
    readNote: 'చదివినట్టు గుర్తించి మీ రోజుల వరుసను కొనసాగించండి. ప్రతి రోజు మొదటి పఠనానికి 10 XP వస్తుంది.',
    streak: 'రోజుల వరుస',
    readError: 'సేవ్ చేయలేకపోయాం. మళ్లీ ప్రయత్నించండి.',
  },
  ta: {
    back: 'தலைப்புகளைக் கற்க',
    board: 'ஏபி வாரியம்',
    classLevel: '10ஆம் வகுப்பு',
    chapter: 'அத்தியாயம்',
    covers: 'இந்த அத்தியாயத்தில் என்ன உள்ளது',
    note: 'மெதுவாகப் படியுங்கள். இங்கு எதற்கும் நேர வரம்பு இல்லை, படிப்பது உங்கள் தேர்ச்சி வரைபடத்தை மாற்றாது.',
    explain: 'எளிய விளக்கம்',
    keyPoints: 'நினைவில் வைக்க வேண்டிய முக்கியக் குறிப்புகள்',
    example: 'தீர்க்கப்பட்ட எடுத்துக்காட்டு',
    answer: 'விடை',
    lesson: 'பாடத்தைத் தொடங்கு',
    ask: 'இந்தக் கருத்தைப் பற்றி துணையிடம் கேள்',
    prev: 'முந்தைய அத்தியாயம்',
    next: 'அடுத்த அத்தியாயம்',
    concept: 'கருத்து',
    min: 'நிமிடம்',
    opening: 'அத்தியாயம் திறக்கிறது',
    readCta: 'இந்த அத்தியாயத்தைப் படித்தேன்',
    readDoneCta: 'இன்று படித்தது',
    readNote: 'படித்ததாகக் குறியிட்டு உங்கள் நாள் தொடரைத் தொடருங்கள். ஒவ்வொரு நாளின் முதல் படிப்புக்கு 10 XP கிடைக்கும்.',
    streak: 'நாள் தொடர்',
    readError: 'சேமிக்க முடியவில்லை. மீண்டும் முயலுங்கள்.',
  },
};

export default function TopicView() {
  const { chapterId } = useParams();
  const { data, loading, error, reload } = useApi<TopicResponse>(`/student/topics/${chapterId}`);
  const language = useLanguage();
  const t = LABELS[language] ?? LABELS.en;
  const [marked, setMarked] = useState<{ readToday: boolean; streak: number; xpGain: number } | null>(null);
  const [nextUp, setNextUp] = useState<ContinueStep | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  if (loading && !data) return <Loading label={t.opening} />;
  if (error && !data) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return null;

  const { topic, previous, next } = data;
  const local = (item: { name: string; names?: Record<string, string> }) =>
    language === 'en' ? item.name : item.names?.[language] ?? item.name;
  const chapterName = local(topic);
  const tagline = language === 'en' ? topic.tagline : topic.texts?.[language]?.tagline ?? topic.tagline;
  const overview = language === 'en' ? topic.overview : topic.texts?.[language]?.overview ?? topic.overview;
  const readToday = marked?.readToday ?? data.readToday;
  const streak = marked?.streak ?? data.streak;

  const markRead = async () => {
    if (!chapterId || saving || readToday) return;
    setSaving(true);
    setSaveError(null);
    try {
      const result = await post<{ readToday: boolean; streak: number; xpGain: number; nextUp?: ContinueStep | null }>(
        `/student/topics/${chapterId}/read`,
      );
      setMarked(result);
      setNextUp(result.nextUp ?? null);
    } catch {
      setSaveError(t.readError);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link to="/student/topics" className="text-xs font-semibold text-brand-700 hover:underline">
          ← {t.back}
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Chip tone="brand">{t.board}</Chip>
          <Chip>{t.classLevel}</Chip>
          <Chip>
            {t.chapter} {topic.number}
          </Chip>
        </div>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">{chapterName}</h1>
        {chapterName !== topic.name ? <p className="mt-1 text-sm font-semibold text-slate-500">{topic.name}</p> : null}
        <p className="mt-2 text-sm leading-relaxed text-muted">{tagline}</p>
      </div>

      <Card className="card-pad flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-bold text-ink">
            <span className="text-amber-600">🔥 {streak}</span> {t.streak}
          </p>
          <p className="mt-1 max-w-md text-xs leading-relaxed text-muted">{readToday ? t.readDoneCta : t.readNote}</p>
          {marked?.xpGain ? <p className="mt-1 text-xs font-semibold text-emerald-700">+{marked.xpGain} XP</p> : null}
          {saveError ? <p className="mt-1 text-xs font-semibold text-rose-600">{saveError}</p> : null}
        </div>
        <Button size="sm" variant={readToday ? 'secondary' : 'primary'} icon="check" onClick={markRead} disabled={saving || readToday}>
          {readToday ? t.readDoneCta : t.readCta}
        </Button>
      </Card>

      {nextUp ? <ContinueRail step={nextUp} doneTitle={chapterName} seconds={10} /> : null}

      <Card className="card-pad">
        <SectionHeading title={t.covers} />
        <p className="mt-2 text-sm leading-relaxed text-slate-600">{overview}</p>
        <p className="mt-3 text-xs text-muted">{t.note}</p>
      </Card>

      {topic.concepts.map((concept, index) => {
        const translated = language === 'en' ? null : concept.translations?.[language];
        const conceptName = language === 'en' ? concept.name : translated?.name ?? concept.name;
        const idea = language === 'en' ? concept.idea : translated?.idea ?? concept.idea;
        const explain = translated?.explain ?? concept.explain;
        const keyPoints = translated?.keyPoints ?? concept.keyPoints;
        const example = translated?.example ?? concept.example;
        return (
          <Card key={concept.id} className="card-pad">
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">{index + 1}</span>
              <Chip>
                {t.concept} {index + 1}
              </Chip>
              <Chip>
                <Icon name="clock" className="h-3 w-3" /> {concept.minutes} {t.min}
              </Chip>
            </div>
            <h2 className="mt-3 text-lg font-extrabold text-ink">{conceptName}</h2>
            {conceptName !== concept.name ? <p className="text-xs font-medium text-slate-500">{concept.name}</p> : null}
            <p className="mt-2 text-sm font-medium text-brand-900">{idea}</p>

            <SectionHeading title={t.explain} />
            <div className="mt-2 space-y-2">
              {explain.map((paragraph, position) => (
                <p key={position} className="text-sm leading-relaxed text-slate-600">
                  {paragraph}
                </p>
              ))}
            </div>

            {keyPoints.length ? (
              <>
                <p className="mt-4 text-sm font-bold text-ink">{t.keyPoints}</p>
                <ul className="mt-2 space-y-1.5">
                  {keyPoints.map((point) => (
                    <li key={point} className="flex items-start gap-2 text-sm text-slate-600">
                      <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      {point}
                    </li>
                  ))}
                </ul>
              </>
            ) : null}

            {example ? (
              <div className="mt-4 rounded-xl border border-line p-4">
                <p className="text-sm font-bold text-ink">{t.example}</p>
                <p className="mt-1 text-sm text-slate-700">{example.problem}</p>
                <ol className="mt-2 space-y-1">
                  {example.work.map((line, position) => (
                    <li key={position} className="flex gap-2 text-sm text-slate-600">
                      <span className="text-xs font-bold text-brand-500">{position + 1}.</span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ol>
                <p className="mt-2 rounded-lg bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-800">
                  {t.answer}: {example.answer}
                </p>
              </div>
            ) : null}

            {concept.lessonId ? (
              <div className="mt-4 flex flex-wrap gap-2">
                <Link to={`/student/lessons/${concept.lessonId}`}>
                  <Button size="sm" variant="secondary" icon="book">
                    {t.lesson}
                  </Button>
                </Link>
              </div>
            ) : null}
          </Card>
        );
      })}

      <div className="grid gap-3 sm:grid-cols-2">
        {previous ? (
          <Link to={`/student/topics/${previous.id}`} className="rounded-xl border border-line bg-white px-4 py-3 hover:border-brand-300 hover:bg-brand-50/40">
            <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">{t.prev}</p>
            <p className="mt-1 text-sm font-semibold text-ink">
              {previous.number}. {local(previous)}
            </p>
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link
            to={`/student/topics/${next.id}`}
            className="rounded-xl border border-line bg-white px-4 py-3 text-right hover:border-brand-300 hover:bg-brand-50/40"
          >
            <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">{t.next}</p>
            <p className="mt-1 text-sm font-semibold text-ink">
              {next.number}. {local(next)}
            </p>
          </Link>
        ) : null}
      </div>
    </div>
  );
}
