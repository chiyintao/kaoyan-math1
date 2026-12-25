/**
 * v3.0 24-Node Prerequisite Knowledge Graph aligned with `curriculum_manifest.json` (70 lessons):
 * - Math Academy FIRe (Fractional Implicit Repetition) credit propagation down `lesson.prerequisites`
 * - Root-cause prerequisite diagnosis for `concept`-tagged mistakes
 * - Rohrer Interleaving Blind Quiz builder across loaded/studied lessons
 */

import { createEmptyLessonProgress } from '@/db/database';
import type {
  CourseSubject,
  CurriculumManifest,
  ExerciseTier,
  KnowledgeNode,
  KnowledgeNodeStatus,
  LessonExercise,
  LessonMasteryStatus,
  LessonProgress,
  LessonSpec,
  MathSubject,
  MistakeRecord,
  WeakTheoremRecord,
} from '@/types';

export const KNOWLEDGE_NODES: readonly KnowledgeNode[] = [
  // ======================== 高等数学 (12 Nodes · 39 Lessons) ========================
  {
    id: 'calc-limit',
    title: '函数极限与连续',
    subject: 'calculus',
    tier: 1,
    prerequisites: [],
    chapterKeywords: ['极限', '连续', '无穷小', '泰勒'],
    lessonIds: ['les-01-01', 'les-01-02', 'les-01-03', 'les-01-04'],
    weightNote: '高数总地基，每年选填+大题占 10–15 分',
  },
  {
    id: 'calc-deriv',
    title: '导数、微分与单调极值',
    subject: 'calculus',
    tier: 1,
    prerequisites: ['calc-limit'],
    chapterKeywords: ['一元函数微分学', '导数', '微分', '极值', '拐点', '渐近线'],
    lessonIds: ['les-02-01', 'les-02-02', 'les-02-03', 'les-03-03'],
    weightNote: '一切微积分变形的核心工具，占 10–14 分',
  },
  {
    id: 'calc-mvt',
    title: '微分中值定理与不等式证明',
    subject: 'calculus',
    tier: 2,
    prerequisites: ['calc-deriv'],
    chapterKeywords: ['微分中值定理', '中值定理', '罗尔', '拉格朗日', '柯西', '泰勒中值'],
    lessonIds: ['les-03-01', 'les-03-02'],
    weightNote: '压轴证明题高频阵地，拉分关键（约 10 分）',
  },
  {
    id: 'calc-int',
    title: '一元函数积分学与反常积分',
    subject: 'calculus',
    tier: 1,
    prerequisites: ['calc-deriv'],
    chapterKeywords: ['一元函数积分学', '不定积分', '定积分', '反常积分', '变限积分'],
    lessonIds: [
      'les-04-01',
      'les-04-02',
      'les-04-03',
      'les-05-01',
      'les-05-02',
      'les-05-03',
      'les-05-04',
    ],
    weightNote: '计算基本功试金石，直接及间接影响 25+ 分',
  },
  {
    id: 'calc-ode',
    title: '常微分方程',
    subject: 'calculus',
    tier: 2,
    prerequisites: ['calc-int'],
    chapterKeywords: ['常微分方程', '微分方程', '欧拉方程', '伯努利'],
    lessonIds: ['les-06-01', 'les-06-02', 'les-06-03'],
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
    lessonIds: ['les-07-01', 'les-07-02'],
    weightNote: '数一专属基础模块，常与多元微分/三重积分联考',
  },
  {
    id: 'calc-multi-diff',
    title: '多元函数微分学与条件极值',
    subject: 'calculus',
    tier: 2,
    prerequisites: ['calc-deriv', 'calc-space-geo'],
    chapterKeywords: ['多元函数微分学', '偏导', '全微分', '方向导数', '梯度', '隐函数'],
    lessonIds: ['les-08-01', 'les-08-02', 'les-08-03', 'les-08-04'],
    weightNote: '高频选填与综合大题核心（约 10–14 分）',
  },
  {
    id: 'calc-double-int',
    title: '二重积分与极坐标换元',
    subject: 'calculus',
    tier: 2,
    prerequisites: ['calc-int', 'calc-multi-diff'],
    chapterKeywords: ['重积分', '二重积分'],
    lessonIds: ['les-09-01', 'les-09-02', 'les-09-03'],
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
    lessonIds: ['les-10-01', 'les-10-02'],
    weightNote: '数一独有核心计算，也是高斯公式直接后置计算',
  },
  {
    id: 'calc-line-surf',
    title: '曲线曲面积分与格林/高斯/斯托克斯',
    subject: 'calculus',
    math1Exclusive: true,
    tier: 3,
    prerequisites: ['calc-triple-int', 'calc-multi-diff'],
    chapterKeywords: [
      '曲线曲面积分',
      '曲线积分',
      '曲面积分',
      '格林',
      '高斯',
      '斯托克斯',
      '旋度',
      '散度',
    ],
    lessonIds: ['les-11-01', 'les-11-02', 'les-11-03', 'les-11-04'],
    weightNote: '数一标志性压轴大题（12 分），三大公式必拿！',
  },
  {
    id: 'calc-series',
    title: '常数项级数与幂级数展开求和',
    subject: 'calculus',
    tier: 2,
    prerequisites: ['calc-limit', 'calc-int'],
    chapterKeywords: ['无穷级数', '幂级数', '常数项级数', '收敛半径', '阿贝尔'],
    lessonIds: ['les-12-01', 'les-12-02', 'les-12-03'],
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
    lessonIds: ['les-12-04'],
    weightNote: '数一独有考点，隔年以选填形式考察收敛值或系数',
  },

  // ======================== 线性代数 (6 Nodes · 15 Lessons) ========================
  {
    id: 'lin-det',
    title: '行列式性质与展开计算',
    subject: 'linear',
    tier: 1,
    prerequisites: [],
    chapterKeywords: ['行列式', '范德蒙', '克拉默', '余子式'],
    lessonIds: ['les-13-01', 'les-13-02'],
    weightNote: '线代一切判别条件与矩阵求逆的入口',
  },
  {
    id: 'lin-matrix',
    title: '矩阵运算、伴随与初等变换',
    subject: 'linear',
    tier: 1,
    prerequisites: ['lin-det'],
    chapterKeywords: ['矩阵', '伴随', '逆矩阵', '分块矩阵', '初等矩阵'],
    lessonIds: ['les-14-01', 'les-14-02', 'les-14-03'],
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
    lessonIds: ['les-15-01', 'les-15-02', 'les-15-03'],
    weightNote: '线代概念题重灾区；向量空间基变换为数一专属',
  },
  {
    id: 'lin-system',
    title: '线性方程组解的结构与同解',
    subject: 'linear',
    tier: 2,
    prerequisites: ['lin-vector'],
    chapterKeywords: ['线性方程组', '基础解系', '通解', '公共解', '同解'],
    lessonIds: ['les-16-01', 'les-16-02'],
    weightNote: '线代综合大题高频母题（与矩阵秩深度联动）',
  },
  {
    id: 'lin-eigen',
    title: '特征值、特征向量与相似对角化',
    subject: 'linear',
    tier: 3,
    prerequisites: ['lin-matrix', 'lin-system'],
    chapterKeywords: ['特征值', '特征向量', '相似', '对角化', '实对称'],
    lessonIds: ['les-17-01', 'les-17-02', 'les-17-03'],
    weightNote: '线代核心压轴（占 12–17 分），必须零失误',
  },
  {
    id: 'lin-quad',
    title: '二次型、惯性指数与正定矩阵',
    subject: 'linear',
    tier: 3,
    prerequisites: ['lin-eigen'],
    chapterKeywords: ['二次型', '正定', '合同', '配方法', '惯性指数'],
    lessonIds: ['les-18-01', 'les-18-02'],
    weightNote: '与特征值正交对角化绑定出大题，线代高分必拿',
  },

  // ======================== 概率统计 (6 Nodes · 16 Lessons) ========================
  {
    id: 'prob-event',
    title: '随机事件、全概率与贝叶斯公式',
    subject: 'probability',
    tier: 1,
    prerequisites: [],
    chapterKeywords: ['随机事件', '概率', '条件概率', '贝叶斯', '全概率', '独立性'],
    lessonIds: ['les-19-01', 'les-19-02'],
    weightNote: '概率论选填首题常客，重在样本空间建模',
  },
  {
    id: 'prob-1d',
    title: '一维随机变量与常见分布',
    subject: 'probability',
    tier: 1,
    prerequisites: ['prob-event', 'calc-int'],
    chapterKeywords: ['一维随机变量', '分布函数', '密度函数', '正态分布', '指数分布', '泊松'],
    lessonIds: ['les-20-01', 'les-20-02', 'les-20-03'],
    weightNote: '概率统计基础工具箱，需熟练八大分布特征',
  },
  {
    id: 'prob-2d',
    title: '二维随机变量、边缘与卷积分布',
    subject: 'probability',
    tier: 2,
    prerequisites: ['prob-1d', 'calc-double-int'],
    chapterKeywords: ['二维随机变量', '联合分布', '边缘分布', '条件分布', '卷积'],
    lessonIds: ['les-21-01', 'les-21-02', 'les-21-03'],
    weightNote: '概率大题第一高频出题点（联合密度 + 函数分布）',
  },
  {
    id: 'prob-moments',
    title: '数字特征（期望、方差、协方差）',
    subject: 'probability',
    tier: 2,
    prerequisites: ['prob-2d'],
    chapterKeywords: ['数字特征', '期望', '方差', '协方差', '相关系数'],
    lessonIds: ['les-22-01', 'les-22-02'],
    weightNote: '贯穿选择/填空/大题的全场高频考点',
  },
  {
    id: 'prob-clt',
    title: '大数定律与中心极限定理',
    subject: 'probability',
    tier: 2,
    prerequisites: ['prob-moments'],
    chapterKeywords: ['大数定律', '中心极限定理', '切比雪夫', '依概率收敛'],
    lessonIds: ['les-23-01', 'les-23-02'],
    weightNote: '选择题与概率近似计算的高频得分点',
  },
  {
    id: 'prob-stat-est',
    title: '抽样分布、点估计、区间估计与假设检验',
    subject: 'probability',
    math1Exclusive: true,
    tier: 3,
    prerequisites: ['prob-clt'],
    chapterKeywords: [
      '数理统计',
      '参数估计',
      '区间估计',
      '假设检验',
      '抽样分布',
      '极大似然',
      '矩估计',
    ],
    lessonIds: ['les-24-01', 'les-24-02', 'les-25-01', 'les-25-02'],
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

const NODE_BY_LESSON_ID: Record<string, KnowledgeNode> = {};
for (const node of KNOWLEDGE_NODES) {
  for (const lid of node.lessonIds ?? []) {
    NODE_BY_LESSON_ID[lid] = node;
  }
}

export function getKnowledgeNodeForLesson(lessonId: string): KnowledgeNode | null {
  return NODE_BY_LESSON_ID[lessonId] ?? null;
}

export function getKnowledgeNodeForChapter(
  subject: MathSubject,
  chapter: string,
  extraHint?: { title?: string; math1Exclusive?: boolean },
): KnowledgeNode {
  const ch = (chapter || '').trim();
  const extraText = extraHint?.title ?? '';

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

/* ============================================================================
 * Lesson Mastery Computation & Math Academy FIRe Implicit Credit Propagation
 * ========================================================================== */

/**
 * Derives the 4-stage lesson mastery pill (`not_started` -> `learning` -> `practiced` -> `mastered`).
 */
export function computeLessonMasteryStatus(
  progress: LessonProgress,
  lessonSpec?: LessonSpec | null,
): LessonMasteryStatus {
  const hasAnyActivity =
    progress.videoWatched ||
    progress.readingDone ||
    progress.examplesCompleted.length > 0 ||
    progress.exercisesAttempted.length > 0 ||
    progress.exercisesSolved.length > 0 ||
    progress.pitfallsCleared.length > 0;

  if (!hasAnyActivity) return 'not_started';

  const hasTheoryEngagement =
    progress.readingDone || progress.examplesCompleted.length >= 1 || progress.videoWatched;

  if (lessonSpec) {
    const totalExercises = lessonSpec.exercises.length;
    if (totalExercises === 0) {
      if (progress.readingDone && progress.examplesCompleted.length >= lessonSpec.workedExamples.length) {
        return 'mastered';
      }
    } else {
      const requiredSolved = Math.max(1, Math.ceil(totalExercises * 0.75));
      if (progress.exercisesSolved.length >= requiredSolved && hasTheoryEngagement) {
        return 'mastered';
      }
    }
  } else if (progress.exercisesSolved.length >= 3 && hasTheoryEngagement) {
    return 'mastered';
  }

  if (progress.exercisesSolved.length >= 1 || progress.exercisesAttempted.length >= 1) {
    return 'practiced';
  }

  return 'learning';
}

/**
 * Math Academy FIRe (Fractional Implicit Repetition):
 * When a student masters a lesson or solves an `exam`-tier exercise, propagate fractional
 * `implicitCredit` downward along `lesson.prerequisites` (decaying 0.5^depth up to depth 3)
 * so earlier chapters stay warm without vocab-flashcard spam.
 */
export function propagateLessonFireCredit(
  sourceLessonId: string,
  creditDelta: number,
  manifest: CurriculumManifest | null,
  lessonProgressMap: Record<string, LessonProgress>,
  now: number = Date.now(),
): LessonProgress[] {
  if (!manifest || creditDelta <= 0) return [];

  const prereqsByLesson = new Map<string, string[]>();
  for (const ch of manifest.chapters) {
    for (const l of ch.lessons) {
      prereqsByLesson.set(l.id, l.prerequisites);
    }
  }

  const rootPrereqs = prereqsByLesson.get(sourceLessonId);
  if (!rootPrereqs || rootPrereqs.length === 0) return [];

  const visited = new Set<string>([sourceLessonId]);
  const queue: { lessonId: string; depth: number }[] = rootPrereqs.map((id) => ({
    lessonId: id,
    depth: 1,
  }));
  const creditByLesson = new Map<string, number>();

  while (queue.length > 0) {
    const { lessonId, depth } = queue.shift()!;
    if (depth > 3 || visited.has(lessonId)) continue;
    visited.add(lessonId);

    const fractionalDelta = Math.round(creditDelta * Math.pow(0.5, depth));
    if (fractionalDelta > 0) {
      creditByLesson.set(lessonId, (creditByLesson.get(lessonId) ?? 0) + fractionalDelta);
    }

    const parents = prereqsByLesson.get(lessonId) ?? [];
    for (const parentId of parents) {
      if (!visited.has(parentId)) {
        queue.push({ lessonId: parentId, depth: depth + 1 });
      }
    }
  }

  const updated: LessonProgress[] = [];
  for (const [lessonId, delta] of creditByLesson.entries()) {
    const existing = lessonProgressMap[lessonId] ?? createEmptyLessonProgress(lessonId, now);
    const nextCredit = Math.min(100, Math.max(0, existing.implicitCredit + delta));
    if (nextCredit !== existing.implicitCredit) {
      updated.push({
        ...existing,
        implicitCredit: nextCredit,
        updatedAt: now,
      });
    }
  }

  return updated;
}

/* ============================================================================
 * 24-Node Knowledge Graph Status with Lesson + DAG FIRe Credit
 * ========================================================================== */

function scoreLessonProgressDirect(progress?: LessonProgress): number {
  if (!progress) return 0;
  if (progress.masteryStatus === 'mastered') return 100;
  if (progress.masteryStatus === 'practiced') {
    return Math.min(
      85,
      55 +
        progress.exercisesSolved.length * 10 +
        (progress.readingDone ? 8 : 0) +
        (progress.videoWatched ? 5 : 0),
    );
  }
  if (progress.masteryStatus === 'learning') {
    return Math.min(
      52,
      18 +
        (progress.videoWatched ? 10 : 0) +
        (progress.readingDone ? 12 : 0) +
        Math.min(14, progress.examplesCompleted.length * 7 + progress.pitfallsCleared.length * 5),
    );
  }
  return 0;
}

function getTopologicalOrderBottomUp(): KnowledgeNode[] {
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
  return postOrder.reverse();
}

function collectAllNodePrerequisites(nodeId: string): string[] {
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
 * Computes mastery, FIRe implicit credit, and prerequisite weaknesses across all 24 Math I nodes.
 */
export function computeKnowledgeGraphStatus(
  manifest: CurriculumManifest | null,
  lessonProgressMap: Record<string, LessonProgress>,
  mistakesMap: Record<string, MistakeRecord>,
  weakTheoremsMap: Record<string, WeakTheoremRecord> = {},
): KnowledgeNodeStatus[] {
  const lessonsByNode = new Map<string, string[]>();
  const lessonToNodeId = new Map<string, string>();

  for (const node of KNOWLEDGE_NODES) {
    lessonsByNode.set(node.id, []);
  }

  if (manifest) {
    for (const ch of manifest.chapters) {
      for (const l of ch.lessons) {
        const list = lessonsByNode.get(l.knowledgeNodeId);
        if (list) {
          list.push(l.id);
          lessonToNodeId.set(l.id, l.knowledgeNodeId);
        }
      }
    }
  } else {
    for (const node of KNOWLEDGE_NODES) {
      for (const lid of node.lessonIds ?? []) {
        lessonsByNode.get(node.id)!.push(lid);
        lessonToNodeId.set(lid, node.id);
      }
    }
  }

  const penaltyByNode = new Map<string, number>();
  for (const node of KNOWLEDGE_NODES) {
    penaltyByNode.set(node.id, 0);
  }

  for (const m of Object.values(mistakesMap)) {
    if (m.resolved) continue;
    const nodeId =
      (m.lessonId ? lessonToNodeId.get(m.lessonId) : undefined) ??
      getKnowledgeNodeForChapter(m.subject, m.chapterTitle).id;
    penaltyByNode.set(nodeId, (penaltyByNode.get(nodeId) ?? 0) + (m.illusionFlag ? 2 : 1));
  }

  for (const wt of Object.values(weakTheoremsMap)) {
    if (wt.mastered) continue;
    const nodeId =
      lessonToNodeId.get(wt.lessonId) ?? getKnowledgeNodeForChapter(wt.subject, wt.title).id;
    penaltyByNode.set(nodeId, (penaltyByNode.get(nodeId) ?? 0) + 0.75);
  }

  // Step 1: Direct mastery & stored lesson-level FIRe credit
  const directMasteryMap = new Map<string, number>();
  const lessonFireCreditMap = new Map<string, number>();
  const attemptedMap = new Map<string, boolean>();

  for (const node of KNOWLEDGE_NODES) {
    const lessonIds = lessonsByNode.get(node.id) ?? [];
    const penaltyCount = penaltyByNode.get(node.id) ?? 0;

    let scoreSum = 0;
    let implicitSum = 0;
    let hasAttempt = penaltyCount > 0;

    for (const lid of lessonIds) {
      const prog = lessonProgressMap[lid];
      if (prog) {
        if (prog.masteryStatus !== 'not_started') hasAttempt = true;
        scoreSum += scoreLessonProgressDirect(prog);
        implicitSum += prog.implicitCredit;
      }
    }

    const rawDirect = lessonIds.length > 0 ? scoreSum / lessonIds.length : 0;
    const avgLessonFire = lessonIds.length > 0 ? implicitSum / lessonIds.length : 0;
    const mistakePenalty = Math.min(35, Math.round(penaltyCount * 8));
    const directMastery = Math.round(Math.max(0, Math.min(100, rawDirect - mistakePenalty)));

    directMasteryMap.set(node.id, directMastery);
    lessonFireCreditMap.set(node.id, Math.min(35, Math.round(avgLessonFire * 0.5)));
    attemptedMap.set(node.id, hasAttempt);
  }

  // Step 2: Bottom-up DAG FIRe propagation (mastered downstream nodes warm prerequisite nodes)
  const dagFireRaw = new Map<string, number>();
  const effectiveMasteryMap = new Map<string, number>();

  for (const node of KNOWLEDGE_NODES) {
    dagFireRaw.set(node.id, 0);
  }

  const bottomUpOrder = getTopologicalOrderBottomUp();
  for (const node of bottomUpOrder) {
    const direct = directMasteryMap.get(node.id) ?? 0;
    const combinedFire = Math.min(
      35,
      Math.round(Math.max(lessonFireCreditMap.get(node.id) ?? 0, dagFireRaw.get(node.id) ?? 0)),
    );
    const effective = Math.min(100, Math.round(direct + combinedFire));
    effectiveMasteryMap.set(node.id, effective);

    if (effective > 0 && node.prerequisites.length > 0) {
      const creditToParent = effective * 0.25;
      for (const prereqId of node.prerequisites) {
        dagFireRaw.set(prereqId, (dagFireRaw.get(prereqId) ?? 0) + creditToParent);
      }
    }
  }

  // Step 3: Build final status array in canonical KNOWLEDGE_NODES order
  return KNOWLEDGE_NODES.map((node) => {
    const lessonIds = lessonsByNode.get(node.id) ?? [];
    const directMastery = directMasteryMap.get(node.id) ?? 0;
    const fireCredit = Math.min(
      35,
      Math.round(Math.max(lessonFireCreditMap.get(node.id) ?? 0, dagFireRaw.get(node.id) ?? 0)),
    );
    const mastery = effectiveMasteryMap.get(node.id) ?? directMastery;
    const penaltyCount = penaltyByNode.get(node.id) ?? 0;
    const attempted = Boolean(attemptedMap.get(node.id)) || fireCredit > 0;

    const allPrereqs = collectAllNodePrerequisites(node.id);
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
      lessonCount: lessonIds.length,
      weakPrereqs,
      state,
    };
  });
}

/* ============================================================================
 * Root-Cause Prerequisite Diagnosis (For `concept`-Tagged Mistakes)
 * ========================================================================== */

export interface PrerequisiteDiagnosisItem {
  lessonId: string;
  lessonTitle: string;
  chapterId: string;
  chapterTitle: string;
  subject: MathSubject;
  depth: number;
  masteryStatus: LessonMasteryStatus;
  unresolvedMistakes: number;
  reason: string;
}

/**
 * Surfaces weak prerequisite lessons for a given lesson (e.g. when a student logs a
 * `concept`-tagged mistake), enabling 1-click root-cause remediation back to the foundation.
 */
export function diagnoseWeakPrerequisites(
  lessonId: string,
  manifest: CurriculumManifest | null,
  lessonProgressMap: Record<string, LessonProgress>,
  mistakesMap: Record<string, MistakeRecord> = {},
): PrerequisiteDiagnosisItem[] {
  if (!manifest) return [];

  const metaByLesson = new Map<
    string,
    {
      lessonTitle: string;
      chapterId: string;
      chapterTitle: string;
      subject: MathSubject;
      prerequisites: string[];
    }
  >();

  for (const ch of manifest.chapters) {
    for (const l of ch.lessons) {
      metaByLesson.set(l.id, {
        lessonTitle: l.title,
        chapterId: ch.id,
        chapterTitle: ch.title,
        subject: ch.subject,
        prerequisites: l.prerequisites,
      });
    }
  }

  const root = metaByLesson.get(lessonId);
  if (!root || root.prerequisites.length === 0) return [];

  const mistakesCountByLesson = new Map<string, number>();
  for (const m of Object.values(mistakesMap)) {
    if (!m.resolved && m.lessonId) {
      mistakesCountByLesson.set(m.lessonId, (mistakesCountByLesson.get(m.lessonId) ?? 0) + 1);
    }
  }

  const visited = new Set<string>([lessonId]);
  const queue: { id: string; depth: number }[] = root.prerequisites.map((id) => ({
    id,
    depth: 1,
  }));
  const findings: PrerequisiteDiagnosisItem[] = [];

  while (queue.length > 0) {
    const { id, depth } = queue.shift()!;
    if (depth > 3 || visited.has(id)) continue;
    visited.add(id);

    const info = metaByLesson.get(id);
    if (!info) continue;

    const prog = lessonProgressMap[id];
    const masteryStatus: LessonMasteryStatus = prog?.masteryStatus ?? 'not_started';
    const unresolvedMistakes = mistakesCountByLesson.get(id) ?? 0;

    const isWeak =
      unresolvedMistakes > 0 ||
      masteryStatus === 'not_started' ||
      masteryStatus === 'learning' ||
      (masteryStatus === 'practiced' && (prog?.implicitCredit ?? 0) < 20);

    if (isWeak) {
      let reason: string;
      if (unresolvedMistakes > 0) {
        reason = `前置课时仍有 ${unresolvedMistakes} 道未攻克错题，建议先回溯补牢`;
      } else if (masteryStatus === 'not_started') {
        reason = '该直接前置课时尚未开始学习，容易导致核心概念断层';
      } else if (masteryStatus === 'learning') {
        reason = '该前置课时仅停留在阅读阶段，尚未通过习题巩固';
      } else {
        reason = '该前置课时掌握度仍待提升，建议快速回看定义与推导条件';
      }

      findings.push({
        lessonId: id,
        lessonTitle: info.lessonTitle,
        chapterId: info.chapterId,
        chapterTitle: info.chapterTitle,
        subject: info.subject,
        depth,
        masteryStatus,
        unresolvedMistakes,
        reason,
      });
    }

    for (const parentId of info.prerequisites) {
      if (!visited.has(parentId)) {
        queue.push({ id: parentId, depth: depth + 1 });
      }
    }
  }

  const statusOrder: Record<LessonMasteryStatus, number> = {
    not_started: 0,
    learning: 1,
    practiced: 2,
    mastered: 3,
  };

  findings.sort((a, b) => {
    if (a.depth !== b.depth) return a.depth - b.depth;
    if (b.unresolvedMistakes !== a.unresolvedMistakes) {
      return b.unresolvedMistakes - a.unresolvedMistakes;
    }
    return statusOrder[a.masteryStatus] - statusOrder[b.masteryStatus];
  });

  return findings;
}

/* ============================================================================
 * Rohrer Interleaving Blind Quiz Builder Across Unlocked / Studied Chapters
 * ========================================================================== */

export interface InterleavedQuizItem {
  exercise: LessonExercise;
  lessonId: string;
  lessonTitle: string;
  chapterId: string;
  courseSubject: CourseSubject;
  subject: MathSubject;
  priorityScore: number;
}

const TIER_WEIGHT: Record<ExerciseTier, number> = {
  basic: 4,
  reinforce: 10,
  exam: 15,
};

/**
 * Builds a Rohrer-interleaved Blind 综测 quiz across loaded/studied lessons:
 * - Prioritizes unresolved mistakes (especially `illusionFlag` high-confidence misses)
 * - Balances 高数 / 线代 / 概率 when `subject === 'all'`
 * - Guarantees NO consecutive exercises from the same chapter whenever the pool permits
 */
export function buildBlindInterleavedQuiz(
  lessons: LessonSpec[],
  lessonProgressMap: Record<string, LessonProgress>,
  mistakesMap: Record<string, MistakeRecord>,
  count: number = 10,
  options?: {
    studiedOnly?: boolean;
    subject?: MathSubject | 'all';
    tiers?: ExerciseTier[];
  },
): InterleavedQuizItem[] {
  if (lessons.length === 0 || count <= 0) return [];

  const subjectFilter = options?.subject ?? 'all';
  const tierSet = options?.tiers && options.tiers.length > 0 ? new Set(options.tiers) : null;

  const subjectFilteredLessons = lessons.filter(
    (l) => subjectFilter === 'all' || l.subject === subjectFilter,
  );
  if (subjectFilteredLessons.length === 0) return [];

  let candidateLessons = subjectFilteredLessons;
  if (options?.studiedOnly) {
    const studied = subjectFilteredLessons.filter((l) => {
      const prog = lessonProgressMap[l.id];
      return Boolean(prog && prog.masteryStatus !== 'not_started');
    });
    // Fall back cleanly to all filtered lessons if learner hasn't started enough chapters yet
    if (studied.length > 0) {
      const studiedExCount = studied.reduce((sum, l) => sum + l.exercises.length, 0);
      if (studiedExCount >= Math.min(count, 4)) {
        candidateLessons = studied;
      }
    }
  }

  const chapterMistakeCount = new Map<string, number>();
  for (const m of Object.values(mistakesMap)) {
    if (!m.resolved && m.chapterId) {
      chapterMistakeCount.set(
        m.chapterId,
        (chapterMistakeCount.get(m.chapterId) ?? 0) + 1 + (m.illusionFlag ? 1 : 0),
      );
    }
  }

  const bySubject: Record<MathSubject, InterleavedQuizItem[]> = {
    calculus: [],
    linear: [],
    probability: [],
  };

  let idxCounter = 0;
  for (const lesson of candidateLessons) {
    const prog = lessonProgressMap[lesson.id];
    const solvedSet = new Set(prog?.exercisesSolved ?? []);

    for (const exercise of lesson.exercises) {
      if (tierSet && !tierSet.has(exercise.tier)) continue;
      idxCounter += 1;

      let score = TIER_WEIGHT[exercise.tier];
      const mistake = mistakesMap[exercise.id];
      if (mistake && !mistake.resolved) {
        score += 120 + mistake.wrongCount * 15 + (mistake.illusionFlag ? 45 : 0);
      }
      if (!solvedSet.has(exercise.id)) {
        score += 18;
      }
      score += Math.min(36, (chapterMistakeCount.get(lesson.chapterId) ?? 0) * 10);
      if (prog && prog.masteryStatus !== 'mastered') {
        score += 12;
      }
      score += ((idxCounter * 13) % 9) * 0.1;

      bySubject[lesson.subject].push({
        exercise,
        lessonId: lesson.id,
        lessonTitle: lesson.title,
        chapterId: lesson.chapterId,
        courseSubject: lesson.courseSubject,
        subject: lesson.subject,
        priorityScore: score,
      });
    }
  }

  const totalAvailable =
    bySubject.calculus.length + bySubject.linear.length + bySubject.probability.length;
  if (totalAvailable === 0) return [];
  const targetCount = Math.min(count, totalAvailable);

  for (const subj of ['calculus', 'linear', 'probability'] as const) {
    bySubject[subj].sort((a, b) => b.priorityScore - a.priorityScore);
  }

  const selectedPool: InterleavedQuizItem[] = [];
  const takenIds = new Set<string>();

  const takeFrom = (subj: MathSubject, n: number): void => {
    let taken = 0;
    for (const item of bySubject[subj]) {
      if (taken >= n) break;
      if (!takenIds.has(item.exercise.id)) {
        takenIds.add(item.exercise.id);
        selectedPool.push(item);
        taken += 1;
      }
    }
  };

  if (subjectFilter === 'all' && targetCount >= 3) {
    const calcQuota = Math.max(1, Math.round(targetCount * 0.5));
    const linQuota = Math.max(1, Math.round(targetCount * 0.25));
    const probQuota = Math.max(0, targetCount - calcQuota - linQuota);
    takeFrom('calculus', calcQuota);
    takeFrom('linear', linQuota);
    takeFrom('probability', probQuota);
  }

  if (selectedPool.length < targetCount) {
    const leftovers = [...bySubject.calculus, ...bySubject.linear, ...bySubject.probability]
      .filter((item) => !takenIds.has(item.exercise.id))
      .sort((a, b) => b.priorityScore - a.priorityScore);

    for (const item of leftovers) {
      if (selectedPool.length >= targetCount) break;
      takenIds.add(item.exercise.id);
      selectedPool.push(item);
    }
  }

  // Rohrer interleaving greedy schedule: avoid consecutive same chapter, prefer switching subject
  const remaining = [...selectedPool].sort((a, b) => b.priorityScore - a.priorityScore);
  const queue: InterleavedQuizItem[] = [];

  while (remaining.length > 0) {
    const prev = queue[queue.length - 1];
    let pickIdx = 0;

    if (prev) {
      const diffSubjAndChap = remaining.findIndex(
        (c) => c.subject !== prev.subject && c.chapterId !== prev.chapterId,
      );
      if (diffSubjAndChap !== -1) {
        pickIdx = diffSubjAndChap;
      } else {
        const diffChap = remaining.findIndex((c) => c.chapterId !== prev.chapterId);
        if (diffChap !== -1) {
          pickIdx = diffChap;
        }
      }
    }

    const [chosen] = remaining.splice(pickIdx, 1);
    queue.push(chosen);
  }

  return queue;
}
