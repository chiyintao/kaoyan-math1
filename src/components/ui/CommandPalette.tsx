import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  Compass,
  GraduationCap,
  LineChart,
  NotebookPen,
  PenTool,
  Search,
  ShieldAlert,
  Sigma,
  Sparkles,
  X,
} from 'lucide-react';
import { MathTex, RichMathText } from '@/components/math/MathTex';
import { SubjectBadge } from '@/components/ui/primitives';
import { useMathStore } from '@/stores/useMathStore';
import type { MathSubject } from '@/types';

interface PaletteResult {
  id: string;
  kind: 'command' | 'formula' | 'method' | 'pitfall';
  title: string;
  subtitle: string;
  subject?: MathSubject;
  previewLatex?: string;
  run: () => void;
}

/**
 * Global `Ctrl+K` / `Cmd+K` Command Palette & instant KaTeX formula/method/pitfall search.
 */
export function CommandPalette(): React.ReactElement | null {
  const formulas = useMathStore((s) => s.formulas);
  const methods = useMathStore((s) => s.methods);
  const pitfalls = useMathStore((s) => s.pitfalls);
  const navigate = useMathStore((s) => s.navigate);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === 'Escape' && open) {
        e.preventDefault();
        setOpen(false);
      }
    };
    const onOpenEvent = (): void => setOpen(true);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('kaoyanmath:open-palette', onOpenEvent);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('kaoyanmath:open-palette', onOpenEvent);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIdx(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const results = useMemo<PaletteResult[]>(() => {
    const close = (): void => setOpen(false);
    const commands: PaletteResult[] = [
      {
        id: 'cmd-icebreak',
        kind: 'command',
        title: '3 分钟破冰 · 先背 5 条核心公式',
        subtitle: '从 S 级真题必考结论开启轻松微回合',
        run: () => {
          navigate('formulas', { deck: 'tier-s', sessionLimit: 5 });
          close();
        },
      },
      {
        id: 'cmd-scratchpad',
        kind: 'command',
        title: '打开演算草稿纸（D）',
        subtitle: '支持鼠标 / 触控 / Apple Pencil 自由推导',
        run: () => {
          close();
          window.dispatchEvent(new CustomEvent('kaoyanmath:open-scratchpad'));
        },
      },
      {
        id: 'cmd-szu',
        kind: 'command',
        title: '深大数一备考路线与 180 分钟考场配速器',
        subtitle: '查看深圳大学热门学院参考与 105/120/135 分档规划',
        run: () => {
          navigate('szu');
          close();
        },
      },
      {
        id: 'cmd-visuals',
        kind: 'command',
        title: '打开交互式可视化实验室',
        subtitle: '泰勒展开 · 黎曼和 · 矩阵特征向量 · 概率分布尾概率',
        run: () => {
          navigate('visuals');
          close();
        },
      },
      {
        id: 'cmd-mistakes',
        kind: 'command',
        title: '专攻错题攻坚本',
        subtitle: '直达未攻克错题与错因复盘',
        run: () => {
          navigate('drill');
          close();
        },
      },
      {
        id: 'cmd-pitfalls',
        kind: 'command',
        title: '概念陷阱真假闪电战',
        subtitle: '反例秒杀高数 / 线代 / 概率高频易错概念',
        run: () => {
          navigate('pitfalls');
          close();
        },
      },
    ];

    const q = query.trim().toLowerCase();
    if (!q) {
      return [
        ...commands,
        ...formulas.slice(0, 5).map((f) => ({
          id: `f-${f.id}`,
          kind: 'formula' as const,
          title: f.title,
          subtitle: f.chapter,
          subject: f.subject,
          previewLatex: f.answerLatex,
          run: () => {
            navigate('explorer', { focusItemId: f.id });
            close();
          },
        })),
      ];
    }

    const matchedCmds = commands.filter(
      (c) => c.title.toLowerCase().includes(q) || c.subtitle.toLowerCase().includes(q),
    );

    const matchedFormulas = formulas
      .filter(
        (f) =>
          f.title.toLowerCase().includes(q) ||
          f.chapter.toLowerCase().includes(q) ||
          f.tags.some((t) => t.toLowerCase().includes(q)) ||
          f.intuition.toLowerCase().includes(q) ||
          f.answerLatex.toLowerCase().includes(q),
      )
      .slice(0, 8)
      .map((f) => ({
        id: `f-${f.id}`,
        kind: 'formula' as const,
        title: f.title,
        subtitle: f.chapter,
        subject: f.subject,
        previewLatex: f.answerLatex,
        run: () => {
          navigate('explorer', { focusItemId: f.id });
          close();
        },
      }));

    const matchedMethods = methods
      .filter(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          m.chapter.toLowerCase().includes(q) ||
          m.tags.some((t) => t.toLowerCase().includes(q)),
      )
      .slice(0, 5)
      .map((m) => ({
        id: `m-${m.id}`,
        kind: 'method' as const,
        title: m.title,
        subtitle: `母题套路 · ${m.chapter}`,
        subject: m.subject,
        run: () => {
          navigate('methods', { focusItemId: m.id });
          close();
        },
      }));

    const matchedPitfalls = pitfalls
      .filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.chapter.toLowerCase().includes(q) ||
          p.statement.toLowerCase().includes(q),
      )
      .slice(0, 5)
      .map((p) => ({
        id: `p-${p.id}`,
        kind: 'pitfall' as const,
        title: p.title,
        subtitle: `概念排雷 · ${p.chapter}`,
        subject: p.subject,
        run: () => {
          navigate('explorer', { focusItemId: p.id });
          close();
        },
      }));

    return [...matchedCmds, ...matchedFormulas, ...matchedMethods, ...matchedPitfalls];
  }, [query, formulas, methods, pitfalls, navigate]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query]);

  if (!open || typeof document === 'undefined') return null;

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIdx((i) => Math.min(results.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIdx((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && results[selectedIdx]) {
      e.preventDefault();
      results[selectedIdx].run();
    }
  };

  const renderIcon = (item: PaletteResult): React.ReactElement => {
    if (item.id === 'cmd-scratchpad') return <NotebookPen className="h-4 w-4 text-accent" />;
    if (item.id === 'cmd-szu') return <GraduationCap className="h-4 w-4 text-vermilion" />;
    if (item.id === 'cmd-visuals') return <LineChart className="h-4 w-4 text-emerald-ink" />;
    if (item.id === 'cmd-icebreak') return <Sparkles className="h-4 w-4 text-amber-ink" />;
    if (item.id === 'cmd-mistakes') return <PenTool className="h-4 w-4 text-vermilion" />;
    if (item.kind === 'formula') return <Sigma className="h-4 w-4 text-accent" />;
    if (item.kind === 'method') return <Compass className="h-4 w-4 text-emerald-ink" />;
    return <ShieldAlert className="h-4 w-4 text-amber-ink" />;
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 px-4 pt-[12vh] backdrop-blur-[2px]"
      onClick={() => setOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="快捷指令与公式检索"
        className="w-full max-w-2xl overflow-hidden rounded-3xl ky-card-elevated animate-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Header */}
        <div className="flex items-center gap-3 border-b border-edge-subtle px-5 py-4">
          <Search className="h-5 w-5 shrink-0 text-ink-muted" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="搜索泰勒、格林、特征值、中心极限定理，或输入指令…"
            className="flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-muted sm:text-base"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="rounded-lg px-2 py-0.5 text-xs text-ink-muted hover:bg-subtle hover:text-ink"
            >
              清空
            </button>
          )}
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="关闭搜索面板"
            className="rounded-lg p-1 text-ink-muted hover:bg-subtle hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-[60vh] overflow-y-auto p-2">
          {results.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-ink-muted">
              未找到与「{query}」匹配的公式、母题或指令
            </div>
          ) : (
            results.map((item, idx) => {
              const active = idx === selectedIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setSelectedIdx(idx)}
                  onClick={item.run}
                  className="flex w-full items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-left transition-colors"
                  style={
                    active
                      ? { backgroundColor: 'var(--accent-primary-soft)' }
                      : undefined
                  }
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-subtle">
                      {renderIcon(item)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-medium text-ink">
                          <RichMathText text={item.title} />
                        </span>
                        {item.subject && <SubjectBadge subject={item.subject} />}
                      </div>
                      <div className="truncate text-xs text-ink-muted">{item.subtitle}</div>
                    </div>
                  </div>

                  {item.previewLatex ? (
                    <div className="hidden max-w-[200px] overflow-hidden text-xs text-ink-secondary sm:block">
                      <MathTex tex={item.previewLatex} />
                    </div>
                  ) : (
                    <ArrowRight className="h-4 w-4 shrink-0 text-ink-muted" />
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* Footer Hints */}
        <div className="flex items-center justify-between border-t border-edge-subtle bg-subtle/60 px-5 py-2.5 text-[11px] text-ink-muted">
          <div className="flex items-center gap-3">
            <span>↑↓ 选择</span>
            <span>Enter 跳转</span>
            <span>Esc 关闭</span>
          </div>
          <span className="font-mono-tech">共索引 {formulas.length} 公式 · {methods.length} 母题 · {pitfalls.length} 排雷</span>
        </div>
      </div>
    </div>,
    document.body,
  );
}
