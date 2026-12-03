import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../../lib/useApi';
import { Button, Card, Chip, Empty, ErrorBox, Loading, SectionHeading, Tabs, cn } from '../../components/ui';
import { Icon } from '../../components/icons';
import { formatDate } from '../../lib/format';

interface LessonRow {
  id: string;
  conceptId: string;
  conceptName: string;
  title: string;
  minutes: number;
  status: string;
  completedAt: string | null;
  recommended: boolean;
}

interface LessonsResponse {
  chapterId: string;
  chapters: { id: string; name: string; classLevel: number }[];
  lessons: LessonRow[];
}

export default function Lessons() {
  const [chapterId, setChapterId] = useState('');
  const { data, loading, error, reload } = useApi<LessonsResponse>(`/student/lessons${chapterId ? `?chapterId=${chapterId}` : ''}`);
  const [tab, setTab] = useState('all');

  useEffect(() => {
    if (data && !chapterId) setChapterId(data.chapterId);
  }, [data, chapterId]);

  if (loading && !data) return <Loading label="Loading lessons" />;
  if (error && !data) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return null;

  const lessons = data.lessons;
  const filtered = tab === 'recommended' ? lessons.filter((lesson) => lesson.recommended) : tab === 'completed' ? lessons.filter((lesson) => lesson.status === 'completed') : lessons;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">Foundation lessons</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            Short, focused lessons on the concepts behind your mistakes. Recommended lessons are those with an open, evidence-backed gap.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Tabs
            tabs={[
              { id: 'all', label: `All (${lessons.length})` },
              { id: 'recommended', label: `Recommended (${lessons.filter((l) => l.recommended).length})` },
              { id: 'completed', label: `Completed (${lessons.filter((l) => l.status === 'completed').length})` },
            ]}
            active={tab}
            onChange={setTab}
          />
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-muted" htmlFor="lesson-chapter">
              Chapter
            </label>
            <select
              id="lesson-chapter"
              className="input mt-0 w-auto py-2"
              value={chapterId}
              onChange={(event) => {
                setChapterId(event.target.value);
                setTab('all');
              }}
            >
              {data.chapters.map((chapter) => (
                <option key={chapter.id} value={chapter.id}>
                  {chapter.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {filtered.length ? (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((lesson) => (
            <Card key={lesson.id} className={cn('card-pad flex flex-col justify-between', lesson.recommended && 'border-brand-300 ring-1 ring-brand-100')}>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Chip tone={lesson.status === 'completed' ? 'emerald' : 'brand'}>{lesson.conceptName}</Chip>
                  {lesson.recommended ? <Chip tone="rose">Recommended for your gap</Chip> : null}
                  {lesson.status === 'completed' ? (
                    <Chip tone="emerald">
                      <Icon name="check" className="h-3 w-3" /> Completed
                    </Chip>
                  ) : null}
                </div>
                <h2 className="mt-3 text-lg font-bold text-ink">{lesson.title}</h2>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
                  <Icon name="clock" className="h-3.5 w-3.5" /> {lesson.minutes} minutes · worked examples + practice
                  {lesson.completedAt ? ` · ${formatDate(lesson.completedAt)}` : ''}
                </p>
              </div>
              <div className="mt-4 flex items-center gap-2">
                <Link to={`/student/lessons/${lesson.id}`}>
                  <Button size="sm" variant={lesson.status === 'completed' ? 'secondary' : 'primary'} icon={lesson.status === 'completed' ? 'refresh' : 'arrow'}>
                    {lesson.status === 'completed' ? 'Review lesson' : 'Start lesson'}
                  </Button>
                </Link>
                <Link to={`/student/tutor?concept=${lesson.conceptId}`}>
                  <Button size="sm" variant="ghost" icon="sparkles">
                    Ask me
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Empty icon="book" title="No lessons in this view" body="Switch to “All” to see every lesson in the chapter." />
      )}

      <Card className="card-pad">
        <SectionHeading title="Why lessons come before harder chapters" />
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          If fractions are shaky, pushing ahead with multi-step equations usually produces new mistakes rather than learning. Quory me orders
          the path by prerequisites, so each lesson depends only on concepts your evidence already supports.
        </p>
      </Card>
    </div>
  );
}
