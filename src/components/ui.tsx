import React from 'react';
import { Icon } from './icons';
import { STATUS_META, initials } from '../lib/format';
import type { MasteryStatus } from '../../shared/types';

export function cn(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ');
}

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: string;
};

export function Button({ variant = 'primary', size = 'md', loading, icon, className, children, disabled, ...rest }: ButtonProps) {
  const styles = {
    primary: 'bg-brand-600 text-white hover:bg-brand-700 shadow-[0_8px_24px_-12px_rgba(104,71,241,0.9)]',
    secondary: 'bg-white text-brand-700 border border-brand-200 hover:bg-brand-50',
    ghost: 'bg-transparent text-slate-600 hover:bg-slate-100 hover:text-ink',
    danger: 'bg-rose-600 text-white hover:bg-rose-700',
  }[variant];
  const sizes = { sm: 'px-3 py-1.5 text-sm gap-1.5', md: 'px-4 py-2.5 text-sm gap-2', lg: 'px-5 py-3 text-[15px] gap-2' }[size];
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={cn('inline-flex items-center justify-center rounded-xl font-semibold transition disabled:cursor-not-allowed disabled:opacity-60', styles, sizes, className)}
    >
      {loading ? <Spinner className="h-4 w-4" /> : icon ? <Icon name={icon} className="h-4 w-4" /> : null}
      {children}
    </button>
  );
}

export function Spinner({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg className={cn('animate-spin', className)} viewBox="0 0 24 24" fill="none" aria-label="Loading">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.2" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return <section className={cn('card', className)}>{children}</section>;
}

export function SectionHeading({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-lg font-bold tracking-tight text-ink">{title}</h2>
        {subtitle ? <p className="mt-1 max-w-2xl text-sm text-muted">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function StatusPill({ status, showLabel = true }: { status: MasteryStatus; showLabel?: boolean }) {
  const meta = STATUS_META[status];
  return (
    <span className={cn('chip', meta.bg, meta.color, 'border', meta.border)}>
      <span className={cn('h-1.5 w-1.5 rounded-full', meta.dot)} />
      {showLabel ? meta.text : null}
    </span>
  );
}

export function Chip({ tone = 'slate', children, className }: { tone?: 'slate' | 'brand' | 'emerald' | 'amber' | 'rose'; children: React.ReactNode; className?: string }) {
  const tones = {
    slate: 'bg-slate-100 text-slate-600',
    brand: 'bg-brand-50 text-brand-700',
    emerald: 'bg-emerald-50 text-emerald-700',
    amber: 'bg-amber-50 text-amber-700',
    rose: 'bg-rose-50 text-rose-700',
  }[tone];
  return <span className={cn('chip', tones, className)}>{children}</span>;
}

export function ProgressBar({ value, tone = 'brand', className }: { value: number; tone?: 'brand' | 'emerald' | 'amber' | 'rose'; className?: string }) {
  const tones = { brand: 'bg-brand-500', emerald: 'bg-emerald-500', amber: 'bg-amber-500', rose: 'bg-rose-500' }[tone];
  return (
    <div className={cn('h-2 w-full overflow-hidden rounded-full bg-slate-100', className)} role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
      <div className={cn('h-full rounded-full transition-all duration-500', tones)} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

export function Stat({ label, value, hint, tone = 'brand' }: { label: string; value: React.ReactNode; hint?: string; tone?: 'brand' | 'emerald' | 'amber' | 'rose' }) {
  const dot = { brand: 'bg-brand-500', emerald: 'bg-emerald-500', amber: 'bg-amber-500', rose: 'bg-rose-500' }[tone];
  return (
    <div className="rounded-2xl border border-line bg-white p-4">
      <div className="flex items-center gap-2">
        <span className={cn('h-1.5 w-1.5 rounded-full', dot)} />
        <p className="text-xs font-semibold tracking-wide text-muted uppercase">{label}</p>
      </div>
      <p className="mt-2 text-2xl font-bold tracking-tight text-ink">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

export function Alert({ tone = 'brand', title, children }: { tone?: 'brand' | 'emerald' | 'amber' | 'rose' | 'slate'; title?: string; children?: React.ReactNode }) {
  const tones = {
    brand: 'border-brand-200 bg-brand-50 text-brand-900',
    emerald: 'border-emerald-200 bg-emerald-50 text-emerald-900',
    amber: 'border-amber-200 bg-amber-50 text-amber-900',
    rose: 'border-rose-200 bg-rose-50 text-rose-900',
    slate: 'border-line bg-white text-slate-700',
  }[tone];
  return (
    <div className={cn('rounded-2xl border p-4 text-sm', tones)}>
      {title ? <p className="font-bold">{title}</p> : null}
      {children ? <div className={cn(title ? 'mt-1' : '', 'leading-relaxed')}>{children}</div> : null}
    </div>
  );
}

export function Empty({ icon = 'info', title, body, action }: { icon?: string; title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-white/60 px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
        <Icon name={icon} className="h-6 w-6" />
      </div>
      <h3 className="mt-3 font-bold text-ink">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-muted">{body}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean }) {
  React.useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-0 backdrop-blur-sm sm:items-center sm:p-6" onClick={onClose} role="dialog" aria-modal="true" aria-label={title}>
      <div
        className={cn('max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-6', wide ? 'sm:max-w-3xl' : 'sm:max-w-lg')}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <h3 className="text-lg font-bold text-ink">{title}</h3>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100" aria-label="Close">
            <Icon name="close" className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {hint ? <span className="mt-1 block text-xs text-muted">{hint}</span> : null}
    </label>
  );
}

export function Avatar({ name, className, tone = 'brand' }: { name: string; className?: string; tone?: 'brand' | 'emerald' | 'amber' }) {
  const tones = { brand: 'bg-brand-100 text-brand-700', emerald: 'bg-emerald-100 text-emerald-700', amber: 'bg-amber-100 text-amber-700' }[tone];
  return <span className={cn('inline-flex items-center justify-center rounded-full text-sm font-bold', tones, className ?? 'h-10 w-10')}>{initials(name)}</span>;
}

export function Loading({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-sm font-medium text-muted">
      <Spinner /> {label}…
    </div>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <Alert tone="rose" title="Something went wrong">
      <p>{message}</p>
      {onRetry ? (
        <button onClick={onRetry} className="mt-2 font-semibold underline">
          Try again
        </button>
      ) : null}
    </Alert>
  );
}

export function Tabs({ tabs, active, onChange }: { tabs: { id: string; label: string }[]; active: string; onChange: (id: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1" role="tablist">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          role="tab"
          aria-selected={active === tab.id}
          onClick={() => onChange(tab.id)}
          className={cn('rounded-lg px-3 py-1.5 text-sm font-semibold transition', active === tab.id ? 'bg-white text-ink shadow-sm' : 'text-slate-500 hover:text-ink')}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
