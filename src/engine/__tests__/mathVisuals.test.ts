import { describe, expect, it } from 'vitest';
import {
  analyzeMatrix2x2,
  chiSquareCdf,
  chiSquarePdf,
  computeDoubleIntegralVisual,
  computeExactDelta,
  computeExactIntegral,
  computeRiemannSum,
  computeTailProbability,
  computeTangentLine,
  DOUBLE_INT_REGIONS,
  erf,
  evaluateDoubleIntIntegrand,
  evaluateExactFunction,
  evaluateLimitFunction,
  evaluateTaylorPolynomial,
  getTaylorLatex,
  isPointInDoubleIntRegion,
  LIMIT_FUNCTIONS,
  normalCdf,
  normalPdf,
  sampleCltHistogram,
  sampleDistributionCurve,
  sampleTaylorComparison,
  sampleUnitCircleTransform,
  simulateLimitEpsilonDelta,
  studentTCdf,
  studentTPdf,
  transformPoint,
} from '@/engine/mathVisuals';

describe('mathVisuals — Lab 1 (`taylor`): Taylor Polynomial Evaluator', () => {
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

describe('mathVisuals — Lab 2 (`integral`): Riemann Sum, Definite Integral & Tangent Line', () => {
  it('computes exact integrals accurately for sin(x)+1.2, x^2, and exp(-x^2/2)', () => {
    expect(computeExactIntegral('sinOffset', 0, Math.PI)).toBeCloseTo(2 + 1.2 * Math.PI, 10);
    expect(computeExactIntegral('quadratic', 0, 2)).toBeCloseTo(8 / 3, 10);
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

describe('mathVisuals — Lab 3 (`matrix-eigen`): 2x2 Matrix Transformation & Eigenvectors', () => {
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

    const singular = analyzeMatrix2x2({ a: 2, b: 4, c: 1, d: 2 });
    expect(singular.isSingular).toBe(true);
    expect(singular.classification).toBe('singular');

    const refl = analyzeMatrix2x2({ a: 0, b: 1, c: 1, d: 0 });
    expect(refl.classification).toBe('reflection');
    expect(refl.det).toBeCloseTo(-1, 8);

    const circle = sampleUnitCircleTransform({ a: 2, b: 0, c: 0, d: 3 }, 36);
    expect(circle.original).toHaveLength(37);
    expect(circle.transformed[0]).toEqual({ x: 2, y: 0 });
  });
});

describe('mathVisuals — Lab 4 (`prob-dist`): Probability Distributions & CLT', () => {
  it('computes Normal, Student-t, and Chi-square PDF/CDF/tail probabilities accurately', () => {
    expect(normalPdf(0, 0, 1)).toBeCloseTo(1 / Math.sqrt(2 * Math.PI), 8);
    expect(normalCdf(0, 0, 1)).toBeCloseTo(0.5, 7);
    expect(computeTailProbability('normal', 1.96, 'two-sided', { mu: 0, sigma: 1 })).toBeCloseTo(
      0.05,
      3,
    );

    expect(studentTCdf(1, 1)).toBeCloseTo(0.75, 8);
    expect(computeTailProbability('student-t', 2.5706, 'two-sided', { df: 5 })).toBeCloseTo(
      0.05,
      3,
    );
    expect(studentTPdf(0, 100)).toBeCloseTo(normalPdf(0, 0, 1), 2);

    expect(chiSquarePdf(0, 2)).toBeCloseTo(0.5, 8);
    expect(chiSquareCdf(2, 2)).toBeCloseTo(1 - Math.exp(-1), 7);
    expect(chiSquareCdf(3.8415, 1)).toBeCloseTo(0.95, 3);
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

describe('mathVisuals — Lab 5 (`limit-eps`): Interactive ε-δ Neighborhood Simulator', () => {
  it('computes exact δ(ε) for quadratic and sin(x)/x and returns null for jump discontinuity', () => {
    // x^2 at x0 = 1: exact delta(0.21) = sqrt(1.21) - 1 = 0.1
    const dQuad = computeExactDelta('quadratic', 0.21);
    expect(dQuad).toBeCloseTo(0.1, 10);

    // sin(x)/x at x0 = 0: check 1 - sin(d)/d == eps
    const eps = 0.15;
    const dSinc = computeExactDelta('sinx_over_x', eps)!;
    expect(dSinc).toBeGreaterThan(0);
    expect(1 - Math.sin(dSinc) / dSinc).toBeCloseTo(eps, 8);
    expect(Number.isNaN(evaluateLimitFunction('sinx_over_x', 0))).toBe(true);

    // Jump discontinuity has no two-sided limit -> null delta
    expect(computeExactDelta('jump_piecewise', 0.2)).toBeNull();
    expect(LIMIT_FUNCTIONS.jump_piecewise.leftLimit).toBe(1);
    expect(LIMIT_FUNCTIONS.jump_piecewise.rightLimit).toBe(2);
  });

  it('detects when points inside δ-band stay inside vs escape the ε-band', () => {
    // Valid delta for sin(x)/x -> all points inside band
    const validSim = simulateLimitEpsilonDelta('sinx_over_x', 0.15);
    expect(validSim.limitExists).toBe(true);
    expect(validSim.allPointsInsideBand).toBe(true);
    expect(validSim.insideRatio).toBe(1);

    // Overly large userDelta for x^2 -> points escape epsilon band
    const tooWide = simulateLimitEpsilonDelta('quadratic', 0.1, 0.8);
    expect(tooWide.allPointsInsideBand).toBe(false);
    expect(tooWide.insideRatio).toBeLessThan(1);

    // Jump discontinuity -> right side escapes (L^- - eps, L^- + eps)
    const jumpSim = simulateLimitEpsilonDelta('jump_piecewise', 0.2, 0.3);
    expect(jumpSim.limitExists).toBe(false);
    expect(jumpSim.allPointsInsideBand).toBe(false);
    expect(jumpSim.insideRatio).toBeLessThan(0.7);
  });
});

describe('mathVisuals — Lab 6 (`double-int`): 2D Integration Region & Polar/Cartesian Slices', () => {
  it('checks region membership and integrand evaluation accurately across all 4 regions', () => {
    expect(isPointInDoubleIntRegion('rectangle', 1.5, 0.8)).toBe(true);
    expect(isPointInDoubleIntRegion('rectangle', 1.5, 1.2)).toBe(false);
    expect(isPointInDoubleIntRegion('triangle', 1.5, 1.0)).toBe(true);
    expect(isPointInDoubleIntRegion('triangle', 1.0, 1.5)).toBe(false);
    expect(isPointInDoubleIntRegion('quarter_disk', 1, 1)).toBe(true);
    expect(isPointInDoubleIntRegion('quarter_disk', 1.8, 1.8)).toBe(false);
    expect(isPointInDoubleIntRegion('annulus', 0.5, 0.5)).toBe(false); // r^2 = 0.5 < 1
    expect(isPointInDoubleIntRegion('annulus', 1.0, 1.0)).toBe(true); // r^2 = 2 in [1,4]
    expect(evaluateDoubleIntIntegrand('annulus', 1, 2)).toBe(5);
  });

  it('converges to exact area & integral across X-type, Y-type, and Polar modes for all 4 regions', () => {
    const regions = Object.keys(DOUBLE_INT_REGIONS) as (keyof typeof DOUBLE_INT_REGIONS)[];

    for (const regionId of regions) {
      for (const mode of ['x-type', 'y-type', 'polar'] as const) {
        const res = computeDoubleIntegralVisual(regionId, mode, 30);
        expect(res.approxArea).toBeCloseTo(res.exactArea, 1);
        expect(res.approxIntegral).toBeCloseTo(res.exactIntegral, 1);
        expect(res.boundaryPolyline.length).toBeGreaterThanOrEqual(4);
        expect(res.iteratedIntegralLatex.length).toBeGreaterThan(5);

        if (mode === 'polar') {
          expect(res.polarCells.length).toBeGreaterThan(0);
          expect(res.cartesianSlices).toHaveLength(0);
        } else {
          expect(res.cartesianSlices.length).toBeGreaterThan(0);
          expect(res.polarCells).toHaveLength(0);
        }
      }
    }

    // Specifically verify polar Jacobian r*dr*dtheta on annulus gives high precision
    const annulusPolar = computeDoubleIntegralVisual('annulus', 'polar', 24);
    expect(annulusPolar.exactIntegral).toBeCloseTo((15 * Math.PI) / 8, 10);
    expect(annulusPolar.integralError).toBeLessThan(0.05);
  });
});
