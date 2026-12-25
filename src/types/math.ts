/**
 * Frozen v3.0 Domain & Curriculum Contracts for 研数破晓 · KaoYanMath I
 * Universal Kaoyan Math I (考研数学一 · 301) Course-First Learning Platform.
 *
 * All course data in `public/data/curriculum_manifest.json` and
 * `public/data/courses/*.json` MUST conform 100% to these interfaces.
 */

/** Three official Kaoyan Math I (301) exam subjects (高数 56% / 线代 22% / 概率统计 22%). */
export type MathSubject = 'calculus' | 'linear' | 'probability';

/** Four sequential curriculum modules (高数上 → 高数下 → 线代 → 概率). */
export type CourseSubject =
  | 'calculus_upper'
  | 'calculus_lower'
  | 'linear_algebra'
  | 'probability_stats';

/** Official Kaoyan Math I syllabus mastery level. */
export type SyllabusRequirement = '掌握' | '理解' | '了解';

/** Historical exam frequency tier across Kaoyan Math I real papers. */
export type ExamFreqTier = 'S' | 'A' | 'B' | 'C';

/** Six inline interactive visual math labs embeddable directly inside lesson concepts. */
export type VisualLabId =
  | 'limit-eps'
  | 'taylor'
  | 'integral'
  | 'double-int'
  | 'matrix-eigen'
  | 'prob-dist';

/** Twelve verified procedural calculation drill generators (`src/engine/problemGenerator.ts`). */
export type GeneratorId =
  | 'limit-taylor'
  | 'limit-one-inf'
  | 'deriv-implicit'
  | 'integral-symmetry'
  | 'integral-parts'
  | 'ode-first-order'
  | 'space-plane-dist'
  | 'double-integral-polar'
  | 'series-radius'
  | 'matrix-det-adj'
  | 'eigen-symmetric'
  | 'prob-expect-var';

/** Mainstream Kaoyan Math I teacher presets for companion Bilibili lecture queries. */
export type CalculusTeacherId = 'wuzhongxiang' | 'zhangyu' | 'tangjiafeng' | 'songhao';
export type LinearTeacherId = 'liyongle' | 'fanghao' | 'songhao';
export type ProbabilityTeacherId = 'yubingsen' | 'fanghao' | 'songhao';
export type TeacherId = CalculusTeacherId | LinearTeacherId | ProbabilityTeacherId;

/** Subject presentation metadata for exam weight & analytics views. */
export interface MathSubjectMeta {
  id: MathSubject;
  name: string;
  shortName: string;
  examWeightPercent: number;
  pointsOutOf150: number;
  description: string;
}

export const MATH_SUBJECT_META: Record<MathSubject, MathSubjectMeta> = {
  calculus: {
    id: 'calculus',
    name: '高等数学',
    shortName: '高数',
    examWeightPercent: 56,
    pointsOutOf150: 84,
    description: '极限、一元微积分、微分方程、空间解析几何、多元微积分、场论与无穷级数（约占 56%）',
  },
  linear: {
    id: 'linear',
    name: '线性代数',
    shortName: '线代',
    examWeightPercent: 22,
    pointsOutOf150: 33,
    description: '行列式、矩阵与秩、向量组与向量空间、线性方程组、特征值对角化与二次型（约占 22%）',
  },
  probability: {
    id: 'probability',
    name: '概率论与数理统计',
    shortName: '概率',
    examWeightPercent: 22,
    pointsOutOf150: 33,
    description: '随机事件与贝叶斯、一维/多维分布、数字特征、极限定理、抽样分布与估计检验（约占 22%）',
  },
};

/** Course module presentation metadata for the 4-stage sequential curriculum spine. */
export interface CourseSubjectMeta {
  id: CourseSubject;
  subject: MathSubject;
  order: number;
  title: string;
  shortTitle: string;
  chapterRange: string;
  examWeightNote: string;
  dataFile: string;
  description: string;
}

