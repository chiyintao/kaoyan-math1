import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { createEmptyLessonProgress } from '@/db/database';
import { createInitialSchedule } from '@/engine/fsrsEngine';
import {
  buildBlindInterleavedQuiz,
  computeKnowledgeGraphStatus,
  computeLessonMasteryStatus,
  diagnoseWeakPrerequisites,
  getKnowledgeNodeForChapter,
  getKnowledgeNodeForLesson,
  KNOWLEDGE_NODES,
  propagateLessonFireCredit,
} from '@/engine/knowledgeGraph';
import type {
  CourseSubject,
  CurriculumManifest,
  LessonExercise,
  LessonProgress,
  LessonSpec,
  MathSubject,
  MistakeRecord,
} from '@/types';

const REAL_MANIFEST: CurriculumManifest = JSON.parse(
  readFileSync(path.resolve(process.cwd(), 'public/data/curriculum_manifest.json'), 'utf8'),
) as CurriculumManifest;

function makeExercise(id: string, tier: LessonExercise['tier'] = 'reinforce'): LessonExercise {
  return {
    id,
    tier,
    type: 'choice',
    stem: `题干 ${id}`,
    options: [
      { key: 'A', text: '1' },
      { key: 'B', text: '2' },
      { key: 'C', text: '3' },
      { key: 'D', text: '4' },
    ],
    answer: 'A',
    answerLatex: '1',
    hint: '提示',
    strategyAnalysis: '思路分析',
    solutionSteps: ['步骤 1', '步骤 2', '步骤 3'],
    commonMistakes: ['常见错误'],
    optionAnalyses: { A: '正确', B: '错', C: '错', D: '错' },
  };
}

function makeLesson(
  id: string,
  chapterId: string,
  courseSubject: CourseSubject,
  subject: MathSubject,
  exerciseIds: string[],
): LessonSpec {
  return {
    id,
    chapterId,
    courseSubject,
    subject,
    order: 1,
    title: `课时 ${id}`,
    subtitle: '副标题',
    syllabusRequirement: '掌握',
    examFreq: 'S',
    math1Exclusive: false,
    estimatedMinutes: 45,
    prerequisites: [],
    learningObjectives: ['目标 1', '目标 2'],
    intuition: '几何与结构直觉引入说明文字。',
    visualLabIds: [],
    generatorIds: [],
    concepts: [],
    pitfalls: [],
    workedExamples: [],
    exercises: exerciseIds.map((eid, idx) =>
      makeExercise(eid, idx === 0 ? 'basic' : idx === 1 ? 'reinforce' : 'exam'),
    ),
    summaryPoints: ['小结 1', '小结 2'],
    knowledgeNodeId: getKnowledgeNodeForLesson(id)?.id ?? 'calc-limit',
  };
}

