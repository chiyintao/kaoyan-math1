import React, { useMemo, useState } from 'react';
import { LineChart } from 'lucide-react';
import { MathTex } from '@/components/math/MathTex';
import { Badge } from '@/components/ui/primitives';
import {
  analyzeMatrix2x2,
  computeRiemannSum,
  computeTailProbability,
  computeTangentLine,
  evaluateIntegralFunction,
  INTEGRAL_FUNCTIONS,
  MATRIX_PRESETS,
  sampleDistributionCurve,
  sampleTaylorComparison,
  TAYLOR_FUNCTIONS,
  type DistributionType,
  type IntegralFunctionId,
  type RiemannMethod,
  type TaylorFunctionId,
} from '@/engine/mathVisuals';
import { VISUAL_LAB_META, type VisualLabId } from '@/types';

/* ============================================================================
 * Inline Lab 1: Limit ε-δ Neighborhood Visualizer
 * ========================================================================== */
type LimitFnId = 'sinc' | 'quad' | 'jump';

function evalLimitFn(id: LimitFnId, x: number): number {
  if (id === 'sinc') {
    if (Math.abs(x) < 1e-6) return 1;
    return Math.sin(x) / x;
  }
  if (id === 'quad') return 0.5 * x * x + 0.5;
  return x < 0 ? -0.6 : 0.8;
}

