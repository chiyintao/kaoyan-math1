/**
 * v3.0 Infinite Procedural Kaoyan Math I Calculation Engine.
 * Generates mathematically exact randomized problems across 12 core Math I categories
 * aligned with `GeneratorId` in `src/types/math.ts` and `curriculum_manifest.json` lessons,
 * with exact rational arithmetic, pure-LaTeX `answerLatex` (NO `$`), non-skipping steps,
 * and flexible expression answer verification.
 */

import type { GeneratedMathProblem, GeneratorId, MathSubject } from '@/types';

export type { GeneratorId };

export interface GeneratorMeta {
  id: GeneratorId;
  title: string;
  category: string;
  subject: MathSubject;
  math1Exclusive?: boolean;
  knowledgeNodeId: string;
  lessonIds: readonly string[];
  description: string;
}

export const GENERATOR_CATALOG: readonly GeneratorMeta[] = [
  {
    id: 'limit-taylor',
    title: '泰勒与等价无穷小求极限',
    category: '极限求值',
    subject: 'calculus',
    knowledgeNodeId: 'calc-limit',
    lessonIds: ['les-01-02'],
    description: '高数选填必考：精准识别加减抵消阶数，秒杀 0/0 型未定式',
  },
  {
    id: 'limit-one-inf',
    title: '1^∞ 型重要极限指数化',
    category: '重要极限',
    subject: 'calculus',
    knowledgeNodeId: 'calc-limit',
    lessonIds: ['les-01-03'],
    description: '经典三步法：改写为 e^{lim (u-1)v}，零失误拿下幂指极限',
  },
  {
    id: 'deriv-implicit',
    title: '隐函数求导与切线斜率',
    category: '导数与微分',
    subject: 'calculus',
    knowledgeNodeId: 'calc-deriv',
    lessonIds: ['les-02-02'],
    description: '方程两边对 x 求导或利用 -F_x/F_y 秒算曲线切线斜率',
  },
  {
    id: 'integral-symmetry',
    title: '对称区间奇偶消元定积分',
    category: '定积分技巧',
    subject: 'calculus',
    knowledgeNodeId: 'calc-int',
    lessonIds: ['les-05-02'],
    description: '在 [-a, a] 上先斩奇函数、再算偶函数或半圆几何面积',
  },
  {
    id: 'integral-parts',
    title: '分部积分与反常积分计算',
    category: '分部积分',
    subject: 'calculus',
    knowledgeNodeId: 'calc-int',
    lessonIds: ['les-04-02', 'les-05-02', 'les-05-03'],
    description: '强化指数多项式型分部积分与 [0,+∞) 伽马型反常积分基本功',
  },
  {
    id: 'ode-first-order',
    title: '一阶线性与二阶常系数 ODE',
    category: '微分方程',
    subject: 'calculus',
    knowledgeNodeId: 'calc-ode',
    lessonIds: ['les-06-01', 'les-06-02'],
    description: '积分因子法与特征方程法结合初值条件求特解函数值',
  },
  {
    id: 'space-plane-dist',
    title: '空间点到平面距离计算',
    category: '空间解析几何',
    subject: 'calculus',
    math1Exclusive: true,
    knowledgeNodeId: 'calc-space-geo',
    lessonIds: ['les-07-02'],
    description: '数一独有考点：法向量模长勾股数组合，精准计算空间距离',
  },
  {
    id: 'double-integral-polar',
    title: '圆域极坐标二重积分',
    category: '二重积分',
    subject: 'calculus',
    knowledgeNodeId: 'calc-double-int',
    lessonIds: ['les-09-02'],
    description: '圆域与扇形区域转极坐标，切记乘雅可比因子 r',
  },
  {
    id: 'series-radius',
    title: '幂级数收敛半径 R 计算',
    category: '无穷级数',
    subject: 'calculus',
    knowledgeNodeId: 'calc-series',
    lessonIds: ['les-12-02'],
    description: '比值法与缺项幂级数（含 x^{2n} 陷阱）收敛半径专项',
  },
  {
    id: 'matrix-det-adj',
    title: '伴随矩阵与逆矩阵行列式',
    category: '矩阵与行列式',
    subject: 'linear',
    knowledgeNodeId: 'lin-matrix',
    lessonIds: ['les-14-02'],
    description: '高频数乘提公因式 k^n 与 |A^*|=|A|^{n-1} 综合运算',
  },
  {
    id: 'eigen-symmetric',
    title: '2×2 实对称矩阵特征值',
    category: '特征值与对角化',
    subject: 'linear',
    knowledgeNodeId: 'lin-eigen',
    lessonIds: ['les-17-01', 'les-17-03'],
    description: '由迹与行列式快速口算整数特征值、矩阵平方迹与平移行列式',
  },
  {
    id: 'prob-expect-var',
    title: '期望、方差与协方差运算',
    category: '数字特征',
    subject: 'probability',
    knowledgeNodeId: 'prob-moments',
    lessonIds: ['les-22-01', 'les-22-02'],
    description: '严防 D(aX+bY+c) 平方系数与协方差交叉项符号陷阱',
  },
] as const;

/* ============================================================================
 * Exact Rational Arithmetic & Deterministic PRNG Helpers
 * ========================================================================== */

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

export function reduceFrac(num: number, den: number): { num: number; den: number } {
  if (den === 0) throw new Error('Denominator cannot be zero');
  if (num === 0) return { num: 0, den: 1 };
  const sign = den < 0 ? -1 : 1;
  const g = gcd(num, den);
  return {
    num: (sign * Math.trunc(num)) / g,
    den: Math.abs(Math.trunc(den)) / g,
  };
}

export function fracText(num: number, den: number = 1): string {
  const r = reduceFrac(num, den);
  if (r.den === 1) return String(r.num);
  return `${r.num}/${r.den}`;
}

export function fracLatex(num: number, den: number = 1): string {
  const r = reduceFrac(num, den);
  if (r.den === 1) return String(r.num);
  if (r.num < 0) {
    return `-\\frac{${Math.abs(r.num)}}{${r.den}}`;
  }
  return `\\frac{${r.num}}{${r.den}}`;
}

function isTerminatingDecimalDenominator(den: number): boolean {
  let d = Math.abs(den);
  while (d % 2 === 0) d /= 2;
  while (d % 5 === 0) d /= 5;
  return d === 1;
}

function buildRationalAcceptAnswers(num: number, den: number): string[] {
  const r = reduceFrac(num, den);
  const exact = fracText(r.num, r.den);
  const set = new Set<string>([exact, fracLatex(r.num, r.den)]);
  if (r.den !== 1 && isTerminatingDecimalDenominator(r.den)) {
    const dec = Number((r.num / r.den).toFixed(6)).toString();
    set.add(dec);
  }
  return Array.from(set);
}

function buildPiMultipleAnswer(
  num: number,
  den: number,
): { answer: string; answerLatex: string; acceptAnswers: string[] } {
  const r = reduceFrac(num, den);
  if (r.num === 0) {
    return { answer: '0', answerLatex: '0', acceptAnswers: ['0'] };
  }
  if (r.den === 1) {
    const answer = r.num === 1 ? 'pi' : r.num === -1 ? '-pi' : `${r.num}pi`;
    const answerLatex = r.num === 1 ? '\\pi' : r.num === -1 ? '-\\pi' : `${r.num}\\pi`;
    const accept = [answer, answerLatex, `${r.num}*pi`, `${r.num}π`];
    return { answer, answerLatex, acceptAnswers: Array.from(new Set(accept)) };
  }
  const absNum = Math.abs(r.num);
  const signStr = r.num < 0 ? '-' : '';
  const numPart = absNum === 1 ? 'pi' : `${absNum}pi`;
  const answer = `${signStr}${numPart}/${r.den}`;
  const answerLatex = `${signStr}\\frac{${absNum === 1 ? '' : absNum}\\pi}{${r.den}}`;
  const accept = new Set<string>([
    answer,
    `${r.num}/${r.den}pi`,
    `${r.num}/${r.den}*pi`,
    `${signStr}${absNum}*pi/${r.den}`,
    answerLatex,
  ]);
  if (isTerminatingDecimalDenominator(r.den)) {
    const dec = Number((r.num / r.den).toFixed(6)).toString();
    accept.add(`${dec}pi`);
    accept.add(`${dec}*pi`);
  }
  return { answer, answerLatex, acceptAnswers: Array.from(accept) };
}

