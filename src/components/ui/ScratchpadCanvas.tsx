import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Eraser,
  Eye,
  FileText,
  Grid3X3,
  NotebookPen,
  PenTool,
  Save,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { RichMathText } from '@/components/math/MathTex';
import { useMathStore } from '@/stores/useMathStore';
import type { RightPaneMode } from '@/types';

type ToolMode = 'pen' | 'eraser';
type PaperStyle = 'grid' | 'blank' | 'lined';

interface StrokePoint {
  x: number;
  y: number;
  pressure: number;
}

interface StrokePath {
  tool: ToolMode;
  color: string;
  size: number;
  points: StrokePoint[];
}

const PEN_COLORS = [
  { id: 'ink', label: '墨黑/粉笔', lightHex: '#1a1917', darkHex: '#f1eee8' },
  { id: 'indigo', label: '靛蓝', lightHex: '#1e40af', darkHex: '#60a5fa' },
  { id: 'crimson', label: '朱砂红', lightHex: '#b91c1c', darkHex: '#f87171' },
  { id: 'emerald', label: '松绿', lightHex: '#0f766e', darkHex: '#2dd4bf' },
] as const;

const PEN_SIZES = [2, 3.5, 6] as const;

function isTypingTarget(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName.toLowerCase();
  return tag === 'input' || tag === 'textarea' || tag === 'select' || el.isContentEditable;
}

