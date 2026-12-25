import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import katex from 'katex';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const dataDir = path.resolve(rootDir, 'public/data');
const coursesDir = path.resolve(dataDir, 'courses');

const cliArgs = new Set(process.argv.slice(2));
const manifestOnly = cliArgs.has('--manifest-only');
const skipBrandingScan = cliArgs.has('--skip-branding-scan');
const courseArg = [...cliArgs].find((a) => a.startsWith('--course='))?.split('=')[1] ?? null;

const VALID_COURSE_SUBJECTS = new Set([
  'calculus_upper',
  'calculus_lower',
  'linear_algebra',
  'probability_stats',
]);
const VALID_SUBJECTS = new Set(['calculus', 'linear', 'probability']);
const VALID_SYLLABUS = new Set(['掌握', '理解', '了解']);
const VALID_FREQ = new Set(['S', 'A', 'B', 'C']);
const VALID_VISUAL_LABS = new Set([
  'limit-eps',
  'taylor',
  'integral',
  'double-int',
  'matrix-eigen',
  'prob-dist',
]);
const VALID_GENERATORS = new Set([
  'limit-taylor',
  'limit-one-inf',
  'deriv-implicit',
  'integral-symmetry',
  'integral-parts',
  'ode-first-order',
  'space-plane-dist',
  'double-integral-polar',
  'series-radius',
  'matrix-det-adj',
  'eigen-symmetric',
  'prob-expect-var',
]);
const VALID_TIERS = new Set(['basic', 'reinforce', 'exam']);
const VALID_EX_TYPES = new Set(['choice', 'blank', 'solution']);
const VALID_CHOICE_KEYS = new Set(['A', 'B', 'C', 'D']);
const VALID_CONCEPT_KINDS = new Set(['definition', 'theorem', 'formula', 'property', 'method']);

const FORBIDDEN_BRANDING_RE = /深圳大学|深大|SZU|085401|(?<![0-9.])802(?![0-9])/i;

const errors = [];
let katexCount = 0;

function fail(ctx, msg) {
  errors.push(`[${ctx}] ${msg}`);
}

function checkNonEmptyString(ctx, val, minLen = 1) {
  if (typeof val !== 'string' || val.trim().length < minLen) {
    fail(
      ctx,
      `Expected non-empty string (minLen=${minLen}), got ${JSON.stringify(typeof val === 'string' ? val.slice(0, 60) : val)}`,
    );
    return false;
  }
  return true;
}