function createPrng(seed: number): () => number {
  let state = (seed >>> 0) || 133791;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function pick<T>(rng: () => number, items: readonly T[]): T {
  const idx = Math.floor(rng() * items.length);
  return items[Math.min(items.length - 1, Math.max(0, idx))];
}

function coeffTerm(coeff: number, variable: string, isFirst: boolean = false): string {
  if (coeff === 0) return '';
  const absC = Math.abs(coeff);
  const body = variable ? (absC === 1 ? variable : `${absC}${variable}`) : String(absC);
  if (isFirst) {
    return coeff < 0 ? `-${body}` : body;
  }
  return coeff < 0 ? ` - ${body}` : ` + ${body}`;
}

function coeffFactor(coeff: number, variable: string): string {
  if (coeff === 1) return variable;
  if (coeff === -1) return `-${variable}`;
  return `${coeff}${variable}`;
}

/* ============================================================================
 * 12 Individual Math I Procedural Problem Generators (Non-Skipping Steps)
 * ========================================================================== */

function genLimitTaylor(rng: () => number, id: string): GeneratedMathProblem {
  const variant = pick(rng, [0, 1, 2] as const);

  if (variant === 0) {
    const a = pick(rng, [1, 2, 3, 4] as const);
    const b = pick(rng, [1, 2, 3, 4, 6] as const);
    const num = a * a * a;
    const den = 6 * b;
    const ax = coeffFactor(a, 'x');
    const bx3 = coeffFactor(b, 'x^3');
    return {
      id,
      generatorId: 'limit-taylor',
      category: '极限求值',
      subject: 'calculus',
      stem: `计算极限：$\\displaystyle\\lim_{x \\to 0} \\frac{${ax} - \\sin(${ax})}{${bx3}}$`,
      answer: fracText(num, den),
      answerLatex: fracLatex(num, den),
      acceptAnswers: buildRationalAcceptAnswers(num, den),
      hint: `令 $u = ${ax}$，利用三阶泰勒展开 $\\sin u = u - \\frac{u^3}{6} + o(u^3)$。`,
      steps: [
        `令 $u = ${ax} \\to 0$，分母为 $x^3$ 阶，故将 $\\sin(${ax})$ 展开至三阶：$\\sin(${ax}) = ${ax} - \\frac{(${ax})^3}{6} + o(x^3)$。`,
        `分子一次项精确抵消：$${ax} - \\sin(${ax}) = \\frac{${num}}{6}x^3 + o(x^3)$。`,
        `代入原极限消去 $x^3$：$\\displaystyle\\lim_{x \\to 0}\\frac{\\frac{${num}}{6}x^3 + o(x^3)}{${bx3}} = ${fracLatex(num, den)}$。`,
      ],
      knowledgeNodeId: 'calc-limit',
    };
  }

  if (variant === 1) {
    const a = pick(rng, [1, 2, 3, 4, 5] as const);
    const b = pick(rng, [1, 2, 3, 4] as const);
    const num = a * a;
    const den = 2 * b;
    const ax = coeffFactor(a, 'x');
    const bx2 = coeffFactor(b, 'x^2');
    return {
      id,
      generatorId: 'limit-taylor',
      category: '极限求值',
      subject: 'calculus',
      stem: `计算极限：$\\displaystyle\\lim_{x \\to 0} \\frac{e^{${ax}} - 1 - ${ax}}{${bx2}}$`,
      answer: fracText(num, den),
      answerLatex: fracLatex(num, den),
      acceptAnswers: buildRationalAcceptAnswers(num, den),
      hint: `对 $e^{${ax}}$ 展开到 $x^2$ 项：$e^u = 1 + u + \\frac{u^2}{2} + o(u^2)$。`,
      steps: [
        `由指数函数麦克劳林展开得 $e^{${ax}} = 1 + ${ax} + \\frac{(${ax})^2}{2} + o(x^2)$。`,
        `分子常数项与一次项相消：$e^{${ax}} - 1 - ${ax} = \\frac{${num}}{2}x^2 + o(x^2)$。`,
        `分子分母同除以 $x^2$ 取极限：$\\displaystyle\\frac{${num}}{2 \\times ${b}} = ${fracLatex(num, den)}$。`,
      ],
      knowledgeNodeId: 'calc-limit',
    };
  }

  const a = pick(rng, [1, 2, 3] as const);
  const b = pick(rng, [1, 2, 3, 4] as const);
  const num = a * a * a;
  const den = 2 * b;
  const ax = coeffFactor(a, 'x');
  const bx3 = coeffFactor(b, 'x^3');
  return {
    id,
    generatorId: 'limit-taylor',
    category: '极限求值',
    subject: 'calculus',
    stem: `计算极限：$\\displaystyle\\lim_{x \\to 0} \\frac{\\tan(${ax}) - \\sin(${ax})}{${bx3}}$`,
    answer: fracText(num, den),
    answerLatex: fracLatex(num, den),
    acceptAnswers: buildRationalAcceptAnswers(num, den),
    hint: `提取公因式：$\\tan u - \\sin u = \\tan u(1 - \\cos u) \\sim \\frac{1}{2}u^3$。`,
    steps: [
      `提取公因式化成乘积形式：$\\tan(${ax}) - \\sin(${ax}) = \\tan(${ax})(1 - \\cos(${ax}))$。`,
      `当 $x \\to 0$ 时，因式均为乘除关系可直接等价代换：$\\tan(${ax}) \\sim ${ax}$，$1 - \\cos(${ax}) \\sim \\frac{(${ax})^2}{2}$，故分子 $\\sim \\frac{${num}}{2}x^3$。`,
      `与分母 $${bx3}$ 比值取极限得 $\\displaystyle\\frac{${num}}{2 \\times ${b}} = ${fracLatex(num, den)}$。`,
    ],
    knowledgeNodeId: 'calc-limit',
  };
}

function genLimitOneInf(rng: () => number, id: string): GeneratedMathProblem {
  const variant = pick(rng, [0, 1] as const);
  let k: number;
  let stem: string;
  let hint: string;
  let steps: string[];

  if (variant === 0) {
    const a = pick(rng, [-3, -2, -1, 1, 2, 3, 4] as const);
    const b = pick(rng, [1, 2, 3] as const);
    const c = pick(rng, [-2, 1, 3] as const);
    k = a * b;
    const basePart = a > 0 ? `1 + \\frac{${a}}{x}` : `1 - \\frac{${Math.abs(a)}}{x}`;
    const expPart = `${coeffFactor(b, 'x')}${c > 0 ? ` + ${c}` : ` - ${Math.abs(c)}`}`;
    stem = `计算 $1^\\infty$ 型极限：$\\displaystyle\\lim_{x \\to \\infty} \\left(${basePart}\\right)^{${expPart}}$`;
    hint = `套用 $1^\\infty$ 三步法：$\\lim u^v = e^{\\lim (u - 1)v}$。`;
    steps = [
      `判别类型：当 $x \\to \\infty$ 时底数 $u \\to 1$、指数 $v \\to \\infty$，属 $1^\\infty$ 型未定式，且 $u - 1 = \\frac{${a}}{x}$。`,
      `计算指数部分极限：$\\displaystyle\\lim_{x \\to \\infty} \\frac{${a}}{x}(${expPart}) = \\lim_{x \\to \\infty}\\left(${a * b} + \\frac{${a * c}}{x}\\right) = ${k}$。`,
      `还原指数形式得原极限 $= e^{${k}}$。`,
    ];
  } else {
    const a = pick(rng, [1, 2, 3, 4] as const);
    const b = pick(rng, [a + 2, a + 4] as const);
    const c = pick(rng, [1, 2] as const);
    k = ((a + b) * c) / 2;
    const expFrac = c === 1 ? '\\frac{1}{x}' : `\\frac{${c}}{x}`;
    stem = `计算 $1^\\infty$ 型极限：$\\displaystyle\\lim_{x \\to 0} \\left(\\frac{e^{${coeffFactor(a, 'x')}} + e^{${coeffFactor(b, 'x')}}}{2}\\right)^{${expFrac}}$`;
    hint = `写出 $u - 1 = \\frac{(e^{${a}x}-1) + (e^{${b}x}-1)}{2}$，再利用 $e^{mx}-1 \\sim mx$。`;
    steps = [
      `当 $x \\to 0$ 时底数趋近 $1$、指数趋近 $\\infty$，属 $1^\\infty$ 型极限。`,
      `拆分底数减 $1$：$u - 1 = \\frac{(e^{${a}x}-1) + (e^{${b}x}-1)}{2} \\sim \\frac{${a}x + ${b}x}{2} = \\frac{${a + b}}{2}x$。`,
      `乘以指数取极限：$\\displaystyle\\lim_{x \\to 0} \\frac{${a + b}}{2}x \\cdot ${expFrac} = ${k}$，故原极限 $= e^{${k}}$。`,
    ];
  }

  const answer = k === 1 ? 'e' : `e^${k}`;
  const answerLatex = k === 1 ? 'e' : `e^{${k}}`;
  const accept = new Set<string>([answer, answerLatex, `e^(${k})`, `exp(${k})`]);
  if (k === 1) accept.add('e^1');
  if (k < 0) {
    accept.add(k === -1 ? '1/e' : `1/e^${Math.abs(k)}`);
  }

  return {
    id,
    generatorId: 'limit-one-inf',
    category: '重要极限',
    subject: 'calculus',
    stem,
    answer,
    answerLatex,
    acceptAnswers: Array.from(accept),
    hint,
    steps,
    knowledgeNodeId: 'calc-limit',
  };
}

function genDerivImplicit(rng: () => number, id: string): GeneratedMathProblem {
  const variant = pick(rng, [0, 1] as const);

  if (variant === 0) {
    const a = pick(rng, [1, 2, 3, 4] as const);
    const b = pick(rng, [-1, 1, 2, 3] as const);
    const c = pick(rng, [1, 2, 3] as const);
    const d = a + b + c;
    const fx = 2 * a + b;
    const fy = b + 2 * c;
    const num = -fx;
    const den = fy;
    const eq = `${coeffTerm(a, 'x^2', true)}${coeffTerm(b, 'xy')}${coeffTerm(c, 'y^2')} = ${d}`;
    return {
      id,
      generatorId: 'deriv-implicit',
      category: '导数与微分',
      subject: 'calculus',
      stem: `已知隐函数方程 $${eq}$，求曲线在点 $(1, 1)$ 处的切线斜率 $\\left.\\frac{dy}{dx}\\right|_{(1,1)}$。`,
      answer: fracText(num, den),
      answerLatex: fracLatex(num, den),
      acceptAnswers: buildRationalAcceptAnswers(num, den),
      hint: `令 $F(x,y) = ${eq.split('=')[0].trim()} - ${d}$，利用隐函数求导公式 $\\frac{dy}{dx} = -\\frac{F_x}{F_y}$。`,
      steps: [
        `先验证点 $(1,1)$ 在曲线上：$${a}(1)^2 + (${b})(1)(1) + ${c}(1)^2 = ${d}$。`,
        `求一阶偏导并在 $(1,1)$ 处取值：$F_x(1,1) = 2(${a})(1) + (${b})(1) = ${fx}$，$F_y(1,1) = (${b})(1) + 2(${c})(1) = ${fy} \\neq 0$。`,
        `由隐函数求导定理得切线斜率 $\\left.\\frac{dy}{dx}\\right|_{(1,1)} = -\\frac{${fx}}{${fy}} = ${fracLatex(num, den)}$。`,
      ],
      knowledgeNodeId: 'calc-deriv',
    };
  }

  const a = pick(rng, [1, 2, 3] as const);
  const b = pick(rng, [-3, -2, -1, 1, 2, 3] as const);
  const c = pick(rng, [1, 2, 3] as const);
  const x0 = pick(rng, [1, 2] as const);
  const rhs = 1 + b * x0;
  const num = -b;
  const den = a + c;
  const eq = `e^{${coeffFactor(a, 'y')}}${coeffTerm(b, 'x')}${coeffTerm(c, 'y')} = ${rhs}`;
  return {
    id,
    generatorId: 'deriv-implicit',
    category: '导数与微分',
    subject: 'calculus',
    stem: `由方程 $${eq}$ 确定隐函数 $y = y(x)$，求 $y'(${x0})$（已知 $y(${x0}) = 0$）。`,
    answer: fracText(num, den),
    answerLatex: fracLatex(num, den),
    acceptAnswers: buildRationalAcceptAnswers(num, den),
    hint: `方程两边对 $x$ 求导时注意链式法则 $(e^{${a}y})' = ${a}e^{${a}y} y'$，再代入 $x=${x0}, y=0$。`,
    steps: [
      `把 $y$ 视作 $x$ 的函数，方程两边对 $x$ 求导：$${a}e^{${coeffFactor(a, 'y')}} y' ${b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`} + ${c}y' = 0$。`,
      `代入 $x = ${x0}, y = 0$（此时 $e^0 = 1$）：$(${a} + ${c}) y'(${x0}) + (${b}) = 0$。`,
      `移项解得 $y'(${x0}) = ${fracLatex(num, den)}$。`,
    ],
    knowledgeNodeId: 'calc-deriv',
  };
}

