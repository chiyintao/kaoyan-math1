import { readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildBilibiliEmbedUrl,
  buildBilibiliSearchUrl,
  buildBilibiliWatchUrl,
  clearCache,
  corpusLoader,
  extractHandbookFormulas,
  filterHandbookFormulas,
  loadAllCourses,
  loadCourseModule,
  loadLesson,
  loadManifest,
  parseBilibiliInput,
  resolveCorpusUrl,
  resolveLessonVideoRefs,
  searchCurriculum,
  validateBilibiliInput,
} from '@/engine/corpusLoader';
import type { CourseModuleData, CourseSubject, CurriculumManifest, LessonSpec } from '@/types';

const REAL_MANIFEST: CurriculumManifest = JSON.parse(
  readFileSync(path.resolve(process.cwd(), 'public/data/curriculum_manifest.json'), 'utf8'),
) as CurriculumManifest;

function makeSyntheticModule(courseSubject: CourseSubject): CourseModuleData {
  const chapters = REAL_MANIFEST.chapters.filter((c) => c.courseSubject === courseSubject);
  const subject = chapters[0].subject;
  const lessons: LessonSpec[] = chapters.flatMap((ch) =>
    ch.lessons.map((entry) => ({
      id: entry.id,
      chapterId: ch.id,
      courseSubject,
      subject,
      order: entry.order,
      title: entry.title,
      subtitle: entry.subtitle,
      syllabusRequirement: entry.syllabusRequirement,
      examFreq: entry.examFreq,
      math1Exclusive: entry.math1Exclusive,
      estimatedMinutes: entry.estimatedMinutes,
      prerequisites: entry.prerequisites,
      learningObjectives: [`掌握${entry.title}核心方法`, `熟练求解本节典型考题`],
      intuition: `从几何与结构直觉出发，理解${entry.title}为什么在考研数学一中至关重要。`,
      // Intentionally omit videoRefs to verify manifest hydration!
      visualLabIds: entry.visualLabIds,
      generatorIds: entry.generatorIds,
      concepts: [
        {
          id: `con-${entry.id}-1`,
          title: `${entry.title}核心定理`,
          kind: 'theorem',
          intuition: `直观把握${entry.title}背后的数学不变量`,
          definitionLatex: '\\lim_{x \\to 0} \\frac{\\sin x}{x} = 1',
          conditions: ['函数在去心邻域有定义'],
          derivationSteps: ['第一步：建立几何夹逼不等式', '第二步：由夹逼准则取极限'],
          examFreq: entry.examFreq,
          math1Exclusive: entry.math1Exclusive,
        },
      ],
      pitfalls: [
        {
          id: `pit-${entry.id}-1`,
          title: `${entry.title}经典易错点`,
          statement: '条件不满足时不可直接套结论。',
          isTrue: true,
          myth: '忽略定理前提条件',
          truth: '前提条件决定了结论的适用范围',
          examTip: '动笔前先核对前提',
        },
      ],
      workedExamples: [
        {
          id: `ex-${entry.id}-1`,
          title: `${entry.title}典例精讲`,
          stem: '求极限 $\\lim_{x\\to 0}\\frac{\\sin 2x}{x}$。',
          triggerSignals: ['出现 0/0 型未定式'],
          thinkingPrompt: '第一步最稳妥的变形是？',
          thinkingOptions: ['凑 2x 等价替换', '直接代入 0', '积分'],
          thinkingCorrectIndex: 0,
          thinkingExplanation: '令 u=2x 后用第一重要极限。',
          steps: [
            { label: '凑元', content: '分子分母同乘 2' },
            { label: '代入极限', content: '使用重要极限得 1' },
            { label: '得结论', content: '结果为 2', latex: '2' },
          ],
          answerLatex: '2',
          takeaway: '识别内层变量凑标准型',
        },
      ],
      exercises: [
        {
          id: `q-${entry.id}-1`,
          tier: 'basic',
          type: 'choice',
          stem: '计算 $\\lim_{x\\to 0}\\frac{\\sin 3x}{x}$。',
          options: [
            { key: 'A', text: '$1$' },
            { key: 'B', text: '$3$' },
            { key: 'C', text: '$1/3$' },
            { key: 'D', text: '$0$' },
          ],
          answer: 'B',
          answerLatex: '3',
          hint: '利用 $\\sin 3x \\sim 3x$',
          strategyAnalysis: '直接等价无穷小替换',
          solutionSteps: ['判断为 0/0 型', '$\\sin 3x \\sim 3x$', '比值为 3'],
          commonMistakes: ['漏乘系数 3'],
          optionAnalyses: {
            A: '漏掉系数 3',
            B: '正确',
            C: '倒数算反',
            D: '错误直接代入 0',
          },
        },
      ],
      summaryPoints: ['牢记适用条件', '掌握标准变形流程'],
      knowledgeNodeId: entry.knowledgeNodeId,
    })),
  );

  return {
    version: '3.0',
    courseSubject,
    subject,
    lessons,
  };
}

