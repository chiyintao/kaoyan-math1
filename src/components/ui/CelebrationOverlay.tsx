import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Award, Flame, Sparkles, X } from 'lucide-react';
import { useMathStore } from '@/stores/useMathStore';

/**
 * Portaled lightweight milestone banner anchored cleanly at `top-[4.5rem]` below sticky header.
 */
export function CelebrationOverlay(): React.ReactElement | null {
  const event = useMathStore((s) => s.celebrationEvent);
  const dismiss = useMathStore((s) => s.dismissCelebration);

  useEffect(() => {
    if (!event) return;
    const timer = window.setTimeout(() => {
      dismiss();
    }, 4500);
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') dismiss();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [event, dismiss]);

  if (!event || typeof document === 'undefined') return null;

  const accentColor =
    event.kind === 'achievement'
      ? 'var(--accent-amber)'
      : event.kind === 'streak'
        ? 'var(--accent-vermilion)'
        : event.kind === 'daily'
          ? 'var(--accent-emerald)'
          : 'var(--accent-primary)';

  const accentSoft =
    event.kind === 'achievement'
      ? 'var(--accent-amber-soft)'
      : event.kind === 'streak'
        ? 'var(--accent-vermilion-soft)'
        : event.kind === 'daily'
          ? 'var(--accent-emerald-soft)'
          : 'var(--accent-primary-soft)';

  const Icon =
    event.kind === 'achievement' ? Award : event.kind === 'streak' ? Flame : Sparkles;

  return createPortal(
    <div className="pointer-events-none fixed inset-x-0 top-[4.5rem] z-50 flex justify-center px-4">
      <div
        role="status"
        aria-live="polite"
        onClick={dismiss}
        className="pointer-events-auto flex max-w-md cursor-pointer items-center gap-3 rounded-2xl border bg-elevated/95 px-4 py-3 shadow-lg backdrop-blur-md animate-pop-in"
        style={{
          borderColor: accentColor,
        }}
      >
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
          style={{ backgroundColor: accentSoft, color: accentColor }}
        >
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="font-editorial text-sm font-bold text-ink">{event.title}</div>
          <div className="mt-0.5 text-xs leading-snug text-ink-secondary">{event.subtitle}</div>
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            dismiss();
          }}
          aria-label="关闭提醒"
          className="shrink-0 rounded-lg p-1 text-ink-muted hover:bg-subtle hover:text-ink"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>,
    document.body,
  );
}
