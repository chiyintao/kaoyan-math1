/**
 * Frozen Kaoyan Math I (考研数学一 · 深圳大学备考) domain corpus types.
 * All 5 static JSON datasets in `public/data/` MUST conform 100% to these interfaces.
 */

/** Three official Kaoyan Math I subjects (高数 56% / 线代 22% / 概率统计 22%). */
export type MathSubject = 'calculus' | 'linear' | 'probability';

/** Exam frequency tier based on historical Kaoyan Math I real papers. */
export type ExamFreqTier = 'S' | 'A' | 'B' | 'C';

/** Shenzhen University (深圳大学) Math I score-tier priority tag. */
export type SzuTier = 'must' | 'target' | 'sprint';

/** Subject presentation metadata shared across UI views. */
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
    description: '极限、微积分、微分方程、空间解析几何、三重/曲线曲面积分与无穷级数（占 56%）',
  },
  linear: {
    id: 'linear',
    name: '线性代数',
    shortName: '线代',
    examWeightPercent: 22,
    pointsOutOf150: 33,
    description: '行列式、矩阵、向量组与秩、线性方程组、特征值对角化、二次型与向量空间（占 22%）',
  },
  probability: {
    id: 'probability',
    name: '概率论与数理统计',
    shortName: '概率',
    examWeightPercent: 22,
    pointsOutOf150: 33,
    description: '随机事件与贝叶斯、分布与数字特征、大数定律、三大抽样分布、点估计与假设检验（占 22%）',
  },
};

/** High-value exam shortcut / derived secondary conclusion attached to a formula card. */
export interface FormulaSecondaryConclusion {
  label: string;
  latex: string;
}

/** Worked mini-example illustrating how the formula is tested on Kaoyan Math I. */
export interface FormulaExample {
  problemLatex: string;
  solutionLatex: string;
  takeaway: string;
}

/**
 * Single formula / theorem / secondary conclusion card stored in `public/data/formulas.json`.
 * Scheduled by FSRS-6 for active recall mastery.
 */
export interface FormulaCard {
  /** Globally unique stable ID (e.g. `f-calc-001`, `f-lin-001`, `f-prob-001`). */
  id: string;
  title: string;
  subject: MathSubject;
  chapter: string;
  examFreq: ExamFreqTier;
  /** True for topics exclusive to Math I (三重积分/曲面积分/格林高斯斯托克斯/傅里叶/向量空间/区间估计/假设检验等). */
  math1Exclusive?: boolean;
  /** Front-of-card recall prompt rendered with KaTeX (e.g. integral/limit/condition prompt). */
  promptLatex: string;
  /** Back-of-card exact theorem / formula / expansion rendered with KaTeX. */
  answerLatex: string;
  /** Prerequisites & validity conditions (e.g. `x \to 0`, `A` 实对称, 闭区域边界正向). */
  conditions: string[];
  /** Geometric or structural intuition helping durable understanding rather than rote memorization. */
  intuition: string;
  /** Optional concise memory hook or exam mnemonic. */
  mnemonic?: string;
  /** Optional exam-saving secondary conclusions (二级结论). */
  secondaryConclusions?: FormulaSecondaryConclusion[];
  /** Classic mini worked example + takeaway. */
  example: FormulaExample;
  tags: string[];
}

/** Ordered step inside a problem-solving playbook. */
export interface MethodStep {
  stepTitle: string;
  explanation: string;
  latex?: string;
}

/** Worked step inside a playbook's classic example. */
export interface MethodWorkedStep {
  label: string;
  content: string;
  latex?: string;
}

/** Complete classic worked example inside a MethodPlaybook. */
export interface MethodClassicExample {
  prompt: string;
  steps: MethodWorkedStep[];
  answerLatex: string;
}

/**
 * Faded Worked Example mid-solution strategic checkpoint (Sweller CLT / Renkl Faded Examples).
 * Forces the learner to choose the pivotal mathematical decision before revealing remaining steps.
 */
