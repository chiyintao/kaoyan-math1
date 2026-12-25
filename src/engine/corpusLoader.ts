import {
  COURSE_SUBJECT_META,
  type CourseModuleData,
  type CourseSubject,
  type CurriculumManifest,
  type HandbookFilterState,
  type HandbookFormula,
  type ICurriculumLoader,
  type LessonManifestEntry,
  type LessonSpec,
  type LessonVideoRef,
  type MathSubject,
  type PreferredTeachers,
  type WeakTheoremRecord,
} from '@/types';

export const CURRICULUM_MANIFEST_PATH = 'data/curriculum_manifest.json';

export const COURSE_SUBJECT_ORDER: readonly CourseSubject[] = [
  'calculus_upper',
  'calculus_lower',
  'linear_algebra',
  'probability_stats',
] as const;

export const COURSE_DATA_FILES: Record<CourseSubject, string> = {
  calculus_upper: COURSE_SUBJECT_META.calculus_upper.dataFile,
  calculus_lower: COURSE_SUBJECT_META.calculus_lower.dataFile,
  linear_algebra: COURSE_SUBJECT_META.linear_algebra.dataFile,
  probability_stats: COURSE_SUBJECT_META.probability_stats.dataFile,
};

function getBaseUrl(): string {
  const base = import.meta.env?.BASE_URL ?? '/';
  return base.endsWith('/') ? base : `${base}/`;
}

/**
 * Resolves a public asset path cleanly against Vite's `BASE_URL` so both `/` and
 * GitHub Pages subpaths like `/kaoyan-math1/` work identically.
 */
export function resolveCorpusUrl(relativePath: string): string {
  const cleanRel = relativePath.replace(/^\/+/, '');
  return `${getBaseUrl()}${cleanRel}`;
}

async function fetchJson<T>(relativePath: string, label: string): Promise<T> {
  const url = resolveCorpusUrl(relativePath);
  const res = await fetch(url, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`加载${label}失败（HTTP ${res.status} · ${url}）`);
  }
  return (await res.json()) as T;
}

/* ============================================================================
 * Bilibili Safe URL & BV Input Parsing Helpers
 * ========================================================================== */

export interface ParsedBilibiliVideo {
  bvid: string;
  page: number;
  watchUrl: string;
  embedUrl: string;
}

export type BilibiliValidationResult =
  | { ok: true; data: ParsedBilibiliVideo }
  | { ok: false; error: string };

const BV_REGEX = /\b(BV1[0-9A-Za-z]{9})\b/;
const B23_SHORTLINK_REGEX = /(?:https?:\/\/)?(?:www\.)?b23\.tv\/[0-9A-Za-z]+/i;

/**
 * Builds a clean Bilibili keyword search URL from a teacher template plus chapter/lesson titles.
 */
export function buildBilibiliSearchUrl(
  template: string,
  chapterTitle: string,
  lessonTitle: string = '',
): string {
  const query = template
    .replace(/\{chapterTitle\}/g, chapterTitle.trim())
    .replace(/\{lessonTitle\}/g, lessonTitle.trim())
    .replace(/\s+/g, ' ')
    .trim();
  return `https://search.bilibili.com/all?keyword=${encodeURIComponent(query)}`;
}

/**
 * Builds a canonical Bilibili watch URL from a validated BV ID and optional episode page.
 */
export function buildBilibiliWatchUrl(bvid: string, page?: number): string {
  const safePage =
    typeof page === 'number' && Number.isFinite(page) && page >= 2 ? Math.trunc(page) : undefined;
  return safePage
    ? `https://www.bilibili.com/video/${encodeURIComponent(bvid)}?p=${safePage}`
    : `https://www.bilibili.com/video/${encodeURIComponent(bvid)}`;
}

/**
 * Builds the official on-demand Bilibili iframe embed URL (never autoplays).
 */
export function buildBilibiliEmbedUrl(bvid: string, page?: number): string {
  const safePage =
    typeof page === 'number' && Number.isFinite(page) && page >= 1 ? Math.trunc(page) : 1;
  return `https://player.bilibili.com/player.html?bvid=${encodeURIComponent(bvid)}&page=${safePage}&high_quality=1&autoplay=0`;
}

