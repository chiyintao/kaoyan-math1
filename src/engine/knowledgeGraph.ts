/**
 * v2.0 24-Node Prerequisite Knowledge Graph with FIRe (Fractional Implicit Repetition)
 * credit propagation, prerequisite root-cause diagnosis, and Rohrer Interleaving Blind 综测 queue.
 */

import type {
  DrillQuestion,
  ExamFreqTier,
  FormulaCard,
  FormulaProgress,
  KnowledgeNode,
  KnowledgeNodeStatus,
  MathSubject,
  MistakeRecord,
} from '@/types';

export const KNOWLEDGE_NODES: readonly KnowledgeNode[] = [
  // ======================== 高等数学 (12 Nodes) ========================
  {
    id: 'calc-limit',
    title: '函数极限与连续',
    subject: 'calculus',
    tier: 1,
    prerequisites: [],
    chapterKeywords: ['极限', '连续', '无穷小', '泰勒'],
    weightNote: '高数总地基，每年选填+大题占 10–15 分',
  },
  {
    id: 'calc-deriv',
    title: '导数、微分与单调极值',
    subject: 'calculus',
    tier: 1,
    prerequisites: ['calc-limit'],
    chapterKeywords: ['一元函数微分学', '导数', '微分', '极值', '拐点', '渐近线'],
    weightNote: '一切微积分变形的核心工具，占 10–14 分',
  },
  {
    id: 'calc-mvt',
    title: '微分中值定理与不等式证明',
    subject: 'calculus',
    tier: 2,
    prerequisites: ['calc-deriv'],
    chapterKeywords: ['微分中值定理', '中值定理', '罗尔', '拉格朗日', '柯西', '泰勒中值'],
    weightNote: '压轴证明题高频阵地，拉分关键（约 10 分）',
  },
  {
    id: 'calc-int',
    title: '一元函数积分学与反常积分',
    subject: 'calculus',
    tier: 1,
    prerequisites: ['calc-deriv'],
    chapterKeywords: ['一元函数积分学', '不定积分', '定积分', '反常积分', '变限积分'],
    weightNote: '计算基本功试金石，直接及间接影响 25+ 分',
  },
  {
    id: 'calc-ode',
    title: '常微分方程',
    subject: 'calculus',
    tier: 2,
    prerequisites: ['calc-int'],
    chapterKeywords: ['常微分方程', '微分方程', '欧拉方程', '伯努利'],
    weightNote: '几乎年年必考 1 道选填或大题（10–12 分）',
  },
  {
    id: 'calc-space-geo',
    title: '空间解析几何与向量代数',
    subject: 'calculus',
    math1Exclusive: true,
    tier: 2,
    prerequisites: ['calc-limit'],
    chapterKeywords: ['空间解析几何', '向量代数', '平面', '直线', '旋转曲面'],
    weightNote: '数一专属基础模块，常与多元微分/三重积分联考',
  },
  {
    id: 'calc-multi-diff',
    title: '多元函数微分学与条件极值',
    subject: 'calculus',
    tier: 2,
    prerequisites: ['calc-deriv', 'calc-space-geo'],
    chapterKeywords: ['多元函数微分学', '偏导', '全微分', '方向导数', '梯度', '隐函数'],
    weightNote: '高频选填与综合大题核心（约 10–14 分）',
  },
  {
    id: 'calc-double-int',
    title: '二重积分与极坐标换元',
    subject: 'calculus',
    tier: 2,
    prerequisites: ['calc-int', 'calc-multi-diff'],
    chapterKeywords: ['重积分', '二重积分'],
    weightNote: '高数计算保底大题常客，拿满分必守阵地',
  },
  {
    id: 'calc-triple-int',
    title: '三重积分（柱面/球面坐标）',
    subject: 'calculus',
    math1Exclusive: true,
    tier: 3,
    prerequisites: ['calc-double-int', 'calc-space-geo'],
    chapterKeywords: ['三重积分', '柱面', '球面坐标', '先一后二', '先二后一'],
    weightNote: '数一独有核心计算，也是高斯公式直接后置计算',
  },
  {
    id: 'calc-line-surf',
    title: '曲线曲面积分与格林/高斯/斯托克斯',
    subject: 'calculus',
    math1Exclusive: true,
    tier: 3,
    prerequisites: ['calc-triple-int', 'calc-multi-diff'],
    chapterKeywords: ['曲线曲面积分', '曲线积分', '曲面积分', '格林', '高斯', '斯托克斯', '旋度', '散度'],
    weightNote: '数一标志性压轴大题（12 分），三大公式必拿！',
  },
  {
    id: 'calc-series',
    title: '常数项级数与幂级数展开求和',
    subject: 'calculus',
    tier: 2,
    prerequisites: ['calc-limit', 'calc-int'],
    chapterKeywords: ['无穷级数', '幂级数', '常数项级数', '收敛半径', '阿贝尔'],
    weightNote: '数一超高频大题（10–12 分），套路性强易提分',
  },
  {
    id: 'calc-fourier',
    title: '傅里叶级数与狄利克雷收敛',
    subject: 'calculus',
    math1Exclusive: true,
    tier: 3,
    prerequisites: ['calc-series'],
    chapterKeywords: ['傅里叶', '狄利克雷', '周期延拓'],
    weightNote: '数一独有考点，隔年以选填形式考察收敛值或系数',
  },

  // ======================== 线性代数 (6 Nodes) ========================
  {
    id: 'lin-det',
    title: '行列式性质与展开计算',
    subject: 'linear',
    tier: 1,
    prerequisites: [],
    chapterKeywords: ['行列式', '范德蒙', '克拉默', '余子式'],
    weightNote: '线代一切判别条件与矩阵求逆的入口',
  },
  {
    id: 'lin-matrix',
    title: '矩阵运算、伴随与初等变换',
    subject: 'linear',
    tier: 1,
    prerequisites: ['lin-det'],
    chapterKeywords: ['矩阵', '伴随', '逆矩阵', '分块矩阵', '初等矩阵'],
    weightNote: '选填超高频，直接支撑秩与线性方程组变形',
  },
  {
    id: 'lin-vector',
    title: '向量组线性相关性、秩与向量空间',
    subject: 'linear',
    math1Exclusive: true,
    tier: 2,
    prerequisites: ['lin-matrix'],
    chapterKeywords: ['向量空间', '向量', '线性相关', '线性无关', '过渡矩阵', '基变换'],
    weightNote: '线代概念题重灾区；向量空间基变换为数一专属',
  },
  {
    id: 'lin-system',
    title: '线性方程组解的结构与同解',
    subject: 'linear',
    tier: 2,
    prerequisites: ['lin-vector'],
    chapterKeywords: ['线性方程组', '基础解系', '通解', '公共解', '同解'],
    weightNote: '线代综合大题高频母题（与矩阵秩深度联动）',
  },
  {
    id: 'lin-eigen',
    title: '特征值、特征向量与相似对角化',
    subject: 'linear',
    tier: 3,
    prerequisites: ['lin-matrix', 'lin-system'],
    chapterKeywords: ['特征值', '特征向量', '相似', '对角化', '实对称'],
    weightNote: '线代核心压轴（占 12–17 分），必须零失误',
  },
  {
    id: 'lin-quad',
    title: '二次型、惯性指数与正定矩阵',
    subject: 'linear',
    tier: 3,
    prerequisites: ['lin-eigen'],
    chapterKeywords: ['二次型', '正定', '合同', '配方法', '惯性指数'],
    weightNote: '与特征值正交对角化绑定出大题，深大高分必拿',
  },

  // ======================== 概率统计 (6 Nodes) ========================
  {
    id: 'prob-event',
    title: '随机事件、全概率与贝叶斯公式',
    subject: 'probability',
    tier: 1,
    prerequisites: [],
    chapterKeywords: ['随机事件', '概率', '条件概率', '贝叶斯', '全概率', '独立性'],
    weightNote: '概率论选填首题常客，重在样本空间建模',
  },
  {
    id: 'prob-1d',
    title: '一维随机变量与常见分布',
    subject: 'probability',
    tier: 1,
    prerequisites: ['prob-event', 'calc-int'],
    chapterKeywords: ['一维随机变量', '分布函数', '密度函数', '正态分布', '指数分布', '泊松'],
    weightNote: '概率统计基础工具箱，需熟练八大分布特征',
  },
  {
    id: 'prob-2d',
    title: '二维随机变量、边缘与卷积分布',
    subject: 'probability',
    tier: 2,
    prerequisites: ['prob-1d', 'calc-double-int'],
    chapterKeywords: ['二维随机变量', '联合分布', '边缘分布', '条件分布', '卷积'],
    weightNote: '概率大题第一高频出题点（联合密度 + 函数分布）',
  },
  {
    id: 'prob-moments',
    title: '数字特征（期望、方差、协方差）',
    subject: 'probability',
    tier: 2,
    prerequisites: ['prob-2d'],
    chapterKeywords: ['数字特征', '期望', '方差', '协方差', '相关系数'],
    weightNote: '贯穿选择/填空/大题的全场高频考点',
  },
  {
    id: 'prob-clt',
    title: '大数定律与中心极限定理',
    subject: 'probability',
    tier: 2,
    prerequisites: ['prob-moments'],
    chapterKeywords: ['大数定律', '中心极限定理', '切比雪夫', '依概率收敛'],
    weightNote: '选择题与概率近似计算的高频得分点',
  },
  {
    id: 'prob-stat-est',
    title: '抽样分布、点估计、区间估计与假设检验',
    subject: 'probability',
    math1Exclusive: true,
    tier: 3,
    prerequisites: ['prob-clt'],
    chapterKeywords: ['数理统计', '参数估计', '区间估计', '假设检验', '抽样分布', '极大似然', '矩估计'],
    weightNote: '数理统计大题必考（矩估计/MLE）；区间估计与假设检验为数一专属',
  },
] as const;

