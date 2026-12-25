import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  BookOpen,
  FileText,
  GraduationCap,
  NotebookPen,
  PenTool,
  RotateCcw,
  Search,
  Sigma,
  X,
} from 'lucide-react';
import { MathTex, RichMathText } from '@/components/math/MathTex';
import { ExclusiveBadge, SubjectBadge } from '@/components/ui/primitives';
import { useMathStore } from '@/stores/useMathStore';
import type { MathSubject } from '@/types';

interface PaletteResult {
  id: string;
  kind: 'command' | 'lesson' | 'formula';
  title: string;
  subtitle: string;
  subject?: MathSubject;
  math1Exclusive?: boolean;
  previewLatex?: string;
  run: () => void;
}

/**
 * Global `Ctrl+K` / `Cmd+K` Command Palette & instant search across all 70 lessons,
 * loaded Handbook formulas/theorems, and workspace controls.
 */
export function CommandPalette(): React.ReactElement | null {
  const manifest = useMathStore((s) => s.manifest);
  const loadedCourses = useMathStore((s) => s.loadedCourses);
  const navigate = useMathStore((s) => s.navigate);
  const openLesson = useMathStore((s) => s.openLesson);
  const setRightPaneMode = useMathStore((s) => s.setRightPaneMode);
  const rightPaneMode = useMathStore((s) => s.rightPaneMode);
  const getHandbookFormulas = useMathStore((s) => s.getHandbookFormulas);
  const ensureAllCoursesLoaded = useMathStore((s) => s.ensureAllCoursesLoaded);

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
      // Warm remaining course JSONs silently so formula search covers the whole textbook
      void ensureAllCoursesLoaded();
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open, ensureAllCoursesLoaded]);

  const formulas = useMemo(
    () => getHandbookFormulas(),
    [getHandbookFormulas, loadedCourses, manifest],
  );

  const allLessons = useMemo(() => {
    if (!manifest) return [];
    const list: Array<{
      id: string;
      title: string;
      subtitle: string;
      chapterTitle: string;
      subject: MathSubject;
      math1Exclusive: boolean;
      orderLabel: string;
    }> = [];
    for (const ch of manifest.chapters) {
      for (const les of ch.lessons) {
        list.push({
          id: les.id,
          title: les.title,
          subtitle: les.subtitle,
          chapterTitle: `第 ${ch.order} 章 · ${ch.title}`,
          subject: ch.subject,
          math1Exclusive: les.math1Exclusive,
          orderLabel: `${ch.order}.${les.order}`,
        });
      }
    }
    return list;
  }, [manifest]);

  const results = useMemo<PaletteResult[]>(() => {
    const close = (): void => setOpen(false);
    const commands: PaletteResult[] = [
      {
        id: 'cmd-scratchpad',
        kind: 'command',
        title: rightPaneMode === 'scratchpad' ? '收起分屏草稿纸（D）' : '打开分屏草稿纸（D）',
        subtitle: '桌面/iPad 右侧并排手写演算，不遮挡题干与推导',
        run: () => {
          setRightPaneMode(rightPaneMode === 'scratchpad' ? 'closed' : 'scratchpad');
          close();
        },
      },
      {
        id: 'cmd-notes',
        kind: 'command',
        title: '打开本节 Markdown + LaTeX 笔记',
        subtitle: '在右侧分屏实时记录个人心得与易错点',
        run: () => {
          setRightPaneMode('notes');
          close();
        },
      },
      {
        id: 'cmd-practice',
        kind: 'command',
        title: '进入专项刷题 · 12 类无限计算训练营',
        subtitle: '按章节组卷、盲刷混测与 180 分钟真题配速',
        run: () => {
          navigate('practice', { practiceTab: 'infinite' });
          close();
        },
      },
      {
        id: 'cmd-review',
        kind: 'command',
        title: '进入错题复盘中心（FSRS 重做调度）',
        subtitle: '重做待复习错题、管理薄弱定理与录入纸质错题',
        run: () => {
          navigate('review', { reviewTab: 'mistakes' });
          close();
        },
      },
      {
        id: 'cmd-handbook',
        kind: 'command',
        title: '打开公式手册与前置知识图谱',
        subtitle: '检索全部定理公式并一键跳回原精讲教室看推导',
        run: () => {
          navigate('handbook');
          close();
        },
      },
      {
        id: 'cmd-curriculum',
        kind: 'command',
        title: '回到 25 章课程大纲',
        subtitle: '按高数上 → 高数下 → 线代 → 概率顺序推进',
        run: () => {
          navigate('curriculum');
          close();
        },
      },
    ];

    const q = query.trim().toLowerCase();
    if (!q) {
      return [
        ...commands.slice(0, 4),
        ...allLessons.slice(0, 6).map((l) => ({
          id: `les-${l.id}`,
          kind: 'lesson' as const,
          title: `${l.orderLabel} ${l.title}`,
          subtitle: l.chapterTitle,
          subject: l.subject,
          math1Exclusive: l.math1Exclusive,
          run: () => {
            void openLesson(l.id);
            close();
          },
        })),
      ];
    }

    const tokens = q.split(/\s+/).filter(Boolean);
    const matchAll = (haystack: string): boolean => {
      const h = haystack.toLowerCase();
      return tokens.every((t) => h.includes(t));
    };

    const matchedCmds = commands.filter((c) => matchAll(`${c.title} ${c.subtitle}`));

    const matchedLessons = allLessons
      .filter((l) => matchAll(`${l.orderLabel} ${l.title} ${l.subtitle} ${l.chapterTitle} ${l.id}`))
      .slice(0, 10)
      .map((l) => ({
        id: `les-${l.id}`,
        kind: 'lesson' as const,
        title: `${l.orderLabel} ${l.title}`,
        subtitle: `${l.chapterTitle} · ${l.subtitle}`,
        subject: l.subject,
        math1Exclusive: l.math1Exclusive,
        run: () => {
          void openLesson(l.id);
          close();
        },
      }));

    const matchedFormulas = formulas
      .filter((f) =>
        matchAll(
          `${f.title} ${f.chapterTitle} ${f.lessonTitle} ${f.latex} ${f.intuition} ${f.conditions.join(' ')}`,
        ),
      )
      .slice(0, 10)
      .map((f) => ({
        id: `f-${f.id}`,
        kind: 'formula' as const,
        title: f.title,
        subtitle: `${f.chapterTitle} › ${f.lessonTitle}`,
        subject: f.subject,
        math1Exclusive: f.math1Exclusive,
        previewLatex: f.latex,
        run: () => {
          void openLesson(f.lessonId, { conceptId: f.id, section: 'concepts' });
          close();
        },
      }));

    return [...matchedLessons, ...matchedFormulas, ...matchedCmds];
  }, [query, allLessons, formulas, navigate, openLesson, setRightPaneMode, rightPaneMode]);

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
    if (item.id === 'cmd-notes') return <FileText className="h-4 w-4 text-emerald-ink" />;
    if (item.id === 'cmd-practice') return <PenTool className="h-4 w-4 text-vermilion" />;
    if (item.id === 'cmd-review') return <RotateCcw className="h-4 w-4 text-amber-ink" />;
    if (item.id === 'cmd-handbook') return <BookOpen className="h-4 w-4 text-accent" />;
    if (item.kind === 'lesson') return <GraduationCap className="h-4 w-4 text-accent" />;
    if (item.kind === 'formula') return <Sigma className="h-4 w-4 text-emerald-ink" />;
    return <ArrowRight className="h-4 w-4 text-ink-muted" />;
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 px-4 pt-[10vh] backdrop-blur-[2px]"
      onClick={() => setOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="快捷搜索课程与公式"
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
            placeholder="搜索课程节名、泰勒、格林、斯托克斯、特征值、贝叶斯…"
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
        <div className="max-h-[62vh] overflow-y-auto p-2">
          {results.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-ink-muted">
              未找到与「{query}」匹配的课程、公式或快捷指令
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
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-sm font-medium text-ink">
                          <RichMathText text={item.title} />
                        </span>
                        {item.subject && <SubjectBadge subject={item.subject} />}
                        {item.math1Exclusive && <ExclusiveBadge />}
                      </div>
                      <div className="truncate text-xs text-ink-muted">{item.subtitle}</div>
                    </div>
                  </div>

                  {item.previewLatex ? (
                    <div className="hidden max-w-[190px] overflow-hidden text-xs text-ink-secondary sm:block">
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
          <span className="font-mono-tech">
            {allLessons.length} 节课程 · {formulas.length} 条公式定理
          </span>
        </div>
      </div>
    </div>,
    document.body,
  );
}