function extractPageNumber(raw: string): number {
  // Match query parameter ?p=3, &p=3, ?page=3, &page=3, or shorthand "p3" / "P3"
  const queryMatch = /[?&](?:p|page)=(\d+)/i.exec(raw);
  if (queryMatch) {
    const parsed = Number.parseInt(queryMatch[1], 10);
    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 9999) {
      return parsed;
    }
  }
  const trailingMatch = /(?:\s+|\/)p(\d+)\b/i.exec(raw);
  if (trailingMatch) {
    const parsed = Number.parseInt(trailingMatch[1], 10);
    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 9999) {
      return parsed;
    }
  }
  return 1;
}

/**
 * Validates user Bilibili video input (`BV1...`, `https://www.bilibili.com/video/BV1...?p=3`,
 * player iframe URLs, or `b23.tv` detection) and returns structured result or actionable error.
 */
export function validateBilibiliInput(raw: string): BilibiliValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: '请输入 B 站视频链接或 BV 号（例如 BV1Eb411u7Fw 或带 ?p=3 的分P链接）' };
  }

  const bvMatch = BV_REGEX.exec(trimmed);
  if (bvMatch) {
    const bvid = bvMatch[1];
    const page = extractPageNumber(trimmed);
    return {
      ok: true,
      data: {
        bvid,
        page,
        watchUrl: buildBilibiliWatchUrl(bvid, page),
        embedUrl: buildBilibiliEmbedUrl(bvid, page),
      },
    };
  }

  if (B23_SHORTLINK_REGEX.test(trimmed)) {
    return {
      ok: false,
      error:
        '检测到 b23.tv 短链接：因浏览器跨域限制无法自动解析短链，请先在浏览器打开后复制含 BV 号的完整链接或直接粘贴 BV1... 编号',
    };
  }

  return {
    ok: false,
    error: '未识别到有效的 B 站 BV 号（格式应为 BV1 开头的 12 位编号，如 BV1Eb411u7Fw）',
  };
}

/**
 * Parses a Bilibili BV ID or URL into `{ bvid, page, watchUrl, embedUrl }`, or `null` if invalid.
 */
export function parseBilibiliInput(raw: string): ParsedBilibiliVideo | null {
  const res = validateBilibiliInput(raw);
  return res.ok ? res.data : null;
}

/* ============================================================================
 * Manifest-Backed Video Hydration & Teacher Ordering
 * ========================================================================== */

/**
 * Hydrates a lesson's companion `videoRefs` from `curriculum_manifest.json` when omitted,
 * and prioritizes the student's preferred teacher for that subject.
 */
export function resolveLessonVideoRefs(
  lessonOrEntry: Pick<LessonManifestEntry, 'id' | 'chapterId' | 'title'> & {
    videoRefs?: LessonVideoRef[];
  },
  manifest: CurriculumManifest | null,
  preferredTeachers?: PreferredTeachers,
): LessonVideoRef[] {
  const chapter = manifest?.chapters.find((c) => c.id === lessonOrEntry.chapterId) ?? null;
  const manifestEntry =
    chapter?.lessons.find((l) => l.id === lessonOrEntry.id) ?? null;

  const baseRefs: LessonVideoRef[] =
    lessonOrEntry.videoRefs && lessonOrEntry.videoRefs.length > 0
      ? [...lessonOrEntry.videoRefs]
      : manifestEntry?.videoRefs
        ? [...manifestEntry.videoRefs]
        : [];

  if (!manifest || !chapter) {
    return baseRefs;
  }

  // Ensure every ref with a searchQuery has a clean encoded Bilibili search URL
  const normalizedRefs = baseRefs.map((ref): LessonVideoRef => {
    if (ref.kind === 'bvid' && ref.bvid) {
      return {
        ...ref,
        url: ref.url || buildBilibiliWatchUrl(ref.bvid, ref.page),
      };
    }
    if (ref.kind === 'search') {
      const url = ref.url || buildBilibiliSearchUrl(ref.searchQuery ?? ref.title, chapter.title, lessonOrEntry.title);
      return { ...ref, url };
    }
    return ref;
  });

  if (!preferredTeachers) {
    return normalizedRefs;
  }

  const preferredTeacherId = preferredTeachers[chapter.subject];
  const preferredPreset = manifest.teachers.find(
    (t) => t.id === preferredTeacherId && t.subject === chapter.subject,
  );
  if (!preferredPreset) {
    return normalizedRefs;
  }

  // Check if preferred teacher already exists among refs (either verified bvid like 宋浩 or search ref)
  const matchingIndex = normalizedRefs.findIndex((ref) => ref.teacher === preferredPreset.name);
  if (matchingIndex === 0) {
    return normalizedRefs;
  }

  if (matchingIndex > 0) {
    const preferredRef = normalizedRefs[matchingIndex];
    const others = normalizedRefs.filter((_, idx) => idx !== matchingIndex);
    return [preferredRef, ...others];
  }

  // Synthesize preferred teacher search ref from manifest teacher preset template
  const generatedPreferred: LessonVideoRef = {
    kind: 'search',
    title: `${preferredPreset.name}精讲：${lessonOrEntry.title}`,
    teacher: preferredPreset.name,
    searchQuery: preferredPreset.searchTemplate
      .replace(/\{chapterTitle\}/g, chapter.title)
      .replace(/\{lessonTitle\}/g, lessonOrEntry.title),
    url: buildBilibiliSearchUrl(preferredPreset.searchTemplate, chapter.title, lessonOrEntry.title),
    note: preferredPreset.styleTag,
  };

  return [generatedPreferred, ...normalizedRefs];
}

