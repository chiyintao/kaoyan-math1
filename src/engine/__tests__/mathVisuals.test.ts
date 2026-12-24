import { describe, expect, it } from 'vitest';
import {
  analyzeMatrix2x2,
  chiSquareCdf,
  chiSquarePdf,
  computeExactIntegral,
  computeRiemannSum,
  computeTailProbability,
  computeTangentLine,
  erf,
  evaluateExactFunction,
  evaluateTaylorPolynomial,
  getTaylorLatex,
  normalCdf,
  normalPdf,
  sampleCltHistogram,
  sampleDistributionCurve,
  sampleTaylorComparison,
  sampleUnitCircleTransform,
  studentTCdf,
  studentTPdf,
  transformPoint,
} from '@/engine/mathVisuals';

describe('mathVisuals — Lab 1: Taylor Polynomial Evaluator', () => {
  it('matches exact values at x = 0 and reduces error monotonically as order grows', () => {
    for (const fnId of ['sin', 'cos', 'exp', 'ln1p'] as const) {
      expect(evaluateTaylorPolynomial(fnId, 0, 5)).toBeCloseTo(evaluateExactFunction(fnId, 0), 12);
    }

    const sinOrder1 = sampleTaylorComparison('sin', 1);
    const sinOrder5 = sampleTaylorComparison('sin', 5);
    const sinOrder9 = sampleTaylorComparison('sin', 9);
    expect(sinOrder5.maxError).toBeLessThan(sinOrder1.maxError);
    expect(sinOrder9.maxError).toBeLessThan(sinOrder5.maxError);
    expect(sinOrder9.maxError).toBeLessThan(0.01);

    const expOrder9 = sampleTaylorComparison('exp', 9, -1, 1);
    expect(expOrder9.maxError).toBeLessThan(1e-6);

    const lnOrder7 = sampleTaylorComparison('ln1p', 7, -0.5, 0.5);
    expect(lnOrder7.maxError).toBeLessThan(2e-3);
  });

  it('produces valid KaTeX polynomial strings for all 4 functions', () => {
    expect(getTaylorLatex('sin', 5)).toBe('P_{5}(x) = x - \\frac{x^{3}}{3!} + \\frac{x^{5}}{5!}');
    expect(getTaylorLatex('cos', 4)).toBe('P_{4}(x) = 1 - \\frac{x^{2}}{2!} + \\frac{x^{4}}{4!}');
    expect(getTaylorLatex('exp', 3)).toBe('P_{3}(x) = 1 + x + \\frac{x^{2}}{2!} + \\frac{x^{3}}{3!}');
    expect(getTaylorLatex('ln1p', 3)).toBe('P_{3}(x) = x - \\frac{x^{2}}{2} + \\frac{x^{3}}{3}');
  });
});

describe('mathVisuals — Lab 2: Riemann Sum, Definite Integral & Tangent Line', () => {
  it('computes exact integrals accurately for sin(x)+1.2, x^2, and exp(-x^2/2)', () => {
    expect(computeExactIntegral('sinOffset', 0, Math.PI)).toBeCloseTo(2 + 1.2 * Math.PI, 10);
    expect(computeExactIntegral('quadratic', 0, 2)).toBeCloseTo(8 / 3, 10);
    // \int_{-2}^{2} e^{-x^2/2} dx = sqrt(2*pi) * erf(sqrt(2))
    const expectedGaussian = Math.sqrt(2 * Math.PI) * erf(Math.SQRT2);
    expect(computeExactIntegral('gaussian', -2, 2)).toBeCloseTo(expectedGaussian, 6);
  });

  it('converges as partition count N increases and midpoint outperforms left/right sums', () => {
    const leftCoarse = computeRiemannSum('quadratic', 0, 2, 4, 'left');
    const rightCoarse = computeRiemannSum('quadratic', 0, 2, 4, 'right');
    const midCoarse = computeRiemannSum('quadratic', 0, 2, 4, 'mid');
    const midFine = computeRiemannSum('quadratic', 0, 2, 60, 'mid');

    expect(leftCoarse.sum).toBeLessThan(leftCoarse.exactArea);
    expect(rightCoarse.sum).toBeGreaterThan(rightCoarse.exactArea);
    expect(midCoarse.error).toBeLessThan(leftCoarse.error);
    expect(midFine.error).toBeLessThan(midCoarse.error);
    expect(midFine.error).toBeLessThan(1e-3);
    expect(midFine.rectangles).toHaveLength(60);
  });

  it('computes exact tangent line slope and endpoints', () => {
    const tanQuad = computeTangentLine('quadratic', 1.5, 0.5);
    expect(tanQuad.y0).toBeCloseTo(2.25, 10);
    expect(tanQuad.slope).toBeCloseTo(3, 10);
    expect(tanQuad.y2 - tanQuad.y1).toBeCloseTo(3 * (tanQuad.x2 - tanQuad.x1), 10);

    const tanSin = computeTangentLine('sinOffset', 0, 1);
    expect(tanSin.slope).toBeCloseTo(1, 10);
  });
});

