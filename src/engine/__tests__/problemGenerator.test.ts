import katex from 'katex';
import { describe, expect, it } from 'vitest';
import { KNOWLEDGE_NODES } from '@/engine/knowledgeGraph';
import {
  checkGeneratedAnswer,
  fracLatex,
  fracText,
  gcd,
  generateBatch,
  generateProblem,
  GENERATOR_CATALOG,
  normalizeMathInput,
} from '@/engine/problemGenerator';

/** Extracts every inline `$...$` and display `$$...$$` LaTeX fragment from prose strings. */
function extractMathSegments(text: string): string[] {
  const segments: string[] = [];
  const regex = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const expr = (match[1] ?? match[2] ?? '').trim();
    if (expr) segments.push(expr);
  }
  return segments;
}

function assertValidKatex(expr: string, context: string): void {
  try {
    katex.renderToString(expr, { throwOnError: true, strict: 'ignore' });
  } catch (err) {
    throw new Error(
      `KaTeX compile failed in ${context} for expression "${expr}": ${err instanceof Error ? err.message : String(err)}`,
    );
  }
}

describe('problemGenerator — v2.0 Infinite Procedural Math I Engine', () => {
  it('provides exact rational helpers (gcd, fracText, fracLatex, normalizeMathInput)', () => {
    expect(gcd(18, 24)).toBe(6);
    expect(gcd(-15, 25)).toBe(5);
    expect(fracText(6, 4)).toBe('3/2');
    expect(fracText(-6, 3)).toBe('-2');
    expect(fracText(0, 7)).toBe('0');
    expect(fracLatex(6, 4)).toBe('\\frac{3}{2}');
    expect(fracLatex(-6, 4)).toBe('-\\frac{3}{2}');
    expect(normalizeMathInput('  3／2  ')).toBe('3/2');
    expect(normalizeMathInput('2π')).toBe('2*pi');
  });

  it('exposes all 12 Math I generators mapped to valid KnowledgeNodes', () => {
    expect(GENERATOR_CATALOG).toHaveLength(12);
    const validNodeIds = new Set(KNOWLEDGE_NODES.map((n) => n.id));
    for (const meta of GENERATOR_CATALOG) {
      expect(validNodeIds.has(meta.knowledgeNodeId)).toBe(true);
    }
    expect(GENERATOR_CATALOG.some((g) => g.id === 'space-plane-dist' && g.math1Exclusive)).toBe(true);
  });

  it('passes 120/120 trials (10 rounds × 12 generators) with 100% KaTeX throwOnError compilation & exact self-check', () => {
    let totalChecked = 0;
    let totalKatexExprs = 0;

    for (let round = 0; round < 10; round++) {
      for (let gIdx = 0; gIdx < GENERATOR_CATALOG.length; gIdx++) {
        const meta = GENERATOR_CATALOG[gIdx];
        const seed = (round + 1) * 9973 + (gIdx + 1) * 131;
        const problem = generateProblem(meta.id, seed);

        expect(problem.generatorId).toBe(meta.id);
        expect(problem.subject).toBe(meta.subject);
        expect(problem.knowledgeNodeId).toBe(meta.knowledgeNodeId);
        expect(problem.steps.length).toBeGreaterThanOrEqual(2);

        // 1. Self-verification of exact canonical answer & all acceptAnswers
        expect(checkGeneratedAnswer(problem, problem.answer)).toBe(true);
        for (const acc of problem.acceptAnswers) {
          expect(checkGeneratedAnswer(problem, acc)).toBe(true);
        }

        // 2. Reject an obviously wrong answer
        expect(checkGeneratedAnswer(problem, '99999999')).toBe(false);

        // 3. Compile standalone answerLatex with strict KaTeX throwOnError
        assertValidKatex(problem.answerLatex, `${meta.id}#${round}.answerLatex`);
        totalKatexExprs += 1;

        // 4. Compile EVERY inline/display math segment in stem, hint, and steps[]
        const proseFields: [string, string][] = [
          ['stem', problem.stem],
          ['hint', problem.hint],
          ...problem.steps.map((s, i): [string, string] => [`steps[${i}]`, s]),
        ];
        for (const [label, text] of proseFields) {
          const segs = extractMathSegments(text);
          expect(segs.length).toBeGreaterThan(0);
          for (const expr of segs) {
            assertValidKatex(expr, `${meta.id}#${round}.${label}`);
            totalKatexExprs += 1;
          }
        }

        totalChecked += 1;
      }
    }

    expect(totalChecked).toBe(120);
    expect(totalKatexExprs).toBeGreaterThan(600);
  });

  it('accepts equivalent decimals, LaTeX fractions, pi notation, and exponential forms', () => {
    const rationalProblem = {
      id: 't1',
      generatorId: 'limit-taylor',
      category: 'test',
      subject: 'calculus' as const,
      stem: '',
      answer: '3/2',
      answerLatex: '\\frac{3}{2}',
      acceptAnswers: ['3/2', '1.5'],
      hint: '',
      steps: [],
      knowledgeNodeId: 'calc-limit',
    };
    expect(checkGeneratedAnswer(rationalProblem, '1.5')).toBe(true);
    expect(checkGeneratedAnswer(rationalProblem, '6/4')).toBe(true);
    expect(checkGeneratedAnswer(rationalProblem, '\\frac{3}{2}')).toBe(true);
    expect(checkGeneratedAnswer(rationalProblem, '1.4')).toBe(false);

    const piProblem = {
      ...rationalProblem,
      answer: '9pi/2',
      answerLatex: '\\frac{9\\pi}{2}',
      acceptAnswers: ['9pi/2', '4.5pi'],
    };
    expect(checkGeneratedAnswer(piProblem, '4.5π')).toBe(true);
    expect(checkGeneratedAnswer(piProblem, '9/2*pi')).toBe(true);
    expect(checkGeneratedAnswer(piProblem, '\\frac{9\\pi}{2}')).toBe(true);
    expect(checkGeneratedAnswer(piProblem, '4pi')).toBe(false);

    const expProblem = {
      ...rationalProblem,
      answer: 'e^-2',
      answerLatex: 'e^{-2}',
      acceptAnswers: ['e^-2', '1/e^2'],
    };
    expect(checkGeneratedAnswer(expProblem, '1/e^2')).toBe(true);
    expect(checkGeneratedAnswer(expProblem, 'exp(-2)')).toBe(true);
    expect(checkGeneratedAnswer(expProblem, 'e^{-2}')).toBe(true);
    expect(checkGeneratedAnswer(expProblem, 'e^2')).toBe(false);
  });

  it('generates filtered batches by subject, generatorId, or all', () => {
    const linBatch = generateBatch(6, 'linear', 2027);
    expect(linBatch).toHaveLength(6);
    expect(linBatch.every((p) => p.subject === 'linear')).toBe(true);

    const singleGenBatch = generateBatch(5, 'double-integral-polar', 2027);
    expect(singleGenBatch).toHaveLength(5);
    expect(singleGenBatch.every((p) => p.generatorId === 'double-integral-polar')).toBe(true);

    const mixedBatch = generateBatch(12, 'all', 2027);
    expect(new Set(mixedBatch.map((p) => p.generatorId)).size).toBe(12);
  });
});