export const COURSE_SUBJECT_META: Record<CourseSubject, CourseSubjectMeta> = {
  calculus_upper: {
    id: 'calculus_upper',
    subject: 'calculus',
    order: 1,
    title: '高等数学（上）',
    shortTitle: '高数上',
    chapterRange: '第 1 – 7 章',
    examWeightNote: '高数基础与核心计算（约 42–48 分）',
    dataFile: 'data/courses/calculus_upper.json',
    description: '函数极限连续、一元微积分、中值定理、常微分方程与空间解析几何（数一专属）',
  },
  calculus_lower: {
    id: 'calculus_lower',
    subject: 'calculus',
    order: 2,
    title: '高等数学（下）',
    shortTitle: '高数下',
    chapterRange: '第 8 – 12 章',
    examWeightNote: '高数拔高与数一重难点（约 36–42 分）',
    dataFile: 'data/courses/calculus_lower.json',
    description: '多元微分、二重/三重积分、曲线曲面积分与三大公式、常数项/幂级数与傅里叶级数',
  },
  linear_algebra: {
    id: 'linear_algebra',
    subject: 'linear',
    order: 3,
    title: '线性代数',
    shortTitle: '线代',
    chapterRange: '第 13 – 18 章',
    examWeightNote: '占总分 22%（33 分），逻辑链强、极易拿满',
    dataFile: 'data/courses/linear_algebra.json',
    description: '行列式、矩阵与秩、向量组与向量空间、线性方程组、相似对角化与二次型',
  },
  probability_stats: {
    id: 'probability_stats',
    subject: 'probability',
    order: 4,
    title: '概率论与数理统计',
    shortTitle: '概率统计',
    chapterRange: '第 19 – 25 章',
    examWeightNote: '占总分 22%（33 分），套路集中、提分性价比高',
    dataFile: 'data/courses/probability_stats.json',
    description: '随机事件与贝叶斯、一维与多维分布、数字特征、极限定理、抽样分布、点/区间估计与假设检验',
  },
};

export interface VisualLabMeta {
  id: VisualLabId;
  title: string;
  subtitle: string;
  subject: MathSubject;
}

export const VISUAL_LAB_META: Record<VisualLabId, VisualLabMeta> = {
  'limit-eps': {
    id: 'limit-eps',
    title: '极限 ε-δ 逼近实验',
    subtitle: '拖动 ε 带宽实时观察 δ 邻域收缩与极限存在性直觉',
    subject: 'calculus',
  },
  taylor: {
    id: 'taylor',
    title: '泰勒多项式逼近实验',
    subtitle: '切换展开阶数观察 sin/cos/e^x/ln(1+x) 局部贴合与收敛域',
    subject: 'calculus',
  },
  integral: {
    id: 'integral',
    title: '黎曼和与切线斜率实验',
    subtitle: '直观理解导数局部线性化与定积分“分割—近似—求和—取极限”',
    subject: 'calculus',
  },
  'double-int': {
    id: 'double-int',
    title: '二重积分区域与极坐标实验',
    subtitle: '切换直角/极坐标网格，看懂交换积分次序与雅可比因子 r',
    subject: 'calculus',
  },
  'matrix-eigen': {
    id: 'matrix-eigen',
    title: '2×2 矩阵线性变换与特征向量实验',
    subtitle: '实时拖动矩阵元素观察面积伸缩 det(A) 与特征方向不变性',
    subject: 'linear',
  },
  'prob-dist': {
    id: 'prob-dist',
    title: '核心概率分布与抽样分布实验',
    subtitle: '对比正态、t、χ² 分布密度、尾概率临界值与中心极限定理直方图',
    subject: 'probability',
  },
};

/** Curated mainstream teacher metadata for Bilibili chapter search templates. */
export interface TeacherPreset {
  id: TeacherId;
  name: string;
  subject: MathSubject;
  styleTag: string;
  description: string;
  /** Template containing `{chapterTitle}` and/or `{lessonTitle}` placeholders. */
  searchTemplate: string;
}

/** Companion video reference attached to a lesson (verified public BV or Bilibili search). */
export interface LessonVideoRef {
  kind: 'bvid' | 'search';
  title: string;
  teacher: string;
  /** Verified public Bilibili BV ID (only set when `kind === 'bvid'`). */
  bvid?: string;
  /** Optional starting episode page number (`?p=N`). */
  page?: number;
  /** Search keyword template when `kind === 'search'`. */
  searchQuery?: string;
  /** Direct Bilibili watch or search URL. */
  url: string;
  /** Pedagogical note explaining when to watch (e.g. 零基础精讲 / 直观启蒙 / 考研强化). */
  note?: string;
}

