/**
 * Pure, tested numerical helpers powering the 4 Interactive Visual Math Labs
 * (Taylor Polynomial Approximation, Riemann Sum & Tangent Line, 2x2 Matrix Linear
 * Transformation & Eigenvectors, and Normal / Student-t / Chi-Square Distributions).
 */

/* ============================================================================
 * 1. Taylor Polynomial Evaluator (sin, cos, exp, ln(1+x), order n = 1..9)
 * ========================================================================== */

export type TaylorFunctionId = 'sin' | 'cos' | 'exp' | 'ln1p';

export interface TaylorFunctionMeta {
  id: TaylorFunctionId;
  label: string;
  latex: string;
  defaultDomain: readonly [number, number];
  radiusNote: string;
}

export const TAYLOR_FUNCTIONS: Record<TaylorFunctionId, TaylorFunctionMeta> = {
  sin: {
    id: 'sin',
    label: '正弦函数 sin(x)',
    latex: '\\sin x',
    defaultDomain: [-Math.PI, Math.PI],
    radiusNote: '收敛半径 R = +∞（全局收敛，仅含奇次项）',
  },
  cos: {
    id: 'cos',
    label: '余弦函数 cos(x)',
    latex: '\\cos x',
    defaultDomain: [-Math.PI, Math.PI],
    radiusNote: '收敛半径 R = +∞（全局收敛，仅含偶次项）',
  },
  exp: {
    id: 'exp',
    label: '指数函数 e^x',
    latex: 'e^x',
    defaultDomain: [-2, 2],
    radiusNote: '收敛半径 R = +∞（各项系数均为正）',
  },
  ln1p: {
    id: 'ln1p',
    label: '对数函数 ln(1+x)',
    latex: '\\ln(1+x)',
    defaultDomain: [-0.85, 0.95],
    radiusNote: '收敛域 (-1, 1]（在 x = -1 处发散，高数高频考点！）',
  },
};

export interface TaylorSamplePoint {
  x: number;
  exact: number;
  approx: number;
  error: number;
}

export interface TaylorComparisonResult {
  fnId: TaylorFunctionId;
  order: number;
  xMin: number;
  xMax: number;
  points: TaylorSamplePoint[];
  maxError: number;
  maxErrorX: number;
  latex: string;
}

function factorial(n: number): number {
  let acc = 1;
  for (let i = 2; i <= n; i++) acc *= i;
  return acc;
}

export function evaluateExactFunction(fnId: TaylorFunctionId, x: number): number {
  switch (fnId) {
    case 'sin':
      return Math.sin(x);
    case 'cos':
      return Math.cos(x);
    case 'exp':
      return Math.exp(x);
    case 'ln1p':
      return x <= -1 ? Number.NaN : Math.log(1 + x);
  }
}

export function evaluateTaylorPolynomial(
  fnId: TaylorFunctionId,
  x: number,
  order: number,
): number {
  const n = Math.max(1, Math.min(9, Math.round(order)));
  let sum = 0;

  switch (fnId) {
    case 'sin': {
      for (let k = 0; 2 * k + 1 <= n; k++) {
        const power = 2 * k + 1;
        const sign = k % 2 === 0 ? 1 : -1;
        sum += (sign * Math.pow(x, power)) / factorial(power);
      }
      return sum;
    }
    case 'cos': {
      for (let k = 0; 2 * k <= n; k++) {
        const power = 2 * k;
        const sign = k % 2 === 0 ? 1 : -1;
        sum += (sign * Math.pow(x, power)) / factorial(power);
      }
      return sum;
    }
    case 'exp': {
      for (let k = 0; k <= n; k++) {
        sum += Math.pow(x, k) / factorial(k);
      }
      return sum;
    }
    case 'ln1p': {
      for (let k = 1; k <= n; k++) {
        const sign = k % 2 === 1 ? 1 : -1;
        sum += (sign * Math.pow(x, k)) / k;
      }
      return sum;
    }
  }
}