function LimitEpsLab(): React.ReactElement {
  const [fnId, setFnId] = useState<LimitFnId>('sinc');
  const [eps, setEps] = useState(0.25);

  const info = useMemo(() => {
    const W = 540;
    const H = 220;
    const pad = 28;
    const xMin = fnId === 'sinc' ? -6 : -2.6;
    const xMax = fnId === 'sinc' ? 6 : 2.6;
    const yMin = fnId === 'jump' ? -1.4 : -0.4;
    const yMax = fnId === 'quad' ? 3.2 : 1.5;
    const L = fnId === 'sinc' ? 1 : fnId === 'quad' ? 0.5 : 0.8;

    const sx = (x: number): number => pad + ((x - xMin) / (xMax - xMin)) * (W - 2 * pad);
    const sy = (y: number): number => pad + (1 - (y - yMin) / (yMax - yMin)) * (H - 2 * pad);

    // Numerically find largest symmetric delta around x0=0 where |f(x) - L| < eps
    let delta = 0;
    const maxSearch = fnId === 'sinc' ? 4 : 2.4;
    const step = 0.02;
    let exists = true;
    for (let d = step; d <= maxSearch; d += step) {
      const fl = evalLimitFn(fnId, -d);
      const fr = evalLimitFn(fnId, d);
      if (Math.abs(fl - L) < eps && Math.abs(fr - L) < eps) {
        delta = d;
      } else {
        break;
      }
    }
    if (fnId === 'jump' && eps < 1.39) {
      exists = false;
      delta = 0;
    }

    let pathD = '';
    if (fnId === 'jump') {
      pathD =
        `M ${sx(xMin).toFixed(1)} ${sy(-0.6).toFixed(1)} L ${sx(0).toFixed(1)} ${sy(-0.6).toFixed(1)} ` +
        `M ${sx(0).toFixed(1)} ${sy(0.8).toFixed(1)} L ${sx(xMax).toFixed(1)} ${sy(0.8).toFixed(1)}`;
    } else {
      const steps = 160;
      for (let i = 0; i <= steps; i += 1) {
        const x = xMin + (i / steps) * (xMax - xMin);
        const y = evalLimitFn(fnId, x);
        pathD += `${i === 0 ? 'M' : 'L'} ${sx(x).toFixed(1)} ${sy(y).toFixed(1)} `;
      }
    }

    return { W, H, pad, sx, sy, L, delta, exists, pathD, y0: sy(0), x0: sx(0) };
  }, [fnId, eps]);

  const formulaTex =
    fnId === 'sinc'
      ? '\\lim_{x\\to 0}\\frac{\\sin x}{x} = 1'
      : fnId === 'quad'
        ? '\\lim_{x\\to 0}\\left(\\frac{1}{2}x^2+\\frac{1}{2}\\right) = \\frac{1}{2}'
        : '\\lim_{x\\to 0^-}(-0.6) \\neq \\lim_{x\\to 0^+}(0.8) \\;\\text{（极限不存在）}';

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {([
            ['sinc', 'sin(x)/x'],
            ['quad', '0.5x² + 0.5'],
            ['jump', '跳跃间断点'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFnId(id)}
              className="rounded-lg border px-2.5 py-1 text-xs font-medium"
              style={
                fnId === id
                  ? { backgroundColor: 'var(--accent-primary)', color: 'var(--text-inverse)', borderColor: 'var(--accent-primary)' }
                  : { backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }
              }
            >
              {label}
            </button>
          ))}
        </div>
        <Badge tone={info.exists ? 'emerald' : 'crimson'} className="font-mono-tech">
          {info.exists ? `存在 δ ≈ ${info.delta.toFixed(2)}` : '找不到满足条件的 δ！'}
        </Badge>
      </div>

      <div className="ky-formula-box py-2 text-center text-xs">
        <MathTex tex={formulaTex} />
      </div>

      <svg viewBox={`0 0 ${info.W} ${info.H}`} className="h-52 w-full rounded-xl border border-edge-subtle bg-formula">
        {/* ε horizontal band */}
        <rect
          x={info.pad}
          y={info.sy(info.L + eps)}
          width={info.W - 2 * info.pad}
          height={Math.max(1, info.sy(info.L - eps) - info.sy(info.L + eps))}
          fill="var(--accent-primary-soft)"
        />
        {/* δ vertical band */}
        {info.exists && info.delta > 0 && (
          <rect
            x={info.sx(-info.delta)}
            y={info.pad}
            width={Math.max(1, info.sx(info.delta) - info.sx(-info.delta))}
            height={info.H - 2 * info.pad}
            fill="var(--accent-emerald-soft)"
          />
        )}
        <line x1={info.pad} x2={info.W - info.pad} y1={info.y0} y2={info.y0} stroke="var(--border-strong)" />
        <line x1={info.x0} x2={info.x0} y1={info.pad} y2={info.H - info.pad} stroke="var(--border-strong)" />
        <line
          x1={info.pad}
          x2={info.W - info.pad}
          y1={info.sy(info.L)}
          y2={info.sy(info.L)}
          stroke="var(--accent-vermilion)"
          strokeDasharray="4 4"
          strokeWidth="1.2"
        />
        <path d={info.pathD} fill="none" stroke="var(--accent-primary)" strokeWidth="2.4" />
        <circle
          cx={info.x0}
          cy={info.sy(info.L)}
          r="4"
          fill="var(--bg-surface)"
          stroke="var(--accent-vermilion)"
          strokeWidth="2"
        />
      </svg>

      <label className="flex items-center gap-3 text-xs">
        <span className="w-32 font-mono-tech font-semibold text-ink">误差带宽 ε = {eps.toFixed(2)}</span>
        <input
          type="range"
          min={0.05}
          max={0.8}
          step={0.02}
          value={eps}
          onChange={(e) => setEps(Number(e.target.value))}
          className="flex-1"
        />
      </label>
      <p className="text-[11px] leading-relaxed text-ink-muted">
        蓝色横带是目标误差区间 (L−ε, L+ε)，绿色竖带是自动找到的去心邻域 (−δ, δ)。对任意小的 ε 都能找到绿色竖带，极限才存在。
      </p>
    </div>
  );
}

/* ============================================================================
 * Inline Lab 2: Taylor Approximation Lab (uses engine/mathVisuals.ts)
 * ========================================================================== */