/** High-value exam shortcut / derived secondary conclusion (二级结论). */
export interface SecondaryConclusion {
  label: string;
  /** Pure LaTeX expression (MUST NOT contain `$` delimiters). */
  latex: string;
  note?: string;
}

export type ConceptKind = 'definition' | 'theorem' | 'formula' | 'property' | 'method';

/**
 * First-principles textbook concept block inside a LessonSpec.
 * Shows clean intuition & core formula on the surface, with full line-by-line
 * derivations tucked in an expandable accordion and optional inline visual lab.
 */
export interface ConceptBlock {
  /** Globally unique stable ID (e.g. `con-01-01-1`). */
  id: string;
  title: string;
  kind?: ConceptKind;
  /** Plain-Chinese geometric/physical/structural intuition before formal notation. */
  intuition: string;
  /** Core definition, theorem, or formula in pure LaTeX (MUST NOT contain `$` delimiters). */
  definitionLatex: string;
  /** Explicit validity conditions & boundary constraints (supports inline `$...$`). */
  conditions: string[];
  /** Line-by-line expandable proof / derivation steps without skipping steps (supports inline `$...$`). */
  derivationSteps: string[];
  /** Optional exam-saving secondary conclusions (二级结论). */
  secondaryConclusions?: SecondaryConclusion[];
  /** Optional interactive visual lab embedded directly inside this concept block. */
  visualLabId?: VisualLabId;
  /** Optional concise memory hook. */
  mnemonic?: string;
  examFreq?: ExamFreqTier;
  math1Exclusive?: boolean;
}

/**
 * Instant conceptual True/False pitfall check inside a lesson.
 */
export interface LessonPitfall {
  /** Globally unique stable ID (e.g. `pit-01-01-1`). */
  id: string;
  title: string;
  /** Proposition to judge True or False (supports inline `$...$`). */
  statement: string;
  isTrue: boolean;
  /** Why students' naive intuition gets fooled. */
  myth: string;
  /** Rigorous mathematical explanation of why it holds or fails. */
  truth: string;
  /** Optional standalone pure LaTeX counterexample or decisive condition (no `$` delimiters). */
  counterexampleLatex?: string;
  /** Actionable exam-hall rule of thumb. */
  examTip: string;
}

/** Single explicit step inside a WorkedExample (zero "显然易得" skips). */
export interface WorkedExampleStep {
  label: string;
  /** Detailed step prose explaining both the algebraic move and WHY it is valid (supports inline `$...$`). */
  content: string;
  /** Optional display equation in pure LaTeX (MUST NOT contain `$` delimiters). */
  latex?: string;
}

/**
 * Active-checkpoint Worked Example bridging "听懂课" -> "会做题".
 * Forces the learner to read trigger signals and answer a strategic decision checkpoint
 * before revealing the complete non-skipping algebraic execution.
 */
export interface WorkedExample {
  /** Globally unique stable ID (e.g. `ex-01-01-1`). */
  id: string;
  title: string;
  /** Full problem statement (supports inline `$...$` and display `$$...$$`). */
  stem: string;
  /** Optional origin/style tag (e.g. `基础示范`, `高频母题`, `真题同源`). */
  sourceTag?: string;
  /** Visual/textual cues in the stem that immediately trigger this method. */
  triggerSignals: string[];
  /** Mid-problem strategic decision prompt pausing before revealing execution. */
  thinkingPrompt: string;
  /** 3 or 4 strategic candidate choices. */
  thinkingOptions: string[];
  /** Zero-based index of the optimal strategy inside `thinkingOptions`. */
  thinkingCorrectIndex: number;
  /** Explains why the optimal strategy succeeds and why distractors stall or fail. */
  thinkingExplanation: string;
  /** Complete non-skipping execution steps (min 3 steps). */
  steps: WorkedExampleStep[];
  /** Final canonical result in pure LaTeX (MUST NOT contain `$` delimiters). */
  answerLatex: string;
  /** Reusable exam takeaway & transfer rule. */
  takeaway: string;
}