const NODE_BY_ID: Record<string, KnowledgeNode> = Object.fromEntries(
  KNOWLEDGE_NODES.map((n) => [n.id, n]),
);

const DEFAULT_NODE_BY_SUBJECT: Record<MathSubject, KnowledgeNode> = {
  calculus: NODE_BY_ID['calc-limit'],
  linear: NODE_BY_ID['lin-matrix'],
  probability: NODE_BY_ID['prob-event'],
};

/**
 * Maps a `(subject, chapter)` pair cleanly to its canonical `KnowledgeNode`.
 */
export function getKnowledgeNodeForChapter(
  subject: MathSubject,
  chapter: string,
  extraHint?: { title?: string; tags?: string[]; math1Exclusive?: boolean },
): KnowledgeNode {
  const ch = (chapter || '').trim();
  const extraText = [extraHint?.title ?? '', ...(extraHint?.tags ?? [])].join(' ');

  // Fine-grained Math I exclusive splits within shared chapter names
  if (subject === 'calculus') {
    if (
      ch.includes('重积分') &&
      (extraHint?.math1Exclusive || /三重|柱面|球面|先一后二|先二后一/.test(extraText))
    ) {
      return NODE_BY_ID['calc-triple-int'];
    }
    if (
      ch.includes('无穷级数') &&
      (extraHint?.math1Exclusive || /傅里叶|狄利克雷|fourier/i.test(extraText))
    ) {
      return NODE_BY_ID['calc-fourier'];
    }
  }

  const subjectNodes = KNOWLEDGE_NODES.filter((n) => n.subject === subject);

  // 1. Exact keyword inclusion check on chapter name (longest match wins for specificity)
  let bestNode: KnowledgeNode | null = null;
  let bestScore = 0;

  for (const node of subjectNodes) {
    for (const kw of node.chapterKeywords) {
      if (ch.includes(kw)) {
        const score = kw.length * 10 + (ch === kw ? 50 : 0);
        if (score > bestScore) {
          bestScore = score;
          bestNode = node;
        }
      }
    }
  }
  if (bestNode) return bestNode;

  // 2. Fallback check against extraHint text (title / tags)
  if (extraText) {
    for (const node of subjectNodes) {
      for (const kw of node.chapterKeywords) {
        if (extraText.includes(kw) && kw.length > bestScore) {
          bestScore = kw.length;
          bestNode = node;
        }
      }
    }
    if (bestNode) return bestNode;
  }

  return DEFAULT_NODE_BY_SUBJECT[subject];
}