/* ============================================================================
 * Lazy-Loading Curriculum & Course Module Loader (`ICurriculumLoader`)
 * ========================================================================== */

let manifestPromise: Promise<CurriculumManifest> | null = null;
const courseModulePromises = new Map<CourseSubject, Promise<CourseModuleData>>();

export function loadManifest(): Promise<CurriculumManifest> {
  if (!manifestPromise) {
    manifestPromise = fetchJson<CurriculumManifest>(
      CURRICULUM_MANIFEST_PATH,
      '数学一课程大纲',
    ).catch((err) => {
      manifestPromise = null;
      throw err;
    });
  }
  return manifestPromise;
}

export function loadCourseModule(courseSubject: CourseSubject): Promise<CourseModuleData> {
  const existing = courseModulePromises.get(courseSubject);
  if (existing) return existing;

  const meta = COURSE_SUBJECT_META[courseSubject];
  const promise = Promise.all([
    loadManifest().catch(() => null),
    fetchJson<CourseModuleData>(meta.dataFile, `${meta.title}课程内容`),
  ])
    .then(([manifest, moduleData]) => {
      const hydratedLessons: LessonSpec[] = moduleData.lessons.map((lesson) => ({
        ...lesson,
        videoRefs: resolveLessonVideoRefs(lesson, manifest),
      }));
      return {
        ...moduleData,
        lessons: hydratedLessons,
      };
    })
    .catch((err) => {
      courseModulePromises.delete(courseSubject);
      throw err;
    });

  courseModulePromises.set(courseSubject, promise);
  return promise;
}

export async function loadAllCourses(): Promise<Record<CourseSubject, CourseModuleData>> {
  const [calculus_upper, calculus_lower, linear_algebra, probability_stats] = await Promise.all([
    loadCourseModule('calculus_upper'),
    loadCourseModule('calculus_lower'),
    loadCourseModule('linear_algebra'),
    loadCourseModule('probability_stats'),
  ]);

  return {
    calculus_upper,
    calculus_lower,
    linear_algebra,
    probability_stats,
  };
}

export async function loadLesson(lessonId: string): Promise<LessonSpec | null> {
  const manifest = await loadManifest();
  const chapter = manifest.chapters.find((c) => c.lessons.some((l) => l.id === lessonId));
  if (!chapter) return null;

  const courseModule = await loadCourseModule(chapter.courseSubject);
  return courseModule.lessons.find((l) => l.id === lessonId) ?? null;
}

/**
 * Extracts flat `HandbookFormula[]` across all loaded course modules in canonical chapter/lesson order,
 * preserving `lessonId` & `chapterId` links back to `LessonClassroom`.
 */
