import type { MasteryStatus } from '../../shared/types';

export const STATUS_META: Record<MasteryStatus, { label: string; color: string; bg: string; border: string; dot: string; text: string }> = {
  strong: { label: 'Demonstrated', color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200', dot: 'bg-emerald-500', text: 'Strong' },
  practice: { label: 'Needs practice', color: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200', dot: 'bg-amber-500', text: 'Practising' },
  gap: { label: 'Significant difficulty', color: 'text-rose-700', bg: 'bg-rose-50', border: 'border-rose-200', dot: 'bg-rose-500', text: 'Gap' },
  unassessed: { label: 'Not yet assessed', color: 'text-slate-600', bg: 'bg-slate-100', border: 'border-slate-200', dot: 'bg-slate-400', text: 'Not assessed' },
};

export const STAGE_LABEL: Record<string, string> = {
  foundation: 'Foundation',
  bridge: 'Bridge',
  current: 'Current chapter',
  advanced: 'Advanced',
};

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
}

export function minutesToLabel(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function dayLabel(day: string): string {
  return { mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat', sun: 'Sun' }[day] ?? day;
}

export function pct(value: number | null | undefined): string {
  return value === null || value === undefined ? '—' : `${Math.round(value)}%`;
}

export function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

export function relativeDay(value: string | null | undefined): string {
  if (!value) return 'No activity yet';
  const then = new Date(value).getTime();
  if (Number.isNaN(then)) return 'No activity yet';
  const days = Math.floor((Date.now() - then) / 86_400_000);
  if (days <= 0) return 'Active today';
  if (days === 1) return 'Active yesterday';
  if (days < 7) return `Active ${days} days ago`;
  return `Last active ${formatDate(value)}`;
}