function scoreFormulaProgress(progress?: FormulaProgress): number {
  if (!progress) return 0;
  if (progress.mastered || progress.status === 'mastered') return 1;
  if (progress.state === 0 && progress.reps === 0 && progress.status === 'new') return 0;

  let base: number;
  if (progress.state === 2) {
    // Review state: stability-based mastery from 58% up to 98%
    base = 0.58 + 0.4 * Math.min(1, progress.stability / 21);
  } else if (progress.state === 1) {
    base = 0.36;
  } else {
    // Relearning
    base = 0.22;
  }

  if (progress.leech) {
    base = Math.max(0.12, base - 0.2);
  }
  return Math.min(1, Math.max(0, base));
}

function getTopologicalOrderBottomUp(): KnowledgeNode[] {
  // Kahn-like DFS post-order gives prerequisites first; reversing puts leaf/children first
  const visited = new Set<string>();
  const postOrder: KnowledgeNode[] = [];

  const dfs = (id: string): void => {
    if (visited.has(id)) return;
    visited.add(id);
    const node = NODE_BY_ID[id];
    if (!node) return;
    for (const prereq of node.prerequisites) {
      dfs(prereq);
    }
    postOrder.push(node);
  };

  for (const node of KNOWLEDGE_NODES) {
    dfs(node.id);
  }
  // Reverse so advanced children are processed BEFORE their prerequisites when propagating FIRe credit
  return postOrder.reverse();
}