function compileLatex(ctx, expr, displayMode = false) {
  katexCount++;
  try {
    if (/[\x00-\x08\x0b\x0c\x0e-\x1f\t]/.test(expr)) {
      fail(ctx, `Control char in LaTeX (likely unescaped backslash): ${JSON.stringify(expr)}`);
    }
    if (
      /\\\\(frac|sin|cos|tan|cot|sec|csc|ln|log|exp|int|iint|iiint|oint|oiint|sum|prod|lim|begin|end|alpha|beta|gamma|delta|epsilon|varepsilon|theta|lambda|mu|nu|xi|pi|rho|sigma|tau|phi|varphi|chi|omega|sqrt|operatorname|text|left|right|times|cdot|le|ge|neq|approx|sim|implies|iff|mid|bar|hat|vec|tilde|nabla|partial|infty|forall|exists|in|notin|to|pm|mp|div|quad|qquad|big|Big)/.test(
        expr,
      )
    ) {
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
    fail(ctx, `Unbalanced '$' delimiter in: ${JSON.stringify(str.slice(0, 120))}`);
  }
}

const OPTIONAL_EMPTY_KEYS = new Set(['personalGoalNote', 'note', 'customTitle', 'teacherName']);

function walkLatexAndStrings(ctx, key, val) {
  if (typeof val === 'string') {
    if (!OPTIONAL_EMPTY_KEYS.has(key)) {
      checkNonEmptyString(ctx, val);
    }
    if (key && /latex$/i.test(key)) {
      if (val.includes('$')) {
        fail(ctx, `*Latex field must NOT contain '$' delimiters: ${JSON.stringify(val)}`);
      } else if (val.trim().length > 0) {
        compileLatex(ctx, val, true);
      }
    } else if (val.includes('$')) {
      scanInlineMath(ctx, val);
    }
  } else if (Array.isArray(val)) {
    val.forEach((item, idx) => walkLatexAndStrings(`${ctx}[${idx}]`, key, item));
  } else if (val && typeof val === 'object') {
    for (const [k, v] of Object.entries(val)) {
      walkLatexAndStrings(`${ctx}.${k}`, k, v);
    }
  }
}

function loadJson(fullPath, label) {
  if (!fs.existsSync(fullPath)) {
    fail(label, `Missing required file: ${path.relative(rootDir, fullPath)}`);
    return null;
  }
  const raw = fs.readFileSync(fullPath);
  if (raw.length >= 3 && raw[0] === 0xef && raw[1] === 0xbb && raw[2] === 0xbf) {
    fail(label, 'File contains UTF-8 BOM');
  }
  try {
    return JSON.parse(raw.toString('utf8'));
  } catch (err) {
    fail(label, `Invalid JSON: ${err.message}`);
    return null;
  }
}

function validateVideoRef(ctx, ref) {
  if (!ref || typeof ref !== 'object') {
    fail(ctx, 'Video ref must be an object');
    return;
  }
  if (ref.kind !== 'bvid' && ref.kind !== 'search') {
    fail(ctx, `Invalid videoRef.kind: ${ref.kind}`);
  }
  checkNonEmptyString(`${ctx}.title`, ref.title);
  checkNonEmptyString(`${ctx}.teacher`, ref.teacher);
  checkNonEmptyString(`${ctx}.url`, ref.url);
  if (typeof ref.url === 'string' && !ref.url.startsWith('https://')) {
    fail(`${ctx}.url`, `Video URL must start with https://, got ${ref.url}`);
  }
  if (ref.kind === 'bvid') {
    if (typeof ref.bvid !== 'string' || !/^BV[0-9A-Za-z]{10}$/.test(ref.bvid)) {
      fail(`${ctx}.bvid`, `Invalid Bilibili BV ID: ${JSON.stringify(ref.bvid)}`);
    }
  } else if (ref.kind === 'search') {
    checkNonEmptyString(`${ctx}.searchQuery`, ref.searchQuery);
  }
}

/* ============================================================================
 * 1. Validate public/data/curriculum_manifest.json
 * ========================================================================== */
const manifestPath = path.join(dataDir, 'curriculum_manifest.json');
const manifest = loadJson(manifestPath, 'curriculum_manifest.json');

const manifestLessonById = new Map();
const manifestChapterById = new Map();
const manifestLessonsByCourse = new Map();

if (manifest) {
  if (manifest.version !== '3.0') fail('manifest', `Expected version "3.0", got ${manifest.version}`);
  if (manifest.examCode !== '301') fail('manifest', `Expected examCode "301", got ${manifest.examCode}`);

  if (!Array.isArray(manifest.courses) || manifest.courses.length !== 4) {
    fail('manifest.courses', 'Must define exactly 4 course modules');
  } else {
    const seenCourses = new Set();
    for (const c of manifest.courses) {
      if (!VALID_COURSE_SUBJECTS.has(c.id)) fail(`manifest.courses:${c.id}`, `Invalid course id ${c.id}`);
      if (seenCourses.has(c.id)) fail(`manifest.courses:${c.id}`, `Duplicate course id ${c.id}`);
      seenCourses.add(c.id);
      if (!VALID_SUBJECTS.has(c.subject)) fail(`manifest.courses:${c.id}`, `Invalid subject ${c.subject}`);
      manifestLessonsByCourse.set(c.id, []);
    }
  }

  if (!Array.isArray(manifest.chapters) || manifest.chapters.length !== 25) {
    fail('manifest.chapters', `Expected 25 chapters, got ${manifest.chapters?.length}`);
  } else {
    for (const ch of manifest.chapters) {
      const chCtx = `manifest.chapter:${ch.id}`;
      if (manifestChapterById.has(ch.id)) fail(chCtx, `Duplicate chapter id ${ch.id}`);
      manifestChapterById.set(ch.id, ch);
      if (!VALID_COURSE_SUBJECTS.has(ch.courseSubject)) fail(chCtx, `Invalid courseSubject ${ch.courseSubject}`);
      if (!VALID_SUBJECTS.has(ch.subject)) fail(chCtx, `Invalid subject ${ch.subject}`);
      if (typeof ch.math1Exclusive !== 'boolean') fail(chCtx, 'math1Exclusive must be boolean');
      if (!Array.isArray(ch.lessons) || ch.lessons.length === 0) {
        fail(chCtx, 'Chapter must contain at least 1 lesson');
        continue;
      }
      for (const les of ch.lessons) {
        const lCtx = `manifest.lesson:${les.id}`;
        if (manifestLessonById.has(les.id)) fail(lCtx, `Duplicate lesson id ${les.id}`);
        if (les.chapterId !== ch.id) fail(lCtx, `chapterId mismatch (${les.chapterId} !== ${ch.id})`);
        if (!VALID_SYLLABUS.has(les.syllabusRequirement)) fail(lCtx, `Invalid syllabusRequirement ${les.syllabusRequirement}`);
        if (!VALID_FREQ.has(les.examFreq)) fail(lCtx, `Invalid examFreq ${les.examFreq}`);
        if (typeof les.math1Exclusive !== 'boolean') fail(lCtx, 'math1Exclusive must be boolean');
        if (typeof les.estimatedMinutes !== 'number' || les.estimatedMinutes < 15 || les.estimatedMinutes > 120) {
          fail(lCtx, `estimatedMinutes out of range [15, 120]: ${les.estimatedMinutes}`);
        }
        if (!Array.isArray(les.visualLabIds)) fail(lCtx, 'visualLabIds must be array');
        else les.visualLabIds.forEach((v) => { if (!VALID_VISUAL_LABS.has(v)) fail(lCtx, `Unknown visualLabId: ${v}`); });
        if (!Array.isArray(les.generatorIds)) fail(lCtx, 'generatorIds must be array');
        else les.generatorIds.forEach((g) => { if (!VALID_GENERATORS.has(g)) fail(lCtx, `Unknown generatorId: ${g}`); });
        if (!Array.isArray(les.videoRefs) || les.videoRefs.length === 0) {
          fail(lCtx, 'videoRefs must be non-empty array');
        } else {
          les.videoRefs.forEach((vr, i) => validateVideoRef(`${lCtx}.videoRefs[${i}]`, vr));
        }
        manifestLessonById.set(les.id, { ...les, courseSubject: ch.courseSubject, subject: ch.subject });
        manifestLessonsByCourse.get(ch.courseSubject)?.push(les.id);
      }
    }

    // Validate prerequisite DAG (every prerequisite exists & no cycles)
    const visiting = new Set();
    const visited = new Set();
    const checkCycle = (id) => {
      if (visiting.has(id)) {
        fail(`manifest.dag:${id}`, `Cyclic prerequisite detected involving ${id}`);
        return;
      }
      if (visited.has(id)) return;
      visiting.add(id);
      const entry = manifestLessonById.get(id);
      for (const p of entry?.prerequisites ?? []) {
        if (!manifestLessonById.has(p)) {
          fail(`manifest.prereq:${id}`, `Unknown prerequisite lessonId: ${p}`);
        } else {
          checkCycle(p);
        }
      }
      visiting.delete(id);
      visited.add(id);
    };
    for (const id of manifestLessonById.keys()) checkCycle(id);
  }

  if (manifestLessonById.size < 65 || manifestLessonById.size > 75) {
    fail('manifest', `Expected 65–75 lessons, got ${manifestLessonById.size}`);
  }

  // Validate examTimePlan totals 150 points / 180 minutes
  if (!Array.isArray(manifest.examTimePlan) || manifest.examTimePlan.length < 5) {
    fail('manifest.examTimePlan', 'Must contain >= 5 sections');
  } else {
    const pts = manifest.examTimePlan.reduce((s, x) => s + (x.points || 0), 0);
    const mins = manifest.examTimePlan.reduce((s, x) => s + (x.minutes || 0), 0);
    if (pts !== 150) fail('manifest.examTimePlan', `Total points ${pts} !== 150`);
    if (mins !== 180) fail('manifest.examTimePlan', `Total minutes ${mins} !== 180`);
  }

  walkLatexAndStrings('manifest', '', manifest);
}

/* ============================================================================
 * 2. Validate modular course files under public/data/courses/*.json
 * ========================================================================== */
const stats = {
  coursesValidated: 0,
  lessonsValidated: 0,
  conceptsTotal: 0,
  pitfallsTotal: 0,
  examplesTotal: 0,
  exercisesTotal: 0,
  exercisesByTier: { basic: 0, reinforce: 0, exam: 0 },
  exercisesByType: { choice: 0, blank: 0, solution: 0 },
};

const globalConceptIds = new Set();
const globalPitfallIds = new Set();
const globalExampleIds = new Set();
const globalExerciseIds = new Set();

function validateCourseFile(courseSubject) {
  const filename = `${courseSubject}.json`;
  const fullPath = path.join(coursesDir, filename);
  const data = loadJson(fullPath, filename);
  if (!data) return;

  stats.coursesValidated++;
  if (data.version !== '3.0') fail(filename, `Expected version "3.0", got ${data.version}`);
  if (data.courseSubject !== courseSubject) {
    fail(filename, `courseSubject mismatch: expected ${courseSubject}, got ${data.courseSubject}`);
  }
  if (!VALID_SUBJECTS.has(data.subject)) fail(filename, `Invalid subject ${data.subject}`);
  if (!Array.isArray(data.lessons)) {
    fail(filename, 'lessons must be an array');
    return;
  }

  const expectedIds = new Set(manifestLessonsByCourse.get(courseSubject) ?? []);
  const seenIds = new Set();

  for (const les of data.lessons) {
    const ctx = `${courseSubject}:${les.id}`;
    if (!checkNonEmptyString(`${ctx}.id`, les.id)) continue;
    if (seenIds.has(les.id)) fail(ctx, `Duplicate lesson id ${les.id}`);
    seenIds.add(les.id);

    const mEntry = manifestLessonById.get(les.id);
    if (!mEntry) {
      fail(ctx, `Lesson ID not registered in curriculum_manifest.json`);
    } else {
      if (les.chapterId !== mEntry.chapterId) {
        fail(ctx, `chapterId mismatch with manifest (${les.chapterId} !== ${mEntry.chapterId})`);
      }
      if (les.courseSubject !== mEntry.courseSubject) {
        fail(ctx, `courseSubject mismatch with manifest`);
      }
      if (les.subject !== mEntry.subject) {
        fail(ctx, `subject mismatch with manifest`);
      }
      if (les.math1Exclusive !== mEntry.math1Exclusive) {
        fail(ctx, `math1Exclusive mismatch with manifest (${les.math1Exclusive} !== ${mEntry.math1Exclusive})`);
      }
    }

    stats.lessonsValidated++;

    checkNonEmptyString(`${ctx}.intuition`, les.intuition, 30);
    if (!Array.isArray(les.learningObjectives) || les.learningObjectives.length < 2) {
      fail(`${ctx}.learningObjectives`, 'Must have at least 2 learningObjectives');
    }
    if (!Array.isArray(les.summaryPoints) || les.summaryPoints.length < 2) {
      fail(`${ctx}.summaryPoints`, 'Must have at least 2 summaryPoints');
    }

    if (Array.isArray(les.visualLabIds)) {
      les.visualLabIds.forEach((v) => {
        if (!VALID_VISUAL_LABS.has(v)) fail(ctx, `Invalid visualLabId: ${v}`);
      });
    } else {
      fail(ctx, 'visualLabIds must be an array');
    }

    if (Array.isArray(les.generatorIds)) {
      les.generatorIds.forEach((g) => {
        if (!VALID_GENERATORS.has(g)) fail(ctx, `Invalid generatorId: ${g}`);
      });
    } else {
      fail(ctx, 'generatorIds must be an array');
    }

    if (les.videoRefs !== undefined) {
      if (!Array.isArray(les.videoRefs)) fail(`${ctx}.videoRefs`, 'videoRefs must be an array if provided');
      else les.videoRefs.forEach((vr, i) => validateVideoRef(`${ctx}.videoRefs[${i}]`, vr));
    }

    // Concepts (min 2, each with expandable derivationSteps)
    const lessonConceptIds = new Set();
    if (!Array.isArray(les.concepts) || les.concepts.length < 2) {
      fail(`${ctx}.concepts`, `Expected >= 2 concepts, got ${les.concepts?.length ?? 0}`);
    } else {
      for (const c of les.concepts) {
        const cCtx = `${ctx}.concept:${c.id}`;
        stats.conceptsTotal++;
        if (checkNonEmptyString(`${cCtx}.id`, c.id)) {
          if (globalConceptIds.has(c.id)) fail(cCtx, `Duplicate global concept id ${c.id}`);
          globalConceptIds.add(c.id);
          lessonConceptIds.add(c.id);
        }
        if (c.kind !== undefined && !VALID_CONCEPT_KINDS.has(c.kind)) {
          fail(cCtx, `Invalid concept kind: ${c.kind}`);
        }
        checkNonEmptyString(`${cCtx}.title`, c.title);
        checkNonEmptyString(`${cCtx}.intuition`, c.intuition, 15);
        checkNonEmptyString(`${cCtx}.definitionLatex`, c.definitionLatex);
        if (!Array.isArray(c.conditions) || c.conditions.length === 0) {
          fail(`${cCtx}.conditions`, 'conditions must be a non-empty array');
        }
        if (!Array.isArray(c.derivationSteps) || c.derivationSteps.length < 2) {
          fail(`${cCtx}.derivationSteps`, `Expected >= 2 derivationSteps, got ${c.derivationSteps?.length ?? 0}`);
        }
        if (c.visualLabId !== undefined && !VALID_VISUAL_LABS.has(c.visualLabId)) {
          fail(cCtx, `Invalid visualLabId: ${c.visualLabId}`);
        }
      }
    }

    // Pitfalls (min 1)
    if (!Array.isArray(les.pitfalls) || les.pitfalls.length < 1) {
      fail(`${ctx}.pitfalls`, 'Expected >= 1 pitfall check');
    } else {
      for (const p of les.pitfalls) {
        const pCtx = `${ctx}.pitfall:${p.id}`;
        stats.pitfallsTotal++;
        if (checkNonEmptyString(`${pCtx}.id`, p.id)) {
          if (globalPitfallIds.has(p.id)) fail(pCtx, `Duplicate global pitfall id ${p.id}`);
          globalPitfallIds.add(p.id);
        }
        if (typeof p.isTrue !== 'boolean') fail(pCtx, 'isTrue must be boolean');
        checkNonEmptyString(`${pCtx}.title`, p.title);
        checkNonEmptyString(`${pCtx}.statement`, p.statement);
        checkNonEmptyString(`${pCtx}.myth`, p.myth);
        checkNonEmptyString(`${pCtx}.truth`, p.truth);
        checkNonEmptyString(`${pCtx}.examTip`, p.examTip);
      }
    }

    // Worked Examples (min 2, each with triggerSignals, thinkingPrompt + options, >=3 non-skipping steps)
    if (!Array.isArray(les.workedExamples) || les.workedExamples.length < 2) {
      fail(`${ctx}.workedExamples`, `Expected >= 2 workedExamples, got ${les.workedExamples?.length ?? 0}`);
    } else {
      for (const ex of les.workedExamples) {
        const eCtx = `${ctx}.example:${ex.id}`;
        stats.examplesTotal++;
        if (checkNonEmptyString(`${eCtx}.id`, ex.id)) {
          if (globalExampleIds.has(ex.id)) fail(eCtx, `Duplicate global example id ${ex.id}`);
          globalExampleIds.add(ex.id);
        }
        checkNonEmptyString(`${eCtx}.title`, ex.title);
        checkNonEmptyString(`${eCtx}.stem`, ex.stem);
        if (!Array.isArray(ex.triggerSignals) || ex.triggerSignals.length === 0) {
          fail(`${eCtx}.triggerSignals`, 'triggerSignals must be non-empty array');
        }
        checkNonEmptyString(`${eCtx}.thinkingPrompt`, ex.thinkingPrompt);
        if (!Array.isArray(ex.thinkingOptions) || ex.thinkingOptions.length < 3 || ex.thinkingOptions.length > 4) {
          fail(`${eCtx}.thinkingOptions`, 'thinkingOptions must have 3 or 4 choices');
        } else if (
          typeof ex.thinkingCorrectIndex !== 'number' ||
          !Number.isInteger(ex.thinkingCorrectIndex) ||
          ex.thinkingCorrectIndex < 0 ||
          ex.thinkingCorrectIndex >= ex.thinkingOptions.length
        ) {
          fail(`${eCtx}.thinkingCorrectIndex`, `Out of range index: ${ex.thinkingCorrectIndex}`);
        }
        checkNonEmptyString(`${eCtx}.thinkingExplanation`, ex.thinkingExplanation);
        if (!Array.isArray(ex.steps) || ex.steps.length < 3) {
          fail(`${eCtx}.steps`, `Non-skipping worked example requires >= 3 steps, got ${ex.steps?.length ?? 0}`);
        } else {
          ex.steps.forEach((st, idx) => {
            checkNonEmptyString(`${eCtx}.steps[${idx}].label`, st?.label);
            checkNonEmptyString(`${eCtx}.steps[${idx}].content`, st?.content);
          });
        }
        checkNonEmptyString(`${eCtx}.answerLatex`, ex.answerLatex);
        checkNonEmptyString(`${eCtx}.takeaway`, ex.takeaway);
      }
    }

    // Exercises (min 4 covering basic + reinforce + exam, non-skipping solutionSteps >= 3)
    const tiersSeen = new Set();
    if (!Array.isArray(les.exercises) || les.exercises.length < 4) {
      fail(`${ctx}.exercises`, `Expected >= 4 exercises, got ${les.exercises?.length ?? 0}`);
    } else {
      for (const q of les.exercises) {
        const qCtx = `${ctx}.exercise:${q.id}`;
        stats.exercisesTotal++;
        if (checkNonEmptyString(`${qCtx}.id`, q.id)) {
          if (globalExerciseIds.has(q.id)) fail(qCtx, `Duplicate global exercise id ${q.id}`);
          globalExerciseIds.add(q.id);
        }
        if (!VALID_TIERS.has(q.tier)) fail(qCtx, `Invalid tier: ${q.tier}`);
        else {
          tiersSeen.add(q.tier);
          stats.exercisesByTier[q.tier]++;
        }
        if (!VALID_EX_TYPES.has(q.type)) fail(qCtx, `Invalid type: ${q.type}`);
        else stats.exercisesByType[q.type]++;

        checkNonEmptyString(`${qCtx}.stem`, q.stem);
        checkNonEmptyString(`${qCtx}.answer`, q.answer);
        checkNonEmptyString(`${qCtx}.answerLatex`, q.answerLatex);
        checkNonEmptyString(`${qCtx}.hint`, q.hint);
        checkNonEmptyString(`${qCtx}.strategyAnalysis`, q.strategyAnalysis, 15);
        if (!Array.isArray(q.solutionSteps) || q.solutionSteps.length < 3) {
          fail(`${qCtx}.solutionSteps`, `Non-skipping solution requires >= 3 steps, got ${q.solutionSteps?.length ?? 0}`);
        }
        if (!Array.isArray(q.commonMistakes) || q.commonMistakes.length === 0) {
          fail(`${qCtx}.commonMistakes`, 'commonMistakes must be non-empty array');
        }

        if (q.type === 'choice') {
          if (!Array.isArray(q.options) || q.options.length !== 4) {
            fail(qCtx, 'choice exercise must have exactly 4 options');
          } else {
            const keys = new Set(q.options.map((o) => o.key));
            if (keys.size !== 4 || ![...VALID_CHOICE_KEYS].every((k) => keys.has(k))) {
              fail(qCtx, `choice options must have keys A/B/C/D, got ${[...keys].join(',')}`);
            }
          }
          if (!VALID_CHOICE_KEYS.has(q.answer)) {
            fail(qCtx, `choice answer must be A/B/C/D, got ${JSON.stringify(q.answer)}`);
          }
          if (!q.optionAnalyses || typeof q.optionAnalyses !== 'object') {
            fail(`${qCtx}.optionAnalyses`, 'choice exercise MUST include optionAnalyses for A/B/C/D');
          } else {
            for (const k of VALID_CHOICE_KEYS) {
              checkNonEmptyString(`${qCtx}.optionAnalyses.${k}`, q.optionAnalyses[k]);
            }
          }
        }

        if (Array.isArray(q.relatedConceptIds)) {
          for (const cid of q.relatedConceptIds) {
            if (!lessonConceptIds.has(cid)) {
              fail(qCtx, `relatedConceptId ${cid} not found in this lesson's concepts`);
            }
          }
        }
        if (Array.isArray(q.generatorIds)) {
          for (const gid of q.generatorIds) {
            if (!VALID_GENERATORS.has(gid)) fail(qCtx, `Unknown generatorId: ${gid}`);
          }
        }
      }

      for (const reqTier of ['basic', 'reinforce', 'exam']) {
        if (!tiersSeen.has(reqTier)) {
          fail(`${ctx}.exercises`, `Missing required tier "${reqTier}" (must cover basic + reinforce + exam)`);
        }
      }
    }

    walkLatexAndStrings(ctx, '', les);
  }

  // Ensure 100% alignment: no missing lessons from manifest
  for (const id of expectedIds) {
    if (!seenIds.has(id)) {
      fail(filename, `Missing lesson required by manifest: ${id}`);
    }
  }
}

if (!manifestOnly) {
  const targetCourses = courseArg
    ? [courseArg]
    : ['calculus_upper', 'calculus_lower', 'linear_algebra', 'probability_stats'];
  for (const cs of targetCourses) {
    if (!VALID_COURSE_SUBJECTS.has(cs)) {
      fail('cli', `Unknown --course value: ${cs}`);
    } else {
      validateCourseFile(cs);
    }
  }
}

/* ============================================================================
 * 3. Zero University / Major Branding Scan
 * ========================================================================== */
function walkFiles(dirPath, out = []) {
  if (!fs.existsSync(dirPath)) return out;
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.git') continue;
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) walkFiles(full, out);
    else if (/\.(ts|tsx|js|mjs|cjs|json|html|md|webmanifest|css|bat)$/i.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

let brandingFilesScanned = 0;
if (!skipBrandingScan && !manifestOnly && !courseArg) {
  const scanTargets = [
    path.join(rootDir, 'index.html'),
    path.join(rootDir, 'README.md'),
    path.join(rootDir, 'package.json'),
    path.join(rootDir, 'start.bat'),
    ...walkFiles(path.join(rootDir, 'public')),
    ...walkFiles(path.join(rootDir, 'src')),
  ];
  for (const filePath of scanTargets) {
    if (!fs.existsSync(filePath)) continue;
    brandingFilesScanned++;
    const content = fs.readFileSync(filePath, 'utf8');
    const lines = content.split(/\r?\n/);
    lines.forEach((line, idx) => {
      const m = line.match(FORBIDDEN_BRANDING_RE);
      if (m) {
        const rel = path.relative(rootDir, filePath).replace(/\\/g, '/');
        fail(`branding:${rel}:${idx + 1}`, `Forbidden university/major branding "${m[0]}" found`);
      }
    });
  }
} else if (courseArg) {
  const courseFile = path.join(coursesDir, `${courseArg}.json`);
  if (fs.existsSync(courseFile)) {
    brandingFilesScanned++;
    const content = fs.readFileSync(courseFile, 'utf8');
    const lines = content.split(/\r?\n/);
    lines.forEach((line, idx) => {
      const m = line.match(FORBIDDEN_BRANDING_RE);
      if (m) {
        const rel = path.relative(rootDir, courseFile).replace(/\\/g, '/');
        fail(`branding:${rel}:${idx + 1}`, `Forbidden university/major branding "${m[0]}" found`);
      }
    });
  }
} else if (manifestOnly) {
  // In manifest-only mode (Phase 1 check), verify Phase 1 files & manifest have zero branding
  const phase1Targets = [
    path.join(rootDir, 'index.html'),
    path.join(rootDir, 'README.md'),
    path.join(rootDir, 'package.json'),
    path.join(rootDir, 'start.bat'),
    path.join(rootDir, 'public/manifest.webmanifest'),
    manifestPath,
    ...walkFiles(path.join(rootDir, 'src/types')),
  ];
  for (const filePath of phase1Targets) {
    if (!fs.existsSync(filePath)) continue;
    brandingFilesScanned++;
    const content = fs.readFileSync(filePath, 'utf8');
    const lines = content.split(/\r?\n/);
    lines.forEach((line, idx) => {
      const m = line.match(FORBIDDEN_BRANDING_RE);
      if (m) {
        const rel = path.relative(rootDir, filePath).replace(/\\/g, '/');
        fail(`branding:${rel}:${idx + 1}`, `Forbidden university/major branding "${m[0]}" found`);
      }
    });
  }
}

/* ============================================================================
 * Summary Report
 * ========================================================================== */
console.log('=== KaoYanMath I (v3.0) Curriculum & Corpus Validation ===');
console.log(
  `Manifest         : ${manifestChapterById.size} chapters, ${manifestLessonById.size} lessons`,
);
if (!manifestOnly) {
  console.log(
    `Courses checked  : ${stats.coursesValidated} module(s), ${stats.lessonsValidated} lessons`,
  );
  console.log(
    `Content totals   : concepts=${stats.conceptsTotal}, pitfalls=${stats.pitfallsTotal}, examples=${stats.examplesTotal}, exercises=${stats.exercisesTotal}`,
  );
  console.log(
    `Exercise tiers   : ${JSON.stringify(stats.exercisesByTier)} | types=${JSON.stringify(stats.exercisesByType)}`,
  );
}
console.log(`KaTeX checks     : ${katexCount} expressions compiled`);
console.log(`Branding scan    : ${brandingFilesScanned} files scanned`);

if (errors.length > 0) {
  console.error(`\nFAILED with ${errors.length} error(s):`);
  for (const e of errors.slice(0, 80)) console.error('  ✗ ' + e);
  if (errors.length > 80) console.error(`  ... and ${errors.length - 80} more`);
  process.exit(1);
}
console.log('\nPASS: 0 KaTeX errors, 0 schema errors, 0 forbidden branding hits.');
