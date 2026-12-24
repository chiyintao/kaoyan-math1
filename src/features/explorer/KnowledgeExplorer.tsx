import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Network, PlusCircle, Search, Star } from 'lucide-react';
import { MathTex, RichMathText } from '@/components/math/MathTex';
import {
  Badge,
  Card,
  ExclusiveBadge,
  FreqBadge,
  SubjectBadge,
} from '@/components/ui/primitives';
import { computeKnowledgeGraphStatus } from '@/engine/knowledgeGraph';
import { useMathStore } from '@/stores/useMathStore';
import {
  MATH_SUBJECT_META,
  type FormulaCard,
  type KnowledgeNodeStatus,
  type MathSubject,
  type MethodPlaybook,
  type PitfallTrap,
} from '@/types';

type ExplorerTab = 'graph' | 'formulas' | 'methods' | 'pitfalls';

const LIFECYCLE_STAGES = [
  { key: 'new', label: '初识' },
  { key: 'learning', label: '短期强化' },
  { key: 'review', label: '稳定复习' },
  { key: 'mastered', label: '彻底掌握' },
] as const;

const STATE_META: Record<
  KnowledgeNodeStatus['state'],
  { label: string; tone: 'neutral' | 'crimson' | 'amber' | 'emerald' }
> = {
  unstarted: { label: '未启动', tone: 'neutral' },
  fragile: { label: '薄弱', tone: 'crimson' },
  developing: { label: '进阶中', tone: 'amber' },
  mastered: { label: '稳固', tone: 'emerald' },
};