function stubCurriculumFetch() {
  return vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.endsWith('data/curriculum_manifest.json')) {
      return new Response(JSON.stringify(REAL_MANIFEST), { status: 200 });
    }
    for (const cs of [
      'calculus_upper',
      'calculus_lower',
      'linear_algebra',
      'probability_stats',
    ] as const) {
      if (url.endsWith(`data/courses/${cs}.json`)) {
        return new Response(JSON.stringify(makeSyntheticModule(cs)), { status: 200 });
      }
    }
    return new Response('Not Found', { status: 404 });
  });
}

describe('corpusLoader (v3.0 Modular Curriculum Loader & Bilibili Helpers)', () => {
  beforeEach(() => {
    clearCache();
    vi.restoreAllMocks();
    vi.stubGlobal('fetch', stubCurriculumFetch());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('resolves subpath-safe URLs and builds safe Bilibili search/watch/embed URLs', () => {
    expect(resolveCorpusUrl('data/curriculum_manifest.json').endsWith('/data/curriculum_manifest.json')).toBe(
      true,
    );

    const searchUrl = buildBilibiliSearchUrl('武忠祥 高数 {chapterTitle} 考研', '函数、极限与连续');
    expect(searchUrl).toBe(
      `https://search.bilibili.com/all?keyword=${encodeURIComponent('武忠祥 高数 函数、极限与连续 考研')}`,
    );

    expect(buildBilibiliWatchUrl('BV1Eb411u7Fw')).toBe('https://www.bilibili.com/video/BV1Eb411u7Fw');
    expect(buildBilibiliWatchUrl('BV1Eb411u7Fw', 3)).toBe(
      'https://www.bilibili.com/video/BV1Eb411u7Fw?p=3',
    );
    expect(buildBilibiliEmbedUrl('BV1Eb411u7Fw', 3)).toBe(
      'https://player.bilibili.com/player.html?bvid=BV1Eb411u7Fw&page=3&high_quality=1&autoplay=0',
    );
  });

  it('parses and validates BV IDs, full URLs with ?p=N, player URLs, and rejects b23.tv shortlinks cleanly', () => {
    const bare = parseBilibiliInput('BV1Eb411u7Fw');
    expect(bare).toEqual({
      bvid: 'BV1Eb411u7Fw',
      page: 1,
      watchUrl: 'https://www.bilibili.com/video/BV1Eb411u7Fw',
      embedUrl:
        'https://player.bilibili.com/player.html?bvid=BV1Eb411u7Fw&page=1&high_quality=1&autoplay=0',
    });

    const withPage = parseBilibiliInput(
      'https://www.bilibili.com/video/BV1aW411Q7x1/?p=12&vd_source=test',
    );
    expect(withPage?.bvid).toBe('BV1aW411Q7x1');
    expect(withPage?.page).toBe(12);
    expect(withPage?.embedUrl).toContain('bvid=BV1aW411Q7x1&page=12');

    const playerUrl = parseBilibiliInput(
      'https://player.bilibili.com/player.html?bvid=BV1ot411y7mU&page=5&autoplay=0',
    );
    expect(playerUrl?.bvid).toBe('BV1ot411y7mU');
    expect(playerUrl?.page).toBe(5);

    const b23 = validateBilibiliInput('https://b23.tv/abcXYZ9');
    expect(b23.ok).toBe(false);
    if (!b23.ok) {
      expect(b23.error).toContain('b23.tv');
    }

    expect(parseBilibiliInput('not-a-bilibili-link')).toBeNull();
  });

  it('lazy-loads manifest and course modules with caching, hydrating videoRefs from manifest', async () => {
    const manifest = await loadManifest();
    expect(manifest.version).toBe('3.0');
    expect(manifest.chapters).toHaveLength(25);
    const totalLessons = manifest.chapters.reduce((acc, c) => acc + c.lessons.length, 0);
    expect(totalLessons).toBe(70);

    // Load single course module and confirm videoRefs were hydrated from manifest
    const calcUpper = await loadCourseModule('calculus_upper');
    expect(calcUpper.lessons).toHaveLength(22);
    expect(calcUpper.lessons[0].id).toBe('les-01-01');
    expect(calcUpper.lessons[0].videoRefs?.length).toBeGreaterThanOrEqual(4);
    expect(calcUpper.lessons[0].videoRefs?.some((v) => v.bvid === 'BV1Eb411u7Fw')).toBe(true);

    // Calling loadLesson reuses cache cleanly
    const lesson = await loadLesson('les-01-02');
    expect(lesson?.title).toBe('无穷小比较、等价代换与泰勒求极限');
    expect(await loadLesson('les-99-99')).toBeNull();
  });

  it('orders lesson videoRefs by user preferredTeachers per subject', async () => {
    const manifest = await loadManifest();
    const les01 = manifest.chapters[0].lessons[0];

    const zhangyuRefs = resolveLessonVideoRefs(les01, manifest, {
      calculus: 'zhangyu',
      linear: 'liyongle',
      probability: 'yubingsen',
    });
    expect(zhangyuRefs[0].teacher).toBe('张宇');

    const tangRefs = resolveLessonVideoRefs(les01, manifest, {
      calculus: 'tangjiafeng',
      linear: 'liyongle',
      probability: 'yubingsen',
    });
    expect(tangRefs[0].teacher).toBe('汤家凤');

    const songhaoRefs = resolveLessonVideoRefs(les01, manifest, {
      calculus: 'songhao',
      linear: 'songhao',
      probability: 'songhao',
    });
    expect(songhaoRefs[0].teacher).toBe('宋浩');
    expect(songhaoRefs[0].bvid).toBe('BV1Eb411u7Fw');
  });

  it('extracts flat HandbookFormula[] linked back to lessons/chapters and supports instant search', async () => {
    const manifest = await loadManifest();
    const courses = await loadAllCourses();
    const handbook = extractHandbookFormulas(manifest, courses);

    expect(handbook).toHaveLength(70);
    expect(handbook[0].lessonId).toBe('les-01-01');
    expect(handbook[0].chapterId).toBe('ch-01');

    const math1Exclusive = filterHandbookFormulas(handbook, { math1Only: true });
    expect(math1Exclusive.length).toBe(13);
    expect(math1Exclusive.every((f) => f.math1Exclusive)).toBe(true);

    const fourierHits = filterHandbookFormulas(handbook, { query: '傅里叶' });
    expect(fourierHits.length).toBeGreaterThanOrEqual(1);
    expect(fourierHits[0].lessonId).toBe('les-12-04');

    const cmdHits = searchCurriculum(manifest, courses, '斯托克斯');
    expect(cmdHits.length).toBeGreaterThanOrEqual(1);
    expect(cmdHits.some((h) => h.lessonId === 'les-11-04')).toBe(true);

    // Ensure singleton contract matches named exports
    expect(corpusLoader.loadManifest).toBe(loadManifest);
    expect(corpusLoader.extractHandbookFormulas).toBe(extractHandbookFormulas);
  });

  it('hydrates all 4 real production course JSON modules (70 lessons, 181 concepts) cleanly', async () => {
    clearCache();
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        const rel = url.replace(/^.*\/data\//, 'public/data/');
        const full = path.resolve(process.cwd(), rel);
        return new Response(readFileSync(full, 'utf8'), { status: 200 });
      }),
    );

    const manifest = await loadManifest();
    const allCourses = await loadAllCourses();
    const allLessons = Object.values(allCourses).flatMap((m) => m.lessons);
    expect(allLessons).toHaveLength(70);
    for (const lesson of allLessons) {
      expect(lesson.videoRefs && lesson.videoRefs.length).toBeGreaterThan(0);
    }

    const realHandbook = extractHandbookFormulas(manifest, allCourses);
    expect(realHandbook).toHaveLength(181);
    expect(realHandbook.every((f) => f.lessonId && f.chapterId && !f.latex.includes('$'))).toBe(
      true,
    );
  });
});