export function getTaylorLatex(fnId: TaylorFunctionId, order: number): string {
  const n = Math.max(1, Math.min(9, Math.round(order)));
  const terms: string[] = [];

  if (fnId === 'sin') {
    for (let k = 0; 2 * k + 1 <= n; k++) {
      const p = 2 * k + 1;
      const sign = k === 0 ? '' : k % 2 === 0 ? ' + ' : ' - ';
      terms.push(p === 1 ? 'x' : `${sign}\\frac{x^{${p}}}{${p}!}`);
    }
  } else if (fnId === 'cos') {
    for (let k = 0; 2 * k <= n; k++) {
      const p = 2 * k;
      const sign = k === 0 ? '' : k % 2 === 0 ? ' + ' : ' - ';
      terms.push(p === 0 ? '1' : `${sign}\\frac{x^{${p}}}{${p}!}`);
    }
  } else if (fnId === 'exp') {
    for (let k = 0; k <= n; k++) {
      if (k === 0) terms.push('1');
      else if (k === 1) terms.push(' + x');
      else terms.push(` + \\frac{x^{${k}}}{${k}!}`);
    }
  } else {
    for (let k = 1; k <= n; k++) {
      const sign = k === 1 ? '' : k % 2 === 1 ? ' + ' : ' - ';
      terms.push(k === 1 ? 'x' : `${sign}\\frac{x^{${k}}}{${k}}`);
    }
  }

  return `P_{${n}}(x) = ${terms.join('')}`;
}

export function sampleTaylorComparison(
  fnId: TaylorFunctionId,
  order: number,
  xMin?: number,
  xMax?: number,
  samples: number = 120,
): TaylorComparisonResult {
  const meta = TAYLOR_FUNCTIONS[fnId];
  const n = Math.max(1, Math.min(9, Math.round(order)));
  const lo = xMin ?? meta.defaultDomain[0];
  const hi = xMax ?? meta.defaultDomain[1];
  const count = Math.max(10, Math.min(400, Math.round(samples)));
  const points: TaylorSamplePoint[] = [];

  let maxError = 0;
  let maxErrorX = lo;

  for (let i = 0; i <= count; i++) {
    const x = lo + ((hi - lo) * i) / count;
    const exact = evaluateExactFunction(fnId, x);
    const approx = evaluateTaylorPolynomial(fnId, x, n);
    const error = Number.isFinite(exact) ? Math.abs(exact - approx) : 0;
    if (error > maxError) {
      maxError = error;
      maxErrorX = x;
    }
    points.push({ x, exact, approx, error });
  }

  return {
    fnId,
    order: n,
    xMin: lo,
    xMax: hi,
    points,
    maxError,
    maxErrorX,
    latex: getTaylorLatex(fnId, n),
  };
}

/* ============================================================================
 * 2. Riemann Sum, Definite Integral & Tangent Line Slope
 * ========================================================================== */

export type IntegralFunctionId = 'sinOffset' | 'quadratic' | 'gaussian';
export type RiemannMethod = 'left' | 'mid' | 'right';

export interface IntegralFunctionMeta {
  id: IntegralFunctionId;
  label: string;
  latex: string;
  derivativeLatex: string;
  defaultInterval: readonly [number, number];
}

export const INTEGRAL_FUNCTIONS: Record<IntegralFunctionId, IntegralFunctionMeta> = {
  sinOffset: {
    id: 'sinOffset',
    label: 'sin(x) + 1.2',
    latex: 'f(x) = \\sin x + 1.2',
    derivativeLatex: "f'(x) = \\cos x",
    defaultInterval: [0, Math.PI],
  },
  quadratic: {
    id: 'quadratic',
    label: '抛物线 x²',
    latex: 'f(x) = x^2',
    derivativeLatex: "f'(x) = 2x",
    defaultInterval: [0, 2],
  },
  gaussian: {
    id: 'gaussian',
    label: '高斯核 e^(-x²/2)',
    latex: 'f(x) = e^{-x^2/2}',
    derivativeLatex: "f'(x) = -x e^{-x^2/2}",
    defaultInterval: [-2, 2],
  },
};

