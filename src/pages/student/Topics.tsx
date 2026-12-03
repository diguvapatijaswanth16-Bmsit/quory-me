import React from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../../lib/useApi';
import { useLanguage } from '../../lib/language';
import { Card, Chip, ErrorBox, Loading } from '../../components/ui';
import { Icon } from '../../components/icons';

interface TopicRow {
  id: string;
  number: number;
  name: string;
  description: string;
  tagline: string;
  names: Record<string, string>;
  texts: Record<string, { tagline: string; overview: string }>;
  conceptCount: number;
}

interface TopicsResponse {
  board: string;
  classLevel: number;
  chapters: TopicRow[];
}

export default function Topics() {
  const { data, loading, error, reload } = useApi<TopicsResponse>('/student/topics');
  const language = useLanguage();

  if (loading && !data) return <Loading label="Loading topics" />;
  if (error && !data) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">Learn topics</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          Every chapter of the AP Board Class 10 maths syllabus, explained in plain words. Open a topic to read each concept slowly, with its key
          points and a worked example.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Chip tone="brand">AP Board</Chip>
          <Chip>Class 10</Chip>
          <Chip>
            <Icon name="book" className="h-3 w-3" /> {data.chapters.length} chapters
          </Chip>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {data.chapters.map((chapter) => {
          const localName = language === 'en' ? chapter.name : chapter.names?.[language] ?? chapter.name;
          const localTagline = language === 'en' ? chapter.tagline : chapter.texts?.[language]?.tagline ?? chapter.tagline;
          return (
            <Card key={chapter.id} className="card-pad flex flex-col justify-between">
              <div>
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-sm font-extrabold text-brand-700">
                    {chapter.number}
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-ink">{localName}</h2>
                    {localName !== chapter.name ? <p className="text-xs font-medium text-muted">{chapter.name}</p> : null}
                  </div>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">{localTagline}</p>
                <p className="mt-1 text-xs text-muted">{chapter.conceptCount} concepts</p>
              </div>
              <div className="mt-4">
                <Link to={`/student/topics/${chapter.id}`}>
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline">
                    Open topic <Icon name="arrow" className="h-4 w-4" />
                  </span>
                </Link>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