function TaylorLab(): React.ReactElement {
  const [fnId, setFnId] = useState<TaylorFunctionId>('sin');
  const [order, setOrder] = useState(5);

  const chart = useMemo(() => {
    const res = sampleTaylorComparison(fnId, order, undefined, undefined, 120);
    const W = 540;
    const H = 220;
    const pad = 28;
    const yMin = fnId === 'exp' ? -0.5 : -2.2;
    const yMax = fnId === 'exp' ? 7.8 : 2.2;
    const sx = (x: number): number => pad + ((x - res.xMin) / (res.xMax - res.xMin)) * (W - 2 * pad);
    const sy = (y: number): number => pad + (1 - (y - yMin) / (yMax - yMin)) * (H - 2 * pad);
    const clampY = (y: number): number => Math.max(yMin - 0.8, Math.min(yMax + 0.8, y));

    const exactD = res.points
      .filter((p) => Number.isFinite(p.exact))
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${sx(p.x).toFixed(1)} ${sy(clampY(p.exact)).toFixed(1)}`)
      .join(' ');
    const approxD = res.points
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${sx(p.x).toFixed(1)} ${sy(clampY(p.approx)).toFixed(1)}`)
      .join(' ');

    return { W, H, pad, res, exactD, approxD, x0: sx(0), y0: sy(0) };
  }, [fnId, order]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(TAYLOR_FUNCTIONS) as TaylorFunctionId[]).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setFnId(id)}
              className="rounded-lg border px-2.5 py-1 font-mono-tech text-xs font-medium"
              style={
                fnId === id
                  ? { backgroundColor: 'var(--accent-primary)', color: 'var(--text-inverse)', borderColor: 'var(--accent-primary)' }
                  : { backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }
              }
            >
              {id === 'ln1p' ? 'ln(1+x)' : id === 'exp' ? 'e^x' : `${id}(x)`}
            </button>
          ))}
        </div>
        <Badge tone="vermilion" className="font-mono-tech">
          最大误差 {chart.res.maxError.toFixed(4)}
        </Badge>
      </div>

      <div className="ky-formula-box py-2 text-center text-xs">
        <MathTex tex={chart.res.latex} />
      </div>

      <svg viewBox={`0 0 ${chart.W} ${chart.H}`} className="h-52 w-full rounded-xl border border-edge-subtle bg-formula">
        <line x1={chart.pad} x2={chart.W - chart.pad} y1={chart.y0} y2={chart.y0} stroke="var(--border-strong)" />
        <line x1={chart.x0} x2={chart.x0} y1={chart.pad} y2={chart.H - chart.pad} stroke="var(--border-strong)" />
        <path d={chart.exactD} fill="none" stroke="var(--accent-primary)" strokeWidth="2.4" />
        <path d={chart.approxD} fill="none" stroke="var(--accent-vermilion)" strokeWidth="2.2" strokeDasharray="6 4" />
      </svg>

      <div className="flex flex-wrap items-center gap-3 text-xs">
        <label className="flex flex-1 items-center gap-3">
          <span className="w-28 font-mono-tech font-semibold text-ink">展开阶数 n = {order}</span>
          <input type="range" min={1} max={9} step={1} value={order} onChange={(e) => setOrder(Number(e.target.value))} className="flex-1" />
        </label>
        <span className="text-[11px] text-ink-muted">{TAYLOR_FUNCTIONS[fnId].radiusNote}</span>
      </div>
    </div>
  );
}

/* ============================================================================
 * Inline Lab 3: Riemann Sum & Tangent Slope Lab (uses engine/mathVisuals.ts)
 * ========================================================================== */