function genIntegralSymmetry(rng: () => number, id: string): GeneratedMathProblem {
  const variant = pick(rng, [0, 1] as const);

  if (variant === 0) {
    const a = pick(rng, [1, 2, 3] as const);
    const p = pick(rng, [2, 3, 5] as const);
    const c = pick(rng, [1, 2, 3] as const);
    const d = pick(rng, [1, 2, 3, 4] as const);
    const num = 2 * c * a * a * a + 6 * d * a;
    const den = 3;
    return {
      id,
      generatorId: 'integral-symmetry',
      category: '定积分技巧',
      subject: 'calculus',
      stem: `计算对称区间定积分：$\\displaystyle\\int_{-${a}}^{${a}} \\left(${p}x^3 \\cos x + ${coeffFactor(c, 'x^2')} + ${d}\\right) dx$`,
      answer: fracText(num, den),
      answerLatex: fracLatex(num, den),
      acceptAnswers: buildRationalAcceptAnswers(num, den),
      hint: `先判断各项奇偶性：在 $[-${a}, ${a}]$ 上奇函数积分为 $0$，偶函数积分等于 $2\\int_0^{${a}}$。`,
      steps: [
        `区间 $[-${a}, ${a}]$ 关于原点对称；被积函数中 $${p}x^3 \\cos x$ 为奇函数，其积分为 $0$。`,
        `剩余偶函数部分折半加倍：$\\displaystyle 2\\int_0^{${a}} (${coeffFactor(c, 'x^2')} + ${d})\\,dx = 2\\left[\\frac{${c}}{3}x^3 + ${d}x\\right]_0^{${a}}$。`,
        `代入上下限化简：$2\\left(\\frac{${c * a * a * a}}{3} + ${d * a}\\right) = ${fracLatex(num, den)}$。`,
      ],
      knowledgeNodeId: 'calc-int',
    };
  }

  const R = pick(rng, [1, 2, 3, 4] as const);
  const p = pick(rng, [2, 3, 4] as const);
  const k = pick(rng, [1, 2, 3] as const);
  const piAns = buildPiMultipleAnswer(k * R * R, 2);
  const kPrefix = k === 1 ? '' : String(k);
  return {
    id,
    generatorId: 'integral-symmetry',
    category: '定积分技巧',
    subject: 'calculus',
    stem: `计算定积分：$\\displaystyle\\int_{-${R}}^{${R}} \\left(${p}x \\sin^2 x + ${kPrefix}\\sqrt{${R * R} - x^2}\\right) dx$`,
    answer: piAns.answer,
    answerLatex: piAns.answerLatex,
    acceptAnswers: piAns.acceptAnswers,
    hint: `$x\\sin^2 x$ 为奇函数直接消去，而 $\\int_{-R}^R \\sqrt{R^2 - x^2}\\,dx$ 几何意义是半径为 $R$ 的上半圆面积。`,
    steps: [
      `$${p}x \\sin^2 x$ 为奇函数，在对称区间 $[-${R}, ${R}]$ 上积分为 $0$。`,
      `$\\displaystyle\\int_{-${R}}^{${R}} \\sqrt{${R * R} - x^2}\\,dx$ 几何意义为半径 $R=${R}$ 的半圆面积 $\\frac{1}{2}\\pi R^2 = ${fracLatex(R * R, 2)}\\pi$。`,
      `乘以系数 $${k}$ 得原积分 $= ${piAns.answerLatex}$。`,
    ],
    knowledgeNodeId: 'calc-int',
  };
}

