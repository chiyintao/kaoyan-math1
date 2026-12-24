import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import katex from 'katex';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(__dirname, '../public/data');

const errors = [];
let katexCount = 0;

function fail(ctx, msg) {
  errors.push(`[${ctx}] ${msg}`);
}

function checkNonEmptyString(ctx, val) {
  if (typeof val !== 'string' || val.trim().length === 0) {
    fail(ctx, `Expected non-empty string, got ${JSON.stringify(val)}`);
    return false;
  }
  return true;
}

function compileLatex(ctx, expr, displayMode = false) {
  katexCount++;
  try {
    if (/[\x00-\x08\x0b\x0c\x0e-\x1f\t]/.test(expr)) {
      fail(ctx, `Control char in LaTeX (likely unescaped backslash in JS string): ${JSON.stringify(expr)}`);
    }
    if (/\\\\(frac|sin|cos|tan|cot|sec|csc|ln|log|exp|int|iint|iiint|oint|oiint|sum|prod|lim|begin|end|alpha|beta|gamma|delta|epsilon|varepsilon|theta|lambda|mu|nu|xi|pi|rho|sigma|tau|phi|varphi|chi|omega|sqrt|operatorname|text|left|right|times|cdot|le|ge|neq|approx|sim|implies|iff|mid|bar|hat|vec|tilde|nabla|partial|infty|forall|exists|in|notin|to|pm|mp|div|quad|qquad|big|Big)/.test(expr)) {
      fail(ctx, `Double-escaped LaTeX command: ${JSON.stringify(expr)}`);
    }
    katex.renderToString(expr, { throwOnError: true, strict: 'ignore', displayMode });
  } catch (err) {
    fail(ctx, `KaTeX error: ${err.message} | expr=${JSON.stringify(expr)}`);
  }
}

function scanInlineMath(ctx, str) {
  if (typeof str !== 'string') return;
  const blockRe = /\$\$([\s\S]+?)\$\$/g;
  const stripped = str.replace(blockRe, (_, expr) => {
    if (!expr.trim()) fail(ctx, 'Empty $$...$$ block');
    else compileLatex(`${ctx} ($$)`, expr.trim(), true);
    return '';
  });
  const inlineRe = /(?<!\\)\$([^$\n]+?)(?<!\\)\$/g;
  let m;
  let leftover = stripped;
  while ((m = inlineRe.exec(stripped)) !== null) {
    const expr = m[1];
    if (!expr.trim()) fail(ctx, 'Empty $...$ block');
    else compileLatex(`${ctx} ($)`, expr.trim(), false);
    leftover = leftover.replace(m[0], '');
  }
  const stray = leftover.match(/(?<!\\)\$/g);
  if (stray && stray.length > 0) {
    fail(ctx, `Unbalanced '$' delimiter in: ${JSON.stringify(str)}`);
  }
}

function walkValue(ctx, key, val) {
  if (typeof val === 'string') {
    checkNonEmptyString(ctx, val);
    if (key && /latex$/i.test(key)) {
      if (val.includes('$')) {
        fail(ctx, `*Latex field must not contain '$' delimiters: ${JSON.stringify(val)}`);
      } else {
        compileLatex(ctx, val, true);
      }
    } else if (val.includes('$')) {
      scanInlineMath(ctx, val);
    }
  } else if (Array.isArray(val)) {
    val.forEach((item, idx) => walkValue(`${ctx}[${idx}]`, key, item));
  } else if (val && typeof val === 'object') {
    for (const [k, v] of Object.entries(val)) {
      walkValue(`${ctx}.${k}`, k, v);
    }
  }
}

function checkUniqueIds(name, arr) {
  const seen = new Set();
  for (const item of arr) {
    if (!checkNonEmptyString(`${name}.id`, item.id)) continue;
    if (seen.has(item.id)) fail(name, `Duplicate ID: ${item.id}`);
    seen.add(item.id);
  }
  return seen;
}

const VALID_SUBJECTS = new Set(['calculus', 'linear', 'probability']);
const VALID_FREQ = new Set(['S', 'A', 'B', 'C']);
const VALID_TIER = new Set(['must', 'target', 'sprint']);
const VALID_DRILL_TYPE = new Set(['choice', 'blank', 'guided']);
const VALID_CHOICE_KEYS = new Set(['A', 'B', 'C', 'D']);

function loadJson(filename) {
  const fullPath = path.join(dataDir, filename);
  const raw = fs.readFileSync(fullPath);
  if (raw.length >= 3 && raw[0] === 0xef && raw[1] === 0xbb && raw[2] === 0xbf) {
    fail(filename, 'File contains UTF-8 BOM');
  }
  return JSON.parse(raw.toString('utf8'));
}

