import React, { useEffect, useRef, useState } from 'react';
import { Coffee, Pause, Play, RotateCcw, Timer, X } from 'lucide-react';
import { soundEngine } from '@/audio/soundEngine';
import { useMathStore } from '@/stores/useMathStore';
import type { PomodoroWidgetProps } from '@/types';

type Phase = 'focus' | 'break';

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * Dual-mode Pomodoro focus timer (compact header capsule with dropdown panel, or expanded card).
 */
export function PomodoroWidget({ compact = false, className = '' }: PomodoroWidgetProps): React.ReactElement {
  const settings = useMathStore((s) => s.settings);
  const recordPomodoroComplete = useMathStore((s) => s.recordPomodoroComplete);
  const showToast = useMathStore((s) => s.showToast);

  const [phase, setPhase] = useState<Phase>('focus');
  const [running, setRunning] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(settings.pomodoroMinutes * 60);

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const totalSeconds = (phase === 'focus' ? settings.pomodoroMinutes : settings.breakMinutes) * 60;

  // Sync duration when user changes settings while idle
  useEffect(() => {
    if (!running) {
      setSecondsLeft((phase === 'focus' ? settings.pomodoroMinutes : settings.breakMinutes) * 60);
    }
  }, [settings.pomodoroMinutes, settings.breakMinutes, phase, running]);

  // Countdown tick
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          soundEngine.playEffect('pomodoro', settings.soundEffects);
          if (phase === 'focus') {
            void recordPomodoroComplete(settings.pomodoroMinutes * 60_000);
            showToast(`完成 1 个 ${settings.pomodoroMinutes} 分钟专注番茄，休息一下吧`, 'success');
            setPhase('break');
            return settings.breakMinutes * 60;
          }
          showToast('休息结束，继续专心攻克数学一！', 'info');
          setPhase('focus');
          return settings.pomodoroMinutes * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [
    running,
    phase,
    settings.pomodoroMinutes,
    settings.breakMinutes,
    settings.soundEffects,
    recordPomodoroComplete,
    showToast,
  ]);

  // Close compact dropdown on outside click
  useEffect(() => {
    if (!compact || !panelOpen) return;
    const handleClick = (e: MouseEvent): void => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setPanelOpen(false);
      }
    };
    window.addEventListener('mousedown', handleClick);
    return () => window.removeEventListener('mousedown', handleClick);
  }, [compact, panelOpen]);

  const progress = totalSeconds > 0 ? Math.min(1, Math.max(0, 1 - secondsLeft / totalSeconds)) : 0;

  const handleToggle = (): void => {
    setRunning((v) => !v);
  };

  const handleReset = (): void => {
    setRunning(false);
    setSecondsLeft((phase === 'focus' ? settings.pomodoroMinutes : settings.breakMinutes) * 60);
  };

  const handleSwitchPhase = (next: Phase): void => {
    setRunning(false);
    setPhase(next);
    setSecondsLeft((next === 'focus' ? settings.pomodoroMinutes : settings.breakMinutes) * 60);
  };

  const controlsBody = (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex rounded-lg bg-subtle p-0.5 text-xs">
          <button
            type="button"
            onClick={() => handleSwitchPhase('focus')}
            className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition-colors"
            style={
              phase === 'focus'
                ? {
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--accent-primary)',
                    boxShadow: 'var(--shadow-xs)',
                  }
                : { color: 'var(--text-muted)' }
            }
          >
            <Timer className="h-3 w-3" />
            专注 {settings.pomodoroMinutes}m
          </button>
          <button
            type="button"
            onClick={() => handleSwitchPhase('break')}
            className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition-colors"
            style={
              phase === 'break'
                ? {
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--accent-emerald)',
                    boxShadow: 'var(--shadow-xs)',
                  }
                : { color: 'var(--text-muted)' }
            }
          >
            <Coffee className="h-3 w-3" />
            休息 {settings.breakMinutes}m
          </button>
        </div>
        {compact && (
          <button
            type="button"
            onClick={() => setPanelOpen(false)}
            aria-label="收起番茄钟"
            className="rounded-lg p-1 text-ink-muted hover:bg-subtle hover:text-ink"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <div className="flex items-baseline justify-between gap-3">
        <span className="font-mono-tech text-3xl font-bold tracking-tight text-ink">
          {formatClock(secondsLeft)}
        </span>
        <span className="text-xs text-ink-muted">
          {running ? (phase === 'focus' ? '深度演算中…' : '放松眼睛中…') : '已就绪'}
        </span>
      </div>

      <div className="h-1.5 overflow-hidden rounded-full bg-subtle">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{
            width: `${progress * 100}%`,
            backgroundColor:
              phase === 'focus' ? 'var(--accent-primary)' : 'var(--accent-emerald)',
          }}
        />
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleToggle}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-ink-inverse transition-opacity hover:opacity-90"
          style={{
            backgroundColor:
              phase === 'focus' ? 'var(--accent-primary)' : 'var(--accent-emerald)',
          }}
        >
          {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          {running ? '暂停' : '开始专注'}
        </button>
        <button
          type="button"
          onClick={handleReset}
          aria-label="重置计时"
          className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-edge-subtle bg-subtle text-ink-secondary hover:border-edge-strong"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );

  if (!compact) {
    return (
      <div className={`rounded-2xl p-5 ky-card ${className}`}>
        {controlsBody}
      </div>
    );
  }

  return (
    <div ref={wrapperRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setPanelOpen((v) => !v)}
        aria-label="专注番茄钟"
        title="专注番茄钟"
        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-edge-subtle bg-surface px-2.5 text-xs font-medium text-ink-secondary transition-colors hover:border-edge-strong hover:text-ink"
        style={
          running
            ? {
                borderColor:
                  phase === 'focus'
                    ? 'var(--accent-primary-border)'
                    : 'var(--accent-emerald-border)',
                color:
                  phase === 'focus' ? 'var(--accent-primary)' : 'var(--accent-emerald)',
              }
            : undefined
        }
      >
        {phase === 'focus' ? (
          <Timer className="h-4 w-4 shrink-0" />
        ) : (
          <Coffee className="h-4 w-4 shrink-0" />
        )}
        <span className="font-mono-tech tabular-nums">{formatClock(secondsLeft)}</span>
      </button>

      {panelOpen && (
        <div className="absolute right-0 top-11 z-40 w-64 rounded-2xl border border-edge bg-elevated p-4 shadow-xl animate-pop-in">
          {controlsBody}
        </div>
      )}
    </div>
  );
}