function genIntegralParts(rng: () => number, id: string): GeneratedMathProblem {
  const variant = pick(rng, [0, 1] as const);

  if (variant === 0) {
    const a = pick(rng, [1, 2, 3, 4, 6] as const);
    const k = pick(rng, [1, 2, 3] as const);
    const num = a;
    const den = k * k;
    const aPrefix = a === 1 ? '' : String(a);
    const kx = coeffFactor(k, 'x');
    return {
      id,
      generatorId: 'integral-parts',
      category: '分部积分',
      subject: 'calculus',
      stem: `计算反常积分：$\\displaystyle\\int_0^{+\\infty} ${aPrefix}x e^{-${kx}}\\,dx$`,
      answer: fracText(num, den),
      answerLatex: fracLatex(num, den),
      acceptAnswers: buildRationalAcceptAnswers(num, den),
      hint: `分部积分设 $u = x, dv = e^{-${kx}}dx$，或利用伽马公式 $\\int_0^{+\\infty} x^n e^{-kx}dx = \\frac{n!}{k^{n+1}}$。`,
      steps: [
        `利用分部积分（设 $u = x,\\, dv = e^{-${kx}}dx$）：$\\displaystyle\\int_0^{+\\infty} x e^{-${kx}}dx = \\left[-\\frac{x}{${k}}e^{-${kx}}\\right]_0^{+\\infty} + \\frac{1}{${k}}\\int_0^{+\\infty} e^{-${kx}}dx$。`,
        `由洛必达法则知 $\\lim_{x\\to+\\infty} x e^{-${kx}} = 0$，边界项为 $0$；剩余积分 $= \\frac{1}{${k}} \\cdot \\frac{1}{${k}} = \\frac{1}{${den}}$。`,
        `乘以系数 $${a}$ 得原反常积分 $= ${fracLatex(num, den)}$。`,
      ],
      knowledgeNodeId: 'calc-int',
    };
  }

  const a = pick(rng, [1, 2, 3, 4, 5] as const);
  const k = pick(rng, [1, 2, 3] as const);
  const num = a;
  const den = k * k;
  const upperLatex = k === 1 ? '1' : `\\frac{1}{${k}}`;
  const aPrefix = a === 1 ? '' : String(a);
  const kx = coeffFactor(k, 'x');
  return {
    id,
    generatorId: 'integral-parts',
    category: '分部积分',
    subject: 'calculus',
    stem: `计算定积分：$\\displaystyle\\int_0^{${upperLatex}} ${aPrefix}x e^{${kx}}\\,dx$`,
    answer: fracText(num, den),
    answerLatex: fracLatex(num, den),
    acceptAnswers: buildRationalAcceptAnswers(num, den),
    hint: `令 $u = ${kx}$ 换元化为 $\\int_0^1 u e^u du$，再用分部积分（经典结论 $\\int_0^1 u e^u du = 1$）。`,
    steps: [
      `作线性换元 $u = ${kx}$，则 $x = \\frac{u}{${k}},\\, dx = \\frac{du}{${k}}$，积分限化为 $0 \\to 1$。`,
      `使用分部积分：$\\frac{${a}}{${den}}\\int_0^1 u e^u du = \\frac{${a}}{${den}}\\left[(u - 1)e^u\\right]_0^1$。`,
      `代入上下限得 $\\frac{${a}}{${den}}(0 - (-1)) = ${fracLatex(num, den)}$。`,
    ],
    knowledgeNodeId: 'calc-int',
  };
}

function genOdeFirstOrder(rng: () => number, id: string): GeneratedMathProblem {
  const variant = pick(rng, [0, 1] as const);

  if (variant === 0) {
    const m = pick(rng, [1, 2] as const);
    const k = pick(rng, [1, 2, 3] as const);
    const c = pick(rng, [1, 2, 3, 4, 5] as const);
    const a = k * (m + 2);
    const num = k * Math.pow(2, m + 2) + (c - k);
    const den = 2;
    const xPow = m === 1 ? 'x' : `x^${m}`;
    const solPow = `x^${m + 1}`;
    const cMinusK = c - k;
    return {
      id,
      generatorId: 'ode-first-order',
      category: '微分方程',
      subject: 'calculus',
      stem: `已知一阶线性微分方程 $y' + \\frac{1}{x}y = ${a}${xPow}\\;(x > 0)$ 满足初值 $y(1) = ${c}$，求 $y(2)$。`,
      answer: fracText(num, den),
      answerLatex: fracLatex(num, den),
      acceptAnswers: buildRationalAcceptAnswers(num, den),
      hint: `方程两边同乘积分因子 $x$，左边直接凑成 $(x y)'$。`,
      steps: [
        `识别积分因子 $\\mu(x) = e^{\\int (1/x)dx} = x$，两边同乘 $x$ 得 $(xy)' = ${a}x^{${m + 1}}$。`,
        `两边积分得 $xy = ${k}x^{${m + 2}} + C$；代入初值 $y(1) = ${c}$ 解得 $C = ${cMinusK}$。`,
        `得到特解 $y(x) = ${k}${solPow} ${cMinusK >= 0 ? `+ \\frac{${cMinusK}}{x}` : `- \\frac{${Math.abs(cMinusK)}}{x}`}$，代入 $x=2$ 得 $y(2) = ${fracLatex(num, den)}$。`,
      ],
      knowledgeNodeId: 'calc-ode',
    };
  }

  const rootPairs: readonly [number, number][] = [
    [2, 1],
    [2, -1],
    [3, 1],
    [1, -1],
    [3, -1],
  ];
  const [r1, r2] = pick(rng, rootPairs);
  const c1 = pick(rng, [1, 2, 3] as const);
  const c2 = pick(rng, [-2, 1, 2, 3] as const);
  const p = -(r1 + r2);
  const q = r1 * r2;
  const y0 = c1 + c2;
  const dy0 = c1 * r1 + c2 * r2;

  const den = r2 < 0 ? Math.pow(2, -r2) : 1;
  const num = c1 * Math.pow(2, r1) * den + c2 * (r2 < 0 ? 1 : Math.pow(2, r2));

  const odeStr = `y''${coeffTerm(p, "y'")}${coeffTerm(q, 'y')} = 0`;
  return {
    id,
    generatorId: 'ode-first-order',
    category: '微分方程',
    subject: 'calculus',
    stem: `设 $y(x)$ 是二阶微分方程 $${odeStr}$ 满足 $y(0) = ${y0},\\; y'(0) = ${dy0}$ 的特解，求 $y(\\ln 2)$。`,
    answer: fracText(num, den),
    answerLatex: fracLatex(num, den),
    acceptAnswers: buildRationalAcceptAnswers(num, den),
    hint: `先写特征方程 $r^2${coeffTerm(p, 'r')}${coeffTerm(q, '')} = 0$ 求两实根，再代入初值定 $C_1, C_2$，利用 $e^{r\\ln 2} = 2^r$。`,
    steps: [
      `特征方程 $r^2${coeffTerm(p, 'r')}${coeffTerm(q, '')} = 0$ 的两实根为 $r_1 = ${r1},\\, r_2 = ${r2}$，故通解为 $y = C_1 e^{${r1}x} + C_2 e^{${r2}x}$。`,
      `由 $y(0)=C_1+C_2=${y0}$ 与 $y'(0)=${r1}C_1+(${r2})C_2=${dy0}$ 联立解得 $C_1 = ${c1},\\, C_2 = ${c2}$。`,
      `代入 $x = \\ln 2$ 并用 $e^{r\\ln 2} = 2^r$：$y(\\ln 2) = ${c1} \\cdot 2^{${r1}} + (${c2}) \\cdot 2^{${r2}} = ${fracLatex(num, den)}$。`,
    ],
    knowledgeNodeId: 'calc-ode',
  };
}

