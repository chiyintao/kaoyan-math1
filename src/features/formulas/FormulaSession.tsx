import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  Eye,
  Flame,
  HelpCircle,
  Lightbulb,
  NotebookPen,
  RotateCcw,
  Sparkles,
  Star,
  Undo2,
  X,
} from 'lucide-react';
import { MathTex, RichMathText } from '@/components/math/MathTex';
import {
  Badge,
  Card,
  ExclusiveBadge,
  FreqBadge,
  Keycap,
  SubjectBadge,
} from '@/components/ui/primitives';
import { soundEngine } from '@/audio/soundEngine';
import { fsrsEngine } from '@/engine/fsrsEngine';
import { useMathStore } from '@/stores/useMathStore';
import { DECK_CATALOG, type DeckId, type ReviewRating } from '@/types';

const RATING_ACCENTS: Record<ReviewRating, { label: string; color: string; hint: string }> = {
  1: { label: '忘了', color: 'var(--accent-crimson)', hint: '本轮重背' },
  2: { label: '模糊', color: 'var(--accent-amber)', hint: '缩短间隔' },
  3: { label: '认识', color: 'var(--accent-emerald)', hint: '稳步推进' },
  4: { label: '太简单', color: 'var(--accent-sky)', hint: '拉长间隔' },
};

function isTypingTarget(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName.toLowerCase();
  return tag === 'input' || tag === 'textarea' || tag === 'select' || el.isContentEditable;
}

