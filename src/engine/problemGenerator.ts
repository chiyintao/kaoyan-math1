/**
 * v2.0 Infinite Procedural Kaoyan Math I Calculation Engine.
 * Generates mathematically exact randomized problems across 12 core Math I categories
 * with rational arithmetic, KaTeX-safe derivations, and flexible answer verification.
 */

import type { GeneratedMathProblem, MathSubject } from '@/types';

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

export interface GeneratorMeta {
  id: GeneratorId;
  title: string;
  category: string;
  subject: MathSubject;
  math1Exclusive?: boolean;
  knowledgeNodeId: string;
  description: string;
}

export const GENERATOR_CATALOG: readonly GeneratorMeta[] = [
  {
    id: 'limit-taylor',
    title: '泰勒与等价无穷小求极限',
    category: '极限求值',
    subject: 'calculus',
    knowledgeNodeId: 'calc-limit',
    description: '高数选填必考：精准识别加减抵消阶数，秒杀 0/0 型未定式',
  },
  {
    id: 'limit-one-inf',
    title: '1^∞ 型重要极限指数化',
    category: '重要极限',
    subject: 'calculus',
    knowledgeNodeId: 'calc-limit',
    description: '经典三步法：改写为 e^{lim (u-1)v}，零失误拿下幂指极限',
  },
  {
    id: 'deriv-implicit',
    title: '隐函数求导与切线斜率',
    category: '导数与微分',
    subject: 'calculus',
    knowledgeNodeId: 'calc-deriv',
    description: '方程两边对 x 求导或利用 -F_x/F_y 秒算曲线切线斜率',
  },
  {
    id: 'integral-symmetry',
    title: '对称区间奇偶消元定积分',
    category: '定积分技巧',
    subject: 'calculus',
    knowledgeNodeId: 'calc-int',
    description: '在 [-a, a] 上先斩奇函数、再算偶函数或半圆几何面积',
  },
  {
    id: 'integral-parts',
    title: '分部积分与反常积分计算',
    category: '分部积分',
    subject: 'calculus',
    knowledgeNodeId: 'calc-int',
    description: '强化指数多项式型分部积分与 [0,+∞) 伽马型反常积分基本功',
  },
  {
    id: 'ode-first-order',
    title: '一阶线性与二阶常系数 ODE',
    category: '微分方程',
    subject: 'calculus',
    knowledgeNodeId: 'calc-ode',
    description: '积分因子法与特征方程法结合初值条件求特解函数值',
  },
  {
    id: 'space-plane-dist',
    title: '空间点到平面距离计算',
    category: '空间解析几何',
    subject: 'calculus',
    math1Exclusive: true,
    knowledgeNodeId: 'calc-space-geo',
    description: '数一独有考点：法向量模长勾股数组合，精准计算空间距离',
  },
  {
    id: 'double-integral-polar',
    title: '圆域极坐标二重积分',
    category: '二重积分',
    subject: 'calculus',
    knowledgeNodeId: 'calc-double-int',
    description: '圆域与扇形区域转极坐标，切记乘雅可比因子 r',
  },
  {
    id: 'series-radius',
    title: '幂级数收敛半径 R 计算',
    category: '无穷级数',
    subject: 'calculus',
    knowledgeNodeId: 'calc-series',
    description: '比值法与缺项幂级数（含 x^{2n} 陷阱）收敛半径专项',
  },
  {
    id: 'matrix-det-adj',
    title: '伴随矩阵与逆矩阵行列式',
    category: '矩阵与行列式',
    subject: 'linear',
    knowledgeNodeId: 'lin-matrix',
    description: '高频数乘提公因式 k^n 与 |A^*|=|A|^{n-1} 综合运算',
  },
  {
    id: 'eigen-symmetric',
    title: '2×2 实对称矩阵特征值',
    category: '特征值与对角化',
    subject: 'linear',
    knowledgeNodeId: 'lin-eigen',
    description: '由迹与行列式快速口算整数特征值、矩阵平方迹与平移行列式',
  },
  {
    id: 'prob-expect-var',
    title: '期望、方差与协方差运算',
    category: '数字特征',
    subject: 'probability',
    knowledgeNodeId: 'prob-moments',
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
 * 12 Individual Math I Procedural Problem Generators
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
        `令 $u = ${ax} \\to 0$，由麦克劳林公式得 $\\sin(${ax}) = ${ax} - \\frac{(${ax})^3}{6} + o(x^3)$。`,
        `分子化简：$${ax} - \\sin(${ax}) = \\frac{${num}}{6}x^3 + o(x^3)$。`,
        `代入原极限：$\\displaystyle\\lim_{x \\to 0}\\frac{\\frac{${num}}{6}x^3}{${bx3}} = ${fracLatex(num, den)}$。`,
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
        `由指数函数泰勒展开得 $e^{${ax}} = 1 + ${ax} + \\frac{(${ax})^2}{2} + o(x^2)$。`,
        `分子化简：$e^{${ax}} - 1 - ${ax} = \\frac{${num}}{2}x^2 + o(x^2)$。`,
        `比值极限为 $\\displaystyle\\frac{${num}}{2 \\times ${b}} = ${fracLatex(num, den)}$。`,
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
    hint: `记住高频二级结论：$\\tan u - \\sin u = \\tan u(1 - \\cos u) \\sim \\frac{1}{2}u^3$。`,
    steps: [
      `提取公因式：$\\tan(${ax}) - \\sin(${ax}) = \\tan(${ax})(1 - \\cos(${ax}))$。`,
      `当 $x \\to 0$ 时，$\\tan(${ax}) \\sim ${ax}$，$1 - \\cos(${ax}) \\sim \\frac{(${ax})^2}{2}$，故分子 $\\sim \\frac{${num}}{2}x^3$。`,
      `所求极限为 $\\displaystyle\\frac{${num}}{2 \\times ${b}} = ${fracLatex(num, den)}$。`,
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
      `该极限为 $1^\\infty$ 型，底数减 $1$ 得 $u - 1 = \\frac{${a}}{x}$。`,
      `计算指数部分极限：$\\displaystyle\\lim_{x \\to \\infty} \\frac{${a}}{x}(${expPart}) = ${a} \\times ${b} = ${k}$。`,
      `因此原极限 $= e^{${k}}$。`,
    ];
  } else {
    const a = pick(rng, [1, 2, 3, 4] as const);
    const b = pick(rng, [a + 2, a + 4] as const); // guarantees a + b is even
    const c = pick(rng, [1, 2] as const);
    k = ((a + b) * c) / 2;
    const expFrac = c === 1 ? '\\frac{1}{x}' : `\\frac{${c}}{x}`;
    stem = `计算 $1^\\infty$ 型极限：$\\displaystyle\\lim_{x \\to 0} \\left(\\frac{e^{${coeffFactor(a, 'x')}} + e^{${coeffFactor(b, 'x')}}}{2}\\right)^{${expFrac}}$`;
    hint = `写出 $u - 1 = \\frac{(e^{${a}x}-1) + (e^{${b}x}-1)}{2}$，再利用 $e^{mx}-1 \\sim mx$。`;
    steps = [
      `当 $x \\to 0$ 时底数趋近 $1$、指数趋近 $\\infty$，属 $1^\\infty$ 型极限。`,
      `计算 $u - 1 = \\frac{(e^{${a}x}-1) + (e^{${b}x}-1)}{2} \\sim \\frac{${a}x + ${b}x}{2} = \\frac{${a + b}}{2}x$。`,
      `指数极限 $\\displaystyle\\lim_{x \\to 0} \\frac{${a + b}}{2}x \\cdot ${expFrac} = ${k}$，故原极限 $= e^{${k}}$。`,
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
    const fy = b + 2 * c; // always > 0 since b >= -1 and 2c >= 2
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
      hint: `令 $F(x,y) = ${eq.split('=')[0].trim()} - ${d}$，利用公式 $\\frac{dy}{dx} = -\\frac{F_x}{F_y}$。`,
      steps: [
        `验证 $(1,1)$ 满足方程：$${a} + (${b}) + ${c} = ${d}$。`,
        `计算偏导：$F_x(1,1) = 2(${a})(1) + (${b})(1) = ${fx}$，$F_y(1,1) = (${b})(1) + 2(${c})(1) = ${fy}$。`,
        `因此切线斜率 $\\left.\\frac{dy}{dx}\\right|_{(1,1)} = -\\frac{${fx}}{${fy}} = ${fracLatex(num, den)}$。`,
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
      `方程两边同时对 $x$ 求导：$${a}e^{${coeffFactor(a, 'y')}} y' ${b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`} + ${c}y' = 0$。`,
      `代入 $x = ${x0}, y = 0$（此时 $e^0 = 1$）：$(${a} + ${c}) y'(${x0}) + (${b}) = 0$。`,
      `解得 $y'(${x0}) = ${fracLatex(num, den)}$。`,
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
        `被积函数中 $${p}x^3 \\cos x$ 是奇函数，在对称区间 $[-${a}, ${a}]$ 上的积分为 $0$。`,
        `剩余偶函数部分：$\\displaystyle 2\\int_0^{${a}} (${coeffFactor(c, 'x^2')} + ${d})\\,dx = 2\\left[\\frac{${c}}{3}x^3 + ${d}x\\right]_0^{${a}}$。`,
        `代入上下限得 $2\\left(\\frac{${c * a * a * a}}{3} + ${d * a}\\right) = ${fracLatex(num, den)}$。`,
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
    hint: `$x\\sin^2 x$ 为奇函数直接消去，而 $\\int_{-R}^R \\sqrt{R^2 - x^2}\\,dx$ 几何意义是半径为 $R$ 的上半圆面积！`,
    steps: [
      `$${p}x \\sin^2 x$ 为奇函数，在 $[-${R}, ${R}]$ 上积分为 $0$。`,
      `$\\displaystyle\\int_{-${R}}^{${R}} \\sqrt{${R * R} - x^2}\\,dx$ 表示半径 $R=${R}$ 的半圆面积 $\\frac{1}{2}\\pi R^2 = ${fracLatex(R * R, 2)}\\pi$。`,
      `乘以系数 $${k}$ 得原积分 $= ${piAns.answerLatex}$。`,
    ],
    knowledgeNodeId: 'calc-int',
  };
}

function genIntegralParts(rng: () => number, id: string): GeneratedMathProblem {
  const variant = pick(rng, [0, 1] as const);

  if (variant === 0) {
    // \int_0^{+\infty} a x e^{-k x} dx = a / k^2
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
        `利用分部积分：$\\displaystyle\\int_0^{+\\infty} x e^{-${kx}}dx = \\left[-\\frac{x}{${k}}e^{-${kx}}\\right]_0^{+\\infty} + \\frac{1}{${k}}\\int_0^{+\\infty} e^{-${kx}}dx$。`,
        `边界项由洛必达法则知为 $0$，剩余积分 $= \\frac{1}{${k}} \\cdot \\frac{1}{${k}} = \\frac{1}{${den}}$。`,
        `乘以系数 $${a}$ 得原积分 $= ${fracLatex(num, den)}$。`,
      ],
      knowledgeNodeId: 'calc-int',
    };
  }

  // \int_0^{1/k} a x e^{k x} dx = a / k^2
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
      `作换元 $u = ${kx}$，则 $x = \\frac{u}{${k}},\\, dx = \\frac{du}{${k}}$，积分上限化为 $1$。`,
      `原式 $= \\frac{${a}}{${den}}\\int_0^1 u e^u du = \\frac{${a}}{${den}}\\left[(u - 1)e^u\\right]_0^1$。`,
      `代入上下限：$\\frac{${a}}{${den}}(0 - (-1)) = ${fracLatex(num, den)}$。`,
    ],
    knowledgeNodeId: 'calc-int',
  };
}