export interface RiemannRectangle {
  x0: number;
  x1: number;
  sampleX: number;
  height: number;
  width: number;
}

export interface RiemannSumResult {
  fnId: IntegralFunctionId;
  method: RiemannMethod;
  a: number;
  b: number;
  partitions: number;
  dx: number;
  sum: number;
  exactArea: number;
  error: number;
  relativeError: number;
  rectangles: RiemannRectangle[];
}

export interface TangentLineResult {
  x0: number;
  y0: number;
  slope: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export function evaluateIntegralFunction(fnId: IntegralFunctionId, x: number): number {
  switch (fnId) {
    case 'sinOffset':
      return Math.sin(x) + 1.2;
    case 'quadratic':
      return x * x;
    case 'gaussian':
      return Math.exp(-0.5 * x * x);
  }
}

export function evaluateIntegralDerivative(fnId: IntegralFunctionId, x: number): number {
  switch (fnId) {
    case 'sinOffset':
      return Math.cos(x);
    case 'quadratic':
      return 2 * x;
    case 'gaussian':
      return -x * Math.exp(-0.5 * x * x);
  }
}

/** Composite Simpson's rule helper with guaranteed even partition count. */
export function compositeSimpson(
  fn: (x: number) => number,
  a: number,
  b: number,
  steps: number = 400,
): number {
  if (a === b) return 0;
  const n = Math.max(2, Math.round(steps / 2) * 2);
  const h = (b - a) / n;
  let sum = fn(a) + fn(b);
  for (let i = 1; i < n; i++) {
    const x = a + i * h;
    sum += (i % 2 === 0 ? 2 : 4) * fn(x);
  }
  return (h / 3) * sum;
}

export function computeExactIntegral(fnId: IntegralFunctionId, a: number, b: number): number {
  switch (fnId) {
    case 'sinOffset': {
      const antiderivative = (x: number) => -Math.cos(x) + 1.2 * x;
      return antiderivative(b) - antiderivative(a);
    }
    case 'quadratic':
      return (b * b * b - a * a * a) / 3;
    case 'gaussian':
      return compositeSimpson((x) => Math.exp(-0.5 * x * x), a, b, 1000);
  }
}

export function computeRiemannSum(
  fnId: IntegralFunctionId,
  a: number,
  b: number,
  partitions: number,
  method: RiemannMethod = 'mid',
): RiemannSumResult {
  const n = Math.max(4, Math.min(60, Math.round(partitions)));
  const dx = (b - a) / n;
  const rectangles: RiemannRectangle[] = [];
  let sum = 0;

  for (let i = 0; i < n; i++) {
    const x0 = a + i * dx;
    const x1 = x0 + dx;
    const sampleX = method === 'left' ? x0 : method === 'right' ? x1 : x0 + dx * 0.5;
    const height = evaluateIntegralFunction(fnId, sampleX);
    sum += height * dx;
    rectangles.push({ x0, x1, sampleX, height, width: dx });
  }

  const exactArea = computeExactIntegral(fnId, a, b);
  const error = Math.abs(sum - exactArea);
  const relativeError = Math.abs(exactArea) > 1e-12 ? error / Math.abs(exactArea) : 0;

  return {
    fnId,
    method,
    a,
    b,
    partitions: n,
    dx,
    sum,
    exactArea,
    error,
    relativeError,
    rectangles,
  };
}

export function computeTangentLine(
  fnId: IntegralFunctionId,
  x0: number,
  halfSpan: number = 0.8,
): TangentLineResult {
  const y0 = evaluateIntegralFunction(fnId, x0);
  const slope = evaluateIntegralDerivative(fnId, x0);
  const x1 = x0 - halfSpan;
  const y1 = y0 - slope * halfSpan;
  const x2 = x0 + halfSpan;
  const y2 = y0 + slope * halfSpan;
  return { x0, y0, slope, x1, y1, x2, y2 };
}

/* ============================================================================
 * 3. 2x2 Matrix Linear Transformation, Eigenvalues & Classification
 * ========================================================================== */

export interface Matrix2x2 {
  a: number;
  b: number;
  c: number;
  d: number;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface Eigenvector2D {
  eigenvalue: number;
  x: number;
  y: number;
}

export type MatrixClassification =
  | 'identity'
  | 'singular'
  | 'rotation'
  | 'reflection'
  | 'shear'
  | 'symmetric'
  | 'scaling'
  | 'general';

export interface Matrix2x2Analysis {
  matrix: Matrix2x2;
  det: number;
  trace: number;
  discriminant: number;
  hasRealEigenvalues: boolean;
  eigenvalues: number[];
  complexEigenvalues: { real: number; imag: number } | null;
  eigenvectors: Eigenvector2D[];
  isSymmetric: boolean;
  isOrthogonal: boolean;
  isSingular: boolean;
  classification: MatrixClassification;
  classificationLabel: string;
}

export const MATRIX_PRESETS: readonly { id: string; label: string; matrix: Matrix2x2 }[] = [
  { id: 'symmetric', label: '实对称拉伸', matrix: { a: 2, b: 1, c: 1, d: 2 } },
  {
    id: 'rotation',
    label: '45° 旋转矩阵',
    matrix: {
      a: Number(Math.SQRT1_2.toFixed(3)),
      b: Number((-Math.SQRT1_2).toFixed(3)),
      c: Number(Math.SQRT1_2.toFixed(3)),
      d: Number(Math.SQRT1_2.toFixed(3)),
    },
  },
  { id: 'shear', label: '水平剪切', matrix: { a: 1, b: 1.2, c: 0, d: 1 } },
  { id: 'singular', label: '秩1奇异投影', matrix: { a: 1.5, b: 1.5, c: 0.5, d: 0.5 } },
  { id: 'reflection', label: '镜面反射', matrix: { a: 0, b: 1, c: 1, d: 0 } },
];

export function transformPoint(m: Matrix2x2, x: number, y: number): Point2D {
  return {
    x: m.a * x + m.b * y,
    y: m.c * x + m.d * y,
  };
}

function normalizeVector(x: number, y: number): Point2D | null {
  const norm = Math.hypot(x, y);
  if (norm < 1e-10) return null;
  const nx = x / norm;
  const ny = y / norm;
  // Canonical orientation (prefer positive x, or positive y when x == 0)
  if (nx < -1e-9 || (Math.abs(nx) <= 1e-9 && ny < 0)) {
    return { x: -nx, y: -ny };
  }
  return { x: nx, y: ny };
}

function solveEigenvectorForLambda(m: Matrix2x2, lambda: number): Point2D | null {
  // Solve (A - lambda I) v = 0 using row with larger norm for numerical stability
  const r1 = { x: -m.b, y: m.a - lambda };
  const r2 = { x: m.d - lambda, y: -m.c };
  const n1 = Math.hypot(r1.x, r1.y);
  const n2 = Math.hypot(r2.x, r2.y);
  if (n1 >= n2) {
    return normalizeVector(r1.x, r1.y);
  }
  return normalizeVector(r2.x, r2.y);
}

export function analyzeMatrix2x2(m: Matrix2x2): Matrix2x2Analysis {
  const eps = 1e-6;
  const det = m.a * m.d - m.b * m.c;
  const trace = m.a + m.d;
  const discriminant = trace * trace - 4 * det;

  const isSingular = Math.abs(det) < eps;
  const isSymmetric = Math.abs(m.b - m.c) < eps;
  const isDiagonal = Math.abs(m.b) < eps && Math.abs(m.c) < eps;
  const isIdentity =
    Math.abs(m.a - 1) < eps && Math.abs(m.d - 1) < eps && isDiagonal;

  // Check A^T A == I within 1e-2 (supports rounded UI presets like 0.707)
  const ata11 = m.a * m.a + m.c * m.c;
  const ata22 = m.b * m.b + m.d * m.d;
  const ata12 = m.a * m.b + m.c * m.d;
  const isOrthogonal =
    Math.abs(ata11 - 1) < 1e-2 &&
    Math.abs(ata22 - 1) < 1e-2 &&
    Math.abs(ata12) < 1e-2;

  const isShear =
    !isDiagonal &&
    Math.abs(det - 1) < 1e-3 &&
    Math.abs(trace - 2) < 1e-3 &&
    (Math.abs(m.b) < eps || Math.abs(m.c) < eps);

  let classification: MatrixClassification;
  let classificationLabel: string;

  if (isSingular) {
    classification = 'singular';
    classificationLabel = '奇异矩阵（面积坍缩 det = 0，不可逆）';
  } else if (isIdentity) {
    classification = 'identity';
    classificationLabel = '单位恒等变换（保持平面不变）';
  } else if (isOrthogonal && det > 0) {
    classification = 'rotation';
    classificationLabel = '正交旋转变换（保长保面积，无实特征方向）';
  } else if (isOrthogonal && det < 0) {
    classification = 'reflection';
    classificationLabel = '正交镜面反射（det = -1，翻转定向）';
  } else if (isShear) {
    classification = 'shear';
    classificationLabel = '剪切变换（保面积 det = 1，不可对角化）';
  } else if (isDiagonal) {
    classification = 'scaling';
    classificationLabel = '坐标轴缩放变换（对角矩阵）';
  } else if (isSymmetric) {
    classification = 'symmetric';
    classificationLabel = '实对称矩阵（特征向量正交，必可正交对角化）';
  } else {
    classification = 'general';
    classificationLabel = '一般可逆线性变换';
  }

  const hasRealEigenvalues = discriminant >= -1e-9;
  const eigenvalues: number[] = [];
  const eigenvectors: Eigenvector2D[] = [];
  let complexEigenvalues: { real: number; imag: number } | null = null;

  if (hasRealEigenvalues) {
    const sqrtD = Math.sqrt(Math.max(0, discriminant));
    const l1 = (trace + sqrtD) / 2;
    const l2 = (trace - sqrtD) / 2;
    eigenvalues.push(l1, l2);

    if (Math.abs(l1 - l2) < 1e-7) {
      if (isDiagonal) {
        // Scalar matrix lambda * I: entire R^2 is eigenspace
        eigenvectors.push({ eigenvalue: l1, x: 1, y: 0 }, { eigenvalue: l1, x: 0, y: 1 });
      } else {
        // Defective / Jordan block (e.g. shear): only 1 linearly independent eigenvector
        const v = solveEigenvectorForLambda(m, l1);
        if (v) eigenvectors.push({ eigenvalue: l1, ...v });
      }
    } else {
      const v1 = solveEigenvectorForLambda(m, l1);
      const v2 = solveEigenvectorForLambda(m, l2);
      if (v1) eigenvectors.push({ eigenvalue: l1, ...v1 });
      if (v2) eigenvectors.push({ eigenvalue: l2, ...v2 });
    }
  } else {
    complexEigenvalues = {
      real: trace / 2,
      imag: Math.sqrt(-discriminant) / 2,
    };
  }

  return {
    matrix: m,
    det,
    trace,
    discriminant,
    hasRealEigenvalues,
    eigenvalues,
    complexEigenvalues,
    eigenvectors,
    isSymmetric,
    isOrthogonal,
    isSingular,
    classification,
    classificationLabel,
  };
}

export function sampleUnitCircleTransform(
  m: Matrix2x2,
  steps: number = 72,
): { original: Point2D[]; transformed: Point2D[] } {
  const count = Math.max(16, Math.min(360, Math.round(steps)));
  const original: Point2D[] = [];
  const transformed: Point2D[] = [];

  for (let i = 0; i <= count; i++) {
    const theta = (2 * Math.PI * i) / count;
    const x = Math.cos(theta);
    const y = Math.sin(theta);
    original.push({ x, y });
    transformed.push(transformPoint(m, x, y));
  }

  return { original, transformed };
}

/* ============================================================================
 * 4. Probability Distributions (Normal, Student-t, Chi-Square) & Tail Prob
 * ========================================================================== */

export type DistributionType = 'normal' | 'student-t' | 'chi-square';
export type TailMode = 'left' | 'right' | 'two-sided';

export interface DistributionParams {
  /** Normal mean μ (default 0) */
  mu?: number;
  /** Normal std σ > 0 (default 1) */
  sigma?: number;
  /** Degrees of freedom ν (Student-t) or k (Chi-square), default 5 */
  df?: number;
}

export interface DistributionPoint {
  x: number;
  pdf: number;
  cdf: number;
}

export interface DistributionCurveResult {
  type: DistributionType;
  points: DistributionPoint[];
  mean: number | null;
  variance: number | null;
  xMin: number;
  xMax: number;
}

// Lanczos approximation coefficients (g = 7, n = 9) — accurate to ~15 significant digits
const LANCZOS_COEFFS = [
  0.99999999999980993,
  676.5203681218851,
  -1259.1392167224028,
  771.32342877765313,
  -176.61502916214059,
  12.507343278686905,
  -0.13857109526572012,
  9.9843695780195716e-6,
  1.5056327351493116e-7,
];

export function logGamma(z: number): number {
  if (z < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  }
  const shifted = z - 1;
  let x = LANCZOS_COEFFS[0];
  for (let i = 1; i < LANCZOS_COEFFS.length; i++) {
    x += LANCZOS_COEFFS[i] / (shifted + i);
  }
  const t = shifted + 7.5;
  return 0.5 * Math.log(2 * Math.PI) + (shifted + 0.5) * Math.log(t) - t + Math.log(x);
}

export function gammaFn(z: number): number {
  return Math.exp(logGamma(z));
}

/** Error function erf(x) via Abramowitz & Stegun 7.1.26 (max abs error < 1.5e-7). */
export function erf(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const poly =
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
      t);
  return sign * (1 - poly * Math.exp(-ax * ax));
}

export function normalPdf(x: number, mu: number = 0, sigma: number = 1): number {
  const s = Math.max(1e-4, sigma);
  const z = (x - mu) / s;
  return Math.exp(-0.5 * z * z) / (s * Math.sqrt(2 * Math.PI));
}

export function normalCdf(x: number, mu: number = 0, sigma: number = 1): number {
  const s = Math.max(1e-4, sigma);
  const z = (x - mu) / (s * Math.SQRT2);
  return Math.min(1, Math.max(0, 0.5 * (1 + erf(z))));
}

export function studentTPdf(x: number, df: number = 5): number {
  const v = Math.max(1, df);
  const logCoeff = logGamma((v + 1) / 2) - logGamma(v / 2) - 0.5 * Math.log(v * Math.PI);
  return Math.exp(logCoeff - ((v + 1) / 2) * Math.log(1 + (x * x) / v));
}

export function studentTCdf(x: number, df: number = 5): number {
  const v = Math.max(1, df);
  if (x === 0) return 0.5;
  const absX = Math.abs(x);
  // Cauchy distribution exact closed-form for df === 1
  if (Math.abs(v - 1) < 1e-9) {
    return 0.5 + Math.atan(x) / Math.PI;
  }
  const steps = Math.min(800, Math.max(160, Math.ceil(absX * 40) * 2));
  const area = compositeSimpson((t) => studentTPdf(t, v), 0, absX, steps);
  const cdf = x > 0 ? 0.5 + area : 0.5 - area;
  return Math.min(1, Math.max(0, cdf));
}

export function chiSquarePdf(x: number, df: number = 5): number {
  const k = Math.max(1, df);
  if (x < 0) return 0;
  if (x === 0) {
    if (Math.abs(k - 2) < 1e-9) return 0.5;
    return k < 2 ? Number.POSITIVE_INFINITY : 0;
  }
  const halfK = k / 2;
  const logVal = (halfK - 1) * Math.log(x) - x / 2 - halfK * Math.log(2) - logGamma(halfK);
  return Math.exp(logVal);
}

export function chiSquareCdf(x: number, df: number = 5): number {
  const k = Math.max(1, df);
  if (x <= 0) return 0;
  // Exact closed-form special cases avoiding x -> 0 singularity
  if (Math.abs(k - 1) < 1e-9) {
    return Math.min(1, Math.max(0, erf(Math.sqrt(x / 2))));
  }
  if (Math.abs(k - 2) < 1e-9) {
    return Math.min(1, Math.max(0, 1 - Math.exp(-x / 2)));
  }
  // Smooth substitution x = u^2, dx = 2u du eliminates any singularity at 0 for all k > 1
  const halfK = k / 2;
  const logNorm = -halfK * Math.log(2) - logGamma(halfK);
  const upperU = Math.sqrt(x);
  const steps = Math.min(800, Math.max(200, Math.ceil(upperU * 40) * 2));
  const area = compositeSimpson(
    (u) => {
      if (u <= 0) return 0;
      const logIntegrand = Math.log(2) + (k - 1) * Math.log(u) - 0.5 * u * u + logNorm;
      return Math.exp(logIntegrand);
    },
    0,
    upperU,
    steps,
  );
  return Math.min(1, Math.max(0, area));
}

export function evaluateDistributionPdf(
  type: DistributionType,
  x: number,
  params: DistributionParams = {},
): number {
  switch (type) {
    case 'normal':
      return normalPdf(x, params.mu ?? 0, params.sigma ?? 1);
    case 'student-t':
      return studentTPdf(x, params.df ?? 5);
    case 'chi-square':
      return chiSquarePdf(x, params.df ?? 5);
  }
}

export function evaluateDistributionCdf(
  type: DistributionType,
  x: number,
  params: DistributionParams = {},
): number {
  switch (type) {
    case 'normal':
      return normalCdf(x, params.mu ?? 0, params.sigma ?? 1);
    case 'student-t':
      return studentTCdf(x, params.df ?? 5);
    case 'chi-square':
      return chiSquareCdf(x, params.df ?? 5);
  }
}

export function computeTailProbability(
  type: DistributionType,
  threshold: number,
  tail: TailMode,
  params: DistributionParams = {},
): number {
  if (tail === 'left') {
    return evaluateDistributionCdf(type, threshold, params);
  }
  if (tail === 'right') {
    return Math.min(1, Math.max(0, 1 - evaluateDistributionCdf(type, threshold, params)));
  }
  // Two-sided tail probability
  if (type === 'normal') {
    const mu = params.mu ?? 0;
    const dist = Math.abs(threshold - mu);
    const left = normalCdf(mu - dist, mu, params.sigma ?? 1);
    const right = 1 - normalCdf(mu + dist, mu, params.sigma ?? 1);
    return Math.min(1, Math.max(0, left + right));
  }
  if (type === 'student-t') {
    const dist = Math.abs(threshold);
    return Math.min(1, Math.max(0, 2 * (1 - studentTCdf(dist, params.df ?? 5))));
  }
  // Chi-square is asymmetric on [0, +inf); return right tail for non-negative critical value
  return Math.min(1, Math.max(0, 1 - chiSquareCdf(Math.max(0, threshold), params.df ?? 5)));
}

export function sampleDistributionCurve(
  type: DistributionType,
  params: DistributionParams = {},
  options?: { xMin?: number; xMax?: number; samples?: number },
): DistributionCurveResult {
  const samples = Math.max(20, Math.min(300, Math.round(options?.samples ?? 120)));

  let xMin: number;
  let xMax: number;
  let mean: number | null;
  let variance: number | null;

  if (type === 'normal') {
    const mu = params.mu ?? 0;
    const sigma = Math.max(0.1, params.sigma ?? 1);
    xMin = options?.xMin ?? mu - 4 * sigma;
    xMax = options?.xMax ?? mu + 4 * sigma;
    mean = mu;
    variance = sigma * sigma;
  } else if (type === 'student-t') {
    const df = Math.max(1, params.df ?? 5);
    xMin = options?.xMin ?? -5;
    xMax = options?.xMax ?? 5;
    mean = df > 1 ? 0 : null;
    variance = df > 2 ? df / (df - 2) : null;
  } else {
    const df = Math.max(1, params.df ?? 5);
    xMin = options?.xMin ?? 0.02;
    xMax = options?.xMax ?? Math.max(12, df + 4 * Math.sqrt(2 * df));
    mean = df;
    variance = 2 * df;
  }

  const points: DistributionPoint[] = [];
  for (let i = 0; i <= samples; i++) {
    const x = xMin + ((xMax - xMin) * i) / samples;
    const rawPdf = evaluateDistributionPdf(type, x, params);
    const pdf = Number.isFinite(rawPdf) ? rawPdf : 0;
    const cdf = evaluateDistributionCdf(type, x, params);
    points.push({ x, pdf, cdf });
  }

  return { type, points, mean, variance, xMin, xMax };
}

export interface CltHistogramBin {
  x0: number;
  x1: number;
  center: number;
  density: number;
  normalDensity: number;
}

/**
 * Deterministic seeded Central Limit Theorem sample-mean histogram vs N(mu, sigma^2/n).
 */
export function sampleCltHistogram(
  source: 'uniform' | 'exponential' | 'bernoulli',
  sampleSize: number,
  trials: number = 1200,
  binsCount: number = 24,
  seed: number = 2027,
): {
  bins: CltHistogramBin[];
  theoreticalMean: number;
  theoreticalStd: number;
  sampleMean: number;
  sampleStd: number;
} {
  const n = Math.max(1, Math.min(100, Math.round(sampleSize)));
  const m = Math.max(100, Math.min(5000, Math.round(trials)));
  let state = seed >>> 0;
  const rand = (): number => {
    state = (1664525 * state + 1013904223) >>> 0;
    return (state + 0.5) / 4294967296;
  };

  let mu: number;
  let variance: number;
  if (source === 'uniform') {
    mu = 0.5;
    variance = 1 / 12;
  } else if (source === 'exponential') {
    mu = 1;
    variance = 1;
  } else {
    mu = 0.35;
    variance = 0.35 * 0.65;
  }

  const means: number[] = new Array<number>(m);
  let total = 0;
  for (let t = 0; t < m; t++) {
    let s = 0;
    for (let i = 0; i < n; i++) {
      const u = rand();
      if (source === 'uniform') s += u;
      else if (source === 'exponential') s += -Math.log(Math.max(1e-9, 1 - u));
      else s += u < 0.35 ? 1 : 0;
    }
    const avg = s / n;
    means[t] = avg;
    total += avg;
  }

  const sampleMean = total / m;
  let sqSum = 0;
  for (let t = 0; t < m; t++) {
    const d = means[t] - sampleMean;
    sqSum += d * d;
  }
  const sampleStd = Math.sqrt(sqSum / m);
  const theoreticalStd = Math.sqrt(variance / n);

  const minX = Math.max(source === 'exponential' || source === 'bernoulli' ? 0 : -1, mu - 3.6 * theoreticalStd);
  const maxX = mu + 3.6 * theoreticalStd;
  const width = (maxX - minX) / binsCount;
  const counts = new Array<number>(binsCount).fill(0);

  for (const val of means) {
    const idx = Math.floor((val - minX) / width);
    if (idx >= 0 && idx < binsCount) {
      counts[idx] += 1;
    }
  }

  const bins: CltHistogramBin[] = counts.map((count, idx) => {
    const x0 = minX + idx * width;
    const x1 = x0 + width;
    const center = (x0 + x1) / 2;
    return {
      x0,
      x1,
      center,
      density: count / (m * width),
      normalDensity: normalPdf(center, mu, theoreticalStd),
    };
  });

  return {
    bins,
    theoreticalMean: mu,
    theoreticalStd,
    sampleMean,
    sampleStd,
  };
}
