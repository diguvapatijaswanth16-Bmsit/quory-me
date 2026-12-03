import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { KnowledgeMap, MapNode } from '../../../shared/types';
import { useApi } from '../../lib/useApi';
import { Alert, Button, Card, Chip, Empty, ErrorBox, Loading, SectionHeading, StatusPill, cn } from '../../components/ui';
import { KnowledgeMapGraph, MapLegend } from '../../components/KnowledgeMap';
import { Icon } from '../../components/icons';
import { STAGE_LABEL, formatDate, pct } from '../../lib/format';

interface MapResponse extends KnowledgeMap {
  chapters: { id: string; name: string; classLevel: number }[];
}

interface ConceptDetail {
  concept: { id: string; name: string; summary: string; stage: string; classLevel: number; chapterId: string; chapterName: string };
  node: MapNode | null;
  prerequisites: { id: string; name: string }[];
  history: { prompt: string; answer: string; correctAnswer: string; isCorrect: boolean; misconception: string | null; date: string; kind: string; probed: boolean }[];
  gap: { confidence: number; status: string; evidence_count: number } | null;
  lesson: { id: string; title: string; minutes: number };
  practice: { id: string; prompt: string; answer: string; explanation: string }[];
}

export default function KnowledgeMapPage() {
  const [chapterId, setChapterId] = useState<string>('');
  const map = useApi<MapResponse>(`/student/knowledge-map${chapterId ? `?chapterId=${chapterId}` : ''}`);
  const [selected, setSelected] = useState<string | null>(null);
  const detail = useApi<ConceptDetail>(selected ? `/student/concepts/${selected}` : null);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (map.data && !chapterId) setChapterId(map.data.chapterId);
  }, [map.data, chapterId]);

  if (map.loading && !map.data) return <Loading label="Drawing your knowledge map" />;
  if (map.error && !map.data) return <ErrorBox message={map.error} onRetry={map.reload} />;
  if (!map.data) return null;

  const data = map.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">Knowledge gap map</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            Each concept is coloured by your recorded answers. Connections show prerequisites: a gap is easier to rebuild when its foundations are
            already strong.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-xs font-semibold text-muted" htmlFor="chapter">
            Chapter
          </label>
          <select id="chapter" className="input mt-0 w-auto py-2" value={chapterId} onChange={(event) => { setChapterId(event.target.value); setSelected(null); }}>
            {data.chapters.map((chapter) => (
              <option key={chapter.id} value={chapter.id}>
                {chapter.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        {[
          { label: 'Strong', value: data.summary.strong, tone: 'text-emerald-700 bg-emerald-50' },
          { label: 'Needs practice', value: data.summary.practice, tone: 'text-amber-700 bg-amber-50' },
          { label: 'Significant difficulty', value: data.summary.gap, tone: 'text-rose-700 bg-rose-50' },
          { label: 'Not assessed', value: data.summary.unassessed, tone: 'text-slate-600 bg-slate-100' },
        ].map((item) => (
          <div key={item.label} className={cn('rounded-2xl px-4 py-3', item.tone)}>
            <p className="text-2xl font-extrabold">{item.value}</p>
            <p className="text-xs font-semibold">{item.label}</p>
          </div>
        ))}
      </div>

      <Card className="card-pad">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SectionHeading title={data.chapterName} subtitle="Click any concept to see its evidence, prerequisites, lesson and practice questions." />
          <MapLegend />
        </div>
        <div className="mt-4">
          <KnowledgeMapGraph data={data} selectedId={selected} onSelect={(node) => setSelected(node.conceptId)} />
        </div>
        <p className="mt-2 text-[11px] text-muted">
          Grey means “not yet assessed”: the map never invents a mastery percentage. A percentage is shown only after at least two answers on that
          concept.
        </p>
      </Card>

      <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        <Card className="card-pad">
          <SectionHeading
            title={detail.data ? detail.data.concept.name : 'Select a concept'}
            subtitle={detail.data ? detail.data.concept.summary : 'The detail panel shows assessment history, prerequisites and practice questions.'}
            action={detail.data ? <StatusPill status={(detail.data.node?.status ?? 'unassessed') as any} /> : undefined}
          />

          {!selected ? (
            <div className="mt-4">
              <Empty icon="map" title="Nothing selected" body="Choose a node on the map (for example “Negative Signs in Brackets”) to inspect the evidence behind it." />
            </div>
          ) : detail.loading && !detail.data ? (
            <Loading />
          ) : detail.error ? (
            <ErrorBox message={detail.error} onRetry={detail.reload} />
          ) : detail.data ? (
            <div className="mt-4 space-y-5">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl bg-mist/70 p-3">
                  <p className="text-[11px] font-bold tracking-wide text-muted uppercase">Evidence</p>
                  <p className="mt-1 text-sm font-semibold text-ink">{detail.data.node?.attempts ?? 0} answers</p>
                  <p className="text-xs text-muted">{detail.data.node?.correct ?? 0} correct</p>
                </div>
                <div className="rounded-xl bg-mist/70 p-3">
                  <p className="text-[11px] font-bold tracking-wide text-muted uppercase">Mastery</p>
                  <p className="mt-1 text-sm font-semibold text-ink">{detail.data.node?.masteryPercent === null ? 'Limited evidence' : pct(detail.data.node?.masteryPercent)}</p>
                  <p className="text-xs text-muted">{STAGE_LABEL[detail.data.concept.stage] ?? detail.data.concept.stage}</p>
                </div>
                <div className="rounded-xl bg-mist/70 p-3">
                  <p className="text-[11px] font-bold tracking-wide text-muted uppercase">Gap confidence</p>
                  <p className="mt-1 text-sm font-semibold text-ink">{detail.data.gap ? pct(detail.data.gap.confidence * 100) : 'None recorded'}</p>
                  <p className="text-xs text-muted">{detail.data.gap?.status === 'open' ? 'Open' : detail.data.gap?.status ?? 'No gap'}</p>
                </div>
              </div>

              {detail.data.gap?.status === 'open' ? (
                <Alert tone="rose" title="This is an open knowledge gap">
                  It is backed by {detail.data.gap.evidence_count} piece(s) of assessment evidence. Rebuild it with the foundation lesson, then
                  confirm it with a reassessment.
                </Alert>
              ) : null}

              <div className="flex flex-wrap gap-2">
                <Link to={`/student/lessons/${detail.data.lesson.id}`}>
                  <Button size="sm" icon="book">
                    {detail.data.lesson.title}
                  </Button>
                </Link>
                <Link to={`/student/tutor?concept=${detail.data.concept.id}`}>
                  <Button size="sm" variant="secondary" icon="sparkles">
                    Ask me
                  </Button>
                </Link>
              </div>

              {detail.data.prerequisites.length ? (
                <div>
                  <p className="text-xs font-bold tracking-wide text-muted uppercase">Prerequisites</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {detail.data.prerequisites.map((prereq) => (
                      <button
                        key={prereq.id}
                        onClick={() => setSelected(prereq.id)}
                        className="rounded-full border border-line px-3 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-50"
                      >
                        {prereq.name}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              <div>
                <p className="text-xs font-bold tracking-wide text-muted uppercase">Assessment history</p>
                <div className="mt-2 space-y-2">
                  {detail.data.history.length ? (
                    detail.data.history.slice(0, 6).map((entry, index) => (
                      <div key={index} className="rounded-xl border border-line px-3.5 py-2.5 text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-medium text-ink">{entry.prompt}</span>
                          <span className={cn('chip', entry.isCorrect ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700')}>{entry.isCorrect ? 'Correct' : 'Incorrect'}</span>
                        </div>
                        <p className="mt-1 text-xs text-muted">
                          Your answer: {entry.answer} · Correct: {entry.correctAnswer} · {formatDate(entry.date)} {entry.probed ? '· confirmation question' : ''}
                        </p>
                        {entry.misconception ? <p className="mt-1 text-xs text-rose-700">{entry.misconception}</p> : null}
                      </div>
                    ))
                  ) : (
                    <p className="rounded-xl border border-dashed border-line px-3.5 py-4 text-sm text-muted">No answers recorded on this concept yet.</p>
                  )}
                </div>
              </div>
            </div>
          ) : null}
        </Card>

        <Card className="card-pad">
          <SectionHeading title="Practice this concept" subtitle="Try each question, then reveal the worked answer." />
          <div className="mt-4 space-y-3">
            {detail.data?.practice.length ? (
              detail.data.practice.map((question) => (
                <div key={question.id} className="rounded-xl border border-line p-3.5">
                  <p className="text-sm font-semibold text-ink">{question.prompt}</p>
                  <button
                    onClick={() => setRevealed((current) => ({ ...current, [question.id]: !current[question.id] }))}
                    className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 hover:underline"
                  >
                    <Icon name="chevron" className={cn('h-3.5 w-3.5 transition', revealed[question.id] && 'rotate-90')} />
                    {revealed[question.id] ? 'Hide answer' : 'Reveal answer'}
                  </button>
                  {revealed[question.id] ? (
                    <div className="mt-2 rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-900">
                      <p className="font-semibold">Answer: {question.answer}</p>
                      <p className="mt-1 text-xs">{question.explanation}</p>
                    </div>
                  ) : null}
                </div>
              ))
            ) : (
              <p className="text-sm text-muted">Select a concept to load its practice questions.</p>
            )}
          </div>
          <div className="mt-5 rounded-xl bg-mist/80 p-3">
            <p className="text-xs leading-relaxed text-muted">
              A lesson or practice answer does not close a gap. Only a later assessment with enough evidence can mark a concept as demonstrated.
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
