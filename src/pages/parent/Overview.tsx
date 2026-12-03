import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../../lib/useApi';
import { post } from '../../lib/api';
import { Alert, Button, Card, Chip, Empty, ErrorBox, Field, Loading, SectionHeading, Stat } from '../../components/ui';
import { Icon } from '../../components/icons';
import { Mascot } from '../../components/Mascot';
import { cn } from '../../components/ui';

interface Child {
  id: string;
  name: string;
  classLevel: number;
  latestScore: number | null;
  initialScore: number | null;
  improvement: number | null;
  openGaps: number;
  level: number;
}

export default function ParentOverview() {
  const { data, loading, error, reload } = useApi<{ children: Child[] }>('/parent/children');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'emerald' | 'rose'; text: string } | null>(null);

  async function link(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      const response = await post<{ child: string }>('/parent/link', { code });
      setNotice({ tone: 'emerald', text: `${response.child} is now linked to your account.` });
      setCode('');
      await reload();
    } catch (err: any) {
      setNotice({ tone: 'rose', text: err?.message ?? 'Could not link that student.' });
    } finally {
      setBusy(false);
    }
  }

  if (loading && !data) return <Loading label="Loading linked children" />;
  if (error && !data) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return null;

  const children = data.children;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">Parent portal</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            A plain-language view of your child's progress. You only ever see children linked to your own account, and no personal data is shared
            with other parents or students.
          </p>
        </div>
      </div>

      {notice ? <Alert tone={notice.tone}>{notice.text}</Alert> : null}

      {children.length ? (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Stat label="Linked children" value={children.length} hint="Each linked with a personal code" />
            <Stat label="Open foundations" value={children.reduce((sum, child) => sum + child.openGaps, 0)} tone="rose" hint="Rebuilt through lessons and reassessment" />
            <Stat label="Average score" value={children.some((child) => child.latestScore !== null) ? `${Math.round(children.reduce((sum, child) => sum + (child.latestScore ?? 0), 0) / children.filter((child) => child.latestScore !== null).length)}%` : '—'} tone="emerald" hint="Latest scores" />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {children.map((child) => (
              <Card key={child.id} className="card-pad">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Chip tone="brand">Class {child.classLevel}</Chip>
                    <h2 className="mt-2 text-lg font-bold text-ink">{child.name}</h2>
                    <p className="text-xs text-muted">Learning level {child.level}</p>
                  </div>
                  <Mascot size={52} />
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg bg-mist/80 py-2">
                    <p className="text-sm font-extrabold text-ink">{child.initialScore === null ? '—' : `${child.initialScore}%`}</p>
                    <p className="text-[10px] font-medium text-muted">initial</p>
                  </div>
                  <div className="rounded-lg bg-mist/80 py-2">
                    <p className={cn('text-sm font-extrabold', (child.latestScore ?? 0) >= 70 ? 'text-emerald-600' : 'text-ink')}>{child.latestScore === null ? '—' : `${child.latestScore}%`}</p>
                    <p className="text-[10px] font-medium text-muted">latest</p>
                  </div>
                  <div className="rounded-lg bg-mist/80 py-2">
                    <p className={cn('text-sm font-extrabold', (child.improvement ?? 0) > 0 ? 'text-emerald-600' : 'text-slate-500')}>
                      {child.improvement === null ? '—' : `${child.improvement > 0 ? '+' : ''}${child.improvement}`}
                    </p>
                    <p className="text-[10px] font-medium text-muted">change</p>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <span className={cn('chip', child.openGaps ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700')}>
                    {child.openGaps ? `${child.openGaps} open foundation${child.openGaps > 1 ? 's' : ''}` : 'No open gaps'}
                  </span>
                  <Link to={`/parent/children/${child.id}`} className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline">
                    View progress <Icon name="chevron" className="h-4 w-4" />
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </>
      ) : (
        <Empty
          icon="home"
          title="No child linked yet"
          body="Ask your child for their personal link code (it is shown on their student dashboard) and add it below. Codes look like AARAV-4821."
        />
      )}

      <Card className="card-pad max-w-xl">
        <SectionHeading title="Link your child" subtitle="The student can find their personal code on their dashboard." />
        <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={link}>
          <Field label="Child's link code">
            <input className="input mt-0 w-60 uppercase" value={code} onChange={(event) => setCode(event.target.value)} placeholder="AARAV-4821" />
          </Field>
          <Button type="submit" loading={busy} disabled={!code.trim()} icon="plus">
            Link child
          </Button>
        </form>
        <p className="mt-3 text-xs leading-relaxed text-muted">
          For the hackathon demo, sign in as the parent demo account to see Aarav's linked record. The code is only an invitation; you cannot see any
          other student's data.
        </p>
      </Card>
    </div>
  );
}
