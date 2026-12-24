import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { MATH_SUBJECT_META, type ExamFreqTier, type MathSubject, type SzuTier } from '@/types';

export type BadgeTone = 'neutral' | 'primary' | 'emerald' | 'amber' | 'crimson' | 'vermilion' | 'sky';

const BADGE_STYLES: Record<BadgeTone, React.CSSProperties> = {
  neutral: {
    backgroundColor: 'var(--bg-subtle)',
    color: 'var(--text-secondary)',
    borderColor: 'var(--border-default)',
  },
  primary: {
    backgroundColor: 'var(--accent-primary-soft)',
    color: 'var(--accent-primary)',
    borderColor: 'var(--accent-primary-border)',
  },
  emerald: {
    backgroundColor: 'var(--accent-emerald-soft)',
    color: 'var(--accent-emerald)',
    borderColor: 'var(--accent-emerald-border)',
  },
  amber: {
    backgroundColor: 'var(--accent-amber-soft)',
    color: 'var(--accent-amber)',
    borderColor: 'var(--accent-amber-border)',
  },
  crimson: {
    backgroundColor: 'var(--accent-crimson-soft)',
    color: 'var(--accent-crimson)',
    borderColor: 'var(--accent-crimson-border)',
  },
  vermilion: {
    backgroundColor: 'var(--accent-vermilion-soft)',
    color: 'var(--accent-vermilion)',
    borderColor: 'var(--accent-vermilion-border)',
  },
  sky: {
    backgroundColor: 'var(--accent-sky-soft)',
    color: 'var(--accent-sky)',
    borderColor: 'var(--accent-sky-border)',
  },
};

export interface BadgeProps {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}

export function Badge({ children, tone = 'neutral', className = '' }: BadgeProps): React.ReactElement {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium leading-tight ${className}`}
      style={BADGE_STYLES[tone]}
    >
      {children}
    </span>
  );
}

export function SubjectBadge({
  subject,
  short = true,
  className = '',
}: {
  subject: MathSubject;
  short?: boolean;
  className?: string;
}): React.ReactElement {
  const meta = MATH_SUBJECT_META[subject];
  const cls =
    subject === 'calculus'
      ? 'subject-calculus'
      : subject === 'linear'
        ? 'subject-linear'
        : 'subject-probability';
  return (
    <span
      className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-semibold leading-tight ${cls} ${className}`}
    >
      {short ? meta.shortName : meta.name}
    </span>
  );
}

const FREQ_META: Record<ExamFreqTier, { label: string; tone: BadgeTone }> = {
  S: { label: 'S 级必考', tone: 'vermilion' },
  A: { label: 'A 级高频', tone: 'amber' },
  B: { label: 'B 级常考', tone: 'sky' },
  C: { label: 'C 级了解', tone: 'neutral' },
};

export function FreqBadge({
  tier,
  compact = false,
  className = '',
}: {
  tier: ExamFreqTier;
  compact?: boolean;
  className?: string;
}): React.ReactElement {
  const meta = FREQ_META[tier];
  return (
    <Badge tone={meta.tone} className={`font-mono-tech font-semibold ${className}`}>
      {compact ? tier : meta.label}
    </Badge>
  );
}

export function ExclusiveBadge({ className = '' }: { className?: string }): React.ReactElement {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-semibold leading-tight badge-math1-exclusive ${className}`}
      title="数学一独有考点（数二/数三不要求）"
    >
      数一专属
    </span>
  );
}

const SZU_TIER_META: Record<SzuTier, { label: string; tone: BadgeTone }> = {
  must: { label: '深大保底必拿', tone: 'emerald' },
  target: { label: '稳妥 120+', tone: 'primary' },
  sprint: { label: '冲刺 135+', tone: 'vermilion' },
};

export function SzuTierBadge({ tier, className = '' }: { tier: SzuTier; className?: string }): React.ReactElement {
  const meta = SZU_TIER_META[tier];
  return (
    <Badge tone={meta.tone} className={className}>
      {meta.label}
    </Badge>
  );
}

export function Keycap({ children, className = '' }: { children: React.ReactNode; className?: string }): React.ReactElement {
  return <kbd className={`ky-kbd ${className}`}>{children}</kbd>;
}

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  elevated?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export function Card({
  elevated = false,
  padding = 'md',
  className = '',
  children,
  ...rest
}: CardProps): React.ReactElement {
  const padClass =
    padding === 'none'
      ? ''
      : padding === 'sm'
        ? 'p-4'
        : padding === 'lg'
          ? 'p-6 sm:p-7'
          : 'p-5';
  return (
    <div
      className={`rounded-2xl ${elevated ? 'ky-card-elevated' : 'ky-card'} ${padClass} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
  hideClose?: boolean;
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  maxWidthClass = 'max-w-xl',
  children,
  hideClose = false,
}: ModalProps): React.ReactElement | null {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px] animate-fade-up"
      onClick={onClose}
    >
      <div
        className={`relative max-h-[90dvh] w-full ${maxWidthClass} overflow-y-auto rounded-3xl ky-card-elevated animate-pop-in`}
        onClick={(e) => e.stopPropagation()}
      >
        {(title || !hideClose) && (
          <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-edge-subtle bg-elevated/95 px-6 py-4 backdrop-blur-sm">
            <div className="min-w-0">
              {title && (
                <h2 className="font-editorial text-lg font-bold tracking-tight text-ink sm:text-xl">
                  {title}
                </h2>
              )}
              {subtitle && <p className="mt-0.5 text-xs text-ink-muted">{subtitle}</p>}
            </div>
            {!hideClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="关闭窗口"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-ink-muted transition-colors hover:bg-subtle hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        )}
        <div className="p-6">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

/** Formats study duration consistently: shows `不足 1 分钟` when positive & under 60s. */
export function formatStudyDuration(durationMs: number): string {
  if (!durationMs || durationMs <= 0) return '0 分钟';
  if (durationMs < 60_000) return '不足 1 分钟';
  const totalMin = Math.round(durationMs / 60_000);
  if (totalMin < 60) return `${totalMin} 分钟`;
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return m === 0 ? `${h} 小时` : `${h} 小时 ${m} 分`;
}