export type ExerciseTier = 'basic' | 'reinforce' | 'exam';
export type ExerciseType = 'choice' | 'blank' | 'solution';
export type ExerciseOptionKey = 'A' | 'B' | 'C' | 'D';

export interface ExerciseOption {
  key: ExerciseOptionKey;
  /** Option body (supports inline `$...$`). */
  text: string;
}

/**
 * Tiered lesson exercise with progressive hints, strategy analysis, non-skipping
 * step-by-step solutions, common mistakes, and distractor autopsy for MCQs.
 */
export interface LessonExercise {
  /** Globally unique stable ID (e.g. `q-01-01-1`). */
  id: string;
  /** Scaffolded difficulty tier: `basic` (基础巩固) -> `reinforce` (强化变形) -> `exam` (真题综合). */
  tier: ExerciseTier;
  type: ExerciseType;
  /** Full question stem (supports inline `$...$` and display `$$...$$`). */
  stem: string;
  /** Required 4 options (`A`–`D`) when `type === 'choice'`. */
  options?: ExerciseOption[];
  /** Canonical answer (`'A'|'B'|'C'|'D'` for choice; concise text/expression for blank/solution). */
  answer: string;
  /** Pure LaTeX canonical final answer (MUST NOT contain `$` delimiters). */
  answerLatex: string;
  /** Non-spoiler progressive hint nudging the right first step. */
  hint: string;
  /** Problem-solving strategy analysis: how to spot the structure & pick the path. */
  strategyAnalysis: string;
  /** Non-skipping step-by-step solution (min 3 steps, supports inline `$...$`). */
  solutionSteps: string[];
  /** Typical mistakes students make on this exact problem. */
  commonMistakes: string[];
  /** Required for `type === 'choice'`: explains why each option A–D is correct or what error produces it. */
  optionAnalyses?: Record<ExerciseOptionKey, string>;
  /** Optional links to `ConceptBlock.id` entries in this lesson for root-cause remediation. */
  relatedConceptIds?: string[];
  /** Optional links to infinite calculation generators for targeted fluency practice. */
  generatorIds?: GeneratorId[];
}

/**
 * Complete self-contained lesson authored in `public/data/courses/<courseSubject>.json`.
 */
export interface LessonSpec {
  /** Globally unique stable ID matching `curriculum_manifest.json` (e.g. `les-01-01`). */
  id: string;
  chapterId: string;
  courseSubject: CourseSubject;
  subject: MathSubject;
  order: number;
  title: string;
  subtitle: string;
  syllabusRequirement: SyllabusRequirement;
  examFreq: ExamFreqTier;
  math1Exclusive: boolean;
  estimatedMinutes: number;
  prerequisites: string[];
  learningObjectives: string[];
  /** Opening plain-Chinese intuition & motivation paragraph before formal definitions. */
  intuition: string;
  /** Companion video refs (hydrated from manifest if omitted in course JSON). */
  videoRefs?: LessonVideoRef[];
  visualLabIds: VisualLabId[];
  generatorIds: GeneratorId[];
  /** Core definitions, theorems & formulas with expandable derivations (min 2). */
  concepts: ConceptBlock[];
  /** Instant T/F conceptual pitfall checks (min 1). */
  pitfalls: LessonPitfall[];
  /** Active-checkpoint worked examples (min 2). */
  workedExamples: WorkedExample[];
  /** Tiered exercises covering basic + reinforce + exam (min 4). */
  exercises: LessonExercise[];
  /** End-of-lesson concise summary & self-check takeaways (min 2). */
  summaryPoints: string[];
  knowledgeNodeId: string;
}

/** Lightweight lesson entry stored in `public/data/curriculum_manifest.json`. */
export interface LessonManifestEntry {
  id: string;
  chapterId: string;
  order: number;
  title: string;
  subtitle: string;
  syllabusRequirement: SyllabusRequirement;
  examFreq: ExamFreqTier;
  math1Exclusive: boolean;
  estimatedMinutes: number;
  prerequisites: string[];
  visualLabIds: VisualLabId[];
  generatorIds: GeneratorId[];
  knowledgeNodeId: string;
  videoRefs: LessonVideoRef[];
}