describe('mathVisuals — Lab 3: 2x2 Matrix Linear Transformation & Eigenvectors', () => {
  it('analyzes real symmetric matrix with exact orthogonal eigenvectors', () => {
    const analysis = analyzeMatrix2x2({ a: 2, b: 1, c: 1, d: 2 });
    expect(analysis.det).toBeCloseTo(3, 10);
    expect(analysis.trace).toBeCloseTo(4, 10);
    expect(analysis.isSymmetric).toBe(true);
    expect(analysis.classification).toBe('symmetric');
    expect(analysis.hasRealEigenvalues).toBe(true);
    expect(analysis.eigenvalues[0]).toBeCloseTo(3, 8);
    expect(analysis.eigenvalues[1]).toBeCloseTo(1, 8);
    expect(analysis.eigenvectors).toHaveLength(2);

    // Verify A v = lambda v and v1 · v2 = 0
    for (const ev of analysis.eigenvectors) {
      const av = transformPoint(analysis.matrix, ev.x, ev.y);
      expect(av.x).toBeCloseTo(ev.eigenvalue * ev.x, 8);
      expect(av.y).toBeCloseTo(ev.eigenvalue * ev.y, 8);
    }
    const dot =
      analysis.eigenvectors[0].x * analysis.eigenvectors[1].x +
      analysis.eigenvectors[0].y * analysis.eigenvectors[1].y;
    expect(dot).toBeCloseTo(0, 8);
  });

  it('classifies rotation, shear, singular, and reflection matrices accurately', () => {
    const rot = analyzeMatrix2x2({ a: 0, b: -1, c: 1, d: 0 });
    expect(rot.classification).toBe('rotation');
    expect(rot.hasRealEigenvalues).toBe(false);
    expect(rot.complexEigenvalues?.imag).toBeCloseTo(1, 8);

    const shear = analyzeMatrix2x2({ a: 1, b: 1.5, c: 0, d: 1 });
    expect(shear.classification).toBe('shear');
    expect(shear.det).toBeCloseTo(1, 8);
    expect(shear.eigenvectors).toHaveLength(1);
    expect(shear.eigenvectors[0].x).toBeCloseTo(1, 8);
    expect(shear.eigenvectors[0].y).toBeCloseTo(0, 8);

    const singular = analyzeMatrix2x2({ a: 2, b: 4, c: 1, d: 2 });
    expect(singular.isSingular).toBe(true);
    expect(singular.classification).toBe('singular');
    expect(singular.det).toBeCloseTo(0, 8);

    const refl = analyzeMatrix2x2({ a: 0, b: 1, c: 1, d: 0 });
    expect(refl.classification).toBe('reflection');
    expect(refl.det).toBeCloseTo(-1, 8);

    const circle = sampleUnitCircleTransform({ a: 2, b: 0, c: 0, d: 3 }, 36);
    expect(circle.original).toHaveLength(37);
    expect(circle.transformed[0]).toEqual({ x: 2, y: 0 });
  });
});

describe('mathVisuals — Lab 4: Probability Distributions & CLT', () => {
  it('computes Normal PDF, CDF, and standard 95% two-sided tail probability accurately', () => {
    expect(normalPdf(0, 0, 1)).toBeCloseTo(1 / Math.sqrt(2 * Math.PI), 8);
    expect(normalCdf(0, 0, 1)).toBeCloseTo(0.5, 7);
    expect(normalCdf(1.96, 0, 1)).toBeCloseTo(0.975, 3);
    expect(computeTailProbability('normal', 1.96, 'two-sided', { mu: 0, sigma: 1 })).toBeCloseTo(
      0.05,
      3,
    );
  });

  it('computes Student-t PDF & CDF accurately (Cauchy df=1 & convergence to Normal)', () => {
    // df = 1 is Cauchy: CDF(1) = 0.75
    expect(studentTCdf(0, 1)).toBeCloseTo(0.5, 8);
    expect(studentTCdf(1, 1)).toBeCloseTo(0.75, 8);
    // Symmetry: F(-x) + F(x) = 1
    expect(studentTCdf(-2.1, 5) + studentTCdf(2.1, 5)).toBeCloseTo(1, 8);
    // Known quantile: t_{0.025}(5) ≈ 2.5706 -> two-sided tail ≈ 0.05
    expect(computeTailProbability('student-t', 2.5706, 'two-sided', { df: 5 })).toBeCloseTo(
      0.05,
      3,
    );
    // Large df approaches standard normal
    expect(studentTPdf(0, 100)).toBeCloseTo(normalPdf(0, 0, 1), 2);
  });

  it('computes Chi-square PDF & CDF accurately across k = 1, 2, 5 without singularity errors', () => {
    expect(chiSquareCdf(0, 3)).toBe(0);
    // k = 2 is Exp(1/2): CDF(2) = 1 - e^-1
    expect(chiSquarePdf(0, 2)).toBeCloseTo(0.5, 8);
    expect(chiSquareCdf(2, 2)).toBeCloseTo(1 - Math.exp(-1), 7);
    // k = 1: P(chi^2_1 <= 3.8415) ≈ 0.95
    expect(chiSquareCdf(3.8415, 1)).toBeCloseTo(0.95, 3);
    // k = 5: P(chi^2_5 > 11.0705) ≈ 0.05
    expect(computeTailProbability('chi-square', 11.0705, 'right', { df: 5 })).toBeCloseTo(0.05, 3);

    const curve = sampleDistributionCurve('chi-square', { df: 6 }, { samples: 60 });
    expect(curve.mean).toBe(6);
    expect(curve.variance).toBe(12);
    expect(curve.points).toHaveLength(61);
  });

  it('simulates CLT sample means converging to theoretical mean and std', () => {
    const res = sampleCltHistogram('exponential', 25, 2000, 20, 42);
    expect(res.theoreticalMean).toBe(1);
    expect(res.theoreticalStd).toBeCloseTo(0.2, 8);
    expect(res.sampleMean).toBeCloseTo(1, 1);
    expect(res.sampleStd).toBeCloseTo(0.2, 1);
    expect(res.bins).toHaveLength(20);
  });
});