function genSpacePlaneDist(rng: () => number, id: string): GeneratedMathProblem {
  const quads: readonly [number, number, number, number][] = [
    [1, 2, 2, 3],
    [2, -2, 1, 3],
    [2, 3, 6, 7],
    [2, -6, 3, 7],
    [1, 4, 8, 9],
    [3, 4, 0, 5],
  ];
  const [A, B, C, L] = pick(rng, quads);
  const x0 = pick(rng, [-2, -1, 1, 2, 3] as const);
  const y0 = pick(rng, [-2, 0, 1, 2] as const);
  const z0 = pick(rng, [-1, 1, 2, 3] as const);
  let D = pick(rng, [-5, -3, -1, 2, 4, 6] as const);
  let numer = Math.abs(A * x0 + B * y0 + C * z0 + D);
  if (numer === 0) {
    D += L;
    numer = Math.abs(A * x0 + B * y0 + C * z0 + D);
  }

  const planeExpr = `${coeffTerm(A, 'x', true)}${coeffTerm(B, 'y')}${coeffTerm(C, 'z')}${coeffTerm(D, '')} = 0`;
  return {
    id,
    generatorId: 'space-plane-dist',
    category: '空间解析几何',
    subject: 'calculus',
    math1Exclusive: true,
    stem: `【数一专属】求空间点 $P(${x0}, ${y0}, ${z0})$ 到平面 $\\Pi: ${planeExpr}$ 的距离 $d$。`,
    answer: fracText(numer, L),
    answerLatex: fracLatex(numer, L),
    acceptAnswers: buildRationalAcceptAnswers(numer, L),
    hint: `套用点到平面距离公式 $d = \\frac{|Ax_0 + By_0 + Cz_0 + D|}{\\sqrt{A^2 + B^2 + C^2}}$。`,
    steps: [
      `读取平面法向量 $\\vec{n} = (${A}, ${B}, ${C})$，计算模长 $|\\vec{n}| = \\sqrt{(${A})^2 + (${B})^2 + (${C})^2} = ${L}$。`,
      `将点 $P(${x0}, ${y0}, ${z0})$ 代入平面方程左侧并取绝对值：$|${A}(${x0}) + (${B})(${y0}) + (${C})(${z0}) + (${D})| = ${numer}$。`,
      `代入距离公式得 $d = ${fracLatex(numer, L)}$。`,
    ],
    knowledgeNodeId: 'calc-space-geo',
  };
}

function genDoubleIntegralPolar(rng: () => number, id: string): GeneratedMathProblem {
  const variant = pick(rng, [0, 1, 2] as const);

  if (variant === 0) {
    const R = pick(rng, [1, 2, 3] as const);
    const k = pick(rng, [1, 2, 3, 4] as const);
    const piAns = buildPiMultipleAnswer(k * Math.pow(R, 4), 2);
    const kPrefix = k === 1 ? '' : String(k);
    return {
      id,
      generatorId: 'double-integral-polar',
      category: '二重积分',
      subject: 'calculus',
      stem: `计算二重积分：$\\displaystyle\\iint_{D} ${kPrefix}(x^2 + y^2)\\,dx\\,dy$，其中 $D: x^2 + y^2 \\le ${R * R}$。`,
      answer: piAns.answer,
      answerLatex: piAns.answerLatex,
      acceptAnswers: piAns.acceptAnswers,
      hint: `转为极坐标 $x^2+y^2 = r^2$，面积微元 $dx\\,dy = r\\,dr\\,d\\theta$（切勿漏乘雅可比因子 $r$）。`,
      steps: [
        `极坐标下整圆域对应 $0 \\le \\theta \\le 2\\pi,\\; 0 \\le r \\le ${R}$，被积函数乘以雅可比因子 $r$ 得 $${kPrefix}r^2 \\cdot r = ${kPrefix}r^3$。`,
        `分离变量化为累次积分：$\\displaystyle\\int_0^{2\\pi} d\\theta \\int_0^{${R}} ${kPrefix}r^3\\,dr = 2\\pi \\cdot ${k} \\cdot \\frac{${R}^4}{4}$。`,
        `化简约分得结果 $= ${piAns.answerLatex}$。`,
      ],
      knowledgeNodeId: 'calc-double-int',
    };
  }

  if (variant === 1) {
    const R = pick(rng, [1, 2, 3] as const);
    const k = pick(rng, [1, 2, 3] as const);
    const piAns = buildPiMultipleAnswer(2 * k * Math.pow(R, 3), 3);
    const kPrefix = k === 1 ? '' : String(k);
    return {
      id,
      generatorId: 'double-integral-polar',
      category: '二重积分',
      subject: 'calculus',
      stem: `计算二重积分：$\\displaystyle\\iint_{D} ${kPrefix}\\sqrt{x^2 + y^2}\\,dx\\,dy$，其中 $D: x^2 + y^2 \\le ${R * R}$。`,
      answer: piAns.answer,
      answerLatex: piAns.answerLatex,
      acceptAnswers: piAns.acceptAnswers,
      hint: `极坐标下 $\\sqrt{x^2+y^2} = r$，再乘面积微元中的 $r$ 得被积表达式 $r^2$。`,
      steps: [
        `令 $x = r\\cos\\theta,\\, y = r\\sin\\theta$，原积分化为 $\\displaystyle\\int_0^{2\\pi} d\\theta \\int_0^{${R}} ${kPrefix}r \\cdot r\\,dr$。`,
        `先算径向积分：$\\displaystyle\\int_0^{${R}} r^2\\,dr = \\frac{${R}^3}{3} = ${fracLatex(R * R * R, 3)}$。`,
        `再乘以极角积分 $2\\pi$ 与系数 $${k}$ 得 $${piAns.answerLatex}$。`,
      ],
      knowledgeNodeId: 'calc-double-int',
    };
  }

  const R = pick(rng, [2, 3, 4] as const);
  const k = pick(rng, [1, 2, 4] as const);
  const piAns = buildPiMultipleAnswer(k * Math.pow(R, 4), 8);
  const kPrefix = k === 1 ? '' : String(k);
  return {
    id,
    generatorId: 'double-integral-polar',
    category: '二重积分',
    subject: 'calculus',
    stem: `计算第一象限扇形域二重积分：$\\displaystyle\\iint_{D} ${kPrefix}(x^2 + y^2)\\,dx\\,dy$，其中 $D: x^2 + y^2 \\le ${R * R},\\; x \\ge 0,\\; y \\ge 0$。`,
    answer: piAns.answer,
    answerLatex: piAns.answerLatex,
    acceptAnswers: piAns.acceptAnswers,
    hint: `第一象限对应的极角范围是 $0 \\le \\theta \\le \\frac{\\pi}{2}$，而非 $2\\pi$。`,
    steps: [
      `确定第一象限极坐标限：$0 \\le \\theta \\le \\frac{\\pi}{2},\\; 0 \\le r \\le ${R}$，原式化为 $\\displaystyle\\int_0^{\\pi/2} d\\theta \\int_0^{${R}} ${kPrefix}r^3\\,dr$。`,
      `分别计算极角积分 $\\frac{\\pi}{2}$ 与径向积分 $${k} \\cdot \\frac{${R}^4}{4} = ${fracLatex(k * Math.pow(R, 4), 4)}$。`,
      `两者相乘化简得 $${piAns.answerLatex}$。`,
    ],
    knowledgeNodeId: 'calc-double-int',
  };
}