describe('knowledgeGraph — v3.0 24-Node DAG, FIRe Propagation, Diagnosis & Rohrer Interleaving', () => {
  it('defines a valid 24-node acyclic DAG aligned 100% with all 70 manifest lessons', () => {
    expect(KNOWLEDGE_NODES).toHaveLength(24);
    const idSet = new Set(KNOWLEDGE_NODES.map((n) => n.id));
    expect(idSet.size).toBe(24);
    expect(KNOWLEDGE_NODES.filter((n) => n.subject === 'calculus')).toHaveLength(12);
    expect(KNOWLEDGE_NODES.filter((n) => n.subject === 'linear')).toHaveLength(6);
    expect(KNOWLEDGE_NODES.filter((n) => n.subject === 'probability')).toHaveLength(6);

    // Every manifest lesson maps cleanly to its KnowledgeNode's lessonIds
    const manifestLessons = REAL_MANIFEST.chapters.flatMap((c) => c.lessons);
    expect(manifestLessons).toHaveLength(70);
    for (const lesson of manifestLessons) {
      expect(idSet.has(lesson.knowledgeNodeId)).toBe(true);
      const node = getKnowledgeNodeForLesson(lesson.id);
      expect(node?.id).toBe(lesson.knowledgeNodeId);
    }

    // DAG acyclicity check
    const state = new Map<string, 'visiting' | 'done'>();
    const visit = (id: string): void => {
      const s = state.get(id);
      if (s === 'visiting') throw new Error(`Cycle detected at ${id}`);
      if (s === 'done') return;
      state.set(id, 'visiting');
      const node = KNOWLEDGE_NODES.find((n) => n.id === id)!;
      for (const prereq of node.prerequisites) {
        expect(idSet.has(prereq)).toBe(true);
        visit(prereq);
      }
      state.set(id, 'done');
    };
    for (const node of KNOWLEDGE_NODES) visit(node.id);
  });

  it('maps chapter names (including Math I exclusive splits) to exact KnowledgeNodes', () => {
    expect(getKnowledgeNodeForChapter('calculus', '函数、极限与连续').id).toBe('calc-limit');
    expect(getKnowledgeNodeForChapter('calculus', '曲线积分与曲面积分').id).toBe('calc-line-surf');
    expect(
      getKnowledgeNodeForChapter('calculus', '重积分', {
        title: '三重积分球面坐标',
        math1Exclusive: true,
      }).id,
    ).toBe('calc-triple-int');
    expect(
      getKnowledgeNodeForChapter('calculus', '无穷级数', {
        title: '傅里叶级数',
        math1Exclusive: true,
      }).id,
    ).toBe('calc-fourier');
    expect(getKnowledgeNodeForChapter('linear', '特征值与特征向量').id).toBe('lin-eigen');
    expect(getKnowledgeNodeForChapter('probability', '假设检验').id).toBe('prob-stat-est');
  });

  it('propagates Math Academy FIRe implicitCredit downward along lesson.prerequisites with decay', () => {
    // les-06-01 (ODE) has prerequisites in ch-04/ch-05 -> which have prerequisites in ch-02 -> ch-01
    const targetLesson = REAL_MANIFEST.chapters
      .flatMap((c) => c.lessons)
      .find((l) => l.id === 'les-06-01')!;
    expect(targetLesson.prerequisites.length).toBeGreaterThan(0);

    const updated = propagateLessonFireCredit('les-06-01', 24, REAL_MANIFEST, {}, 5000);
    expect(updated.length).toBeGreaterThan(0);

    // Direct prerequisites receive depth-1 credit = 24 * 0.5 = 12
    const directPrereqId = targetLesson.prerequisites[0];
    const directUpdate = updated.find((u) => u.lessonId === directPrereqId);
    expect(directUpdate?.implicitCredit).toBe(12);

    // Deeper ancestors receive strictly smaller decayed credit
    const deeper = updated.filter((u) => !targetLesson.prerequisites.includes(u.lessonId));
    expect(deeper.length).toBeGreaterThan(0);
    for (const d of deeper) {
      expect(d.implicitCredit).toBeGreaterThan(0);
      expect(d.implicitCredit).toBeLessThan(12);
    }
  });

  it('computes 4-stage lesson mastery and 24-node graph status with FIRe credit & weakPrereqs', () => {
    const empty = createEmptyLessonProgress('les-01-01');
    expect(computeLessonMasteryStatus(empty)).toBe('not_started');

    const reading: LessonProgress = { ...empty, readingDone: true };
    expect(computeLessonMasteryStatus(reading)).toBe('learning');

    const practiced: LessonProgress = { ...reading, exercisesSolved: ['q1'] };
    expect(computeLessonMasteryStatus(practiced)).toBe('practiced');

    const mastered: LessonProgress = {
      ...reading,
      exercisesSolved: ['q1', 'q2', 'q3'],
      exercisesAttempted: ['q1', 'q2', 'q3'],
    };
    expect(computeLessonMasteryStatus(mastered)).toBe('mastered');

    // Master all ODE lessons (les-06-01, les-06-02, les-06-03) -> warms calc-int & calc-deriv via FIRe!
    const progressMap: Record<string, LessonProgress> = {
      'les-06-01': { ...createEmptyLessonProgress('les-06-01'), masteryStatus: 'mastered' },
      'les-06-02': { ...createEmptyLessonProgress('les-06-02'), masteryStatus: 'mastered' },
      'les-06-03': { ...createEmptyLessonProgress('les-06-03'), masteryStatus: 'mastered' },
    };

    const mistakesMap: Record<string, MistakeRecord> = {
      'q-18-01-1': {
        id: 'q-18-01-1',
        source: 'lesson_exercise',
        subject: 'linear',
        lessonId: 'les-18-01',
        chapterId: 'ch-18',
        chapterTitle: '二次型',
        stemSummary: '二次型正定判定',
        errorCause: 'concept',
        wrongCount: 2,
        resolved: false,
        note: '',
        illusionFlag: true,
        fsrs: createInitialSchedule(1000),
        firstWrongAt: 1000,
        lastWrongAt: 2000,
        updatedAt: 2000,
      },
    };

    const statuses = computeKnowledgeGraphStatus(REAL_MANIFEST, progressMap, mistakesMap);
    const byId = Object.fromEntries(statuses.map((s) => [s.node.id, s]));

    expect(byId['calc-ode'].directMastery).toBe(100);
    expect(byId['calc-ode'].state).toBe('mastered');
    expect(byId['calc-int'].directMastery).toBe(0);
    expect(byId['calc-int'].fireCredit).toBe(25);
    expect(byId['calc-deriv'].fireCredit).toBeGreaterThan(0);

    expect(byId['lin-quad'].state).toBe('fragile');
    expect(byId['lin-quad'].weakPrereqs).toContain('lin-eigen');
    expect(byId['lin-quad'].weakPrereqs).toContain('lin-det');
  });

  it('diagnoses weak prerequisite lessons for concept-tagged mistakes', () => {
    const progressMap: Record<string, LessonProgress> = {
      'les-01-01': { ...createEmptyLessonProgress('les-01-01'), masteryStatus: 'mastered' },
      'les-01-04': { ...createEmptyLessonProgress('les-01-04'), masteryStatus: 'learning' },
    };
    const mistakesMap: Record<string, MistakeRecord> = {
      'q-01-04-1': {
        id: 'q-01-04-1',
        source: 'lesson_exercise',
        subject: 'calculus',
        lessonId: 'les-01-04',
        chapterId: 'ch-01',
        chapterTitle: '函数、极限与连续',
        stemSummary: '间断点判定',
        errorCause: 'concept',
        wrongCount: 1,
        resolved: false,
        note: '',
        fsrs: createInitialSchedule(1000),
        firstWrongAt: 1000,
        lastWrongAt: 1000,
        updatedAt: 1000,
      },
    };

    // les-02-01 prerequisites are ['les-01-01', 'les-01-04'] -> les-01-01 is mastered, les-01-04 is weak!
    const diagnosis = diagnoseWeakPrerequisites('les-02-01', REAL_MANIFEST, progressMap, mistakesMap);
    expect(diagnosis.some((d) => d.lessonId === 'les-01-04')).toBe(true);
    expect(diagnosis.some((d) => d.lessonId === 'les-01-01')).toBe(false);
    expect(diagnosis[0].lessonId).toBe('les-01-04');
    expect(diagnosis[0].unresolvedMistakes).toBe(1);
  });

  it('builds a Rohrer-interleaved blind quiz prioritizing illusionFlag mistakes without consecutive same-chapter items', () => {
    const lessons: LessonSpec[] = [
      makeLesson('les-01-01', 'ch-01', 'calculus_upper', 'calculus', ['q-c1', 'q-c2']),
      makeLesson('les-06-01', 'ch-06', 'calculus_upper', 'calculus', ['q-c3']),
      makeLesson('les-11-01', 'ch-11', 'calculus_lower', 'calculus', ['q-c4']),
      makeLesson('les-13-01', 'ch-13', 'linear_algebra', 'linear', ['q-l1']),
      makeLesson('les-17-01', 'ch-17', 'linear_algebra', 'linear', ['q-l2']),
      makeLesson('les-22-01', 'ch-22', 'probability_stats', 'probability', ['q-p1']),
      makeLesson('les-24-01', 'ch-24', 'probability_stats', 'probability', ['q-p2']),
    ];

    const mistakesMap: Record<string, MistakeRecord> = {
      'q-l2': {
        id: 'q-l2',
        source: 'lesson_exercise',
        subject: 'linear',
        lessonId: 'les-17-01',
        chapterId: 'ch-17',
        chapterTitle: '特征值与特征向量',
        stemSummary: '实对称矩阵正交化',
        errorCause: 'strategy',
        wrongCount: 3,
        resolved: false,
        note: '',
        illusionFlag: true,
        fsrs: createInitialSchedule(1000),
        firstWrongAt: 1000,
        lastWrongAt: 2000,
        updatedAt: 2000,
      },
    };

    const quiz = buildBlindInterleavedQuiz(lessons, {}, mistakesMap, 8);
    expect(quiz).toHaveLength(8);
    // High-confidence illusion mistake surfaces first
    expect(quiz[0].exercise.id).toBe('q-l2');

    // Mixes all 3 exam subjects
    const subjects = new Set(quiz.map((q) => q.subject));
    expect(subjects.has('calculus')).toBe(true);
    expect(subjects.has('linear')).toBe(true);
    expect(subjects.has('probability')).toBe(true);

    // Zero consecutive questions from the same chapter
    for (let i = 1; i < quiz.length; i++) {
      expect(quiz[i].chapterId).not.toBe(quiz[i - 1].chapterId);
    }
  });
});