function collectAllPrerequisites(nodeId: string): string[] {
  const seen = new Set<string>();
  const stack = [...(NODE_BY_ID[nodeId]?.prerequisites ?? [])];
  while (stack.length > 0) {
    const cur = stack.pop()!;
    if (seen.has(cur)) continue;
    seen.add(cur);
    const parent = NODE_BY_ID[cur];
    if (parent) {
      for (const p of parent.prerequisites) stack.push(p);
    }
  }
  return Array.from(seen);
}

/**
 * Computes mastery, FIRe (Fractional Implicit Repetition) credit from mastered downstream topics,
 * and prerequisite root-cause weaknesses across all 24 Math I KnowledgeNodes.
 */
export function computeKnowledgeGraphStatus(
  formulas: FormulaCard[],
  drills: DrillQuestion[],
  progressMap: Record<string, FormulaProgress>,
  mistakeMap: Record<string, MistakeRecord>,
): KnowledgeNodeStatus[] {
  const formulasByNode = new Map<string, FormulaCard[]>();
  const drillsByNode = new Map<string, DrillQuestion[]>();
  const unresolvedMistakesByNode = new Map<string, number>();

  for (const node of KNOWLEDGE_NODES) {
    formulasByNode.set(node.id, []);
    drillsByNode.set(node.id, []);
    unresolvedMistakesByNode.set(node.id, 0);
  }

  for (const card of formulas) {
    const node = getKnowledgeNodeForChapter(card.subject, card.chapter, {
      title: card.title,
      tags: card.tags,
      math1Exclusive: card.math1Exclusive,
    });
    formulasByNode.get(node.id)!.push(card);
  }

  for (const drill of drills) {
    const node = getKnowledgeNodeForChapter(drill.subject, drill.chapter, {
      tags: drill.mistakeTags,
      math1Exclusive: drill.math1Exclusive,
    });
    drillsByNode.get(node.id)!.push(drill);
  }

  for (const mistake of Object.values(mistakeMap)) {
    if (mistake.resolved) continue;
    const node = getKnowledgeNodeForChapter(mistake.subject, mistake.chapter);
    unresolvedMistakesByNode.set(
      node.id,
      (unresolvedMistakesByNode.get(node.id) ?? 0) + (mistake.illusionFlag ? 2 : 1),
    );
  }

  // Step 1: Direct mastery per node
  const directMasteryMap = new Map<string, number>();
  const attemptedMap = new Map<string, boolean>();

  for (const node of KNOWLEDGE_NODES) {
    const nodeFormulas = formulasByNode.get(node.id) ?? [];
    const penaltyCount = unresolvedMistakesByNode.get(node.id) ?? 0;

    let rawDirect = 0;
    let hasAttempt = penaltyCount > 0;

    if (nodeFormulas.length > 0) {
      let scoreSum = 0;
      for (const f of nodeFormulas) {
        const prog = progressMap[f.id];
        if (prog && (prog.reps > 0 || prog.mastered || prog.state !== 0)) {
          hasAttempt = true;
        }
        scoreSum += scoreFormulaProgress(prog);
      }
      rawDirect = (scoreSum / nodeFormulas.length) * 100;
    }

    const mistakePenalty = Math.min(35, penaltyCount * 9);
    const directMastery = Math.round(Math.max(0, Math.min(100, rawDirect - mistakePenalty)));
    directMasteryMap.set(node.id, directMastery);
    attemptedMap.set(node.id, hasAttempt);
  }

  // Step 2: Bottom-up FIRe implicit repetition credit propagation (children -> prerequisites)
  const fireCreditRaw = new Map<string, number>();
  const effectiveMasteryMap = new Map<string, number>();

  for (const node of KNOWLEDGE_NODES) {
    fireCreditRaw.set(node.id, 0);
  }

  const bottomUpOrder = getTopologicalOrderBottomUp();
  for (const node of bottomUpOrder) {
    const direct = directMasteryMap.get(node.id) ?? 0;
    const incomingFire = Math.min(35, Math.round(fireCreditRaw.get(node.id) ?? 0));
    const effective = Math.min(100, Math.round(direct + incomingFire));
    effectiveMasteryMap.set(node.id, effective);

    // Propagate 25% of this node's mastery upward to each direct prerequisite
    if (effective > 0 && node.prerequisites.length > 0) {
      const creditToParent = effective * 0.25;
      for (const prereqId of node.prerequisites) {
        fireCreditRaw.set(prereqId, (fireCreditRaw.get(prereqId) ?? 0) + creditToParent);
      }
    }
  }

  // Step 3: Build final status array in canonical KNOWLEDGE_NODES order with root-cause weakPrereqs
  return KNOWLEDGE_NODES.map((node) => {
    const directMastery = directMasteryMap.get(node.id) ?? 0;
    const fireCredit = Math.min(35, Math.round(fireCreditRaw.get(node.id) ?? 0));
    const mastery = effectiveMasteryMap.get(node.id) ?? directMastery;
    const formulaCount = (formulasByNode.get(node.id) ?? []).length;
    const penaltyCount = unresolvedMistakesByNode.get(node.id) ?? 0;
    const attempted = Boolean(attemptedMap.get(node.id)) || fireCredit > 0;

    const allPrereqs = collectAllPrerequisites(node.id);
    const weakPrereqs = allPrereqs
      .filter((pid) => (effectiveMasteryMap.get(pid) ?? 0) < 60)
      .sort((a, b) => (effectiveMasteryMap.get(a) ?? 0) - (effectiveMasteryMap.get(b) ?? 0));

    let state: KnowledgeNodeStatus['state'];
    if (!attempted && mastery === 0) {
      state = 'unstarted';
    } else if (mastery < 45 || (penaltyCount >= 2 && mastery < 60)) {
      state = 'fragile';
    } else if (mastery < 80) {
      state = 'developing';
    } else {
      state = 'mastered';
    }

    return {
      node,
      mastery,
      directMastery,
      fireCredit,
      formulaCount,
      weakPrereqs,
      state,
    };
  });
}