function genOdeFirstOrder(rng: () => number, id: string): GeneratedMathProblem {
  const variant = pick(rng, [0, 1] as const);

  if (variant === 0) {
    // y' + (1/x) y = k(m+2) x^m, y(1) = c => y(x) = k x^{m+1} + (c-k)/x => y(2) = (k * 2^{m+2} + c - k) / 2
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
      hint: `方程两边同乘积分因子 $x$，左边直接凑成 $(x y)'$！`,
      steps: [
        `两边同乘 $x$ 得 $(xy)' = ${a}x^{${m + 1}}$。`,
        `两边积分得 $xy = ${k}x^{${m + 2}} + C$；代入 $y(1) = ${c}$ 得 $C = ${cMinusK}$。`,
        `故 $y(x) = ${k}${solPow} ${cMinusK >= 0 ? `+ \\frac{${cMinusK}}{x}` : `- \\frac{${Math.abs(cMinusK)}}{x}`}$，代入 $x=2$ 得 $y(2) = ${fracLatex(num, den)}$。`,
      ],
      knowledgeNodeId: 'calc-ode',
    };
  }

  // 2nd-order constant-coeff homogeneous ODE evaluated at x = ln 2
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

  // y(ln 2) = c1 * 2^{r1} + c2 * 2^{r2} (handle r2 = -1 cleanly as exact rational with den = 2)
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
      `特征方程 $r^2${coeffTerm(p, 'r')}${coeffTerm(q, '')} = 0$ 的两根为 $r_1 = ${r1},\\, r_2 = ${r2}$，通解 $y = C_1 e^{${r1}x} + C_2 e^{${r2}x}$。`,
      `由 $y(0)=${y0},\\, y'(0)=${dy0}$ 联立解得 $C_1 = ${c1},\\, C_2 = ${c2}$。`,
      `代入 $x = \\ln 2$：$y(\\ln 2) = ${c1} \\cdot 2^{${r1}} + (${c2}) \\cdot 2^{${r2}} = ${fracLatex(num, den)}$。`,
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
    hint: `直接套用点到平面距离公式 $d = \\frac{|Ax_0 + By_0 + Cz_0 + D|}{\\sqrt{A^2 + B^2 + C^2}}$。`,
    steps: [
      `平面法向量 $\\vec{n} = (${A}, ${B}, ${C})$，其模长 $|\\vec{n}| = \\sqrt{(${A})^2 + (${B})^2 + (${C})^2} = ${L}$。`,
      `将点 $P(${x0}, ${y0}, ${z0})$ 代入平面方程左边取绝对值：$|${A}(${x0}) + (${B})(${y0}) + (${C})(${z0}) + (${D})| = ${numer}$。`,
      `因此距离 $d = ${fracLatex(numer, L)}$。`,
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
      hint: `转为极坐标 $x^2+y^2 = r^2$，面积微元 $dx\\,dy = r\\,dr\\,d\\theta$（切勿漏乘 $r$！）。`,
      steps: [
        `极坐标下 $0 \\le \\theta \\le 2\\pi,\\; 0 \\le r \\le ${R}$，被积函数与雅可比行列式乘积为 $${kPrefix}r^2 \\cdot r = ${kPrefix}r^3$。`,
        `分离变量：$\\displaystyle\\int_0^{2\\pi} d\\theta \\int_0^{${R}} ${kPrefix}r^3\\,dr = 2\\pi \\cdot ${k} \\cdot \\frac{${R}^4}{4}$。`,
        `化简得结果 $= ${piAns.answerLatex}$。`,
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
        `极坐标变换：$\\displaystyle\\int_0^{2\\pi} d\\theta \\int_0^{${R}} ${kPrefix}r \\cdot r\\,dr$。`,
        `计算径向积分：$\\displaystyle\\int_0^{${R}} r^2\\,dr = \\frac{${R}^3}{3} = ${fracLatex(R * R * R, 3)}$。`,
        `原积分 $= 2\\pi \\cdot ${k} \\cdot ${fracLatex(R * R * R, 3)} = ${piAns.answerLatex}$。`,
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
      `化为极坐标累次积分：$\\displaystyle\\int_0^{\\pi/2} d\\theta \\int_0^{${R}} ${kPrefix}r^3\\,dr$。`,
      `极角积分得 $\\frac{\\pi}{2}$，径向积分得 $${k} \\cdot \\frac{${R}^4}{4} = ${fracLatex(k * Math.pow(R, 4), 4)}$。`,
      `两者相乘得 $${piAns.answerLatex}$。`,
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
      hint: `系数多项式因子 $\\frac{1}{${nPow}+${b}}$ 不影响比值极限 $\\rho = \\lim_{n\\to\\infty} |a_{n+1}/a_n|$。`,
      steps: [
        `计算系数比值极限：$\\rho = \\displaystyle\\lim_{n\\to\\infty} \\left|\\frac{a_{n+1}}{a_n}\\right| = \\lim_{n\\to\\infty} ${a} \\cdot \\frac{${nPow}+${b}}{(n+1)^${p}+${b}} = ${a}$。`,
        `由阿贝尔公式得收敛半径 $R = \\frac{1}{\\rho} = ${fracLatex(1, a)}$。`,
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
        `$\\rho = \\displaystyle\\lim_{n\\to\\infty}\\frac{(n+1)^2+${c}}{${a}^{n+1}} \\cdot \\frac{${a}^n}{n^2+${c}} = \\frac{1}{${a}}$。`,
        `故收敛半径 $R = \\frac{1}{\\rho} = ${a}$。`,
      ],
      knowledgeNodeId: 'calc-series',
    };
  }

  // Missing odd powers: sum (n / m^{2n}) x^{2n} => R = m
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
      `对通项 $u_n(x) = \\frac{n}{${sq}^n} x^{2n}$ 使用比值判别法：`,
      `$\\displaystyle\\lim_{n\\to\\infty} \\left|\\frac{u_{n+1}(x)}{u_n(x)}\\right| = \\lim_{n\\to\\infty} \\frac{n+1}{n} \\cdot \\frac{x^2}{${sq}} = \\frac{x^2}{${sq}}$。`,
      `令 $\\frac{x^2}{${sq}} < 1 \\iff |x| < ${m}$，故收敛半径 $R = ${m}$（注意不是 $${sq}$！）。`,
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
        `由 $${n}$ 阶行列式数乘性质得 $|${k} A^{-1}| = (${k})^{${n}} |A^{-1}| = ${num} \\cdot \\frac{1}{|A|}$。`,
        `代入 $|A| = ${d}$，得 $\\displaystyle\\frac{${num}}{${d}} = ${fracLatex(num, den)}$。`,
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
        `因 $A^*$ 仍为 $3$ 阶矩阵，先提系数：$|${k} A^*| = (${k})^3 |A^*| = ${Math.pow(k, 3)} |A^*|$。`,
        `再由 $|A^*| = |A|^{3-1} = (${d})^2 = ${d * d}$。`,
        `故 $|${k} A^*| = ${Math.pow(k, 3)} \\times ${d * d} = ${ans}$。`,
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
      `由乘积行列式性质：$|(${k}A)^{-1} B| = |(${k}A)^{-1}| \\cdot |B| = \\frac{|B|}{|${k}A|}$。`,
      `分母 $|${k}A| = (${k})^3 |A| = ${Math.pow(k, 3)} \\times (${d}) = ${den}$。`,
      `因此原式 $= ${fracLatex(num, den)}$。`,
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
    // Symmetric matrix [[m, k], [k, m]] has exact eigenvalues m+k and m-k
    const m = pick(rng, [1, 2, 3, 4] as const);
    const k = pick(rng, [1, 2, 3, 4] as const);
    a = m;
    b = k;
    d = m;
    l1 = m + k;
    l2 = m - k;
  } else {
    // Symmetric matrix [[d+6, 4], [4, d]] has exact eigenvalues d+8 and d-2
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
      stem: `已知 $2$ 阶实对称矩阵 $A = ${matLatex}$，求 $A$ 的**最大特征值** $\\lambda_{\\max}$。`,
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
      hint: `$\\operatorname{tr}(A^2) = \\lambda_1^2 + \\lambda_2^2 = (\\operatorname{tr} A)^2 - 2|A|$，甚至无需开方！`,
      steps: [
        `$A$ 的特征值为 $\\lambda_1 = ${l1},\\, \\lambda_2 = ${l2}$（或直接算 $\\operatorname{tr}(A) = ${a + d},\\, |A| = ${a * d - b * b}$）。`,
        `$\\operatorname{tr}(A^2) = \\lambda_1^2 + \\lambda_2^2 = (${l1})^2 + (${l2})^2 = ${ans}$。`,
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
    hint: `既可直接把对角线各加 $${c}$ 算 $2\\times 2$ 行列式，也可用 $(\\lambda_1 + ${c})(\\lambda_2 + ${c})$ 交叉验算。`,
    steps: [
      `$A + ${c}E = \\begin{pmatrix} ${a + c} & ${b} \\\\ ${b} & ${d + c} \\end{pmatrix}$。`,
      `行列式 $|A + ${c}E| = (${a + c})(${d + c}) - ${b}^2 = ${ans}$。`,
      `特征值验算：$(${l1}+${c})(${l2}+${c}) = ${l1 + c} \\times ${l2 + c} = ${ans}$。`,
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
      hint: `独立随机变量方差性质：$D(aX + bY + c) = a^2 D(X) + b^2 D(Y)$（常数项方差为 $0$，负系数平方变正！）。`,
      steps: [
        `常数项 $${c}$ 不影响方差，且 $X, Y$ 独立故 $\\operatorname{Cov}(X,Y) = 0$。`,
        `$D(${expr}) = (${a})^2 D(X) + (${b})^2 D(Y) = ${a * a} \\times ${v1} + ${b * b} \\times ${v2} = ${ans}$。`,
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
        `按协方差展开：$D(${expr}) = (${a})^2 D(X) + (${b})^2 D(Y) - 2(${a})(${b})\\operatorname{Cov}(X,Y)$。`,
        `代入数值：$${a * a}\\times ${v1} + ${b * b}\\times ${v2} - ${2 * a * b}\\times (${cov}) = ${ans}$。`,
      ],
      knowledgeNodeId: 'prob-moments',
    };
  }

  // E((aX + b)^2) = D(aX + b) + [E(aX + b)]^2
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
      `记 $Y = ${linExpr}$，则 $E(Y) = ${a}(${mu}) + (${b}) = ${meanLin}$，$D(Y) = ${a}^2 D(X) = ${varLin}$。`,
      `由二阶原点矩公式：$E(Y^2) = D(Y) + [E(Y)]^2 = ${varLin} + (${meanLin})^2 = ${ans}$。`,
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
  const baseSeed = seed !== undefined ? seed : (Date.now() >>> 0);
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

  // Insert explicit multiplication for common math shorthand: 2pi -> 2*pi, )pi -> )*pi, 2( -> 2*(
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