const formulas = loadJson('formulas.json');
const methods = loadJson('methods.json');
const drills = loadJson('drills.json');
const pitfalls = loadJson('pitfalls.json');
const roadmap = loadJson('szu_roadmap.json');

if (formulas.length < 220) fail('formulas.json', `Count ${formulas.length} < 220`);
if (methods.length < 65) fail('methods.json', `Count ${methods.length} < 65`);
if (drills.length < 150) fail('drills.json', `Count ${drills.length} < 150`);
if (pitfalls.length < 80) fail('pitfalls.json', `Count ${pitfalls.length} < 80`);

const formulaIds = checkUniqueIds('formulas.json', formulas);
checkUniqueIds('methods.json', methods);
checkUniqueIds('drills.json', drills);
checkUniqueIds('pitfalls.json', pitfalls);

const countBy = (arr, fn) => arr.reduce((acc, x) => { const k = fn(x); acc[k] = (acc[k] || 0) + 1; return acc; }, {});

for (const f of formulas) {
  const ctx = `formula:${f.id}`;
  if (!VALID_SUBJECTS.has(f.subject)) fail(ctx, `Invalid subject: ${f.subject}`);
  if (!VALID_FREQ.has(f.examFreq)) fail(ctx, `Invalid examFreq: ${f.examFreq}`);
  if (!Array.isArray(f.conditions) || f.conditions.length === 0) fail(ctx, 'conditions must be non-empty array');
  if (!Array.isArray(f.tags) || f.tags.length === 0) fail(ctx, 'tags must be non-empty array');
  if (!f.example || !f.example.problemLatex || !f.example.solutionLatex || !f.example.takeaway) {
    fail(ctx, 'Incomplete example object');
  }
  walkValue(ctx, '', f);
}

let fadedCount = 0;
for (const m of methods) {
  const ctx = `method:${m.id}`;
  if (!VALID_SUBJECTS.has(m.subject)) fail(ctx, `Invalid subject: ${m.subject}`);
  if (!VALID_FREQ.has(m.examFreq)) fail(ctx, `Invalid examFreq: ${m.examFreq}`);
  if (!Array.isArray(m.triggerSignals) || m.triggerSignals.length === 0) fail(ctx, 'triggerSignals empty');
  if (!Array.isArray(m.steps) || m.steps.length === 0) fail(ctx, 'steps empty');
  if (!Array.isArray(m.pitfalls) || m.pitfalls.length === 0) fail(ctx, 'pitfalls empty');
  if (!Array.isArray(m.tags) || m.tags.length === 0) fail(ctx, 'tags empty');
  if (!m.classicExample || !m.classicExample.answerLatex || !Array.isArray(m.classicExample.steps) || m.classicExample.steps.length === 0) {
    fail(ctx, 'Incomplete classicExample');
  }
  if (m.fadedCheckpoint !== undefined) {
    fadedCount++;
    const fc = m.fadedCheckpoint;
    if (typeof fc.stepIndex !== 'number' || !Number.isInteger(fc.stepIndex) || fc.stepIndex < 0 || fc.stepIndex >= m.steps.length) {
      fail(`${ctx}.fadedCheckpoint`, `Invalid stepIndex ${fc.stepIndex} for ${m.steps.length} steps`);
    }
    if (!Array.isArray(fc.options) || fc.options.length !== 3) {
      fail(`${ctx}.fadedCheckpoint`, 'options must have length 3');
    }
    if (![0, 1, 2].includes(fc.correctIndex)) {
      fail(`${ctx}.fadedCheckpoint`, `correctIndex must be 0|1|2, got ${fc.correctIndex}`);
    }
  }
  walkValue(ctx, '', m);
}
if (fadedCount < 30) fail('methods.json', `fadedCheckpoint count ${fadedCount} < 30`);