/** Canonical chapter definition in `public/data/curriculum_manifest.json` (`ch-01` .. `ch-25`). */
export interface ChapterSpec {
  id: string;
  order: number;
  courseSubject: CourseSubject;
  subject: MathSubject;
  title: string;
  subtitle: string;
  examWeightNote: string;
  math1Exclusive: boolean;
  overview: string;
  lessons: LessonManifestEntry[];
}

/** Course module entry in `public/data/curriculum_manifest.json`. */
export interface CourseModuleManifest {
  id: CourseSubject;
  subject: MathSubject;
  title: string;
  shortTitle: string;
  description: string;
  examWeightNote: string;
  dataFile: string;
  chapterIds: string[];
}

/** Universal 180-minute, 150-point Kaoyan Math I (301) paper structure & pacing guide. */
export interface ExamTimePlanItem {
  section: string;
  questions: string;
  points: number;
  minutes: number;
  tactic: string;
}

/** Top-level schema of `public/data/curriculum_manifest.json`. */
export interface CurriculumManifest {
  version: '3.0';
  title: string;
  examCode: '301';
  updatedAt: string;
  courses: CourseModuleManifest[];
  chapters: ChapterSpec[];
  teachers: TeacherPreset[];
  examTimePlan: ExamTimePlanItem[];
}

/** Top-level schema of each modular course file under `public/data/courses/*.json`. */
export interface CourseModuleData {
  version: '3.0';
  courseSubject: CourseSubject;
  subject: MathSubject;
  lessons: LessonSpec[];
}

/**
 * Flattened reference formula / theorem entry displayed in the Handbook (公式手册 & 速查字典).
 * Derived cleanly from loaded `LessonSpec.concepts` so textbook and handbook never drift.
 */
export interface HandbookFormula {
  id: string;
  lessonId: string;
  lessonTitle: string;
  chapterId: string;
  chapterTitle: string;
  courseSubject: CourseSubject;
  subject: MathSubject;
  title: string;
  kind: ConceptKind;
  latex: string;
  conditions: string[];
  intuition: string;
  derivationSteps: string[];
  secondaryConclusions?: SecondaryConclusion[];
  visualLabId?: VisualLabId;
  mnemonic?: string;
  examFreq: ExamFreqTier;
  math1Exclusive: boolean;
}

/**
 * Universal Kaoyan Math I (301) real exam / mock paper tracking record.
 */
export interface ExamPaperRecord {
  /** Stable unique ID, e.g. `math1-2025` or `mock-2026-1`. */
  paperId: string;
  year: number;
  title: string;
  completed: boolean;
  /** Total score achieved out of 150. */
  score?: number;
  /** Actual elapsed minutes (standard exam duration is 180). */
  durationMinutes?: number;
  calculusScore?: number;
  linearScore?: number;
  probabilityScore?: number;
  reflection?: string;
  weakLessonIds?: string[];
  completedAt?: number;
  updatedAt: number;
}

/**
 * Procedural calculation drill problem generated on the fly with exact rational/symbolic verification.
 */
export interface GeneratedMathProblem {
  id: string;
  generatorId: GeneratorId;
  category: string;
  subject: MathSubject;
  math1Exclusive?: boolean;
  stem: string;
  answer: string;
  answerLatex: string;
  acceptAnswers: string[];
  hint: string;
  steps: string[];
  knowledgeNodeId: string;
}

/**
 * 24-node Prerequisite DAG knowledge node for FIRe (Fractional Implicit Repetition)
 * credit propagation & prerequisite weakness diagnosis.
 */
export interface KnowledgeNode {
  id: string;
  title: string;
  subject: MathSubject;
  math1Exclusive?: boolean;
  tier: 1 | 2 | 3;
  prerequisites: string[];
  chapterKeywords: string[];
  lessonIds?: string[];
  weightNote: string;
}

/** Computed mastery & FIRe credit status for a single KnowledgeNode. */
export interface KnowledgeNodeStatus {
  node: KnowledgeNode;
  mastery: number;
  directMastery: number;
  fireCredit: number;
  lessonCount: number;
  weakPrereqs: string[];
  state: 'unstarted' | 'fragile' | 'developing' | 'mastered';
}
