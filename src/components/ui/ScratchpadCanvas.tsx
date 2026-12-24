import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Eraser,
  Grid3X3,
  Minimize2,
  Maximize2,
  PenTool,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { useMathStore } from '@/stores/useMathStore';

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

/**
 * Portaled slide-over / floating HTML5 Canvas scratchpad supporting mouse, touch & Apple Pencil.
 * Listens to `kaoyanmath:open-scratchpad` custom event and `D` global shortcut.
 */
export function ScratchpadCanvas(): React.ReactElement | null {
  const theme = useMathStore((s) => s.settings.theme);
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [tool, setTool] = useState<ToolMode>('pen');
  const [colorId, setColorId] = useState<(typeof PEN_COLORS)[number]['id']>('ink');
  const [sizeIdx, setSizeIdx] = useState<number>(0);
  const [paper, setPaper] = useState<PaperStyle>('grid');
  const [strokeCount, setStrokeCount] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const strokesRef = useRef<StrokePath[]>([]);
  const activeStrokeRef = useRef<StrokePath | null>(null);

  const isDark = theme === 'midnight';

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

    // Subtle paper background ruling
    const bgHex = theme === 'midnight' ? '#101722' : theme === 'forest' ? '#f2f7f3' : '#fffdf7';
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, w, h);

    const ruleColor =
      theme === 'midnight'
        ? 'rgba(148, 163, 184, 0.12)'
        : theme === 'forest'
          ? 'rgba(21, 128, 61, 0.1)'
          : 'rgba(120, 108, 88, 0.12)';

    if (paper === 'grid') {
      ctx.strokeStyle = ruleColor;
      ctx.lineWidth = 1;
      const step = 28;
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
      const step = 32;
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

  // Listen for custom open event & `D` shortcut
  useEffect(() => {
    const handleOpen = (): void => setOpen((prev) => !prev);
    const handleKeyDown = (e: KeyboardEvent): void => {
      if (isTypingTarget(e.target)) return;
      if (e.key === 'Escape' && open) {
        setOpen(false);
        return;
      }
      if (
        (e.key === 'd' || e.key === 'D') &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey
      ) {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    window.addEventListener('kaoyanmath:open-scratchpad', handleOpen);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('kaoyanmath:open-scratchpad', handleOpen);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  // Resize canvas whenever opened or expanded changes
  useEffect(() => {
    if (!open) return;
    const raf = window.requestAnimationFrame(resizeCanvas);
    const onResize = (): void => resizeCanvas();
    window.addEventListener('resize', onResize);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, [open, expanded, resizeCanvas]);

  useEffect(() => {
    if (open) redrawAll();
  }, [open, theme, paper, redrawAll]);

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
    const stroke: StrokePath = {
      tool,
      color: resolveStrokeColor(colorId),
      size: PEN_SIZES[sizeIdx],
      points: [getPointerPos(e)],
    };
    activeStrokeRef.current = stroke;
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

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-end bg-black/25 backdrop-blur-[1px] sm:items-stretch"
      onClick={() => setOpen(false)}
    >
      <div
        role="dialog"
        aria-label="演算草稿纸"
        className={`flex flex-col border-edge bg-elevated shadow-2xl transition-all animate-fade-up ${
          expanded
            ? 'h-[92dvh] w-full rounded-t-3xl sm:h-full sm:w-[92vw] sm:max-w-5xl sm:rounded-l-3xl sm:rounded-tr-none sm:border-l'
            : 'h-[78dvh] w-full rounded-t-3xl sm:h-full sm:w-[460px] sm:rounded-l-3xl sm:rounded-tr-none sm:border-l'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-edge-subtle bg-surface px-4 py-3 sm:rounded-tl-3xl">
          <div className="flex items-center gap-2">
            <PenTool className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
            <span className="font-editorial text-sm font-bold text-ink">演算草稿纸</span>
            <span className="hidden rounded-md bg-subtle px-1.5 py-0.5 font-mono-tech text-[10px] text-ink-muted sm:inline">
              D 键快呼
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setPaper((p) => (p === 'grid' ? 'lined' : p === 'lined' ? 'blank' : 'grid'))}
              title="切换底纸（方格 / 横线 / 空白）"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-edge-subtle bg-subtle px-2 text-[11px] font-medium text-ink-secondary hover:border-edge-strong"
            >
              <Grid3X3 className="h-3.5 w-3.5" />
              <span>{paper === 'grid' ? '方格' : paper === 'lined' ? '横线' : '空白'}</span>
            </button>
            <button
              type="button"
              onClick={handleUndo}
              disabled={strokeCount === 0}
              title="撤销上一笔"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-edge-subtle bg-subtle text-ink-secondary hover:border-edge-strong disabled:opacity-40"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleClear}
              disabled={strokeCount === 0}
              title="清空草稿纸"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-edge-subtle bg-subtle text-ink-secondary hover:border-edge-strong disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              title={expanded ? '收窄侧栏' : '展开画布'}
              className="hidden h-8 w-8 items-center justify-center rounded-lg border border-edge-subtle bg-subtle text-ink-secondary hover:border-edge-strong sm:inline-flex"
            >
              {expanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="关闭草稿纸"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-subtle hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Pen Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-edge-subtle bg-subtle/60 px-4 py-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTool('pen')}
              className="inline-flex h-7 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition-colors"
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
              className="inline-flex h-7 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition-colors"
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

            <span className="mx-1 h-4 w-px bg-edge-default" />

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
                  <span className="h-4 w-4 rounded-full" style={{ backgroundColor: hex }} />
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1">
            {PEN_SIZES.map((sz, idx) => (
              <button
                key={sz}
                type="button"
                onClick={() => setSizeIdx(idx)}
                title={`笔迹粗细 ${idx + 1}`}
                className="flex h-7 w-7 items-center justify-center rounded-lg border transition-colors"
                style={
                  sizeIdx === idx
                    ? {
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--accent-primary-border)',
                      }
                    : {
                        borderColor: 'transparent',
                      }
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
          </div>
        </div>

        {/* Drawing Area */}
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
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <p className="rounded-full border border-edge-subtle bg-surface/80 px-4 py-1.5 text-xs text-ink-muted backdrop-blur-sm">
                支持鼠标 / 触控 / Apple Pencil 自由推导演算
              </p>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