function genSeriesRadius(rng: () => number, id: string): GeneratedMathProblem {
  const variant = pick(rng, [0, 1, 2] as const);

  if (variant === 0) {
    const a = pick(rng, [2, 3, 4, 5] as const);
    const p = pick(rng, [1, 2] as const);
    const b = pick(rng, [1, 2, 3] as const);
    const nPow = p === 1 ? 'n' : 'n^2';
    return {
      id,
      generatorId: 'series-radius',
      category: '无穷级数',
      subject: 'calculus',
      stem: `求幂级数 $\\displaystyle\\sum_{n=1}^{\\infty} \\frac{${a}^n}{${nPow} + ${b}} x^n$ 的收敛半径 $R$。`,
      answer: fracText(1, a),
      answerLatex: fracLatex(1, a),
      acceptAnswers: buildRationalAcceptAnswers(1, a),
      hint: `该幂级数无缺项，直接算比值极限 $\\rho = \\lim_{n\\to\\infty} |a_{n+1}/a_n|$，再取倒数 $R = 1/\\rho$。`,
      steps: [
        `识别通项系数 $a_n = \\frac{${a}^n}{${nPow} + ${b}}$，该级数按 $x^n$ 完整排列无缺项。`,
        `计算相邻系数比值极限：$\\rho = \\displaystyle\\lim_{n\\to\\infty} \\left|\\frac{a_{n+1}}{a_n}\\right| = \\lim_{n\\to\\infty} ${a} \\cdot \\frac{${nPow}+${b}}{(n+1)^${p}+${b}} = ${a}$。`,
        `由收敛半径公式得 $R = \\frac{1}{\\rho} = ${fracLatex(1, a)}$。`,
      ],
      knowledgeNodeId: 'calc-series',
    };
  }

  if (variant === 1) {
    const a = pick(rng, [2, 3, 4, 5] as const);
    const c = pick(rng, [1, 2, 3] as const);
    return {
      id,
      generatorId: 'series-radius',
      category: '无穷级数',
      subject: 'calculus',
      stem: `求幂级数 $\\displaystyle\\sum_{n=1}^{\\infty} \\frac{n^2 + ${c}}{${a}^n} x^n$ 的收敛半径 $R$。`,
      answer: String(a),
      answerLatex: String(a),
      acceptAnswers: [String(a)],
      hint: `求 $\\rho = \\lim_{n\\to\\infty} |a_{n+1}/a_n| = \\frac{1}{${a}}$，再取倒数 $R = 1/\\rho$。`,
      steps: [
        `识别通项系数 $a_n = \\frac{n^2 + ${c}}{${a}^n}$，幂次连续为 $x^n$。`,
        `计算比值极限：$\\rho = \\displaystyle\\lim_{n\\to\\infty}\\frac{(n+1)^2+${c}}{${a}^{n+1}} \\cdot \\frac{${a}^n}{n^2+${c}} = \\frac{1}{${a}}$。`,
        `取倒数得收敛半径 $R = \\frac{1}{\\rho} = ${a}$。`,
      ],
      knowledgeNodeId: 'calc-series',
    };
  }

  const m = pick(rng, [2, 3, 4, 5] as const);
  const sq = m * m;
  return {
    id,
    generatorId: 'series-radius',
    category: '无穷级数',
    subject: 'calculus',
    stem: `【缺项陷阱】求缺项幂级数 $\\displaystyle\\sum_{n=1}^{\\infty} \\frac{n}{${sq}^n} x^{2n}$ 的收敛半径 $R$。`,
    answer: String(m),
    answerLatex: String(m),
    acceptAnswers: [String(m)],
    hint: `缺项级数切勿直接套公式 $1/\\rho$！应对通项 $u_n(x)$ 用达朗贝尔比值判别法 $\\lim |u_{n+1}/u_n| < 1$。`,
    steps: [
      `因仅含偶次幂 $x^{2n}$（缺奇次项），直接对通项 $u_n(x) = \\frac{n}{${sq}^n} x^{2n}$ 用比值判别法。`,
      `计算通项比值极限：$\\displaystyle\\lim_{n\\to\\infty} \\left|\\frac{u_{n+1}(x)}{u_n(x)}\\right| = \\lim_{n\\to\\infty} \\frac{n+1}{n} \\cdot \\frac{x^2}{${sq}} = \\frac{x^2}{${sq}}$。`,
      `令 $\\frac{x^2}{${sq}} < 1 \\iff |x| < ${m}$，故收敛半径 $R = ${m}$（切勿误答为 $${sq}$）。`,
    ],
    knowledgeNodeId: 'calc-series',
  };
}

function genMatrixDetAdj(rng: () => number, id: string): GeneratedMathProblem {
  const variant = pick(rng, [0, 1, 2] as const);

  if (variant === 0) {
    const n = pick(rng, [3, 4] as const);
    const d = pick(rng, [-3, -2, 2, 3, 4] as const);
    const k = pick(rng, [-2, 2, 3] as const);
    const num = Math.pow(k, n);
    const den = d;
    return {
      id,
      generatorId: 'matrix-det-adj',
      category: '矩阵与行列式',
      subject: 'linear',
      stem: `设 $A$ 为 $${n}$ 阶可逆矩阵，且 $|A| = ${d}$，求 $|${k} A^{-1}|$。`,
      answer: fracText(num, den),
      answerLatex: fracLatex(num, den),
      acceptAnswers: buildRationalAcceptAnswers(num, den),
      hint: `矩阵数乘提公因式要带阶数幂次：$|k B| = k^n |B|$，且 $|A^{-1}| = |A|^{-1}$。`,
      steps: [
        `由 $${n}$ 阶行列式数乘性质，每一行各提出公因子 $${k}$，得 $|${k} A^{-1}| = (${k})^{${n}} |A^{-1}| = ${num} |A^{-1}|$。`,
        `再由逆矩阵行列式公式 $|A^{-1}| = \\frac{1}{|A|} = \\frac{1}{${d}}$。`,
        `相乘化简得 $\\displaystyle\\frac{${num}}{${d}} = ${fracLatex(num, den)}$。`,
      ],
      knowledgeNodeId: 'lin-matrix',
    };
  }

  if (variant === 1) {
    const n = 3;
    const d = pick(rng, [-3, -2, 2, 3] as const);
    const k = pick(rng, [-2, 2] as const);
    const ans = Math.pow(k, n) * Math.pow(d, n - 1);
    return {
      id,
      generatorId: 'matrix-det-adj',
      category: '矩阵与行列式',
      subject: 'linear',
      stem: `设 $A$ 为 $3$ 阶方阵，$|A| = ${d}$，$A^*$ 为 $A$ 的伴随矩阵，求 $|${k} A^*|$。`,
      answer: String(ans),
      answerLatex: String(ans),
      acceptAnswers: [String(ans)],
      hint: `综合运用 $|k A^*| = k^n |A^*|$ 与伴随矩阵行列式公式 $|A^*| = |A|^{n-1}$。`,
      steps: [
        `因 $A^*$ 仍为 $3$ 阶方阵，先提数乘因子：$|${k} A^*| = (${k})^3 |A^*| = ${Math.pow(k, 3)} |A^*|$。`,
        `再由伴随矩阵行列式公式：$|A^*| = |A|^{3-1} = (${d})^2 = ${d * d}$。`,
        `两者相乘得 $|${k} A^*| = ${Math.pow(k, 3)} \\times ${d * d} = ${ans}$。`,
      ],
      knowledgeNodeId: 'lin-matrix',
    };
  }

  const n = 3;
  const d = pick(rng, [-2, 2, 3] as const);
  const m = pick(rng, [-3, 2, 4, 5] as const);
  const k = pick(rng, [2, -2] as const);
  const num = m;
  const den = Math.pow(k, n) * d;
  return {
    id,
    generatorId: 'matrix-det-adj',
    category: '矩阵与行列式',
    subject: 'linear',
    stem: `设 $A, B$ 均为 $3$ 阶方阵，$|A| = ${d},\\; |B| = ${m}$，求 $|(${k}A)^{-1} B|$。`,
    answer: fracText(num, den),
    answerLatex: fracLatex(num, den),
    acceptAnswers: buildRationalAcceptAnswers(num, den),
    hint: `拆分为 $|(${k}A)^{-1}| \\cdot |B| = \\frac{|B|}{(${k})^3 |A|}$。`,
    steps: [
      `由乘积行列式与逆矩阵性质：$|(${k}A)^{-1} B| = |(${k}A)^{-1}| \\cdot |B| = \\frac{|B|}{|${k}A|}$。`,
      `计算分母 $|${k}A| = (${k})^3 |A| = ${Math.pow(k, 3)} \\times (${d}) = ${den}$。`,
      `代入 $|B| = ${m}$ 并化简得 $${fracLatex(num, den)}$。`,
    ],
    knowledgeNodeId: 'lin-matrix',
  };
}

