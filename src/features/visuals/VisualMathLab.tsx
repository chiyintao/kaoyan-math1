import React, { useMemo, useState } from 'react';
import { LineChart } from 'lucide-react';
import { MathTex } from '@/components/math/MathTex';
import { Badge, Card } from '@/components/ui/primitives';

type LabTab = 'taylor' | 'riemann' | 'matrix' | 'probability';
type TaylorFn = 'sin' | 'cos' | 'exp' | 'ln1p';
type RiemannFn = 'sinShift' | 'quad' | 'gauss';
type RiemannMethod = 'left' | 'mid' | 'right';
type ProbDist = 'normal' | 't' | 'chi2';

function factorial(n: number): number {
  let r = 1;
  for (let i = 2; i <= n; i += 1) r *= i;
  return r;
}

function logGamma(z: number): number {
  // Lanczos approximation (accurate across real > 0)
  const p = [
    676.5203681218851, -1259.1392167224028, 771.32342877765313,
    -176.61502916214059, 12.507343278686905, -0.13857109526572012,
    9.9843695780195716e-6, 1.5056327351493116e-7,
  ];
  if (z < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  }
  const zz = z - 1;
  let x = 0.99999999999980993;
  for (let i = 0; i < p.length; i += 1) x += p[i] / (zz + i + 1);
  const t = zz + p.length - 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (zz + 0.5) * Math.log(t) - t + Math.log(x);
}

function evalTaylorExact(fn: TaylorFn, x: number): number {
  if (fn === 'sin') return Math.sin(x);
  if (fn === 'cos') return Math.cos(x);
  if (fn === 'exp') return Math.exp(x);
  return x > -0.99 ? Math.log(1 + x) : NaN;
}

function evalTaylorPoly(fn: TaylorFn, x: number, order: number): number {
  let sum = 0;
  if (fn === 'sin') {
    for (let k = 0; 2 * k + 1 <= order; k += 1) {
      sum += ((-1) ** k * x ** (2 * k + 1)) / factorial(2 * k + 1);
    }
  } else if (fn === 'cos') {
    for (let k = 0; 2 * k <= order; k += 1) {
      sum += ((-1) ** k * x ** (2 * k)) / factorial(2 * k);
    }
  } else if (fn === 'exp') {
    for (let k = 0; k <= order; k += 1) {
      sum += x ** k / factorial(k);
    }
  } else {
    for (let k = 1; k <= order; k += 1) {
      sum += ((-1) ** (k - 1) * x ** k) / k;
    }
  }
  return sum;
}

function evalRiemannFn(fn: RiemannFn, x: number): number {
  if (fn === 'sinShift') return Math.sin(x) + 1.25;
  if (fn === 'quad') return 0.3 * x * x + 0.2;
  return Math.exp(-0.5 * x * x) * 2.2;
}

function evalRiemannDeriv(fn: RiemannFn, x: number): number {
  if (fn === 'sinShift') return Math.cos(x);
  if (fn === 'quad') return 0.6 * x;
  return -x * Math.exp(-0.5 * x * x) * 2.2;
}

function integrateSimpson(f: (x: number) => number, a: number, b: number, steps = 120): number {
  const n = steps % 2 === 0 ? steps : steps + 1;
  const h = (b - a) / n;
  let s = f(a) + f(b);
  for (let i = 1; i < n; i += 1) {
    s += (i % 2 === 0 ? 2 : 4) * f(a + i * h);
  }
  return (s * h) / 3;
}

function evalPdf(dist: ProbDist, x: number, param1: number, param2: number): number {
  if (dist === 'normal') {
    const mu = param1;
    const sigma = Math.max(0.25, param2);
    const z = (x - mu) / sigma;
    return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
  }
  if (dist === 't') {
    const df = Math.max(1, param1);
    const coef = Math.exp(logGamma((df + 1) / 2) - logGamma(df / 2)) / Math.sqrt(df * Math.PI);
    return coef * (1 + (x * x) / df) ** (-(df + 1) / 2);
  }
  // chi-square
  const k = Math.max(1, param1);
  if (x <= 0) return 0;
  const logVal = (k / 2 - 1) * Math.log(x) - x / 2 - (k / 2) * Math.log(2) - logGamma(k / 2);
  return Math.exp(logVal);
}