export function extractHandbookFormulas(
  manifest: CurriculumManifest,
  courses: Partial<Record<CourseSubject, CourseModuleData>>,
): HandbookFormula[] {
  const lessonMap = new Map<string, LessonSpec>();
  for (const subjectKey of COURSE_SUBJECT_ORDER) {
    const mod = courses[subjectKey];
    if (!mod) continue;
    for (const lesson of mod.lessons) {
      lessonMap.set(lesson.id, lesson);
    }
  }

  const formulas: HandbookFormula[] = [];

  for (const chapter of manifest.chapters) {
    for (const entry of chapter.lessons) {
      const lesson = lessonMap.get(entry.id);
      if (!lesson) continue;

      for (const concept of lesson.concepts) {
        formulas.push({
          id: concept.id,
          lessonId: lesson.id,
          lessonTitle: lesson.title,
          chapterId: chapter.id,
          chapterTitle: chapter.title,
          courseSubject: chapter.courseSubject,
          subject: chapter.subject,
          title: concept.title,
          kind: concept.kind ?? 'formula',
          latex: concept.definitionLatex,
          conditions: concept.conditions,
          intuition: concept.intuition,
          derivationSteps: concept.derivationSteps,
          secondaryConclusions: concept.secondaryConclusions,
          visualLabId: concept.visualLabId,
          mnemonic: concept.mnemonic,
          examFreq: concept.examFreq ?? lesson.examFreq,
          math1Exclusive: Boolean(concept.math1Exclusive ?? lesson.math1Exclusive),
        });
      }
    }
  }

  return formulas;
}

export function clearCache(): void {
  manifestPromise = null;
  courseModulePromises.clear();
}

/** Alias kept for ergonomic imports alongside `ICurriculumLoader.clearCache`. */
export const clearCorpusCache = clearCache;

/* ============================================================================
 * Handbook Filtering & Unified Curriculum Search (CommandPalette / Handbook)
 * ========================================================================== */

function normalizeQuery(raw?: string): string {
  return (raw ?? '').trim().toLowerCase();
}

export function filterHandbookFormulas(
  formulas: HandbookFormula[],
  filter: Partial<HandbookFilterState>,
  weakTheoremsMap?: Record<string, WeakTheoremRecord>,
): HandbookFormula[] {
  const query = normalizeQuery(filter.query);
  const tokens = query ? query.split(/\s+/).filter(Boolean) : [];
  const subject = filter.subject ?? 'all';
  const examFreq = filter.examFreq ?? 'all';
  const math1Only = Boolean(filter.math1Only);
  const weakOnly = Boolean(filter.weakOnly);

  return formulas.filter((item) => {
    if (subject !== 'all' && item.subject !== subject) return false;
    if (examFreq !== 'all' && item.examFreq !== examFreq) return false;
    if (math1Only && !item.math1Exclusive) return false;
    if (weakOnly) {
      const wt = weakTheoremsMap?.[item.id];
      if (!wt || wt.mastered) return false;
    }

    if (tokens.length === 0) return true;
    const haystack = [
      item.id,
      item.title,
      item.chapterTitle,
      item.lessonTitle,
      item.latex,
      item.intuition,
      item.mnemonic ?? '',
      ...item.conditions,
      ...(item.secondaryConclusions?.map((sc) => `${sc.label} ${sc.latex}`) ?? []),
    ]
      .join(' ')
      .toLowerCase();

    return tokens.every((tok) => haystack.includes(tok));
  });
}

export interface CurriculumSearchHit {
  type: 'lesson' | 'concept' | 'pitfall' | 'example';
  id: string;
  lessonId: string;
  chapterId: string;
  chapterTitle: string;
  title: string;
  subtitle: string;
  subject: MathSubject;
  courseSubject: CourseSubject;
  math1Exclusive: boolean;
  score: number;
}

/**
 * Fast unified full-text search across the 70-lesson manifest spine AND all currently loaded
 * concepts, pitfalls, and worked examples for `Ctrl+K` CommandPalette.
 */