function genEigenSymmetric(rng: () => number, id: string): GeneratedMathProblem {
  const variant = pick(rng, [0, 1] as const);

  let a: number;
  let b: number;
  let d: number;
  let l1: number;
  let l2: number;

  if (variant === 0) {
    const m = pick(rng, [1, 2, 3, 4] as const);
    const k = pick(rng, [1, 2, 3, 4] as const);
    a = m;
    b = k;
    d = m;
    l1 = m + k;
    l2 = m - k;
  } else {
    d = pick(rng, [-2, -1, 0, 1, 2, 3] as const);
    a = d + 6;
    b = 4;
    l1 = d + 8;
    l2 = d - 2;
  }

  const askMode = pick(rng, ['max', 'traceSq', 'shiftDet'] as const);
  const matLatex = `\\begin{pmatrix} ${a} & ${b} \\\\ ${b} & ${d} \\end{pmatrix}`;

  if (askMode === 'max') {
    return {
      id,
      generatorId: 'eigen-symmetric',
      category: '特征值与对角化',
      subject: 'linear',
      stem: `已知 $2$ 阶实对称矩阵 $A = ${matLatex}$，求 $A$ 的最大特征值 $\\lambda_{\\max}$。`,
      answer: String(l1),
      answerLatex: String(l1),
      acceptAnswers: [String(l1)],
      hint: `利用特征多项式 $\\lambda^2 - \\operatorname{tr}(A)\\lambda + |A| = 0$，快速配凑两根之和与积。`,
      steps: [
        `计算迹 $\\operatorname{tr}(A) = ${a} + (${d}) = ${a + d}$，行列式 $|A| = (${a})(${d}) - ${b}^2 = ${a * d - b * b}$。`,
        `特征方程 $\\lambda^2 - (${a + d})\\lambda + (${a * d - b * b}) = 0$ 因式分解得 $(\\lambda - (${l1}))(\\lambda - (${l2})) = 0$。`,
        `两特征值为 $${l1}$ 与 $${l2}$，故最大特征值 $\\lambda_{\\max} = ${l1}$。`,
      ],
      knowledgeNodeId: 'lin-eigen',
    };
  }

  if (askMode === 'traceSq') {
    const trA = a + d;
    const detA = a * d - b * b;
    const ans = l1 * l1 + l2 * l2;
    return {
      id,
      generatorId: 'eigen-symmetric',
      category: '特征值与对角化',
      subject: 'linear',
      stem: `已知实对称矩阵 $A = ${matLatex}$，求 $\\operatorname{tr}(A^2)$（即两特征值的平方和 $\\lambda_1^2 + \\lambda_2^2$）。`,
      answer: String(ans),
      answerLatex: String(ans),
      acceptAnswers: [String(ans)],
      hint: `$\\operatorname{tr}(A^2) = \\lambda_1^2 + \\lambda_2^2 = (\\operatorname{tr} A)^2 - 2|A|$，无需开方求特征值即可速算。`,
      steps: [
        `计算 $\\operatorname{tr}(A) = ${a} + (${d}) = ${trA}$ 与 $|A| = (${a})(${d}) - ${b}^2 = ${detA}$。`,
        `由韦达定理知 $\\lambda_1 + \\lambda_2 = ${trA},\\; \\lambda_1\\lambda_2 = ${detA}$（特征值为 $${l1}, ${l2}$）。`,
        `因此 $\\operatorname{tr}(A^2) = (\\lambda_1 + \\lambda_2)^2 - 2\\lambda_1\\lambda_2 = (${trA})^2 - 2(${detA}) = ${ans}$。`,
      ],
      knowledgeNodeId: 'lin-eigen',
    };
  }

  const c = pick(rng, [1, 2, 3] as const);
  const ans = (l1 + c) * (l2 + c);
  return {
    id,
    generatorId: 'eigen-symmetric',
    category: '特征值与对角化',
    subject: 'linear',
    stem: `已知实对称矩阵 $A = ${matLatex}$，求 $|A + ${c}E|$。`,
    answer: String(ans),
    answerLatex: String(ans),
    acceptAnswers: [String(ans)],
    hint: `既可直接把主对角元各加 $${c}$ 算 $2\\times 2$ 行列式，也可用 $(\\lambda_1 + ${c})(\\lambda_2 + ${c})$ 交叉验算。`,
    steps: [
      `写出平移矩阵：$A + ${c}E = \\begin{pmatrix} ${a + c} & ${b} \\\\ ${b} & ${d + c} \\end{pmatrix}$。`,
      `按二阶行列式展开：$|A + ${c}E| = (${a + c})(${d + c}) - ${b}^2 = ${ans}$。`,
      `特征值交叉验算：$(${l1}+${c})(${l2}+${c}) = ${l1 + c} \\times ${l2 + c} = ${ans}$。`,
    ],
    knowledgeNodeId: 'lin-eigen',
  };
}

function genProbExpectVar(rng: () => number, id: string): GeneratedMathProblem {
  const variant = pick(rng, [0, 1, 2] as const);

  if (variant === 0) {
    const a = pick(rng, [2, 3, -2] as const);
    const b = pick(rng, [-3, -2, 2, 3] as const);
    const c = pick(rng, [1, 4, -5] as const);
    const v1 = pick(rng, [1, 2, 3, 4] as const);
    const v2 = pick(rng, [1, 2, 3, 5] as const);
    const ans = a * a * v1 + b * b * v2;
    const expr = `${coeffTerm(a, 'X', true)}${coeffTerm(b, 'Y')}${coeffTerm(c, '')}`;
    return {
      id,
      generatorId: 'prob-expect-var',
      category: '数字特征',
      subject: 'probability',
      stem: `设随机变量 $X, Y$ 相互独立，且 $D(X) = ${v1},\\; D(Y) = ${v2}$，求 $D(${expr})$。`,
      answer: String(ans),
      answerLatex: String(ans),
      acceptAnswers: [String(ans)],
      hint: `独立随机变量方差性质：$D(aX + bY + c) = a^2 D(X) + b^2 D(Y)$（常数项方差为 $0$，负系数平方变正）。`,
      steps: [
        `由方差平移不变性，常数项 $${c}$ 对方差无影响；又 $X, Y$ 独立，故 $\\operatorname{Cov}(X,Y) = 0$。`,
        `线性组合系数需平方提出：$D(${expr}) = (${a})^2 D(X) + (${b})^2 D(Y)$。`,
        `代入数值计算：$${a * a} \\times ${v1} + ${b * b} \\times ${v2} = ${ans}$。`,
      ],
      knowledgeNodeId: 'prob-moments',
    };
  }

  if (variant === 1) {
    const a = pick(rng, [1, 2, 3] as const);
    const b = pick(rng, [1, 2] as const);
    const v1 = pick(rng, [4, 5, 6] as const);
    const v2 = pick(rng, [3, 4, 5] as const);
    const cov = pick(rng, [-2, -1, 1, 2] as const);
    const ans = a * a * v1 + b * b * v2 - 2 * a * b * cov;
    const expr = `${coeffTerm(a, 'X', true)} - ${coeffFactor(b, 'Y')}`;
    return {
      id,
      generatorId: 'prob-expect-var',
      category: '数字特征',
      subject: 'probability',
      stem: `已知 $D(X) = ${v1},\\; D(Y) = ${v2},\\; \\operatorname{Cov}(X, Y) = ${cov}$，求 $D(${expr})$。`,
      answer: String(ans),
      answerLatex: String(ans),
      acceptAnswers: [String(ans)],
      hint: `相关变量方差展开：$D(aX - bY) = a^2 D(X) + b^2 D(Y) - 2ab\\operatorname{Cov}(X,Y)$。`,
      steps: [
        `因 $X, Y$ 存在协方差，展开时不可漏掉交叉项：$\\operatorname{Cov}(${a}X, -${b}Y) = -${a * b}\\operatorname{Cov}(X,Y)$。`,
        `代入方差展开公式：$D(${expr}) = (${a})^2 D(X) + (${b})^2 D(Y) - 2(${a})(${b})\\operatorname{Cov}(X,Y)$。`,
        `代入已知量：$${a * a}\\times ${v1} + ${b * b}\\times ${v2} - ${2 * a * b}\\times (${cov}) = ${ans}$。`,
      ],
      knowledgeNodeId: 'prob-moments',
    };
  }

  const a = pick(rng, [2, 3] as const);
  const b = pick(rng, [-2, -1, 1, 2] as const);
  const mu = pick(rng, [-1, 1, 2, 3] as const);
  const v = pick(rng, [1, 2, 3, 4] as const);
  const meanLin = a * mu + b;
  const varLin = a * a * v;
  const ans = varLin + meanLin * meanLin;
  const linExpr = `${coeffFactor(a, 'X')}${coeffTerm(b, '')}`;
  return {
    id,
    generatorId: 'prob-expect-var',
    category: '数字特征',
    subject: 'probability',
    stem: `已知 $E(X) = ${mu},\\; D(X) = ${v}$，求 $E\\left[(${linExpr})^2\\right]$。`,
    answer: String(ans),
    answerLatex: String(ans),
    acceptAnswers: [String(ans)],
    hint: `令 $Y = ${linExpr}$，先求 $E(Y)$ 与 $D(Y)$，再用核心公式 $E(Y^2) = D(Y) + [E(Y)]^2$。`,
    steps: [
      `令 $Y = ${linExpr}$，先由期望线性性算 $E(Y) = ${a}(${mu}) + (${b}) = ${meanLin}$。`,
      `再由方差性质算 $D(Y) = (${a})^2 D(X) = ${varLin}$。`,
      `套用二阶原点矩公式：$E(Y^2) = D(Y) + [E(Y)]^2 = ${varLin} + (${meanLin})^2 = ${ans}$。`,
    ],
    knowledgeNodeId: 'prob-moments',
  };
}