function useIsDesktopLg(): boolean {
  const [isLg, setIsLg] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(min-width: 1024px)').matches
      : true,
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (e: MediaQueryListEvent): void => setIsLg(e.matches);
    setIsLg(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return isLg;
}

/**
 * Desmos-style non-blocking split-pane workspace (`草稿纸` | `本节笔记`).
 * - Desktop / iPad (`lg+`): renders as a docked right pane beside the reading/exercise column
 *   so students read proofs and calculate side-by-side without blocking overlays!
 * - Mobile (`<lg`): renders as a clean bottom-sheet drawer when opened.
 * Supports `D` shortcut and `kaoyanmath:open-scratchpad` custom event.
 */
export function ScratchpadCanvas(): React.ReactElement | null {
  const theme = useMathStore((s) => s.settings.theme);
  const rightPaneMode = useMathStore((s) => s.rightPaneMode);
  const setRightPaneMode = useMathStore((s) => s.setRightPaneMode);
  const activeLessonId = useMathStore((s) => s.activeLessonId);
  const lessonsById = useMathStore((s) => s.lessonsById);
  const notesMap = useMathStore((s) => s.notesMap);
  const saveNote = useMathStore((s) => s.saveNote);
  const showToast = useMathStore((s) => s.showToast);

  const isDesktop = useIsDesktopLg();
  const [tool, setTool] = useState<ToolMode>('pen');
  const [colorId, setColorId] = useState<(typeof PEN_COLORS)[number]['id']>('ink');
  const [sizeIdx, setSizeIdx] = useState<number>(0);
  const [paper, setPaper] = useState<PaperStyle>('grid');
  const [strokeCount, setStrokeCount] = useState(0);

  // Notes editor state
  const noteKey = activeLessonId || 'general-scratch-notes';
  const activeLessonTitle = activeLessonId
    ? lessonsById[activeLessonId]?.title ?? activeLessonId
    : '全局备考随记';
  const savedNoteText = notesMap[noteKey] ?? '';
  const [noteDraft, setNoteDraft] = useState(savedNoteText);
  const [previewNote, setPreviewNote] = useState(false);
  const [noteDirty, setNoteDirty] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const strokesRef = useRef<StrokePath[]>([]);
  const activeStrokeRef = useRef<StrokePath | null>(null);

  const isOpen = rightPaneMode !== 'closed';
  const isDark = theme === 'midnight';

  useEffect(() => {
    setNoteDraft(savedNoteText);
    setNoteDirty(false);
  }, [noteKey, savedNoteText]);

  const resolveStrokeColor = useCallback(
    (id: string): string => {
      const found = PEN_COLORS.find((c) => c.id === id) ?? PEN_COLORS[0];
      return isDark ? found.darkHex : found.lightHex;
    },
    [isDark],
  );

  const redrawAll = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.width / dpr;
    const h = canvas.height / dpr;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const bgHex = theme === 'midnight' ? '#101722' : theme === 'forest' ? '#f2f7f3' : '#fffdf7';
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, w, h);

    const ruleColor =
      theme === 'midnight'
        ? 'rgba(148, 163, 184, 0.13)'
        : theme === 'forest'
          ? 'rgba(21, 128, 61, 0.11)'
          : 'rgba(120, 108, 88, 0.13)';

    if (paper === 'grid') {
      ctx.strokeStyle = ruleColor;
      ctx.lineWidth = 1;
      const step = 26;
      ctx.beginPath();
      for (let x = step; x < w; x += step) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, h);
      }
      for (let y = step; y < h; y += step) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(w, y + 0.5);
      }
      ctx.stroke();
    } else if (paper === 'lined') {
      ctx.strokeStyle = ruleColor;
      ctx.lineWidth = 1;
      const step = 30;
      ctx.beginPath();
      for (let y = step; y < h; y += step) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(w, y + 0.5);
      }
      ctx.stroke();
    }

    const drawStroke = (s: StrokePath): void => {
      if (s.points.length === 0) return;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (s.tool === 'eraser') {
        ctx.strokeStyle = bgHex;
        ctx.lineWidth = s.size * 5;
      } else {
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.size;
      }

      if (s.points.length === 1) {
        const p = s.points[0];
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(1, ctx.lineWidth / 2), 0, Math.PI * 2);
        ctx.fillStyle = ctx.strokeStyle;
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(s.points[0].x, s.points[0].y);
        for (let i = 1; i < s.points.length; i += 1) {
          const prev = s.points[i - 1];
          const curr = s.points[i];
          const mx = (prev.x + curr.x) / 2;
          const my = (prev.y + curr.y) / 2;
          ctx.quadraticCurveTo(prev.x, prev.y, mx, my);
        }
        const last = s.points[s.points.length - 1];
        ctx.lineTo(last.x, last.y);
        ctx.stroke();
      }
      ctx.restore();
    };

    for (const stroke of strokesRef.current) {
      drawStroke(stroke);
    }
    if (activeStrokeRef.current) {
      drawStroke(activeStrokeRef.current);
    }
    ctx.restore();
  }, [paper, theme]);

  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const rect = container.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;
    redrawAll();
  }, [redrawAll]);

  // Listen to custom event and global `D` shortcut
  useEffect(() => {
    const handleOpen = (): void => {
      setRightPaneMode(rightPaneMode === 'scratchpad' ? 'closed' : 'scratchpad');
    };
    const handleOpenNotes = (): void => {
      setRightPaneMode(rightPaneMode === 'notes' ? 'closed' : 'notes');
    };
    const handleKeyDown = (e: KeyboardEvent): void => {
      if (isTypingTarget(e.target)) return;
      if (e.key === 'Escape' && isOpen && !isDesktop) {
        setRightPaneMode('closed');
        return;
      }
      if ((e.key === 'd' || e.key === 'D') && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setRightPaneMode(rightPaneMode === 'scratchpad' ? 'closed' : 'scratchpad');
      }
    };
    window.addEventListener('kaoyanmath:open-scratchpad', handleOpen);
    window.addEventListener('kaoyanmath:open-notes', handleOpenNotes);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('kaoyanmath:open-scratchpad', handleOpen);
      window.removeEventListener('kaoyanmath:open-notes', handleOpenNotes);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, isDesktop, rightPaneMode, setRightPaneMode]);

  useEffect(() => {
    if (rightPaneMode !== 'scratchpad') return;
    const raf = window.requestAnimationFrame(resizeCanvas);
    const onResize = (): void => resizeCanvas();
    window.addEventListener('resize', onResize);
    let ro: ResizeObserver | undefined;
    if (containerRef.current && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => resizeCanvas());
      ro.observe(containerRef.current);
    }
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      ro?.disconnect();
    };
  }, [rightPaneMode, isDesktop, resizeCanvas]);

  useEffect(() => {
    if (rightPaneMode === 'scratchpad') redrawAll();
  }, [rightPaneMode, theme, paper, redrawAll]);

  const getPointerPos = (e: React.PointerEvent<HTMLCanvasElement>): StrokePoint => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      pressure: e.pressure && e.pressure > 0 ? e.pressure : 0.5,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>): void => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    activeStrokeRef.current = {
      tool,
      color: resolveStrokeColor(colorId),
      size: PEN_SIZES[sizeIdx],
      points: [getPointerPos(e)],
    };
    redrawAll();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>): void => {
    if (!activeStrokeRef.current) return;
    activeStrokeRef.current.points.push(getPointerPos(e));
    redrawAll();
  };

  const handlePointerUp = (): void => {
    if (!activeStrokeRef.current) return;
    strokesRef.current.push(activeStrokeRef.current);
    activeStrokeRef.current = null;
    setStrokeCount(strokesRef.current.length);
    redrawAll();
  };

  const handleUndo = (): void => {
    if (strokesRef.current.length === 0) return;
    strokesRef.current.pop();
    setStrokeCount(strokesRef.current.length);
    redrawAll();
  };

  const handleClear = (): void => {
    strokesRef.current = [];
    activeStrokeRef.current = null;
    setStrokeCount(0);
    redrawAll();
  };

  const handleSaveNote = async (): Promise<void> => {
    await saveNote(noteKey, noteDraft, activeLessonId ?? undefined);
    setNoteDirty(false);
    showToast('笔记已保存至本地', 'success');
  };

  if (!isOpen) return null;

  const switchMode = (mode: RightPaneMode): void => setRightPaneMode(mode);

  const paneContent = (
    <div className="flex h-full flex-col bg-elevated">
      {/* Header Tabs */}
      <div className="flex items-center justify-between gap-2 border-b border-edge-subtle bg-surface px-3 py-2.5">
        <div className="inline-flex rounded-xl bg-subtle p-0.5 text-xs">
          <button
            type="button"
            onClick={() => switchMode('scratchpad')}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold transition-colors"
            style={
              rightPaneMode === 'scratchpad'
                ? {
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--accent-primary)',
                    boxShadow: 'var(--shadow-xs)',
                  }
                : { color: 'var(--text-muted)' }
            }
          >
            <NotebookPen className="h-3.5 w-3.5" />
            <span>草稿纸</span>
          </button>
          <button
            type="button"
            onClick={() => switchMode('notes')}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold transition-colors"
            style={
              rightPaneMode === 'notes'
                ? {
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--accent-emerald)',
                    boxShadow: 'var(--shadow-xs)',
                  }
                : { color: 'var(--text-muted)' }
            }
          >
            <FileText className="h-3.5 w-3.5" />
            <span>本节笔记</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => switchMode('closed')}
          aria-label="收起右侧工作栏"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-subtle hover:text-ink"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Mode 1: Hand-drawn Scratchpad */}
      {rightPaneMode === 'scratchpad' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-edge-subtle bg-subtle/60 px-3 py-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setTool('pen')}
                className="inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-xs font-medium transition-colors"
                style={
                  tool === 'pen'
                    ? {
                        backgroundColor: 'var(--accent-primary-soft)',
                        borderColor: 'var(--accent-primary-border)',
                        color: 'var(--accent-primary)',
                      }
                    : {
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-secondary)',
                      }
                }
              >
                <PenTool className="h-3 w-3" />
                画笔
              </button>
              <button
                type="button"
                onClick={() => setTool('eraser')}
                className="inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-xs font-medium transition-colors"
                style={
                  tool === 'eraser'
                    ? {
                        backgroundColor: 'var(--accent-vermilion-soft)',
                        borderColor: 'var(--accent-vermilion-border)',
                        color: 'var(--accent-vermilion)',
                      }
                    : {
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-secondary)',
                      }
                }
              >
                <Eraser className="h-3 w-3" />
                橡皮
              </button>

              <div className="ml-1 flex items-center gap-1">
                {PEN_COLORS.map((c) => {
                  const hex = isDark ? c.darkHex : c.lightHex;
                  const active = tool === 'pen' && colorId === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      title={c.label}
                      onClick={() => {
                        setTool('pen');
                        setColorId(c.id);
                      }}
                      className="flex h-6 w-6 items-center justify-center rounded-full border transition-transform"
                      style={{
                        borderColor: active ? 'var(--accent-primary)' : 'var(--border-default)',
                        transform: active ? 'scale(1.12)' : 'scale(1)',
                      }}
                    >
                      <span className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: hex }} />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-1">
              {PEN_SIZES.map((sz, idx) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setSizeIdx(idx)}
                  title={`笔迹粗细 ${idx + 1}`}
                  className="flex h-7 w-6 items-center justify-center rounded-lg border"
                  style={
                    sizeIdx === idx
                      ? { backgroundColor: 'var(--bg-surface)', borderColor: 'var(--accent-primary-border)' }
                      : { borderColor: 'transparent' }
                  }
                >
                  <span
                    className="rounded-full"
                    style={{
                      width: `${sz + 3}px`,
                      height: `${sz + 3}px`,
                      backgroundColor: 'var(--text-primary)',
                    }}
                  />
                </button>
              ))}
              <button
                type="button"
                onClick={() => setPaper((p) => (p === 'grid' ? 'lined' : p === 'lined' ? 'blank' : 'grid'))}
                title="切换底纸"
                className="inline-flex h-7 items-center gap-0.5 rounded-lg border border-edge-subtle bg-surface px-1.5 text-[11px] text-ink-secondary"
              >
                <Grid3X3 className="h-3 w-3" />
                <span>{paper === 'grid' ? '方格' : paper === 'lined' ? '横线' : '白纸'}</span>
              </button>
              <button
                type="button"
                onClick={handleUndo}
                disabled={strokeCount === 0}
                title="撤销"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-edge-subtle bg-surface text-ink-secondary disabled:opacity-40"
              >
                <Undo2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleClear}
                disabled={strokeCount === 0}
                title="清空"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-edge-subtle bg-surface text-ink-secondary disabled:opacity-40"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div
            ref={containerRef}
            className="relative flex-1 touch-none overflow-hidden pb-[env(safe-area-inset-bottom)]"
          >
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="block h-full w-full cursor-crosshair touch-none"
            />
            {strokeCount === 0 && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
                <p className="rounded-full border border-edge-subtle bg-surface/85 px-3.5 py-1.5 text-center text-xs text-ink-muted backdrop-blur-sm">
                  边看例题边手写演算 · 支持鼠标 / 触控 / Apple Pencil（D 键切换）
                </p>
              </div>
            )}
          </div>
        </>
      )}

      {/* Mode 2: Markdown + LaTeX Lesson Notes */}
      {rightPaneMode === 'notes' && (
        <div className="flex flex-1 flex-col gap-3 overflow-hidden p-4 pb-[env(safe-area-inset-bottom)]">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-ink">{activeLessonTitle}</div>
              <div className="text-[11px] text-ink-muted">支持行内公式 $...$ 与块级公式 $$...$$</div>
            </div>
            <button
              type="button"
              onClick={() => setPreviewNote((v) => !v)}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-edge-subtle bg-subtle px-2.5 py-1 text-xs font-medium text-ink-secondary hover:border-edge-strong"
            >
              <Eye className="h-3.5 w-3.5" />
              {previewNote ? '继续编辑' : '预览公式'}
            </button>
          </div>

          {previewNote ? (
            <div className="flex-1 overflow-y-auto rounded-2xl border border-edge-subtle bg-formula p-4 text-sm leading-relaxed text-ink">
              {noteDraft.trim() ? (
                <div className="whitespace-pre-wrap">
                  <RichMathText text={noteDraft} />
                </div>
              ) : (
                <p className="text-xs text-ink-muted">暂无笔记内容，点击「继续编辑」记录你的推导思路或易错提醒。</p>
              )}
            </div>
          ) : (
            <textarea
              value={noteDraft}
              onChange={(e) => {
                setNoteDraft(e.target.value);
                setNoteDirty(true);
              }}
              placeholder={'例如：\n• 泰勒展开加减项要展开到第一个非零同阶项\n• $$\\sin x = x - \\frac{x^3}{6} + o(x^3)$$\n• 极坐标换元别漏乘雅可比因子 $r$！'}
              className="flex-1 resize-none rounded-2xl border border-edge bg-surface p-3.5 font-ui text-sm leading-relaxed text-ink outline-none focus:border-accent"
            />
          )}

          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-ink-muted">
              {noteDirty ? '有未保存更改' : savedNoteText ? '已与本地同步' : '本地离线存储'}
            </span>
            <button
              type="button"
              onClick={() => void handleSaveNote()}
              className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-ink-inverse transition-opacity hover:opacity-90"
              style={{ backgroundColor: 'var(--accent-emerald)' }}
            >
              <Save className="h-3.5 w-3.5" />
              保存笔记
            </button>
          </div>
        </div>
      )}
    </div>
  );

  // Desktop/iPad: NON-BLOCKING docked split pane (never dims or hides the lesson!)
  if (isDesktop) {
    return (
      <aside
        aria-label="分屏演算与笔记栏"
        className="fixed bottom-0 right-0 top-15 z-20 w-[390px] border-l border-edge bg-elevated shadow-lg xl:w-[440px]"
      >
        {paneContent}
      </aside>
    );
  }

  // Mobile (<lg): clean bottom-sheet drawer
  if (typeof document === 'undefined') return null;
  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end bg-black/35 backdrop-blur-[1px]"
      onClick={() => switchMode('closed')}
    >
      <div
        role="dialog"
        aria-label="演算草稿纸与笔记"
        className="h-[78dvh] w-full overflow-hidden rounded-t-3xl border-t border-edge shadow-2xl animate-fade-up"
        onClick={(e) => e.stopPropagation()}
      >
        {paneContent}
      </div>
    </div>,
    document.body,
  );
}