const TAYLOR_META: Record<TaylorFn, { label: string; tex: string; xMin: number; xMax: number }> = {
  sin: { label: 'sin x', tex: 'f(x)=\\sin x \\approx x-\\frac{x^3}{3!}+\\frac{x^5}{5!}-\\cdots', xMin: -4.2, xMax: 4.2 },
  cos: { label: 'cos x', tex: 'f(x)=\\cos x \\approx 1-\\frac{x^2}{2!}+\\frac{x^4}{4!}-\\cdots', xMin: -4.2, xMax: 4.2 },
  exp: { label: 'eˣ', tex: 'f(x)=e^x \\approx 1+x+\\frac{x^2}{2!}+\\frac{x^3}{3!}+\\cdots', xMin: -2.6, xMax: 2.6 },
  ln1p: { label: 'ln(1+x)', tex: 'f(x)=\\ln(1+x) \\approx x-\\frac{x^2}{2}+\\frac{x^3}{3}-\\cdots', xMin: -0.85, xMax: 1.5 },
};

export function VisualMathLab(): React.ReactElement {
  const [tab, setTab] = useState<LabTab>('taylor');

  // Lab 1: Taylor
  const [taylorFn, setTaylorFn] = useState<TaylorFn>('sin');
  const [taylorOrder, setTaylorOrder] = useState(5);

  // Lab 2: Riemann
  const [riemannFn, setRiemannFn] = useState<RiemannFn>('sinShift');
  const [riemannN, setRiemannN] = useState(12);
  const [riemannMethod, setRiemannMethod] = useState<RiemannMethod>('mid');
  const [tangentX, setTangentX] = useState(1.2);

  // Lab 3: Matrix 2x2
  const [matA, setMatA] = useState(1.4);
  const [matB, setMatB] = useState(0.5);
  const [matC, setMatC] = useState(0.3);
  const [matD, setMatD] = useState(0.9);

  // Lab 4: Probability
  const [dist, setDist] = useState<ProbDist>('normal');
  const [muOrDf, setMuOrDf] = useState(0);
  const [sigma, setSigma] = useState(1);
  const [cutoff, setCutoff] = useState(1.64);

  // Derived Lab 1 SVG
  const taylorChart = useMemo(() => {
    const meta = TAYLOR_META[taylorFn];
    const W = 560;
    const H = 260;
    const pad = 28;
    const xMin = meta.xMin;
    const xMax = meta.xMax;
    const yMin = taylorFn === 'exp' ? -0.5 : -2.6;
    const yMax = taylorFn === 'exp' ? 8.5 : 2.6;

    const sx = (x: number): number => pad + ((x - xMin) / (xMax - xMin)) * (W - 2 * pad);
    const sy = (y: number): number => pad + (1 - (y - yMin) / (yMax - yMin)) * (H - 2 * pad);

    let exactD = '';
    let approxD = '';
    let maxErr = 0;
    const steps = 140;
    for (let i = 0; i <= steps; i += 1) {
      const x = xMin + (i / steps) * (xMax - xMin);
      const ye = evalTaylorExact(taylorFn, x);
      const ya = evalTaylorPoly(taylorFn, x, taylorOrder);
      if (Number.isFinite(ye)) {
        maxErr = Math.max(maxErr, Math.abs(ye - ya));
        const clampedYe = Math.max(yMin - 1, Math.min(yMax + 1, ye));
        const clampedYa = Math.max(yMin - 1, Math.min(yMax + 1, ya));
        exactD += `${i === 0 ? 'M' : 'L'} ${sx(x).toFixed(1)} ${sy(clampedYe).toFixed(1)} `;
        approxD += `${i === 0 ? 'M' : 'L'} ${sx(x).toFixed(1)} ${sy(clampedYa).toFixed(1)} `;
      }
    }
    return { W, H, pad, exactD, approxD, maxErr, x0: sx(0), y0: sy(0), meta };
  }, [taylorFn, taylorOrder]);

  // Derived Lab 2 SVG
  const riemannChart = useMemo(() => {
    const W = 560;
    const H = 260;
    const pad = 28;
    const a = riemannFn === 'gauss' ? -2.2 : 0;
    const b = riemannFn === 'gauss' ? 2.2 : 3.2;
    const yMin = -0.2;
    const yMax = riemannFn === 'quad' ? 3.5 : 2.6;

    const sx = (x: number): number => pad + ((x - a) / (b - a)) * (W - 2 * pad);
    const sy = (y: number): number => pad + (1 - (y - yMin) / (yMax - yMin)) * (H - 2 * pad);

    const dx = (b - a) / riemannN;
    let approxArea = 0;
    const rects: Array<{ x: number; y: number; w: number; h: number }> = [];
    for (let i = 0; i < riemannN; i += 1) {
      const xl = a + i * dx;
      const sampleX = riemannMethod === 'left' ? xl : riemannMethod === 'right' ? xl + dx : xl + dx / 2;
      const val = Math.max(0, evalRiemannFn(riemannFn, sampleX));
      approxArea += val * dx;
      rects.push({
        x: sx(xl),
        y: sy(val),
        w: Math.max(1, sx(xl + dx) - sx(xl)),
        h: Math.max(0, sy(0) - sy(val)),
      });
    }
    const exactArea = integrateSimpson((x) => Math.max(0, evalRiemannFn(riemannFn, x)), a, b);

    let curveD = '';
    for (let i = 0; i <= 120; i += 1) {
      const x = a + (i / 120) * (b - a);
      const y = evalRiemannFn(riemannFn, x);
      curveD += `${i === 0 ? 'M' : 'L'} ${sx(x).toFixed(1)} ${sy(y).toFixed(1)} `;
    }

    const tx = Math.max(a, Math.min(b, tangentX));
    const ty = evalRiemannFn(riemannFn, tx);
    const slope = evalRiemannDeriv(riemannFn, tx);
    const span = 0.7;
    const tanLine = {
      x1: sx(tx - span),
      y1: sy(ty - slope * span),
      x2: sx(tx + span),
      y2: sy(ty + slope * span),
      px: sx(tx),
      py: sy(ty),
      slope,
    };

    return { W, H, pad, rects, curveD, approxArea, exactArea, tanLine, y0: sy(0) };
  }, [riemannFn, riemannN, riemannMethod, tangentX]);

  // Derived Lab 3 Matrix
  const matrixInfo = useMemo(() => {
    const det = matA * matD - matB * matC;
    const trace = matA + matD;
    const disc = trace * trace - 4 * det;
    const eigenvals: number[] =
      disc >= 0
        ? [(trace + Math.sqrt(disc)) / 2, (trace - Math.sqrt(disc)) / 2]
        : [];

    const eigenvecs: Array<[number, number]> = eigenvals.map((lam) => {
      if (Math.abs(matB) > 1e-6) return [matB, lam - matA];
      if (Math.abs(matC) > 1e-6) return [lam - matD, matC];
      return Math.abs(lam - matA) < 1e-6 ? [1, 0] : [0, 1];
    });

    const W = 520;
    const H = 290;
    const cx = W / 2;
    const cy = H / 2;
    const scale = 52;
    const mapPt = (x: number, y: number): [number, number] => [cx + x * scale, cy - y * scale];
    const transform = (x: number, y: number): [number, number] => [
      matA * x + matB * y,
      matC * x + matD * y,
    ];

    const gridLines: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
    for (let k = -2; k <= 2; k += 1) {
      const p1 = mapPt(...transform(k, -2));
      const p2 = mapPt(...transform(k, 2));
      gridLines.push({ x1: p1[0], y1: p1[1], x2: p2[0], y2: p2[1] });
      const q1 = mapPt(...transform(-2, k));
      const q2 = mapPt(...transform(2, k));
      gridLines.push({ x1: q1[0], y1: q1[1], x2: q2[0], y2: q2[1] });
    }

    const sq = [
      mapPt(...transform(0, 0)),
      mapPt(...transform(1, 0)),
      mapPt(...transform(1, 1)),
      mapPt(...transform(0, 1)),
    ]
      .map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`)
      .join(' ');

    const e1 = mapPt(...transform(1, 0));
    const e2 = mapPt(...transform(0, 1));

    const kind =
      Math.abs(det) < 0.05
        ? '奇异/降维矩阵'
        : Math.abs(matB - matC) < 0.05
          ? '实对称矩阵（必可正交对角化）'
          : disc < 0
            ? '含复特征值（旋转缩放效应）'
            : '一般可逆线性变换';

    return { W, H, cx, cy, det, trace, disc, eigenvals, eigenvecs, gridLines, sq, e1, e2, kind, mapPt };
  }, [matA, matB, matC, matD]);

  // Derived Lab 4 Probability
  const probChart = useMemo(() => {
    const W = 560;
    const H = 260;
    const pad = 28;
    const xMin = dist === 'chi2' ? 0 : dist === 'normal' ? muOrDf - 4 * sigma : -4.8;
    const xMax = dist === 'chi2' ? Math.max(12, muOrDf + 10) : dist === 'normal' ? muOrDf + 4 * sigma : 4.8;
    const dfParam = dist === 'normal' ? muOrDf : Math.max(1, Math.round(muOrDf <= 0 ? 5 : muOrDf));

    let yMax = 0.01;
    const samples = 140;
    const pts: Array<{ x: number; y: number }> = [];
    for (let i = 0; i <= samples; i += 1) {
      const x = xMin + (i / samples) * (xMax - xMin);
      const y = evalPdf(dist, x, dfParam, sigma);
      if (Number.isFinite(y)) {
        yMax = Math.max(yMax, y);
        pts.push({ x, y });
      }
    }
    yMax *= 1.15;

    const sx = (x: number): number => pad + ((x - xMin) / (xMax - xMin)) * (W - 2 * pad);
    const sy = (y: number): number => pad + (1 - y / yMax) * (H - 2 * pad);

    const curveD = pts
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${sx(p.x).toFixed(1)} ${sy(p.y).toFixed(1)}`)
      .join(' ');

    const cut = Math.max(xMin, Math.min(xMax, cutoff));
    const tailPts = pts.filter((p) => p.x >= cut);
    const tailD =
      tailPts.length > 0
        ? `M ${sx(tailPts[0].x).toFixed(1)} ${sy(0).toFixed(1)} ` +
          tailPts.map((p) => `L ${sx(p.x).toFixed(1)} ${sy(p.y).toFixed(1)}`).join(' ') +
          ` L ${sx(tailPts[tailPts.length - 1].x).toFixed(1)} ${sy(0).toFixed(1)} Z`
        : '';

    const upper = dist === 'chi2' ? Math.max(xMax, cut + 30) : Math.max(xMax, cut + 10);
    const tailProb = Math.min(1, Math.max(0, integrateSimpson((x) => evalPdf(dist, x, dfParam, sigma), cut, upper, 120)));

    return { W, H, pad, curveD, tailD, cutX: sx(cut), y0: sy(0), tailProb, xMin, xMax, dfParam };
  }, [dist, muOrDf, sigma, cutoff]);

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-12">
      {/* Lab Selector */}
      <Card padding="sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {([
              ['taylor', '1. 泰勒展开逼近'],
              ['riemann', '2. 黎曼和与切线直觉'],
              ['matrix', '3. 2D 矩阵变换与特征向量'],
              ['probability', '4. 正态·t·卡方分布尾概率'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className="rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors"
                style={
                  tab === id
                    ? {
                        backgroundColor: 'var(--accent-primary-soft)',
                        borderColor: 'var(--accent-primary-border)',
                        color: 'var(--accent-primary)',
                      }
                    : {
                        backgroundColor: 'var(--bg-subtle)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-secondary)',
                      }
                }
              >
                {label}
              </button>
            ))}
          </div>
          <Badge tone="sky">
            <LineChart className="h-3 w-3" />
            实时交互推演
          </Badge>
        </div>
      </Card>

      {/* Lab 1: Taylor */}
      {tab === 'taylor' && (
        <Card elevated className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-1.5">
              {(Object.keys(TAYLOR_META) as TaylorFn[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setTaylorFn(k)}
                  className="rounded-lg border px-3 py-1 font-mono-tech text-xs font-semibold"
                  style={
                    taylorFn === k
                      ? { backgroundColor: 'var(--accent-primary)', color: 'var(--text-inverse)', borderColor: 'var(--accent-primary)' }
                      : { backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }
                  }
                >
                  {TAYLOR_META[k].label}
                </button>
              ))}
            </div>
            <Badge tone="vermilion" className="font-mono-tech">
              区间最大误差 {taylorChart.maxErr.toFixed(4)}
            </Badge>
          </div>

          <div className="ky-formula-box text-center text-sm">
            <MathTex tex={taylorChart.meta.tex} display />
          </div>

          <svg viewBox={`0 0 ${taylorChart.W} ${taylorChart.H}`} className="h-64 w-full rounded-2xl border border-edge-subtle bg-formula">
            <line x1={taylorChart.pad} x2={taylorChart.W - taylorChart.pad} y1={taylorChart.y0} y2={taylorChart.y0} stroke="var(--border-strong)" />
            <line x1={taylorChart.x0} x2={taylorChart.x0} y1={taylorChart.pad} y2={taylorChart.H - taylorChart.pad} stroke="var(--border-strong)" />
            <path d={taylorChart.exactD} fill="none" stroke="var(--accent-primary)" strokeWidth="2.5" />
            <path d={taylorChart.approxD} fill="none" stroke="var(--accent-vermilion)" strokeWidth="2.2" strokeDasharray="6 4" />
          </svg>

          <label className="flex items-center gap-4 text-xs">
            <span className="w-28 font-semibold text-ink">展开阶数 n = {taylorOrder}</span>
            <input
              type="range"
              min={1}
              max={9}
              step={1}
              value={taylorOrder}
              onChange={(e) => setTaylorOrder(Number(e.target.value))}
              className="flex-1"
            />
          </label>
        </Card>
      )}

      {/* Lab 2: Riemann */}
      {tab === 'riemann' && (
        <Card elevated className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {([
                ['sinShift', 'sin(x)+1.25'],
                ['quad', '0.3x²+0.2'],
                ['gauss', '高斯钟形'],
              ] as const).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setRiemannFn(id)}
                  className="rounded-lg border px-2.5 py-1 text-xs font-medium"
                  style={
                    riemannFn === id
                      ? { backgroundColor: 'var(--accent-primary)', color: 'var(--text-inverse)', borderColor: 'var(--accent-primary)' }
                      : { backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }
                  }
                >
                  {label}
                </button>
              ))}
              {(['left', 'mid', 'right'] as RiemannMethod[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setRiemannMethod(m)}
                  className="rounded-lg border px-2.5 py-1 text-xs"
                  style={
                    riemannMethod === m
                      ? { backgroundColor: 'var(--accent-emerald-soft)', borderColor: 'var(--accent-emerald)', color: 'var(--accent-emerald)' }
                      : { backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }
                  }
                >
                  {m === 'left' ? '左矩形' : m === 'mid' ? '中点法' : '右矩形'}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 font-mono-tech text-xs">
              <Badge tone="emerald">精确 {riemannChart.exactArea.toFixed(4)}</Badge>
              <Badge tone="amber">黎曼和 {riemannChart.approxArea.toFixed(4)}</Badge>
            </div>
          </div>

          <svg viewBox={`0 0 ${riemannChart.W} ${riemannChart.H}`} className="h-64 w-full rounded-2xl border border-edge-subtle bg-formula">
            {riemannChart.rects.map((r, i) => (
              <rect
                key={i}
                x={r.x}
                y={r.y}
                width={r.w}
                height={r.h}
                fill="var(--accent-primary-soft)"
                stroke="var(--accent-primary)"
                strokeWidth="0.7"
              />
            ))}
            <line x1={riemannChart.pad} x2={riemannChart.W - riemannChart.pad} y1={riemannChart.y0} y2={riemannChart.y0} stroke="var(--border-strong)" />
            <path d={riemannChart.curveD} fill="none" stroke="var(--accent-primary)" strokeWidth="2.5" />
            <line
              x1={riemannChart.tanLine.x1}
              y1={riemannChart.tanLine.y1}
              x2={riemannChart.tanLine.x2}
              y2={riemannChart.tanLine.y2}
              stroke="var(--accent-vermilion)"
              strokeWidth="2.2"
            />
            <circle cx={riemannChart.tanLine.px} cy={riemannChart.tanLine.py} r="4.5" fill="var(--accent-vermilion)" />
          </svg>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex items-center gap-3 text-xs">
              <span className="w-24 font-semibold text-ink">分割数 N={riemannN}</span>
              <input type="range" min={4} max={50} value={riemannN} onChange={(e) => setRiemannN(Number(e.target.value))} className="flex-1" />
            </label>
            <label className="flex items-center gap-3 text-xs">
              <span className="w-36 font-semibold text-ink">
                切点 x={tangentX.toFixed(2)} (k={riemannChart.tanLine.slope.toFixed(2)})
              </span>
              <input type="range" min={-1.5} max={2.8} step={0.1} value={tangentX} onChange={(e) => setTangentX(Number(e.target.value))} className="flex-1" />
            </label>
          </div>
        </Card>
      )}

      {/* Lab 3: 2x2 Matrix */}
      {tab === 'matrix' && (
        <Card elevated className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2 font-mono-tech text-xs">
              <Badge tone="primary">det(A) = {matrixInfo.det.toFixed(2)}</Badge>
              <Badge tone="emerald">tr(A) = {matrixInfo.trace.toFixed(2)}</Badge>
              <Badge tone="amber">{matrixInfo.kind}</Badge>
            </div>
            {matrixInfo.eigenvals.length > 0 && (
              <span className="font-mono-tech text-xs text-ink-secondary">
                λ₁={matrixInfo.eigenvals[0].toFixed(2)}, λ₂={matrixInfo.eigenvals[1].toFixed(2)}
              </span>
            )}
          </div>

          <svg viewBox={`0 0 ${matrixInfo.W} ${matrixInfo.H}`} className="h-72 w-full rounded-2xl border border-edge-subtle bg-formula">
            {matrixInfo.gridLines.map((l, i) => (
              <line key={i} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} stroke="var(--accent-primary-border)" strokeWidth="1" />
            ))}
            <line x1={0} x2={matrixInfo.W} y1={matrixInfo.cy} y2={matrixInfo.cy} stroke="var(--border-strong)" />
            <line x1={matrixInfo.cx} x2={matrixInfo.cx} y1={0} y2={matrixInfo.H} stroke="var(--border-strong)" />
            <polygon points={matrixInfo.sq} fill="var(--accent-emerald-soft)" stroke="var(--accent-emerald)" strokeWidth="2" />
            <line x1={matrixInfo.cx} y1={matrixInfo.cy} x2={matrixInfo.e1[0]} y2={matrixInfo.e1[1]} stroke="var(--accent-primary)" strokeWidth="3" />
            <line x1={matrixInfo.cx} y1={matrixInfo.cy} x2={matrixInfo.e2[0]} y2={matrixInfo.e2[1]} stroke="var(--accent-vermilion)" strokeWidth="3" />
            {matrixInfo.eigenvecs.map((v, i) => {
              const norm = Math.hypot(v[0], v[1]) || 1;
              const p1 = matrixInfo.mapPt((-v[0] / norm) * 2.2, (-v[1] / norm) * 2.2);
              const p2 = matrixInfo.mapPt((v[0] / norm) * 2.2, (v[1] / norm) * 2.2);
              return (
                <line
                  key={i}
                  x1={p1[0]}
                  y1={p1[1]}
                  x2={p2[0]}
                  y2={p2[1]}
                  stroke="var(--accent-amber)"
                  strokeWidth="1.6"
                  strokeDasharray="5 4"
                />
              );
            })}
          </svg>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {([
              ['a₁₁', matA, setMatA],
              ['a₁₂', matB, setMatB],
              ['a₂₁', matC, setMatC],
              ['a₂₂', matD, setMatD],
            ] as const).map(([label, val, setter]) => (
              <label key={label} className="space-y-1 text-xs">
                <span className="font-mono-tech font-semibold text-ink">
                  {label} = {val.toFixed(1)}
                </span>
                <input
                  type="range"
                  min={-2}
                  max={2}
                  step={0.1}
                  value={val}
                  onChange={(e) => setter(Number(e.target.value))}
                  className="w-full"
                />
              </label>
            ))}
          </div>
        </Card>
      )}

      {/* Lab 4: Probability */}
      {tab === 'probability' && (
        <Card elevated className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1.5">
              {([
                ['normal', '正态 N(μ,σ²)'],
                ['t', 't 分布 t(ν)'],
                ['chi2', '卡方 χ²(k)'],
              ] as const).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setDist(id);
                    if (id === 'chi2') {
                      setMuOrDf(6);
                      setCutoff(12.59);
                    } else if (id === 't') {
                      setMuOrDf(5);
                      setCutoff(2.01);
                    } else {
                      setMuOrDf(0);
                      setSigma(1);
                      setCutoff(1.64);
                    }
                  }}
                  className="rounded-lg border px-3 py-1 text-xs font-semibold"
                  style={
                    dist === id
                      ? { backgroundColor: 'var(--accent-primary)', color: 'var(--text-inverse)', borderColor: 'var(--accent-primary)' }
                      : { backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }
                  }
                >
                  {label}
                </button>
              ))}
            </div>
            <Badge tone="vermilion" className="font-mono-tech">
              右尾概率 P(X ≥ {cutoff.toFixed(2)}) ≈ {(probChart.tailProb * 100).toFixed(2)}%
            </Badge>
          </div>

          <svg viewBox={`0 0 ${probChart.W} ${probChart.H}`} className="h-64 w-full rounded-2xl border border-edge-subtle bg-formula">
            {probChart.tailD && <path d={probChart.tailD} fill="var(--accent-vermilion-soft)" />}
            <line x1={probChart.pad} x2={probChart.W - probChart.pad} y1={probChart.y0} y2={probChart.y0} stroke="var(--border-strong)" />
            <path d={probChart.curveD} fill="none" stroke="var(--accent-primary)" strokeWidth="2.5" />
            <line x1={probChart.cutX} x2={probChart.cutX} y1={probChart.pad} y2={probChart.y0} stroke="var(--accent-vermilion)" strokeWidth="2" strokeDasharray="4 4" />
          </svg>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="space-y-1 text-xs">
              <span className="font-mono-tech font-semibold text-ink">
                {dist === 'normal' ? `均值 μ = ${muOrDf.toFixed(1)}` : `自由度 = ${probChart.dfParam}`}
              </span>
              <input
                type="range"
                min={dist === 'normal' ? -2 : 1}
                max={dist === 'normal' ? 2 : 16}
                step={dist === 'normal' ? 0.1 : 1}
                value={muOrDf}
                onChange={(e) => setMuOrDf(Number(e.target.value))}
                className="w-full"
              />
            </label>
            {dist === 'normal' && (
              <label className="space-y-1 text-xs">
                <span className="font-mono-tech font-semibold text-ink">标准差 σ = {sigma.toFixed(1)}</span>
                <input type="range" min={0.4} max={2.2} step={0.1} value={sigma} onChange={(e) => setSigma(Number(e.target.value))} className="w-full" />
              </label>
            )}
            <label className="space-y-1 text-xs">
              <span className="font-mono-tech font-semibold text-ink">临界值 c = {cutoff.toFixed(2)}</span>
              <input
                type="range"
                min={probChart.xMin}
                max={probChart.xMax}
                step={0.05}
                value={cutoff}
                onChange={(e) => setCutoff(Number(e.target.value))}
                className="w-full"
              />
            </label>
          </div>
        </Card>
      )}
    </div>
  );
}