const GENERATOR_MAP: Record<GeneratorId, (rng: () => number, id: string) => GeneratedMathProblem> = {
  'limit-taylor': genLimitTaylor,
  'limit-one-inf': genLimitOneInf,
  'deriv-implicit': genDerivImplicit,
  'integral-symmetry': genIntegralSymmetry,
  'integral-parts': genIntegralParts,
  'ode-first-order': genOdeFirstOrder,
  'space-plane-dist': genSpacePlaneDist,
  'double-integral-polar': genDoubleIntegralPolar,
  'series-radius': genSeriesRadius,
  'matrix-det-adj': genMatrixDetAdj,
  'eigen-symmetric': genEigenSymmetric,
  'prob-expect-var': genProbExpectVar,
};

let genCounter = 0;

export function generateProblem(
  generatorId?: GeneratorId,
  seed?: number,
): GeneratedMathProblem {
  genCounter += 1;
  const effectiveSeed =
    seed !== undefined
      ? seed
      : ((Date.now() ^ (genCounter * 2654435761)) >>> 0) || genCounter;
  const rng = createPrng(effectiveSeed);

  const chosenId: GeneratorId =
    generatorId && GENERATOR_MAP[generatorId]
      ? generatorId
      : GENERATOR_CATALOG[Math.floor(rng() * GENERATOR_CATALOG.length)].id;

  const id = `gen-${chosenId}-${effectiveSeed.toString(36)}-${genCounter}`;
  return GENERATOR_MAP[chosenId](rng, id);
}

export function generateBatch(
  count: number,
  subjectOrId?: MathSubject | GeneratorId | 'all',
  seed?: number,
): GeneratedMathProblem[] {
  const safeCount = Math.max(1, Math.min(100, Math.round(count)));
  const baseSeed = seed !== undefined ? seed : Date.now() >>> 0;
  const rng = createPrng(baseSeed);

  let pool: readonly GeneratorMeta[];
  if (!subjectOrId || subjectOrId === 'all') {
    pool = GENERATOR_CATALOG;
  } else if (subjectOrId in GENERATOR_MAP) {
    pool = GENERATOR_CATALOG.filter((g) => g.id === subjectOrId);
  } else {
    pool = GENERATOR_CATALOG.filter((g) => g.subject === subjectOrId);
  }
  if (pool.length === 0) pool = GENERATOR_CATALOG;

  const results: GeneratedMathProblem[] = [];
  for (let i = 0; i < safeCount; i++) {
    const meta = pool[i % pool.length];
    const itemSeed = ((Math.floor(rng() * 0x7fffffff) + i * 7919) >>> 0) || i + 1;
    results.push(generateProblem(meta.id, itemSeed));
  }
  return results;
}

/* ============================================================================
 * Input Normalization & Safe Recursive-Descent Math Expression Evaluator
 * ========================================================================== */

export function normalizeMathInput(raw: string): string {
  let s = raw
    .trim()
    .replace(/\$/g, '')
    .replace(/\\left|\\right|\\displaystyle|\\,/g, '')
    .replace(/[－–—]/g, '-')
    .replace(/[＋]/g, '+')
    .replace(/[×·＊]/g, '*')
    .replace(/[÷／]/g, '/')
    .replace(/[（]/g, '(')
    .replace(/[）]/g, ')')
    .replace(/[πΠ]/g, 'pi')
    .replace(/\\pi/gi, 'pi')
    .replace(/\\frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, '(($1)/($2))')
    .replace(/\\sqrt\s*\{([^{}]+)\}/g, 'sqrt($1)')
    .replace(/e\^\{([^{}]+)\}/gi, 'e^($1)')
    .replace(/exp\s*\(([^()]+)\)/gi, 'e^($1)')
    .replace(/\s+/g, '')
    .toLowerCase();

  s = s
    .replace(/(\d)(pi|e|sqrt|\()/g, '$1*$2')
    .replace(/(\))(\d|pi|e|sqrt|\()/g, '$1*$2')
    .replace(/(pi)(\d|\()/g, '$1*$2');

  return s;
}

type Token =
  | { kind: 'num'; value: number }
  | { kind: 'op'; op: '+' | '-' | '*' | '/' | '^' }
  | { kind: 'fn'; name: 'sqrt' }
  | { kind: 'lparen' }
  | { kind: 'rparen' };

function tokenizeMathExpr(expr: string): Token[] | null {
  const tokens: Token[] = [];
  let i = 0;

  while (i < expr.length) {
    const ch = expr[i];
    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      tokens.push({ kind: 'op', op: ch });
      i += 1;
      continue;
    }
    if (ch === '(') {
      tokens.push({ kind: 'lparen' });
      i += 1;
      continue;
    }
    if (ch === ')') {
      tokens.push({ kind: 'rparen' });
      i += 1;
      continue;
    }
    if (expr.startsWith('pi', i)) {
      tokens.push({ kind: 'num', value: Math.PI });
      i += 2;
      continue;
    }
    if (expr.startsWith('sqrt', i)) {
      tokens.push({ kind: 'fn', name: 'sqrt' });
      i += 4;
      continue;
    }
    if (ch === 'e') {
      tokens.push({ kind: 'num', value: Math.E });
      i += 1;
      continue;
    }
    if ((ch >= '0' && ch <= '9') || ch === '.') {
      let end = i;
      let dots = 0;
      while (end < expr.length && ((expr[end] >= '0' && expr[end] <= '9') || expr[end] === '.')) {
        if (expr[end] === '.') dots += 1;
        end += 1;
      }
      if (dots > 1) return null;
      const val = Number(expr.slice(i, end));
      if (!Number.isFinite(val)) return null;
      tokens.push({ kind: 'num', value: val });
      i = end;
      continue;
    }
    return null;
  }

  return tokens;
}

function evaluateMathExpression(normalized: string): number | null {
  if (!normalized) return null;
  const tokens = tokenizeMathExpr(normalized);
  if (!tokens || tokens.length === 0) return null;

  let pos = 0;
  const peek = (): Token | undefined => tokens[pos];
  const consume = (): Token => tokens[pos++];

  const parseAddSub = (): number => {
    let left = parseMulDiv();
    while (true) {
      const t = peek();
      if (t?.kind === 'op' && (t.op === '+' || t.op === '-')) {
        consume();
        const right = parseMulDiv();
        left = t.op === '+' ? left + right : left - right;
      } else {
        break;
      }
    }
    return left;
  };

  const parseMulDiv = (): number => {
    let left = parseUnary();
    while (true) {
      const t = peek();
      if (t?.kind === 'op' && (t.op === '*' || t.op === '/')) {
        consume();
        const right = parseUnary();
        left = t.op === '*' ? left * right : left / right;
      } else {
        break;
      }
    }
    return left;
  };

  const parseUnary = (): number => {
    const t = peek();
    if (t?.kind === 'op' && (t.op === '+' || t.op === '-')) {
      consume();
      const val = parseUnary();
      return t.op === '-' ? -val : val;
    }
    return parsePower();
  };

  const parsePower = (): number => {
    const base = parsePrimary();
    const t = peek();
    if (t?.kind === 'op' && t.op === '^') {
      consume();
      const exponent = parseUnary();
      return Math.pow(base, exponent);
    }
    return base;
  };

  const parsePrimary = (): number => {
    const t = peek();
    if (!t) return Number.NaN;
    if (t.kind === 'num') {
      consume();
      return t.value;
    }
    if (t.kind === 'fn' && t.name === 'sqrt') {
      consume();
      const arg = parsePrimary();
      return Math.sqrt(arg);
    }
    if (t.kind === 'lparen') {
      consume();
      const val = parseAddSub();
      const next = peek();
      if (next?.kind !== 'rparen') return Number.NaN;
      consume();
      return val;
    }
    return Number.NaN;
  };

  const result = parseAddSub();
  if (pos !== tokens.length || !Number.isFinite(result)) return null;
  return result;
}

/**
 * Verifies user answer against exact accepted forms and numerical expression equivalence.
 */
export function checkGeneratedAnswer(
  problem: GeneratedMathProblem,
  userInput: string,
): boolean {
  const normUser = normalizeMathInput(userInput);
  if (!normUser) return false;

  const candidates = [problem.answer, ...problem.acceptAnswers];
  for (const cand of candidates) {
    if (normUser === normalizeMathInput(cand)) {
      return true;
    }
  }

  const expectedVal = evaluateMathExpression(normalizeMathInput(problem.answer));
  const userVal = evaluateMathExpression(normUser);
  if (expectedVal === null || userVal === null) return false;

  const tol = Math.max(1e-4, Math.abs(expectedVal) * 1e-4);
  return Math.abs(userVal - expectedVal) <= tol;
}