const FREQ_BONUS: Record<ExamFreqTier, number> = {
  S: 14,
  A: 8,
  B: 3,
  C: 0,
};

/**
 * Builds a Rohrer-interleaved Blind 综测 (mixed-subject comprehensive drill) queue:
 * - Mixes 高数 + 线代 + 概率 proportionally to Math I weights
 * - Prioritizes unresolved mistakes (especially illusionFlag high-confidence misses) & fragile chapters
 * - Strictly avoids consecutive questions from the same chapter whenever the candidate pool permits
 */
export function buildBlindZongceQueue(
  drills: DrillQuestion[],
  mistakeMap: Record<string, MistakeRecord>,
  progressMap: Record<string, FormulaProgress>,
  count: number = 8,
): DrillQuestion[] {
  if (drills.length === 0 || count <= 0) return [];
  const targetCount = Math.min(count, drills.length);

  // Estimate per-chapter weakness from formula progress & mistakes
  const chapterMistakes = new Map<string, number>();
  for (const m of Object.values(mistakeMap)) {
    if (!m.resolved) {
      const key = `${m.subject}:${m.chapter}`;
      chapterMistakes.set(key, (chapterMistakes.get(key) ?? 0) + 1 + (m.illusionFlag ? 1 : 0));
    }
  }

  // Average stability/mastery across related formulas
  const scoreDrill = (drill: DrillQuestion, index: number): number => {
    let score = FREQ_BONUS[drill.examFreq];
    const mistake = mistakeMap[drill.id];
    if (mistake && !mistake.resolved) {
      score += 120 + mistake.wrongCount * 15 + (mistake.illusionFlag ? 45 : 0);
    }

    const chKey = `${drill.subject}:${drill.chapter}`;
    score += Math.min(36, (chapterMistakes.get(chKey) ?? 0) * 12);

    // Check linked formulas: weaker mastery -> higher priority to test
    const relIds = drill.relatedFormulaIds ?? [];
    if (relIds.length > 0) {
      let avgMastery = 0;
      for (const fid of relIds) {
        avgMastery += scoreFormulaProgress(progressMap[fid]);
      }
      avgMastery /= relIds.length;
      score += (1 - avgMastery) * 28;
    }

    // Small deterministic tie-breaker based on index so ranking is stable
    score += ((index * 17) % 11) * 0.1;
    return score;
  };

  interface ScoredDrill {
    drill: DrillQuestion;
    score: number;
  }

  const bySubject: Record<MathSubject, ScoredDrill[]> = {
    calculus: [],
    linear: [],
    probability: [],
  };

  drills.forEach((drill, idx) => {
    bySubject[drill.subject].push({ drill, score: scoreDrill(drill, idx) });
  });

  for (const subj of ['calculus', 'linear', 'probability'] as const) {
    bySubject[subj].sort((a, b) => b.score - a.score);
  }

  // Allocate target quotas across subjects (approx 50% calc, 25% linear, 25% prob when >= 3 items)
  const calcQuota = targetCount >= 3 ? Math.max(1, Math.round(targetCount * 0.5)) : targetCount;
  const linQuota = targetCount >= 3 ? Math.max(1, Math.round(targetCount * 0.25)) : 0;
  const probQuota = Math.max(0, targetCount - calcQuota - linQuota);

  const selectedPool: ScoredDrill[] = [];
  const takenIds = new Set<string>();

  const takeFrom = (subj: MathSubject, n: number): void => {
    let taken = 0;
    for (const item of bySubject[subj]) {
      if (taken >= n) break;
      if (!takenIds.has(item.drill.id)) {
        takenIds.add(item.drill.id);
        selectedPool.push(item);
        taken += 1;
      }
    }
  };

  takeFrom('calculus', calcQuota);
  takeFrom('linear', linQuota);
  takeFrom('probability', probQuota);

  // Top up from highest-scoring remaining drills across all subjects if any bucket ran short
  if (selectedPool.length < targetCount) {
    const leftovers = [...bySubject.calculus, ...bySubject.linear, ...bySubject.probability]
      .filter((item) => !takenIds.has(item.drill.id))
      .sort((a, b) => b.score - a.score);

    for (const item of leftovers) {
      if (selectedPool.length >= targetCount) break;
      takenIds.add(item.drill.id);
      selectedPool.push(item);
    }
  }

  // Rohrer interleaving greedy order: avoid consecutive same chapter (and prefer switching subject)
  const remaining = [...selectedPool].sort((a, b) => b.score - a.score);
  const queue: DrillQuestion[] = [];

  while (remaining.length > 0) {
    const prev = queue[queue.length - 1];
    let pickIdx = 0;

    if (prev) {
      // Tier 1: different subject AND different chapter
      const diffSubjAndChap = remaining.findIndex(
        (c) => c.drill.subject !== prev.subject && c.drill.chapter !== prev.chapter,
      );
      if (diffSubjAndChap !== -1) {
        pickIdx = diffSubjAndChap;
      } else {
        // Tier 2: at least different chapter
        const diffChap = remaining.findIndex((c) => c.drill.chapter !== prev.chapter);
        if (diffChap !== -1) {
          pickIdx = diffChap;
        }
      }
    }

    const [chosen] = remaining.splice(pickIdx, 1);
    queue.push(chosen.drill);
  }

  return queue;
}