export function FormulaSession(): React.ReactElement {
  const settings = useMathStore((s) => s.settings);
  const formulaById = useMathStore((s) => s.formulaById);
  const progressMap = useMathStore((s) => s.progressMap);
  const notesMap = useMathStore((s) => s.notesMap);
  const undoStack = useMathStore((s) => s.undoStack);
  const setActiveDeck = useMathStore((s) => s.setActiveDeck);
  const updateSettings = useMathStore((s) => s.updateSettings);
  const recordFormulaReview = useMathStore((s) => s.recordFormulaReview);
  const undoLastReview = useMathStore((s) => s.undoLastReview);
  const toggleStarred = useMathStore((s) => s.toggleStarred);
  const toggleMastered = useMathStore((s) => s.toggleMastered);
  const saveItemNote = useMathStore((s) => s.saveItemNote);
  const getTodayQueue = useMathStore((s) => s.getTodayQueue);
  const consumePendingSessionConfig = useMathStore((s) => s.consumePendingSessionConfig);
  const navigate = useMathStore((s) => s.navigate);
  const showToast = useMathStore((s) => s.showToast);

  // Session state
  const [sessionQueue, setSessionQueue] = useState<string[]>([]);
  const [cursor, setCursor] = useState(0);
  const [sessionLabel, setSessionLabel] = useState<string | null>(null);
  const [rescueMode, setRescueMode] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2>(0);
  const [combo, setCombo] = useState(0);
  const [microLoopDone, setMicroLoopDone] = useState(false);
  const [showShortcutPopover, setShowShortcutPopover] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const [noteSavedHint, setNoteSavedHint] = useState(false);
  const [completedCount, setCompletedCount] = useState(0);
  const [requeuedIds, setRequeuedIds] = useState<string[]>([]);
  const cardShownAtRef = useRef<number>(Date.now());
  const touchStartXRef = useRef<number | null>(null);
  const initNonceRef = useRef<number>(-1);

  const buildFreshSession = useCallback(
    (deck?: DeckId, limit?: number, isRescue?: boolean, label?: string | null) => {
      const targetDeck = deck ?? settings.activeDeck;
      const q = getTodayQueue(targetDeck);
      let ids = isRescue ? q.dueIds : q.queueIds;
      if (limit && limit > 0) {
        ids = ids.slice(0, limit);
      }
      setSessionQueue(ids);
      setCursor(0);
      setFlipped(false);
      setHintLevel(0);
      setMicroLoopDone(false);
      setCompletedCount(0);
      setRequeuedIds([]);
      setRescueMode(Boolean(isRescue));
      setSessionLabel(
        label ??
          (isRescue
            ? '温和减负模式 · 暂停新词'
            : limit === 5
              ? '破冰微回合 (5 条)'
              : null),
      );
      cardShownAtRef.current = Date.now();
    },
    [getTodayQueue, settings.activeDeck],
  );

  // Initialize queue respecting pendingSessionConfig (e.g. 5-card icebreak / 15-card rescue)
  useEffect(() => {
    const pending = consumePendingSessionConfig();
    if (pending && pending.nonce !== initNonceRef.current) {
      initNonceRef.current = pending.nonce;
      buildFreshSession(settings.activeDeck, pending.limit, pending.rescueMode, pending.label ?? null);
      return;
    }
    if (sessionQueue.length === 0 && completedCount === 0) {
      buildFreshSession(settings.activeDeck);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.activeDeck]);

  const currentId = sessionQueue[cursor];
  const formula = currentId ? formulaById[currentId] : undefined;
  const progress = currentId ? progressMap[currentId] ?? null : null;

  useEffect(() => {
    setNoteDraft(currentId ? notesMap[currentId] ?? '' : '');
    setNoteSavedHint(false);
    cardShownAtRef.current = Date.now();
  }, [currentId, notesMap]);

  const ratingPreviews = useMemo(() => {
    if (!formula) return null;
    return fsrsEngine.previewRatings(
      progress,
      formula.id,
      settings.requestRetention,
      settings.leechThreshold,
    );
  }, [formula, progress, settings.requestRetention, settings.leechThreshold]);

  const handleFlip = useCallback(() => {
    if (!formula) return;
    soundEngine.playEffect('flip', settings.soundEffects);
    setFlipped((v) => !v);
  }, [formula, settings.soundEffects]);

  const handleRate = useCallback(
    async (rating: ReviewRating) => {
      if (!formula) return;
      const elapsedMs = Math.max(0, Date.now() - cardShownAtRef.current);
      await recordFormulaReview(formula.id, rating, 'formula', elapsedMs);

      if (rating === 1) {
        soundEngine.playEffect('wrong', settings.soundEffects);
        setCombo(0);
        // Re-queue forgotten formula inside current session loop (avoid duplicates at tail)
        setRequeuedIds((prev) => [...prev, formula.id]);
        setSessionQueue((prev) => {
          const insertAt = Math.min(prev.length, cursor + 3);
          const next = [...prev];
          next.splice(insertAt, 0, formula.id);
          return next;
        });
      } else {
        soundEngine.playEffect('correct', settings.soundEffects);
        setCombo((c) => c + 1);
      }

      const nextDone = completedCount + 1;
      setCompletedCount(nextDone);
      setFlipped(false);
      setHintLevel(0);

      // 7-card active micro-loop checkpoint
      if (
        settings.microLoopEnabled &&
        settings.microCapsuleSize > 0 &&
        nextDone % settings.microCapsuleSize === 0 &&
        cursor + 1 < sessionQueue.length
      ) {
        setMicroLoopDone(true);
      }

      setCursor((c) => c + 1);
    },
    [
      formula,
      recordFormulaReview,
      settings.soundEffects,
      settings.microLoopEnabled,
      settings.microCapsuleSize,
      cursor,
      completedCount,
      sessionQueue.length,
    ],
  );

  const handleUndo = useCallback(async () => {
    const ok = await undoLastReview();
    if (ok) {
      setCursor((c) => Math.max(0, c - 1));
      setCompletedCount((n) => Math.max(0, n - 1));
      setFlipped(true);
      setHintLevel(0);
      showToast('已撤销上一条公式评分', 'info');
    }
  }, [undoLastReview, showToast]);

  const handleDeckChange = async (nextDeck: DeckId): Promise<void> => {
    await setActiveDeck(nextDeck);
    buildFreshSession(nextDeck, undefined, false, null);
  };

  // Keyboard flow: Space flip, 1-4 rate, H hint ladder, Z undo, S star, M master
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      if (isTypingTarget(e.target)) return;
      if (microLoopDone) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setMicroLoopDone(false);
        }
        return;
      }
      if (!formula) return;

      if (e.key === ' ') {
        e.preventDefault();
        handleFlip();
      } else if (e.key === 'h' || e.key === 'H') {
        e.preventDefault();
        setHintLevel((lv) => (lv === 0 ? 1 : lv === 1 ? 2 : 0));
      } else if (flipped && ['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault();
        void handleRate(Number(e.key) as ReviewRating);
      } else if (e.key === 'z' || e.key === 'Z') {
        e.preventDefault();
        void handleUndo();
      } else if (e.key === 's' || e.key === 'S') {
        e.preventDefault();
        void toggleStarred(formula.id);
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        void toggleMastered(formula.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [formula, flipped, microLoopDone, handleFlip, handleRate, handleUndo, toggleStarred, toggleMastered]);

  const handleSaveNote = async (): Promise<void> => {
    if (!formula) return;
    await saveItemNote(formula.id, noteDraft.trim());
    setNoteSavedHint(true);
    window.setTimeout(() => setNoteSavedHint(false), 1800);
  };

  const progressTotal = Math.max(1, sessionQueue.length);
  const dotTotal = Math.min(12, progressTotal);
  const dotFilled = Math.min(dotTotal, Math.round(((cursor + 1) / progressTotal) * dotTotal));

  return (
    <div className="mx-auto max-w-4xl space-y-5 pb-28 lg:pb-24">
      {/* Single Sleek Study Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-edge-subtle bg-surface px-3.5 py-2.5 shadow-xs">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <select
            aria-label="选择公式分组"
            value={settings.activeDeck}
            onChange={(e) => void handleDeckChange(e.target.value as DeckId)}
            className="h-8 max-w-[175px] rounded-xl border border-edge bg-subtle px-2.5 text-xs font-semibold text-ink outline-none focus:border-accent"
          >
            {DECK_CATALOG.map((d) => (
              <option key={d.id} value={d.id}>
                {d.shortName}
              </option>
            ))}
          </select>

          {sessionLabel && (
            <Badge tone={rescueMode ? 'amber' : 'vermilion'}>{sessionLabel}</Badge>
          )}

          {/* Capsule Progress Dots */}
          {sessionQueue.length > 0 && (
            <div className="hidden items-center gap-1 sm:flex" title={`进度 ${Math.min(cursor + 1, sessionQueue.length)} / ${sessionQueue.length}`}>
              {Array.from({ length: dotTotal }).map((_, i) => (
                <span
                  key={i}
                  className="h-1.5 rounded-full transition-all"
                  style={{
                    width: i === dotFilled - 1 ? '14px' : '6px',
                    backgroundColor:
                      i < dotFilled ? 'var(--accent-primary)' : 'var(--bg-muted)',
                  }}
                />
              ))}
              <span className="ml-1 font-mono-tech text-[11px] text-ink-muted">
                {Math.min(cursor + 1, sessionQueue.length)}/{sessionQueue.length}
              </span>
            </div>
          )}

          {combo >= 2 && (
            <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono-tech text-[11px] font-bold animate-combo-pop"
              style={{
                backgroundColor: 'var(--accent-vermilion-soft)',
                color: 'var(--accent-vermilion)',
              }}
            >
              <Flame className="h-3 w-3" />
              ×{combo}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() =>
              void updateSettings({
                cardDensity: settings.cardDensity === 'zen' ? 'deep' : 'zen',
              })
            }
            title="切换卡片密度（Zen 聚焦推导 / Deep 展开结论直觉）"
            className="h-8 rounded-lg border border-edge-subtle bg-subtle px-2 text-[11px] font-medium text-ink-secondary hover:border-edge-strong"
          >
            {settings.cardDensity === 'zen' ? 'Zen' : 'Deep'}
          </button>

          <button
            type="button"
            onClick={() => void updateSettings({ microLoopEnabled: !settings.microLoopEnabled })}
            title="每 7 张开启 30 秒巩固微闭环"
            className="h-8 rounded-lg border px-2 text-[11px] font-medium transition-colors"
            style={
              settings.microLoopEnabled
                ? {
                    backgroundColor: 'var(--accent-emerald-soft)',
                    borderColor: 'var(--accent-emerald-border)',
                    color: 'var(--accent-emerald)',
                  }
                : {
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-muted)',
                  }
            }
          >
            闭环
          </button>

          <button
            type="button"
            onClick={() => void handleUndo()}
            disabled={undoStack.length === 0}
            title="撤销上一条评分 (Z)"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-edge-subtle bg-subtle text-ink-secondary hover:border-edge-strong disabled:opacity-40"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('kaoyanmath:open-scratchpad'))}
            title="打开演算草稿纸 (D)"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-edge-subtle bg-subtle text-ink-secondary hover:border-edge-strong"
          >
            <NotebookPen className="h-3.5 w-3.5" style={{ color: 'var(--accent-primary)' }} />
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowShortcutPopover((v) => !v)}
              aria-label="快捷键说明"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-edge-subtle bg-subtle text-ink-secondary hover:border-edge-strong"
            >
              <HelpCircle className="h-3.5 w-3.5" />
            </button>
            {showShortcutPopover && (
              <div className="absolute right-0 top-10 z-30 w-56 rounded-2xl border border-edge bg-elevated p-3.5 text-xs shadow-xl animate-pop-in">
                <div className="mb-2 flex items-center justify-between font-semibold text-ink">
                  <span>键盘流快捷键</span>
                  <button type="button" onClick={() => setShowShortcutPopover(false)}>
                    <X className="h-3.5 w-3.5 text-ink-muted" />
                  </button>
                </div>
                <div className="space-y-1.5 text-ink-secondary">
                  <div className="flex justify-between"><span>翻面 / 查看公式</span><Keycap>Space</Keycap></div>
                  <div className="flex justify-between"><span>两阶提示阶梯</span><Keycap>H</Keycap></div>
                  <div className="flex justify-between"><span>FSRS 四档评分</span><span className="font-mono-tech">1 2 3 4</span></div>
                  <div className="flex justify-between"><span>呼出草稿纸</span><Keycap>D</Keycap></div>
                  <div className="flex justify-between"><span>撤销评分</span><Keycap>Z</Keycap></div>
                  <div className="flex justify-between"><span>标星 / 斩公式</span><span className="font-mono-tech">S / M</span></div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 7-Card Active Micro-Loop Checkpoint */}
      {microLoopDone ? (
        <Card elevated padding="lg" className="text-center animate-pop-in">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl"
            style={{ backgroundColor: 'var(--accent-emerald-soft)', color: 'var(--accent-emerald)' }}
          >
            <Sparkles className="h-6 w-6" />
          </div>
          <h3 className="mt-4 font-editorial text-xl font-bold text-ink">
            完成 1 组巩固微闭环 · 深呼吸 5 秒
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-secondary">
            本轮已推进 <strong className="font-mono-tech text-ink">{completedCount}</strong> 条推导，
            当前连击 <strong className="font-mono-tech text-ink">×{combo}</strong>
            {requeuedIds.length > 0 && (
              <>，其中 <strong className="font-mono-tech text-vermilion">{requeuedIds.length}</strong> 条将在后续再次强化。</>
            )}
          </p>
          <div className="mx-auto mt-5 flex h-10 w-32 items-end justify-center gap-1.5">
            {[0, 1, 2, 3, 4].map((i) => (
              <span
                key={i}
                className="w-2 rounded-full animate-breathe-bar"
                style={{
                  height: `${18 + (i === 2 ? 18 : i % 2 === 1 ? 10 : 0)}px`,
                  backgroundColor: 'var(--accent-emerald)',
                  animationDelay: `${i * 0.2}s`,
                }}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => setMicroLoopDone(false)}
            className="mt-6 inline-flex items-center gap-2 rounded-2xl px-6 py-2.5 text-sm font-semibold text-ink-inverse hover:opacity-90"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            继续下一组（Enter）
          </button>
        </Card>
      ) : !formula ? (
        <Card elevated padding="lg" className="text-center animate-pop-in">
          <div
            className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl"
            style={{ backgroundColor: 'var(--accent-emerald-soft)', color: 'var(--accent-emerald)' }}
          >
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <h3 className="mt-4 font-editorial text-2xl font-bold text-ink">
            当前队列已全部攻克
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink-secondary">
            本轮完成了 {completedCount} 次公式回忆。建议立刻做几道选填实战或概念排雷检验手感！
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('drill')}
              className="rounded-xl px-5 py-2.5 text-sm font-semibold text-ink-inverse"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              前往选填实战
            </button>
            <button
              type="button"
              onClick={() => buildFreshSession(settings.activeDeck)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-edge bg-surface px-4 py-2.5 text-sm font-medium text-ink-secondary hover:border-edge-strong"
            >
              <RotateCcw className="h-4 w-4" />
              重新加载队列
            </button>
          </div>
        </Card>
      ) : (
        /* Main Formula Card with Touch Swipe Support */
        <div
          onTouchStart={(e) => {
            touchStartXRef.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            if (touchStartXRef.current === null || !flipped) return;
            const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
            const dx = endX - touchStartXRef.current;
            touchStartXRef.current = null;
            if (Math.abs(dx) > 72) {
              void handleRate(dx > 0 ? 3 : 1);
            }
          }}
        >
          <Card elevated padding="lg" className="space-y-5">
            {/* Meta Header */}
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <SubjectBadge subject={formula.subject} />
                <Badge tone="neutral">{formula.chapter}</Badge>
                <FreqBadge tier={formula.examFreq} />
                {formula.math1Exclusive && <ExclusiveBadge />}
                {progress?.leech && <Badge tone="crimson">顽固公式</Badge>}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void toggleStarred(formula.id)}
                  title="标星收藏 (S)"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-edge-subtle bg-subtle transition-colors hover:border-edge-strong"
                >
                  <Star
                    className="h-4 w-4"
                    style={{
                      color: progress?.starred ? 'var(--accent-amber)' : 'var(--text-muted)',
                      fill: progress?.starred ? 'var(--accent-amber)' : 'none',
                    }}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => void toggleMastered(formula.id)}
                  title="斩公式（标记为已彻底掌握）(M)"
                  className="inline-flex h-8 items-center gap-1 rounded-xl border px-2.5 text-xs font-medium transition-colors"
                  style={
                    progress?.mastered
                      ? {
                          backgroundColor: 'var(--accent-emerald-soft)',
                          borderColor: 'var(--accent-emerald-border)',
                          color: 'var(--accent-emerald)',
                        }
                      : {
                          backgroundColor: 'var(--bg-subtle)',
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--text-secondary)',
                        }
                  }
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{progress?.mastered ? '已斩' : '斩'}</span>
                </button>
              </div>
            </div>

            {/* Title & Front Recall Prompt */}
            <div>
              <h2 className="font-editorial text-xl font-bold text-ink sm:text-2xl">
                <RichMathText text={formula.title} />
              </h2>
              <div className="mt-4 ky-formula-box math-display-lg py-6 text-center">
                <MathTex tex={formula.promptLatex} display />
              </div>
            </div>

            {/* 2-Stage Hint Ladder (H) */}
            {!flipped && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setHintLevel((lv) => (lv === 0 ? 1 : lv === 1 ? 2 : 0))}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-edge bg-subtle px-3 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:border-edge-strong hover:text-ink"
                  >
                    <Lightbulb className="h-3.5 w-3.5" style={{ color: 'var(--accent-amber)' }} />
                    <span>
                      {hintLevel === 0
                        ? '需要提示？L1 白话直觉 (H)'
                        : hintLevel === 1
                          ? '再给一点提示？L2 前提与口诀 (H)'
                          : '收起提示 (H)'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => window.dispatchEvent(new CustomEvent('kaoyanmath:open-scratchpad'))}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:underline"
                  >
                    <NotebookPen className="h-3.5 w-3.5" />
                    打开草稿纸手推 (D)
                  </button>
                </div>

                {hintLevel >= 1 && (
                  <div
                    className="rounded-xl border px-4 py-3 text-xs leading-relaxed text-ink-secondary animate-hint-reveal"
                    style={{
                      backgroundColor: 'var(--accent-sky-soft)',
                      borderColor: 'var(--accent-sky-border)',
                    }}
                  >
                    <div className="mb-1 font-semibold" style={{ color: 'var(--accent-sky)' }}>
                      L1 · 几何 / 结构直觉
                    </div>
                    <RichMathText text={formula.intuition} />
                  </div>
                )}

                {hintLevel >= 2 && (
                  <div
                    className="rounded-xl border px-4 py-3 text-xs leading-relaxed text-ink-secondary animate-hint-reveal"
                    style={{
                      backgroundColor: 'var(--accent-amber-soft)',
                      borderColor: 'var(--accent-amber-border)',
                    }}
                  >
                    <div className="mb-1 font-semibold" style={{ color: 'var(--accent-amber)' }}>
                      L2 · 成立前提与记忆口诀
                    </div>
                    {formula.conditions.length > 0 && (
                      <ul className="list-disc space-y-0.5 pl-4">
                        {formula.conditions.map((c, idx) => (
                          <li key={idx}><RichMathText text={c} /></li>
                        ))}
                      </ul>
                    )}
                    {formula.mnemonic && (
                      <p className="mt-1.5 font-medium text-ink">
                        口诀：<RichMathText text={formula.mnemonic} />
                      </p>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleFlip}
                  className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-semibold text-ink-inverse shadow-sm transition-opacity hover:opacity-90"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  <Eye className="h-4 w-4" />
                  <span>先在脑中默写，点击揭晓答案（Space）</span>
                </button>
              </div>
            )}

            {/* Back Side: Revealed Exact Formula + Conditions + Secondary Conclusions + Example */}
            {flipped && (
              <div className="space-y-4 border-t border-edge-subtle pt-5 animate-fade-up">
                <div>
                  <div className="mb-1.5 text-xs font-semibold tracking-wider text-ink-muted uppercase">
                    精确公式 / 定理结论
                  </div>
                  <div
                    className="ky-formula-box math-display-lg py-5 text-center"
                    style={{ borderColor: 'var(--accent-primary-border)' }}
                  >
                    <MathTex tex={formula.answerLatex} display />
                  </div>
                </div>

                {formula.conditions.length > 0 && (
                  <div className="rounded-xl border border-edge-subtle bg-subtle px-4 py-3 text-xs leading-relaxed">
                    <span className="font-semibold text-ink">成立条件：</span>
                    <div className="mt-1 space-y-1 text-ink-secondary">
                      {formula.conditions.map((c, i) => (
                        <div key={i}>• <RichMathText text={c} /></div>
                      ))}
                    </div>
                  </div>
                )}

                {(settings.cardDensity === 'deep' || hintLevel > 0) && (
                  <div className="rounded-xl border border-edge-subtle bg-surface px-4 py-3 text-xs leading-relaxed text-ink-secondary">
                    <div className="mb-1 font-semibold text-ink">直觉理解</div>
                    <RichMathText text={formula.intuition} />
                    {formula.mnemonic && (
                      <div className="mt-2 font-medium text-accent">
                        口诀：<RichMathText text={formula.mnemonic} />
                      </div>
                    )}
                  </div>
                )}

                {formula.secondaryConclusions && formula.secondaryConclusions.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
                      考场提速二级结论
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {formula.secondaryConclusions.map((sc, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl border border-edge-subtle bg-subtle p-3"
                        >
                          <div className="text-[11px] font-semibold text-ink-secondary">
                            {sc.label}
                          </div>
                          <div className="mt-1.5 overflow-x-auto text-sm">
                            <MathTex tex={sc.latex} display />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Classic Worked Mini Example */}
                <div className="rounded-2xl border border-edge-subtle bg-subtle/70 p-4">
                  <div className="mb-2 text-xs font-semibold text-ink">经典微例题</div>
                  <div className="overflow-x-auto rounded-xl bg-surface p-3">
                    <MathTex tex={formula.example.problemLatex} display />
                  </div>
                  <div className="mt-2 overflow-x-auto rounded-xl bg-surface p-3 text-sm">
                    <MathTex tex={formula.example.solutionLatex} display />
                  </div>
                  <p className="mt-2 text-xs text-ink-secondary">
                    <strong className="text-ink">得分点：</strong>
                    <RichMathText text={formula.example.takeaway} />
                  </p>
                </div>

                {/* Personal Note */}
                <div className="space-y-2 border-t border-edge-subtle pt-3">
                  <div className="flex items-center justify-between text-xs text-ink-muted">
                    <span>个人备注（自动随 backups 同步）</span>
                    {noteSavedHint && (
                      <span style={{ color: 'var(--accent-emerald)' }}>已保存</span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={noteDraft}
                      onChange={(e) => setNoteDraft(e.target.value)}
                      placeholder="写下你的推导卡点或助记…"
                      className="flex-1 rounded-xl border border-edge bg-surface px-3 py-2 text-xs text-ink outline-none focus:border-accent"
                    />
                    <button
                      type="button"
                      onClick={() => void handleSaveNote()}
                      className="rounded-xl border border-edge bg-subtle px-3.5 py-2 text-xs font-medium text-ink hover:border-edge-strong"
                    >
                      保存
                    </button>
                  </div>
                </div>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Museum-Grade Floating 4-Button FSRS Rating Dock (portaled to escape transform containing block) */}
      {flipped && formula && ratingPreviews && !microLoopDone && typeof document !== 'undefined' &&
        createPortal(
          <div className="pointer-events-none fixed inset-x-0 bottom-[4.75rem] z-30 flex justify-center px-3 lg:bottom-5 lg:pl-64">
            <div
              className="pointer-events-auto grid w-full max-w-2xl grid-cols-4 gap-2 rounded-3xl border border-edge p-2 shadow-xl backdrop-blur-xl animate-fade-up"
              style={{ backgroundColor: 'var(--bg-glass)' }}
            >
              {([1, 2, 3, 4] as ReviewRating[]).map((r) => {
                const meta = RATING_ACCENTS[r];
                const opt = ratingPreviews[r];
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => void handleRate(r)}
                    className="group relative flex flex-col items-center justify-center overflow-hidden rounded-2xl bg-surface px-2 py-2.5 text-center shadow-xs transition-transform hover:-translate-y-0.5 active:translate-y-0"
                  >
                    <span className="font-mono-tech text-[10px] text-ink-muted">
                      {opt.intervalLabel}
                    </span>
                    <span className="mt-0.5 text-sm font-bold text-ink">{meta.label}</span>
                    <span className="hidden text-[10px] text-ink-muted sm:inline">
                      {r === 1 ? meta.hint : `按 ${r}`}
                    </span>
                    {/* 3px signature bottom color accent bar */}
                    <span
                      className="absolute inset-x-0 bottom-0 h-[3px]"
                      style={{ backgroundColor: meta.color }}
                    />
                  </button>
                );
              })}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