for (const d of drills) {
  const ctx = `drill:${d.id}`;
  if (!VALID_SUBJECTS.has(d.subject)) fail(ctx, `Invalid subject: ${d.subject}`);
  if (!VALID_FREQ.has(d.examFreq)) fail(ctx, `Invalid examFreq: ${d.examFreq}`);
  if (!VALID_TIER.has(d.szuTier)) fail(ctx, `Invalid szuTier: ${d.szuTier}`);
  if (!VALID_DRILL_TYPE.has(d.type)) fail(ctx, `Invalid type: ${d.type}`);
  if (![1, 2, 3].includes(d.difficulty)) fail(ctx, `Invalid difficulty: ${d.difficulty}`);
  if (!Array.isArray(d.solutionSteps) || d.solutionSteps.length === 0) fail(ctx, 'solutionSteps empty');
  if (!Array.isArray(d.mistakeTags) || d.mistakeTags.length === 0) fail(ctx, 'mistakeTags empty');
  if (d.type === 'choice') {
    if (!Array.isArray(d.options) || d.options.length !== 4) {
      fail(ctx, 'choice question must have exactly 4 options');
    } else {
      const keys = new Set(d.options.map((o) => o.key));
      if (keys.size !== 4 || ![...VALID_CHOICE_KEYS].every((k) => keys.has(k))) {
        fail(ctx, `choice options must have keys A/B/C/D, got ${[...keys].join(',')}`);
      }
    }
    if (!VALID_CHOICE_KEYS.has(d.answer)) {
      fail(ctx, `choice answer must be A/B/C/D, got ${JSON.stringify(d.answer)}`);
    }
  }
  walkValue(ctx, '', d);
  if (Array.isArray(d.relatedFormulaIds)) {
    for (const fid of d.relatedFormulaIds) {
      if (!formulaIds.has(fid)) fail(ctx, `Unknown relatedFormulaId: ${fid}`);
    }
  }
}

for (const p of pitfalls) {
  const ctx = `pitfall:${p.id}`;
  if (!VALID_SUBJECTS.has(p.subject)) fail(ctx, `Invalid subject: ${p.subject}`);
  if (!VALID_FREQ.has(p.examFreq)) fail(ctx, `Invalid examFreq: ${p.examFreq}`);
  if (typeof p.isTrue !== 'boolean') fail(ctx, 'isTrue must be boolean');
  walkValue(ctx, '', p);
}

if (roadmap.university !== '深圳大学') fail('szu_roadmap.json', 'university must be 深圳大学');
if (!Array.isArray(roadmap.colleges) || roadmap.colleges.length < 4) fail('szu_roadmap.json', 'colleges too few');
if (!Array.isArray(roadmap.scoreTiers) || roadmap.scoreTiers.length !== 3) fail('szu_roadmap.json', 'scoreTiers must have 3 entries');
if (!Array.isArray(roadmap.phases) || roadmap.phases.length !== 4) fail('szu_roadmap.json', 'phases must have 4 entries');
if (!Array.isArray(roadmap.examTimePlan) || roadmap.examTimePlan.length < 5) fail('szu_roadmap.json', 'examTimePlan too few');
const totalPoints = roadmap.examTimePlan.reduce((s, x) => s + x.points, 0);
const totalMinutes = roadmap.examTimePlan.reduce((s, x) => s + x.minutes, 0);
if (totalPoints !== 150) fail('szu_roadmap.json', `Total points ${totalPoints} !== 150`);
if (totalMinutes !== 180) fail('szu_roadmap.json', `Total minutes ${totalMinutes} !== 180`);
walkValue('szu_roadmap.json', '', roadmap);

console.log('=== KaoYanMath I Corpus Validation Summary ===');
console.log(`formulas.json : ${formulas.length}  ${JSON.stringify(countBy(formulas, (x) => x.subject))}  math1Exclusive=${formulas.filter((x) => x.math1Exclusive).length}`);
console.log(`methods.json  : ${methods.length}  ${JSON.stringify(countBy(methods, (x) => x.subject))}  math1Exclusive=${methods.filter((x) => x.math1Exclusive).length}  fadedCheckpoints=${fadedCount}`);
console.log(`drills.json   : ${drills.length}  ${JSON.stringify(countBy(drills, (x) => x.subject))}  types=${JSON.stringify(countBy(drills, (x) => x.type))}  tiers=${JSON.stringify(countBy(drills, (x) => x.szuTier))}`);
console.log(`pitfalls.json : ${pitfalls.length}  ${JSON.stringify(countBy(pitfalls, (x) => x.subject))}  true=${pitfalls.filter((x) => x.isTrue).length} false=${pitfalls.filter((x) => !x.isTrue).length}`);
console.log(`szu_roadmap   : colleges=${roadmap.colleges.length} scoreTiers=${roadmap.scoreTiers.length} phases=${roadmap.phases.length} points=${totalPoints} minutes=${totalMinutes}`);
console.log(`KaTeX checks  : ${katexCount} expressions compiled`);

if (errors.length > 0) {
  console.error(`\nFAILED with ${errors.length} error(s):`);
  for (const e of errors.slice(0, 60)) console.error('  ✗ ' + e);
  if (errors.length > 60) console.error(`  ... and ${errors.length - 60} more`);
  process.exit(1);
}
console.log('\nPASS: 0 KaTeX errors, 0 schema errors.');