export function KnowledgeExplorer(): React.ReactElement {
  const formulas = useMathStore((s) => s.formulas);
  const methods = useMathStore((s) => s.methods);
  const drills = useMathStore((s) => s.drills);
  const pitfalls = useMathStore((s) => s.pitfalls);
  const progressMap = useMathStore((s) => s.progressMap);
  const mistakesMap = useMathStore((s) => s.mistakesMap);
  const focusedItemId = useMathStore((s) => s.focusedItemId);
  const setFocusedItemId = useMathStore((s) => s.setFocusedItemId);
  const pushFormulaToStudy = useMathStore((s) => s.pushFormulaToStudy);
  const toggleStarred = useMathStore((s) => s.toggleStarred);
  const navigate = useMathStore((s) => s.navigate);
  const showToast = useMathStore((s) => s.showToast);

  const [tab, setTab] = useState<ExplorerTab>('formulas');
  const [subject, setSubject] = useState<MathSubject | 'all'>('all');
  const [exclusiveOnly, setExclusiveOnly] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const graphStatuses = useMemo(
    () => computeKnowledgeGraphStatus(formulas, drills, progressMap, mistakesMap),
    [formulas, drills, progressMap, mistakesMap],
  );

  const nodeStatusById = useMemo(() => {
    const map: Record<string, KnowledgeNodeStatus> = {};
    for (const s of graphStatuses) map[s.node.id] = s;
    return map;
  }, [graphStatuses]);

  // Honor deep-link focusItemId from CommandPalette or DrillArena (including KnowledgeNode IDs!)
  useEffect(() => {
    if (!focusedItemId) return;
    if (nodeStatusById[focusedItemId]) {
      setTab('graph');
      setSelectedNodeId(focusedItemId);
    } else if (formulas.some((f) => f.id === focusedItemId)) {
      setTab('formulas');
      setSelectedId(focusedItemId);
    } else if (methods.some((m) => m.id === focusedItemId)) {
      setTab('methods');
      setSelectedId(focusedItemId);
    } else if (pitfalls.some((p) => p.id === focusedItemId)) {
      setTab('pitfalls');
      setSelectedId(focusedItemId);
    }
    setFocusedItemId(null);
  }, [focusedItemId, nodeStatusById, formulas, methods, pitfalls, setFocusedItemId]);

  const activeNodeStatus =
    (selectedNodeId ? nodeStatusById[selectedNodeId] : null) ?? graphStatuses[0] ?? null;

  const filteredFormulas = useMemo<FormulaCard[]>(() => {
    const q = query.trim().toLowerCase();
    return formulas.filter((f) => {
      if (subject !== 'all' && f.subject !== subject) return false;
      if (exclusiveOnly && !f.math1Exclusive) return false;
      if (q) {
        const hay = `${f.id} ${f.title} ${f.chapter} ${f.tags.join(' ')} ${f.intuition} ${f.answerLatex}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [formulas, subject, exclusiveOnly, query]);

  const filteredMethods = useMemo<MethodPlaybook[]>(() => {
    const q = query.trim().toLowerCase();
    return methods.filter((m) => {
      if (subject !== 'all' && m.subject !== subject) return false;
      if (exclusiveOnly && !m.math1Exclusive) return false;
      if (q) {
        const hay = `${m.id} ${m.title} ${m.chapter} ${m.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [methods, subject, exclusiveOnly, query]);

  const filteredPitfalls = useMemo<PitfallTrap[]>(() => {
    const q = query.trim().toLowerCase();
    return pitfalls.filter((p) => {
      if (subject !== 'all' && p.subject !== subject) return false;
      if (exclusiveOnly && !p.math1Exclusive) return false;
      if (q) {
        const hay = `${p.id} ${p.title} ${p.chapter} ${p.statement} ${p.truth}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [pitfalls, subject, exclusiveOnly, query]);

  const activeFormula =
    tab === 'formulas'
      ? filteredFormulas.find((f) => f.id === selectedId) ?? filteredFormulas[0] ?? null
      : null;
  const activeMethod =
    tab === 'methods'
      ? filteredMethods.find((m) => m.id === selectedId) ?? filteredMethods[0] ?? null
      : null;
  const activePitfall =
    tab === 'pitfalls'
      ? filteredPitfalls.find((p) => p.id === selectedId) ?? filteredPitfalls[0] ?? null
      : null;

  const getStageIndex = (formulaId: string): number => {
    const p = progressMap[formulaId];
    if (!p) return 0;
    if (p.mastered) return 3;
    if (p.status === 'review') return 2;
    if (p.status === 'learning' || p.status === 'relearning') return 1;
    return 0;
  };

  return (
    <div className="space-y-4 pb-12">
      {/* Unified Search & Tabs */}
      <Card padding="sm" className="space-y-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {([
              ['graph', `知识图谱诊断 (${graphStatuses.length})`],
              ['formulas', `公式 (${formulas.length})`],
              ['methods', `母题 (${methods.length})`],
              ['pitfalls', `概念排雷 (${pitfalls.length})`],
            ] as const).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => {
                  setTab(val);
                  setSelectedId(null);
                }}
                className="inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors"
                style={
                  tab === val
                    ? {
                        backgroundColor:
                          val === 'graph'
                            ? 'var(--accent-emerald-soft)'
                            : 'var(--accent-primary-soft)',
                        borderColor:
                          val === 'graph'
                            ? 'var(--accent-emerald-border)'
                            : 'var(--accent-primary-border)',
                        color:
                          val === 'graph'
                            ? 'var(--accent-emerald)'
                            : 'var(--accent-primary)',
                      }
                    : {
                        backgroundColor: 'var(--bg-subtle)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-secondary)',
                      }
                }
              >
                {val === 'graph' && <Network className="h-3.5 w-3.5" />}
                <span>{label}</span>
              </button>
            ))}
          </div>

          {tab !== 'graph' && (
            <div className="relative flex-1 md:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="模糊检索名称、章节、标签或 LaTeX…"
                className="w-full rounded-xl border border-edge bg-surface py-1.5 pl-9 pr-3 text-xs text-ink outline-none focus:border-accent"
              />
            </div>
          )}
        </div>

        {tab !== 'graph' && (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-edge-subtle pt-2.5">
            {([
              ['all', '全科'],
              ['calculus', '高数'],
              ['linear', '线代'],
              ['probability', '概率'],
            ] as const).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setSubject(val)}
                className="rounded-lg px-2.5 py-1 text-[11px] font-medium"
                style={
                  subject === val
                    ? { backgroundColor: 'var(--bg-surface)', color: 'var(--accent-primary)', boxShadow: 'var(--shadow-xs)' }
                    : { color: 'var(--text-muted)' }
                }
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setExclusiveOnly((v) => !v)}
              className="rounded-lg border px-2.5 py-1 text-[11px] font-medium"
              style={
                exclusiveOnly
                  ? {
                      backgroundColor: 'var(--badge-math1-bg)',
                      borderColor: 'var(--badge-math1-border)',
                      color: 'var(--badge-math1-fg)',
                    }
                  : { borderColor: 'transparent', color: 'var(--text-muted)' }
              }
            >
              仅数一专属
            </button>
          </div>
        )}
      </Card>

      {/* ============== TAB: 24-NODE PREREQUISITE KNOWLEDGE GRAPH ============== */}
      {tab === 'graph' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {(['calculus', 'linear', 'probability'] as MathSubject[]).map((subj) => {
              const meta = MATH_SUBJECT_META[subj];
              const nodes = graphStatuses.filter((s) => s.node.subject === subj);
              return (
                <Card key={subj} padding="sm" className="space-y-3">
                  <div className="flex items-center justify-between border-b border-edge-subtle pb-2">
                    <span className="font-editorial text-sm font-bold text-ink">{meta.name}</span>
                    <span className="font-mono-tech text-[11px] text-ink-muted">
                      {nodes.length} 节点 · {meta.examWeightPercent}%
                    </span>
                  </div>

                  <div className="space-y-2">
                    {nodes.map((st) => {
                      const active = activeNodeStatus?.node.id === st.node.id;
                      const pct = Math.round(st.mastery * 100);
                      const firePct = Math.round(st.fireCredit * 100);
                      const stMeta = STATE_META[st.state];
                      return (
                        <button
                          key={st.node.id}
                          type="button"
                          onClick={() => setSelectedNodeId(st.node.id)}
                          className="w-full rounded-xl border p-3 text-left transition-all"
                          style={
                            active
                              ? {
                                  backgroundColor: 'var(--accent-primary-soft)',
                                  borderColor: 'var(--accent-primary-border)',
                                }
                              : {
                                  backgroundColor: 'var(--bg-subtle)',
                                  borderColor: 'var(--border-subtle)',
                                }
                          }
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-bold text-ink">{st.node.title}</span>
                            <Badge tone={stMeta.tone}>{stMeta.label}</Badge>
                          </div>
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            {st.node.math1Exclusive && <ExclusiveBadge />}
                            {firePct > 0 && (
                              <Badge tone="sky" className="font-mono-tech">
                                FIRe +{firePct}%
                              </Badge>
                            )}
                            <span className="font-mono-tech text-[10px] text-ink-muted">
                              公式 {st.formulaCount} 条
                            </span>
                          </div>
                          <div className="mt-2 flex items-center gap-2">
                            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface">
                              <div
                                className="h-full rounded-full transition-all"
                                style={{
                                  width: `${pct}%`,
                                  backgroundColor:
                                    st.state === 'mastered'
                                      ? 'var(--accent-emerald)'
                                      : st.state === 'developing'
                                        ? 'var(--accent-amber)'
                                        : 'var(--accent-primary)',
                                }}
                              />
                            </div>
                            <span className="font-mono-tech text-[10px] font-semibold text-ink-secondary">
                              {pct}%
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </Card>
              );
            })}
          </div>

          {/* Root-Cause Diagnosis Panel */}
          {activeNodeStatus && (
            <Card elevated className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <SubjectBadge subject={activeNodeStatus.node.subject} />
                    <Badge tone={STATE_META[activeNodeStatus.state].tone}>
                      {STATE_META[activeNodeStatus.state].label}
                    </Badge>
                    {activeNodeStatus.node.math1Exclusive && <ExclusiveBadge />}
                    {activeNodeStatus.fireCredit > 0 && (
                      <Badge tone="sky" className="font-mono-tech">
                        FIRe 隐式反哺 +{Math.round(activeNodeStatus.fireCredit * 100)}%
                      </Badge>
                    )}
                  </div>
                  <h3 className="mt-2 font-editorial text-lg font-bold text-ink">
                    {activeNodeStatus.node.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {activeNodeStatus.node.weightNote}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => navigate('formulas', { deck: activeNodeStatus.node.subject })}
                    className="inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-semibold text-ink-inverse"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  >
                    去补对应公式
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('drill')}
                    className="rounded-xl border border-edge bg-surface px-3.5 py-2 text-xs font-medium text-ink hover:border-edge-strong"
                  >
                    去刷对应题
                  </button>
                </div>
              </div>

              {activeNodeStatus.weakPrereqs.length > 0 ? (
                <div
                  className="rounded-xl border p-3 text-xs"
                  style={{
                    backgroundColor: 'var(--accent-amber-soft)',
                    borderColor: 'var(--accent-amber-border)',
                  }}
                >
                  <div className="mb-1.5 font-bold text-ink">
                    前置薄弱点溯源（先补地基再啃本章效率翻倍）：
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {activeNodeStatus.weakPrereqs.map((pid) => {
                      const pNode = nodeStatusById[pid];
                      if (!pNode) return null;
                      return (
                        <button
                          key={pid}
                          type="button"
                          onClick={() => setSelectedNodeId(pid)}
                          className="rounded-lg border border-edge bg-surface px-2.5 py-1 text-xs font-medium text-accent hover:border-accent"
                        >
                          {pNode.node.title} ({Math.round(pNode.mastery * 100)}%)
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-ink-secondary">
                  前置依赖已就绪或为根基节点。直接掌握本节点可触发 FIRe 隐式反哺，自动提升前置稳定度。
                </p>
              )}
            </Card>
          )}
        </div>
      ) : (
        /* ============== SPLIT-PANE LIST + KATEX INSPECTOR ============== */
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <Card padding="none" className="max-h-[68vh] overflow-y-auto lg:col-span-5">
            <div className="divide-y divide-edge-subtle">
              {tab === 'formulas' &&
                filteredFormulas.map((f) => {
                  const active = activeFormula?.id === f.id;
                  const p = progressMap[f.id];
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setSelectedId(f.id)}
                      className="w-full px-4 py-3 text-left transition-colors hover:bg-subtle/60"
                      style={active ? { backgroundColor: 'var(--accent-primary-soft)' } : undefined}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-semibold text-ink"><RichMathText text={f.title} /></span>
                        <FreqBadge tier={f.examFreq} compact />
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-ink-muted">
                        <SubjectBadge subject={f.subject} />
                        <span>{f.chapter}</span>
                        {f.math1Exclusive && <ExclusiveBadge />}
                        {p?.mastered && <Badge tone="emerald">已斩</Badge>}
                      </div>
                    </button>
                  );
                })}

              {tab === 'methods' &&
                filteredMethods.map((m) => {
                  const active = activeMethod?.id === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedId(m.id)}
                      className="w-full px-4 py-3 text-left transition-colors hover:bg-subtle/60"
                      style={active ? { backgroundColor: 'var(--accent-primary-soft)' } : undefined}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-semibold text-ink"><RichMathText text={m.title} /></span>
                        <FreqBadge tier={m.examFreq} compact />
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-ink-muted">
                        <SubjectBadge subject={m.subject} />
                        <span>{m.chapter}</span>
                      </div>
                    </button>
                  );
                })}

              {tab === 'pitfalls' &&
                filteredPitfalls.map((p) => {
                  const active = activePitfall?.id === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedId(p.id)}
                      className="w-full px-4 py-3 text-left transition-colors hover:bg-subtle/60"
                      style={active ? { backgroundColor: 'var(--accent-primary-soft)' } : undefined}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-semibold text-ink"><RichMathText text={p.title} /></span>
                        <Badge tone={p.isTrue ? 'emerald' : 'vermilion'}>
                          {p.isTrue ? '真' : '假'}
                        </Badge>
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 text-[11px] text-ink-muted">
                        <SubjectBadge subject={p.subject} />
                        <span>{p.chapter}</span>
                      </div>
                    </button>
                  );
                })}
            </div>
          </Card>

          <Card elevated className="space-y-4 lg:col-span-7">
            {activeFormula && (
              <>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <SubjectBadge subject={activeFormula.subject} />
                      <Badge tone="neutral">{activeFormula.chapter}</Badge>
                      <FreqBadge tier={activeFormula.examFreq} />
                      {activeFormula.math1Exclusive && <ExclusiveBadge />}
                    </div>
                    <h3 className="font-editorial text-xl font-bold text-ink">
                      <RichMathText text={activeFormula.title} />
                    </h3>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void toggleStarred(activeFormula.id)}
                      aria-label="收藏公式"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-edge-subtle bg-subtle"
                    >
                      <Star
                        className="h-4 w-4"
                        style={{
                          color: progressMap[activeFormula.id]?.starred
                            ? 'var(--accent-amber)'
                            : 'var(--text-muted)',
                          fill: progressMap[activeFormula.id]?.starred
                            ? 'var(--accent-amber)'
                            : 'none',
                        }}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void pushFormulaToStudy(activeFormula.id);
                        showToast('已推入今日 FSRS 复习队列', 'success');
                      }}
                      className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold text-ink-inverse hover:opacity-90"
                      style={{ backgroundColor: 'var(--accent-primary)' }}
                    >
                      <PlusCircle className="h-3.5 w-3.5" />
                      推入今日复习
                    </button>
                  </div>
                </div>

                <div className="rounded-xl border border-edge-subtle bg-subtle p-3">
                  <div className="mb-2 flex items-center justify-between text-[11px] text-ink-muted">
                    <span>记忆生命周期</span>
                    <span className="font-mono-tech">
                      稳定度 {(progressMap[activeFormula.id]?.stability ?? 0).toFixed(1)} 天
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {LIFECYCLE_STAGES.map((st, idx) => {
                      const reached = idx <= getStageIndex(activeFormula.id);
                      return (
                        <div key={st.key} className="space-y-1 text-center">
                          <div
                            className="h-1.5 rounded-full"
                            style={{
                              backgroundColor: reached ? 'var(--accent-emerald)' : 'var(--bg-muted)',
                            }}
                          />
                          <span className="text-[10px] font-medium text-ink-secondary">
                            {st.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="ky-formula-box math-display-lg py-5 text-center">
                  <MathTex tex={activeFormula.answerLatex} display />
                </div>

                <div className="space-y-2 text-xs leading-relaxed text-ink-secondary">
                  <div>
                    <strong className="text-ink">几何 / 结构直觉：</strong>
                    <RichMathText text={activeFormula.intuition} />
                  </div>
                  {activeFormula.conditions.length > 0 && (
                    <div>
                      <strong className="text-ink">成立条件：</strong>
                      {activeFormula.conditions.map((c, i) => (
                        <span key={i} className="mr-2">
                          <RichMathText text={c} />
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}

            {activeMethod && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <SubjectBadge subject={activeMethod.subject} />
                  <Badge tone="neutral">{activeMethod.chapter}</Badge>
                  <FreqBadge tier={activeMethod.examFreq} />
                </div>
                <h3 className="font-editorial text-xl font-bold text-ink"><RichMathText text={activeMethod.title} /></h3>
                <div className="space-y-2">
                  {activeMethod.steps.map((s, i) => (
                    <div key={i} className="rounded-xl border border-edge-subtle bg-subtle p-3 text-xs">
                      <div className="font-bold text-ink">{i + 1}. {s.stepTitle}</div>
                      <p className="mt-1 text-ink-secondary"><RichMathText text={s.explanation} /></p>
                      {s.latex && <div className="mt-1.5"><MathTex tex={s.latex} display /></div>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activePitfall && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <SubjectBadge subject={activePitfall.subject} />
                  <Badge tone="neutral">{activePitfall.chapter}</Badge>
                  <Badge tone={activePitfall.isTrue ? 'emerald' : 'vermilion'}>
                    {activePitfall.isTrue ? '真命题' : '假命题'}
                  </Badge>
                </div>
                <h3 className="font-editorial text-xl font-bold text-ink"><RichMathText text={activePitfall.title} /></h3>
                <div className="ky-formula-box text-center text-sm">
                  <RichMathText text={activePitfall.statement} />
                </div>
                <p className="text-xs leading-relaxed text-ink-secondary">
                  <strong className="text-ink">严谨结论：</strong>
                  <RichMathText text={activePitfall.truth} />
                </p>
                {activePitfall.counterexampleLatex && (
                  <div className="ky-formula-box">
                    <MathTex tex={activePitfall.counterexampleLatex} display />
                  </div>
                )}
              </div>
            )}

            {!activeFormula && !activeMethod && !activePitfall && (
              <div className="py-12 text-center text-sm text-ink-muted">
                从左侧选择一条知识条目查看 KaTeX 精排详情。
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