function IntegralLab(): React.ReactElement {
  const [fnId, setFnId] = useState<IntegralFunctionId>('sinOffset');
  const [partitions, setPartitions] = useState(12);
  const [method, setMethod] = useState<RiemannMethod>('mid');
  const [tanFrac, setTanFrac] = useState(0.45);

  const chart = useMemo(() => {
    const [a, b] = INTEGRAL_FUNCTIONS[fnId].defaultInterval;
    const sumRes = computeRiemannSum(fnId, a, b, partitions, method);
    const x0 = a + (b - a) * tanFrac;
    const tan = computeTangentLine(fnId, x0, (b - a) * 0.2);

    const W = 540;
    const H = 220;
    const pad = 28;
    const yMin = -0.2;
    const yMax = fnId === 'quadratic' ? 4.4 : 2.6;
    const sx = (x: number): number => pad + ((x - a) / (b - a)) * (W - 2 * pad);
    const sy = (y: number): number => pad + (1 - (y - yMin) / (yMax - yMin)) * (H - 2 * pad);

    let curveD = '';
    for (let i = 0; i <= 100; i += 1) {
      const x = a + ((b - a) * i) / 100;
      curveD += `${i === 0 ? 'M' : 'L'} ${sx(x).toFixed(1)} ${sy(evaluateIntegralFunction(fnId, x)).toFixed(1)} `;
    }

    return { W, H, pad, sx, sy, sumRes, tan, curveD, y0: sy(0) };
  }, [fnId, partitions, method, tanFrac]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(INTEGRAL_FUNCTIONS) as IntegralFunctionId[]).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setFnId(id)}
              className="rounded-lg border px-2 py-1 text-xs font-medium"
              style={
                fnId === id
                  ? { backgroundColor: 'var(--accent-primary)', color: 'var(--text-inverse)', borderColor: 'var(--accent-primary)' }
                  : { backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }
              }
            >
              {INTEGRAL_FUNCTIONS[id].label}
            </button>
          ))}
          {(['left', 'mid', 'right'] as RiemannMethod[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMethod(m)}
              className="rounded-lg border px-2 py-1 text-xs"
              style={
                method === m
                  ? { backgroundColor: 'var(--accent-emerald-soft)', borderColor: 'var(--accent-emerald)', color: 'var(--accent-emerald)' }
                  : { backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }
              }
            >
              {m === 'left' ? '左矩形' : m === 'mid' ? '中点' : '右矩形'}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5 font-mono-tech text-[11px]">
          <Badge tone="emerald">精确 {chart.sumRes.exactArea.toFixed(3)}</Badge>
          <Badge tone="amber">黎曼和 {chart.sumRes.sum.toFixed(3)}</Badge>
        </div>
      </div>

      <svg viewBox={`0 0 ${chart.W} ${chart.H}`} className="h-52 w-full rounded-xl border border-edge-subtle bg-formula">
        {chart.sumRes.rectangles.map((r, idx) => (
          <rect
            key={idx}
            x={chart.sx(r.x0)}
            y={chart.sy(Math.max(0, r.height))}
            width={Math.max(1, chart.sx(r.x1) - chart.sx(r.x0))}
            height={Math.max(0, chart.y0 - chart.sy(Math.max(0, r.height)))}
            fill="var(--accent-primary-soft)"
            stroke="var(--accent-primary)"
            strokeWidth="0.7"
          />
        ))}
        <line x1={chart.pad} x2={chart.W - chart.pad} y1={chart.y0} y2={chart.y0} stroke="var(--border-strong)" />
        <path d={chart.curveD} fill="none" stroke="var(--accent-primary)" strokeWidth="2.4" />
        <line
          x1={chart.sx(chart.tan.x1)}
          y1={chart.sy(chart.tan.y1)}
          x2={chart.sx(chart.tan.x2)}
          y2={chart.sy(chart.tan.y2)}
          stroke="var(--accent-vermilion)"
          strokeWidth="2.2"
        />
        <circle cx={chart.sx(chart.tan.x0)} cy={chart.sy(chart.tan.y0)} r="4" fill="var(--accent-vermilion)" />
      </svg>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <label className="flex items-center gap-2 text-xs">
          <span className="w-24 font-mono-tech font-semibold text-ink">分割 N={partitions}</span>
          <input type="range" min={4} max={48} value={partitions} onChange={(e) => setPartitions(Number(e.target.value))} className="flex-1" />
        </label>
        <label className="flex items-center gap-2 text-xs">
          <span className="w-36 font-mono-tech font-semibold text-ink">
            切点 x={chart.tan.x0.toFixed(2)} · k={chart.tan.slope.toFixed(2)}
          </span>
          <input type="range" min={0.1} max={0.9} step={0.05} value={tanFrac} onChange={(e) => setTanFrac(Number(e.target.value))} className="flex-1" />
        </label>
      </div>
    </div>
  );
}

/* ============================================================================
 * Inline Lab 4: Double Integral Region & Polar Coordinates Visualizer
 * ========================================================================== */
type RegionMode = 'cartesian-x' | 'cartesian-y' | 'polar';