export interface FadedStepCheckpoint {
  stepIndex: number;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

/**
 * Step-by-step Kaoyan Math I high-frequency problem-solving template (`public/data/methods.json`).
 */
export interface MethodPlaybook {
  /** Globally unique stable ID (e.g. `m-calc-001`). */
  id: string;
  title: string;
  subject: MathSubject;
  chapter: string;
  examFreq: ExamFreqTier;
  math1Exclusive?: boolean;
  /** Visual / textual cues in an exam stem that immediately trigger this method. */
  triggerSignals: string[];
  /** Ordered execution blueprint. */
  steps: MethodStep[];
  /** Step-by-step classic worked problem demonstrating the template. */
  classicExample: MethodClassicExample;
  /** Optional v2.0 Faded Worked Example decision checkpoint embedded in the playbook. */
  fadedCheckpoint?: FadedStepCheckpoint;
  /** Common exam pitfalls & boundary traps when applying this playbook. */
  pitfalls: string[];
  tags: string[];
}

export type DrillQuestionType = 'choice' | 'blank' | 'guided';

export type DrillDifficulty = 1 | 2 | 3;

export type DrillOptionKey = 'A' | 'B' | 'C' | 'D';

export interface DrillOption {
  key: DrillOptionKey;
  text: string;
}

/**
 * Rigorous Kaoyan Math I practice item stored in `public/data/drills.json`.
 */
export interface DrillQuestion {
  /** Globally unique stable ID (e.g. `d-calc-001`). */
  id: string;
  subject: MathSubject;
  chapter: string;
  type: DrillQuestionType;
  difficulty: DrillDifficulty;
  examFreq: ExamFreqTier;
  math1Exclusive?: boolean;
  /** SZU Math I target tier (`must` 保底105 / `target` 稳妥120+ / `sprint` 冲刺135+). */
  szuTier: SzuTier;
  /** Question stem (may contain inline `$...$` or display `$$...$$` LaTeX). */
  stem: string;
  /** Required 4 options (`A`–`D`) when `type === 'choice'`. */
  options?: DrillOption[];
  /** Exact canonical answer (`'A'|'B'|'C'|'D'` for choice; canonical text/numeric answer for blank/guided). */
  answer: string;
  /** Optional KaTeX-formatted final answer display. */
  answerLatex?: string;
  /** Non-spoiler strategic hint shown before revealing full solution. */
  hint: string;
  /** Complete step-by-step solution (may contain inline/display LaTeX). */
  solutionSteps: string[];
  /** Diagnostic error/concept tags for mistake classification. */
  mistakeTags: string[];
  /** Optional cross-links to related `FormulaCard.id` entries. */
  relatedFormulaIds?: string[];
}

/**
 * Notorious Kaoyan Math I True/False conceptual trap & counterexample (`public/data/pitfalls.json`).
 */
export interface PitfallTrap {
  /** Globally unique stable ID (e.g. `p-calc-001`). */
  id: string;
  subject: MathSubject;
  chapter: string;
  title: string;
  examFreq: ExamFreqTier;
  math1Exclusive?: boolean;
  /** Proposition to judge True or False (may contain inline `$...$` LaTeX). */
  statement: string;
  /** Ground-truth boolean validity of `statement`. */
  isTrue: boolean;
  /** Why candidates commonly misjudge this proposition. */
  myth: string;
  /** Rigorous mathematical explanation of why it holds or fails. */
  truth: string;
  /** Optional standalone LaTeX counterexample or decisive theorem expression. */
  counterexampleLatex?: string;
  /** Actionable exam-hall takeaway. */
  examTip: string;
}

/** Popular Shenzhen University (深圳大学) Math-I college & major reference entry. */
export interface SzuCollegeInfo {
  name: string;
  majors: string[];
  typicalMathTarget: number;
  recentLineNote: string;
}

/** Score-tier target allocation across sections and the 3 subjects. */
export interface SzuScoreTier {
  targetScore: number;
  label: string;
  choiceBlankGoal: number;
  bigQuestionGoal: number;
  calculusGoal: number;
  linearGoal: number;
  probabilityGoal: number;
  strategy: string;
}

/** Macro preparation phase in the 4-stage SZU Math I study plan. */
export interface SzuStudyPhase {
  id: string;
  name: string;
  months: string;
  focus: string;
  milestones: string[];
}

/** Current 180-minute Kaoyan Math I exam paper structure & time budget. */
export interface ExamTimePlanItem {
  section: string;
  questions: string;
  points: number;
  minutes: number;
  tactic: string;
}

/**
 * Shenzhen University (深圳大学) Math I preparation roadmap (`public/data/szu_roadmap.json`).
 * Top-level JSON object (not an array).
 */
export interface SzuRoadmapData {
  university: '深圳大学';
  colleges: SzuCollegeInfo[];
  scoreTiers: SzuScoreTier[];
  phases: SzuStudyPhase[];
  examTimePlan: ExamTimePlanItem[];
}

/** Complete loaded static Kaoyan Math I corpus bundle. */
export interface MathCorpusBundle {
  formulas: FormulaCard[];
  methods: MethodPlaybook[];
  drills: DrillQuestion[];
  pitfalls: PitfallTrap[];
  szuRoadmap: SzuRoadmapData;
}

/**
 * v2.0 Procedural calculation drill problem generated on the fly with deterministic verification.
 */
export interface GeneratedMathProblem {
  id: string;
  generatorId: string;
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
 * v2.0 Prerequisite DAG knowledge node for FIRe (Fractional Implicit Repetition) & weakness diagnosis.
 */
export interface KnowledgeNode {
  id: string;
  title: string;
  subject: MathSubject;
  math1Exclusive?: boolean;
  tier: 1 | 2 | 3;
  prerequisites: string[];
  chapterKeywords: string[];
  weightNote: string;
}

/**
 * v2.0 Computed mastery & FIRe credit status for a single KnowledgeNode.
 */
export interface KnowledgeNodeStatus {
  node: KnowledgeNode;
  mastery: number;
  directMastery: number;
  fireCredit: number;
  formulaCount: number;
  weakPrereqs: string[];
  state: 'unstarted' | 'fragile' | 'developing' | 'mastered';
}
