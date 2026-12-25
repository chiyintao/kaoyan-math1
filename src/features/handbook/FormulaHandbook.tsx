import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  ChevronDown,
  ChevronUp,
  Network,
  Search,
} from 'lucide-react';
import { MathTex, RichMathText } from '@/components/math/MathTex';
import { Badge, Card, ExclusiveBadge, FreqBadge, SubjectBadge } from '@/components/ui/primitives';
import { useMathStore } from '@/stores/useMathStore';
import type { MathSubject } from '@/types';

/**
 * Searchable Formula & Theorem Handbook + Collapsible 24-Node Prerequisite Knowledge Graph.
 * Every card links directly back to its full proof in `LessonClassroom`.
 */
export function FormulaHandbook(): React.ReactElement {
  const manifest = useMathStore((s) => s.manifest);
  const loadedCourses = useMathStore((s) => s.loadedCourses);
  const weakTheoremsMap = useMathStore((s) => s.weakTheoremsMap);
  const ensureAllCoursesLoaded = useMathStore((s) => s.ensureAllCoursesLoaded);
  const getHandbookFormulas = useMathStore((s) => s.getHandbookFormulas);
  const getKnowledgeGraphStatus = useMathStore((s) => s.getKnowledgeGraphStatus);
  const openLesson = useMathStore((s) => s.openLesson);
  const toggleWeakTheorem = useMathStore((s) => s.toggleWeakTheorem);
  const showToast = useMathStore((s) => s.showToast);

  const [query, setQuery] = useState('');
  const [subject, setSubject] = useState<MathSubject | 'all'>('all');
  const [math1Only, setMath1Only] = useState(false);
  const [weakOnly, setWeakOnly] = useState(false);
  const [graphOpen, setGraphOpen] = useState(false);
  const [expandedProofId, setExpandedProofId] = useState<string | null>(null);

  useEffect(() => {
    void ensureAllCoursesLoaded();
  }, [ensureAllCoursesLoaded]);

  const allFormulas = useMemo(
    () => getHandbookFormulas(),
    [getHandbookFormulas, loadedCourses, manifest],
  );

  const graphStatus = useMemo(
    () => getKnowledgeGraphStatus(),
    [getKnowledgeGraphStatus, manifest, loadedCourses],
  );

  const filtered = useMemo(() => {
    const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return allFormulas.filter((f) => {
      if (subject !== 'all' && f.subject !== subject) return false;
      if (math1Only && !f.math1Exclusive) return false;
      if (weakOnly && !weakTheoremsMap[f.id]) return false;
      if (tokens.length === 0) return true;
      const hay = `${f.title} ${f.chapterTitle} ${f.lessonTitle} ${f.latex} ${f.intuition} ${f.conditions.join(' ')}`.toLowerCase();
      return tokens.every((t) => hay.includes(t));
    });
  }, [allFormulas, query, subject, math1Only, weakOnly, weakTheoremsMap]);

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-12">
      {/* Search & Filter Toolbar */}
      <Card className="space-y-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex min-w-[220px] flex-1 items-center gap-2 rounded-xl border border-edge bg-surface px-3.5 py-2">
            <Search className="h-4 w-4 text-ink-muted" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索公式、定理名称、章节或关键词（如：泰勒、格林、特征值、正态）…"
              className="w-full bg-transparent text-xs text-ink outline-none placeholder:text-ink-muted sm:text-sm"
            />
          </div>
          <button
            type="button"
            onClick={() => setGraphOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors"
            style={
              graphOpen
                ? { backgroundColor: 'var(--accent-primary)', borderColor: 'var(--accent-primary)', color: 'var(--text-inverse)' }
                : { backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-default)', color: 'var(--text-primary)' }
            }
          >
            <Network className="h-3.5 w-3.5" />
            <span>前置知识图谱（24 节点）</span>
            {graphOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            {([
              ['all', '全部学科'],
              ['calculus', '高等数学'],
              ['linear', '线性代数'],
              ['probability', '概率统计'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSubject(id)}
                className="rounded-lg border px-2.5 py-1 font-medium transition-colors"
                style={
                  subject === id
                    ? { backgroundColor: 'var(--accent-primary-soft)', borderColor: 'var(--accent-primary-border)', color: 'var(--accent-primary)' }
                    : { backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }
                }
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setMath1Only((v) => !v)}
              className="rounded-lg border px-2.5 py-1 font-semibold"
              style={
                math1Only
                  ? { backgroundColor: 'var(--badge-math1-bg)', borderColor: 'var(--badge-math1-border)', color: 'var(--badge-math1-fg)' }
                  : { backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }
              }
            >
              仅数一专属
            </button>
            <button
              type="button"
              onClick={() => setWeakOnly((v) => !v)}
              className="rounded-lg border px-2.5 py-1 font-semibold"
              style={
                weakOnly
                  ? { backgroundColor: 'var(--accent-amber-soft)', borderColor: 'var(--accent-amber-border)', color: 'var(--accent-amber)' }
                  : { backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }
              }
            >
              仅薄弱定理
            </button>
          </div>
          <span className="font-mono-tech text-[11px] text-ink-muted">
            共 {filtered.length} / {allFormulas.length} 条
          </span>
        </div>
      </Card>

      {/* Collapsible 24-Node Prerequisite Knowledge Graph */}
      {graphOpen && (
        <Card elevated className="space-y-4 animate-fade-up">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-editorial text-base font-bold text-ink">24 节点前置知识依赖网络（FIRe 隐式复习）</h3>
              <p className="text-xs text-ink-muted">学透后续高阶章节会自动为前置地基累计隐式巩固度，无需靠刷词卡维持记忆</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {graphStatus.map((ns) => {
              const firstLessonId = ns.node.lessonIds?.[0];
              return (
                <div
                  key={ns.node.id}
                  className="flex flex-col justify-between gap-2 rounded-2xl border border-edge-subtle bg-elevated p-3.5"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <SubjectBadge subject={ns.node.subject} />
                      <Badge
                        tone={
                          ns.state === 'mastered'
                            ? 'emerald'
                            : ns.state === 'developing'
                              ? 'sky'
                              : ns.state === 'fragile'
                                ? 'vermilion'
                                : 'neutral'
                        }
                        className="font-mono-tech"
                      >
                        {ns.mastery}%
                      </Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-ink">
                      <span>{ns.node.title}</span>
                      {ns.node.math1Exclusive && <ExclusiveBadge />}
                    </div>
                    <p className="text-[11px] text-ink-muted">{ns.node.weightNote}</p>
                    {ns.fireCredit > 0 && (
                      <div className="text-[10px] font-medium text-emerald-ink">
                        含下游隐式复习加成 +{ns.fireCredit}%
                      </div>
                    )}
                  </div>
                  <div className="flex items-center justify-between border-t border-edge-subtle pt-2 text-[11px]">
                    <span className="text-ink-muted">前置 {ns.node.prerequisites.length} 项</span>
                    {firstLessonId && (
                      <button
                        type="button"
                        onClick={() => void openLesson(firstLessonId)}
                        className="font-semibold text-accent hover:underline"
                      >
                        前往课程 →
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Formula Dictionary Cards */}
      {filtered.length === 0 ? (
        <Card className="py-10 text-center text-sm text-ink-muted">
          {allFormulas.length === 0
            ? '正在加载全书课程公式数据…'
            : `未找到符合筛选条件的公式，试试换个关键词。`}
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {filtered.map((f) => {
            const bookmarked = Boolean(weakTheoremsMap[f.id]);
            const proofOpen = expandedProofId === f.id;
            return (
              <Card key={f.id} className="flex flex-col justify-between gap-3">
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <SubjectBadge subject={f.subject} />
                        <FreqBadge tier={f.examFreq} compact />
                        {f.math1Exclusive && <ExclusiveBadge />}
                      </div>
                      <h3 className="font-editorial text-sm font-bold text-ink sm:text-base">
                        <RichMathText text={f.title} />
                      </h3>
                      <div className="text-[11px] text-ink-muted">
                        {f.chapterTitle} › {f.lessonTitle}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        void toggleWeakTheorem({
                          conceptId: f.id,
                          lessonId: f.lessonId,
                          chapterId: f.chapterId,
                          subject: f.subject,
                          title: f.title,
                        }).then((added) =>
                          showToast(added ? '已标记为薄弱定理' : '已取消薄弱标记', added ? 'success' : 'info'),
                        )
                      }
                      aria-label={bookmarked ? '取消薄弱定理标记' : '标记薄弱定理'}
                      className="rounded-lg border border-edge-subtle bg-subtle p-1.5 text-ink-secondary hover:border-amber-ink"
                    >
                      {bookmarked ? (
                        <BookmarkCheck className="h-4 w-4 text-amber-ink" />
                      ) : (
                        <Bookmark className="h-4 w-4" />
                      )}
                    </button>
                  </div>

                  <div className="ky-formula-box py-2.5">
                    <MathTex tex={f.latex} display />
                  </div>

                  {f.conditions.length > 0 && (
                    <p className="text-[11px] leading-relaxed text-ink-secondary">
                      <strong className="text-amber-ink">条件：</strong>
                      <RichMathText text={f.conditions.join('；')} />
                    </p>
                  )}

                  {proofOpen && f.derivationSteps.length > 0 && (
                    <ol className="list-decimal space-y-1 rounded-xl bg-subtle p-3 pl-6 text-[11px] leading-relaxed text-ink-secondary">
                      {f.derivationSteps.map((s, idx) => (
                        <li key={idx}>
                          <RichMathText text={s} />
                        </li>
                      ))}
                    </ol>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-edge-subtle pt-2.5 text-xs">
                  {f.derivationSteps.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => setExpandedProofId(proofOpen ? null : f.id)}
                      className="font-medium text-ink-secondary hover:text-ink"
                    >
                      {proofOpen ? '收起推导' : `速览推导 (${f.derivationSteps.length} 步)`}
                    </button>
                  ) : (
                    <span />
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      void openLesson(f.lessonId, { conceptId: f.id, section: 'concepts' })
                    }
                    className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
                  >
                    前往精讲教室看推导
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