function DoubleIntLab(): React.ReactElement {
  const [region, setRegion] = useState<'triangle' | 'disk'>('disk');
  const [mode, setMode] = useState<RegionMode>('polar');
  const [slices, setSlices] = useState(10);

  const info = useMemo(() => {
    const W = 540;
    const H = 220;
    const cx = W / 2;
    const cy = H - 28;
    const scale = 78;
    const mp = (x: number, y: number): [number, number] => [cx + x * scale, cy - y * scale];

    const sliceElems: React.ReactElement[] = [];
    if (region === 'disk') {
      if (mode === 'polar') {
        for (let i = 0; i < slices; i += 1) {
          const t0 = (Math.PI / slices) * i;
          const t1 = (Math.PI / slices) * (i + 1);
          const p0 = mp(0, 0);
          const p1 = mp(Math.cos(t0) * 1.8, Math.sin(t0) * 1.8);
          const p2 = mp(Math.cos(t1) * 1.8, Math.sin(t1) * 1.8);
          sliceElems.push(
            <polygon
              key={i}
              points={`${p0[0]},${p0[1]} ${p1[0]},${p1[1]} ${p2[0]},${p2[1]}`}
              fill={i % 2 === 0 ? 'var(--accent-primary-soft)' : 'var(--accent-emerald-soft)'}
              stroke="var(--accent-primary)"
              strokeWidth="0.9"
            />,
          );
        }
      } else if (mode === 'cartesian-x') {
        for (let i = 0; i < slices; i += 1) {
          const x = -1.8 + (3.6 * (i + 0.5)) / slices;
          const w = (3.6 / slices) * scale;
          const h = Math.sqrt(Math.max(0, 1.8 * 1.8 - x * x)) * scale;
          const [px, py] = mp(x, 0);
          sliceElems.push(
            <rect
              key={i}
              x={px - w / 2}
              y={py - h}
              width={w}
              height={h}
              fill="var(--accent-primary-soft)"
              stroke="var(--accent-primary)"
              strokeWidth="0.8"
            />,
          );
        }
      } else {
        for (let i = 0; i < slices; i += 1) {
          const y = (1.8 * (i + 0.5)) / slices;
          const halfX = Math.sqrt(Math.max(0, 1.8 * 1.8 - y * y));
          const [x1, py] = mp(-halfX, y);
          const [x2] = mp(halfX, y);
          const hh = (1.8 / slices) * scale;
          sliceElems.push(
            <rect
              key={i}
              x={x1}
              y={py - hh / 2}
              width={Math.max(1, x2 - x1)}
              height={hh}
              fill="var(--accent-amber-soft)"
              stroke="var(--accent-amber)"
              strokeWidth="0.8"
            />,
          );
        }
      }
    } else {
      // Triangle: 0 <= y <= x <= 1.8
      if (mode === 'cartesian-x' || mode === 'polar') {
        for (let i = 0; i < slices; i += 1) {
          const x = (1.8 * (i + 0.5)) / slices;
          const w = (1.8 / slices) * scale;
          const [px, py] = mp(x, 0);
          sliceElems.push(
            <rect
              key={i}
              x={px - w / 2}
              y={py - x * scale}
              width={w}
              height={x * scale}
              fill="var(--accent-primary-soft)"
              stroke="var(--accent-primary)"
              strokeWidth="0.8"
            />,
          );
        }
      } else {
        for (let i = 0; i < slices; i += 1) {
          const y = (1.8 * (i + 0.5)) / slices;
          const [x1, py] = mp(y, y);
          const [x2] = mp(1.8, y);
          const hh = (1.8 / slices) * scale;
          sliceElems.push(
            <rect
              key={i}
              x={x1}
              y={py - hh / 2}
              width={Math.max(1, x2 - x1)}
              height={hh}
              fill="var(--accent-amber-soft)"
              stroke="var(--accent-amber)"
              strokeWidth="0.8"
            />,
          );
        }
      }
    }

    const triPts = [mp(0, 0), mp(1.8, 0), mp(1.8, 1.8)]
      .map((p) => `${p[0]},${p[1]}`)
      .join(' ');

    const integralTex =
      region === 'disk'
        ? mode === 'polar'
          ? '\\int_0^{\\pi} d\\theta \\int_0^{R} f(r\\cos\\theta,r\\sin\\theta)\\,\\mathbf{r}\\,dr'
          : mode === 'cartesian-x'
            ? '\\int_{-R}^{R} dx \\int_0^{\\sqrt{R^2-x^2}} f(x,y)\\,dy'
            : '\\int_0^{R} dy \\int_{-\\sqrt{R^2-y^2}}^{\\sqrt{R^2-y^2}} f(x,y)\\,dx'
        : mode === 'cartesian-y'
          ? '\\int_0^{a} dy \\int_y^{a} f(x,y)\\,dx'
          : '\\int_0^{a} dx \\int_0^{x} f(x,y)\\,dy';

    return { W, H, cx, cy, scale, sliceElems, triPts, integralTex };
  }, [region, mode, slices]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => {
              setRegion('disk');
              setMode('polar');
            }}
            className="rounded-lg border px-2.5 py-1 text-xs font-medium"
            style={
              region === 'disk'
                ? { backgroundColor: 'var(--accent-primary)', color: 'var(--text-inverse)', borderColor: 'var(--accent-primary)' }
                : { backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }
            }
          >
            上半圆域
          </button>
          <button
            type="button"
            onClick={() => {
              setRegion('triangle');
              setMode('cartesian-x');
            }}
            className="rounded-lg border px-2.5 py-1 text-xs font-medium"
            style={
              region === 'triangle'
                ? { backgroundColor: 'var(--accent-primary)', color: 'var(--text-inverse)', borderColor: 'var(--accent-primary)' }
                : { backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }
            }
          >
            三角域 y≤x
          </button>
        </div>

        <div className="flex flex-wrap gap-1">
          {([
            ['cartesian-x', 'X型 (先y后x)'],
            ['cartesian-y', 'Y型 (先x后y)'],
            ['polar', '极坐标 (r dr dθ)'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setMode(id)}
              className="rounded-lg border px-2 py-1 text-[11px] font-medium"
              style={
                mode === id
                  ? { backgroundColor: 'var(--accent-emerald-soft)', borderColor: 'var(--accent-emerald)', color: 'var(--accent-emerald)' }
                  : { backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }
              }
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="ky-formula-box py-2 text-center text-xs">
        <MathTex tex={info.integralTex} />
      </div>

      <svg viewBox={`0 0 ${info.W} ${info.H}`} className="h-52 w-full rounded-xl border border-edge-subtle bg-formula">
        <line x1={30} x2={info.W - 30} y1={info.cy} y2={info.cy} stroke="var(--border-strong)" />
        <line x1={info.cx} x2={info.cx} y1={20} y2={info.H - 12} stroke="var(--border-strong)" />
        {info.sliceElems}
        {region === 'disk' ? (
          <path
            d={`M ${info.cx - 1.8 * info.scale} ${info.cy} A ${1.8 * info.scale} ${1.8 * info.scale} 0 0 1 ${info.cx + 1.8 * info.scale} ${info.cy}`}
            fill="none"
            stroke="var(--accent-primary)"
            strokeWidth="2.2"
          />
        ) : (
          <polygon points={info.triPts} fill="none" stroke="var(--accent-primary)" strokeWidth="2.2" />
        )}
      </svg>

      <label className="flex items-center gap-3 text-xs">
        <span className="w-28 font-mono-tech font-semibold text-ink">微元切片 {slices} 条</span>
        <input type="range" min={4} max={24} value={slices} onChange={(e) => setSlices(Number(e.target.value))} className="flex-1" />
      </label>
    </div>
  );
}

/* ============================================================================
 * Inline Lab 5: 2x2 Matrix & Eigenvector Lab (uses engine/mathVisuals.ts)
 * ========================================================================== */
function MatrixEigenLab(): React.ReactElement {
  const [mat, setMat] = useState({ a: 2, b: 1, c: 1, d: 2 });

  const info = useMemo(() => {
    const analysis = analyzeMatrix2x2(mat);
    const W = 540;
    const H = 240;
    const cx = W / 2;
    const cy = H / 2;
    const scale = 38;
    const mapPt = (x: number, y: number): [number, number] => [cx + x * scale, cy - y * scale];
    const tx = (x: number, y: number): [number, number] => [mat.a * x + mat.b * y, mat.c * x + mat.d * y];

    const lines: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
    for (let k = -2; k <= 2; k += 1) {
      const p1 = mapPt(...tx(k, -2));
      const p2 = mapPt(...tx(k, 2));
      lines.push({ x1: p1[0], y1: p1[1], x2: p2[0], y2: p2[1] });
      const q1 = mapPt(...tx(-2, k));
      const q2 = mapPt(...tx(2, k));
      lines.push({ x1: q1[0], y1: q1[1], x2: q2[0], y2: q2[1] });
    }
    const sq = [mapPt(...tx(0, 0)), mapPt(...tx(1, 0)), mapPt(...tx(1, 1)), mapPt(...tx(0, 1))]
      .map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`)
      .join(' ');
    const e1 = mapPt(...tx(1, 0));
    const e2 = mapPt(...tx(0, 1));
    return { analysis, W, H, cx, cy, lines, sq, e1, e2, mapPt };
  }, [mat]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {MATRIX_PRESETS.slice(0, 4).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setMat({ ...p.matrix })}
              className="rounded-lg border border-edge-subtle bg-surface px-2 py-1 text-[11px] font-medium text-ink-secondary hover:border-accent hover:text-accent"
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5 font-mono-tech text-[11px]">
          <Badge tone="primary">det={info.analysis.det.toFixed(2)}</Badge>
          <Badge tone="emerald">tr={info.analysis.trace.toFixed(2)}</Badge>
          {info.analysis.hasRealEigenvalues && (
            <Badge tone="amber">
              λ={info.analysis.eigenvalues.map((v) => v.toFixed(1)).join(', ')}
            </Badge>
          )}
        </div>
      </div>

      <svg viewBox={`0 0 ${info.W} ${info.H}`} className="h-56 w-full rounded-xl border border-edge-subtle bg-formula">
        {info.lines.map((l, i) => (
          <line key={i} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} stroke="var(--accent-primary-border)" strokeWidth="0.9" />
        ))}
        <line x1={0} x2={info.W} y1={info.cy} y2={info.cy} stroke="var(--border-strong)" />
        <line x1={info.cx} x2={info.cx} y1={0} y2={info.H} stroke="var(--border-strong)" />
        <polygon points={info.sq} fill="var(--accent-emerald-soft)" stroke="var(--accent-emerald)" strokeWidth="2" />
        <line x1={info.cx} y1={info.cy} x2={info.e1[0]} y2={info.e1[1]} stroke="var(--accent-primary)" strokeWidth="3" />
        <line x1={info.cx} y1={info.cy} x2={info.e2[0]} y2={info.e2[1]} stroke="var(--accent-vermilion)" strokeWidth="3" />
        {info.analysis.eigenvectors.map((v, i) => {
          const p1 = info.mapPt(-v.x * 2.4, -v.y * 2.4);
          const p2 = info.mapPt(v.x * 2.4, v.y * 2.4);
          return <line key={i} x1={p1[0]} y1={p1[1]} x2={p2[0]} y2={p2[1]} stroke="var(--accent-amber)" strokeWidth="1.6" strokeDasharray="5 4" />;
        })}
      </svg>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {(['a', 'b', 'c', 'd'] as const).map((k, idx) => {
          const labels = ['a₁₁', 'a₁₂', 'a₂₁', 'a₂₂'];
          return (
            <label key={k} className="space-y-0.5 text-xs">
              <span className="font-mono-tech font-semibold text-ink">
                {labels[idx]} = {mat[k].toFixed(1)}
              </span>
              <input
                type="range"
                min={-2}
                max={2.5}
                step={0.1}
                value={mat[k]}
                onChange={(e) => setMat((prev) => ({ ...prev, [k]: Number(e.target.value) }))}
                className="w-full"
              />
            </label>
          );
        })}
      </div>
      <p className="text-[11px] text-ink-muted">{info.analysis.classificationLabel}（黄色虚线为变换后方向保持不变的特征向量轴）</p>
    </div>
  );
}

/* ============================================================================
 * Inline Lab 6: Probability & Sampling Distributions (uses engine/mathVisuals.ts)
 * ========================================================================== */
function ProbDistLab(): React.ReactElement {
  const [dist, setDist] = useState<DistributionType>('normal');
  const [df, setDf] = useState(5);
  const [cutoff, setCutoff] = useState(1.64);

  const info = useMemo(() => {
    const params = dist === 'normal' ? { mu: 0, sigma: 1 } : { df };
    const curve = sampleDistributionCurve(dist, params, { samples: 120 });
    const tailP = computeTailProbability(dist, cutoff, 'right', params);

    const W = 540;
    const H = 220;
    const pad = 28;
    const yMax = Math.max(0.05, ...curve.points.map((p) => p.pdf)) * 1.15;
    const sx = (x: number): number => pad + ((x - curve.xMin) / (curve.xMax - curve.xMin)) * (W - 2 * pad);
    const sy = (y: number): number => pad + (1 - y / yMax) * (H - 2 * pad);

    const curveD = curve.points
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${sx(p.x).toFixed(1)} ${sy(p.pdf).toFixed(1)}`)
      .join(' ');
    const cut = Math.max(curve.xMin, Math.min(curve.xMax, cutoff));
    const tailPts = curve.points.filter((p) => p.x >= cut);
    const tailD =
      tailPts.length > 0
        ? `M ${sx(tailPts[0].x).toFixed(1)} ${sy(0).toFixed(1)} ` +
          tailPts.map((p) => `L ${sx(p.x).toFixed(1)} ${sy(p.pdf).toFixed(1)}`).join(' ') +
          ` L ${sx(tailPts[tailPts.length - 1].x).toFixed(1)} ${sy(0).toFixed(1)} Z`
        : '';

    return { W, H, pad, curve, tailP, curveD, tailD, cutX: sx(cut), y0: sy(0) };
  }, [dist, df, cutoff]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {([
            ['normal', '标准正态 N(0,1)'],
            ['student-t', 't(ν) 分布'],
            ['chi-square', 'χ²(k) 分布'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setDist(id);
                setCutoff(id === 'chi-square' ? 11.07 : id === 'student-t' ? 2.02 : 1.64);
              }}
              className="rounded-lg border px-2.5 py-1 text-xs font-medium"
              style={
                dist === id
                  ? { backgroundColor: 'var(--accent-primary)', color: 'var(--text-inverse)', borderColor: 'var(--accent-primary)' }
                  : { backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }
              }
            >
              {label}
            </button>
          ))}
        </div>
        <Badge tone="vermilion" className="font-mono-tech">
          右尾 P(X ≥ {cutoff.toFixed(2)}) ≈ {(info.tailP * 100).toFixed(2)}%
        </Badge>
      </div>

      <svg viewBox={`0 0 ${info.W} ${info.H}`} className="h-52 w-full rounded-xl border border-edge-subtle bg-formula">
        {info.tailD && <path d={info.tailD} fill="var(--accent-vermilion-soft)" />}
        <line x1={info.pad} x2={info.W - info.pad} y1={info.y0} y2={info.y0} stroke="var(--border-strong)" />
        <path d={info.curveD} fill="none" stroke="var(--accent-primary)" strokeWidth="2.4" />
        <line x1={info.cutX} x2={info.cutX} y1={info.pad} y2={info.y0} stroke="var(--accent-vermilion)" strokeWidth="2" strokeDasharray="4 4" />
      </svg>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {dist !== 'normal' && (
          <label className="flex items-center gap-2 text-xs">
            <span className="w-24 font-mono-tech font-semibold text-ink">自由度 = {df}</span>
            <input type="range" min={1} max={18} step={1} value={df} onChange={(e) => setDf(Number(e.target.value))} className="flex-1" />
          </label>
        )}
        <label className="flex items-center gap-2 text-xs">
          <span className="w-28 font-mono-tech font-semibold text-ink">临界值 c={cutoff.toFixed(2)}</span>
          <input
            type="range"
            min={info.curve.xMin}
            max={info.curve.xMax}
            step={0.05}
            value={cutoff}
            onChange={(e) => setCutoff(Number(e.target.value))}
            className="flex-1"
          />
        </label>
      </div>
    </div>
  );
}