export function searchCurriculum(
  manifest: CurriculumManifest | null,
  loadedCourses: Partial<Record<CourseSubject, CourseModuleData>>,
  query: string,
  options?: { subject?: MathSubject | 'all'; limit?: number },
): CurriculumSearchHit[] {
  if (!manifest) return [];
  const q = normalizeQuery(query);
  const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
  const subjectFilter = options?.subject ?? 'all';
  const limit = options?.limit ?? 30;

  const scoreText = (title: string, body: string): number => {
    if (tokens.length === 0) return 1;
    const tLow = title.toLowerCase();
    const bLow = body.toLowerCase();
    if (!tokens.every((tok) => tLow.includes(tok) || bLow.includes(tok))) return 0;
    let score = 1;
    if (tLow.includes(q)) score += 6;
    for (const tok of tokens) {
      if (tLow.includes(tok)) score += 3;
      else if (bLow.includes(tok)) score += 1;
    }
    return score;
  };

  const hits: CurriculumSearchHit[] = [];
  const lessonsById = new Map<string, LessonSpec>();
  for (const key of COURSE_SUBJECT_ORDER) {
    const mod = loadedCourses[key];
    if (!mod) continue;
    for (const lesson of mod.lessons) {
      lessonsById.set(lesson.id, lesson);
    }
  }

  for (const chapter of manifest.chapters) {
    if (subjectFilter !== 'all' && chapter.subject !== subjectFilter) continue;

    for (const entry of chapter.lessons) {
      const lessonBody = `${chapter.title} ${entry.subtitle} ${entry.id} ${entry.syllabusRequirement}`;
      const lessonScore = scoreText(entry.title, lessonBody);
      if (lessonScore > 0) {
        hits.push({
          type: 'lesson',
          id: entry.id,
          lessonId: entry.id,
          chapterId: chapter.id,
          chapterTitle: chapter.title,
          title: entry.title,
          subtitle: entry.subtitle,
          subject: chapter.subject,
          courseSubject: chapter.courseSubject,
          math1Exclusive: entry.math1Exclusive,
          score: lessonScore + 1.0,
        });
      }

      const loaded = lessonsById.get(entry.id);
      if (!loaded) continue;

      for (const concept of loaded.concepts) {
        const cBody = `${chapter.title} ${loaded.title} ${concept.intuition} ${concept.definitionLatex} ${concept.mnemonic ?? ''}`;
        const cScore = scoreText(concept.title, cBody);
        if (cScore > 0) {
          hits.push({
            type: 'concept',
            id: concept.id,
            lessonId: loaded.id,
            chapterId: chapter.id,
            chapterTitle: chapter.title,
            title: concept.title,
            subtitle: loaded.title,
            subject: chapter.subject,
            courseSubject: chapter.courseSubject,
            math1Exclusive: Boolean(concept.math1Exclusive ?? loaded.math1Exclusive),
            score: cScore + 0.6,
          });
        }
      }

      for (const pitfall of loaded.pitfalls) {
        const pBody = `${chapter.title} ${loaded.title} ${pitfall.statement} ${pitfall.truth} ${pitfall.examTip}`;
        const pScore = scoreText(pitfall.title, pBody);
        if (pScore > 0) {
          hits.push({
            type: 'pitfall',
            id: pitfall.id,
            lessonId: loaded.id,
            chapterId: chapter.id,
            chapterTitle: chapter.title,
            title: pitfall.title,
            subtitle: loaded.title,
            subject: chapter.subject,
            courseSubject: chapter.courseSubject,
            math1Exclusive: loaded.math1Exclusive,
            score: pScore + 0.3,
          });
        }
      }

      for (const ex of loaded.workedExamples) {
        const eBody = `${chapter.title} ${loaded.title} ${ex.stem} ${ex.triggerSignals.join(' ')} ${ex.takeaway}`;
        const eScore = scoreText(ex.title, eBody);
        if (eScore > 0) {
          hits.push({
            type: 'example',
            id: ex.id,
            lessonId: loaded.id,
            chapterId: chapter.id,
            chapterTitle: chapter.title,
            title: ex.title,
            subtitle: loaded.title,
            subject: chapter.subject,
            courseSubject: chapter.courseSubject,
            math1Exclusive: loaded.math1Exclusive,
            score: eScore + 0.2,
          });
        }
      }
    }
  }

  hits.sort((a, b) => b.score - a.score);
  return hits.slice(0, limit);
}

export const corpusLoader: ICurriculumLoader = {
  loadManifest,
  loadCourseModule,
  loadAllCourses,
  loadLesson,
  extractHandbookFormulas,
  clearCache,
};