export interface InlineVisualLabProps {
  labId: VisualLabId;
  className?: string;
}

/**
 * Renders any of the 6 interactive visual labs directly inline inside a lesson concept block.
 */
export function InlineVisualLab({ labId, className = '' }: InlineVisualLabProps): React.ReactElement {
  const meta = VISUAL_LAB_META[labId];
  return (
    <div className={`space-y-3 rounded-2xl border border-edge bg-subtle/50 p-4 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className="flex h-7 w-7 items-center justify-center rounded-lg"
            style={{ backgroundColor: 'var(--accent-sky-soft)', color: 'var(--accent-sky)' }}
          >
            <LineChart className="h-4 w-4" />
          </span>
          <div>
            <h4 className="text-xs font-bold text-ink">{meta.title}</h4>
            <p className="text-[11px] text-ink-muted">{meta.subtitle}</p>
          </div>
        </div>
        <Badge tone="sky">边拖边看懂</Badge>
      </div>

      {labId === 'limit-eps' && <LimitEpsLab />}
      {labId === 'taylor' && <TaylorLab />}
      {labId === 'integral' && <IntegralLab />}
      {labId === 'double-int' && <DoubleIntLab />}
      {labId === 'matrix-eigen' && <MatrixEigenLab />}
      {labId === 'prob-dist' && <ProbDistLab />}
    </div>
  );
}
