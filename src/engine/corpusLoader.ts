import type {
  DrillQuestion,
  FormulaCard,
  FormulaProgress,
  IMathCorpusLoader,
  MathCorpusBundle,
  MathFilterState,
  MathSubject,
  MethodPlaybook,
  PitfallTrap,
  SzuRoadmapData,
} from '@/types';

export const CORPUS_FILES = {
  formulas: 'data/formulas.json',
  methods: 'data/methods.json',
  drills: 'data/drills.json',
  pitfalls: 'data/pitfalls.json',
  szuRoadmap: 'data/szu_roadmap.json',
} as const;

/** Alias matching brief reference alongside frozen `CORPUS_FILES`. */
export const CORPUS_PATHS = CORPUS_FILES;

function getBaseUrl(): string {
  const base = import.meta.env?.BASE_URL ?? '/';
  return base.endsWith('/') ? base : `${base}/`;
}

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

let formulasPromise: Promise<FormulaCard[]> | null = null;
let methodsPromise: Promise<MethodPlaybook[]> | null = null;
let drillsPromise: Promise<DrillQuestion[]> | null = null;
let pitfallsPromise: Promise<PitfallTrap[]> | null = null;
let szuRoadmapPromise: Promise<SzuRoadmapData> | null = null;
let bundlePromise: Promise<MathCorpusBundle> | null = null;

export function loadFormulas(): Promise<FormulaCard[]> {
  if (!formulasPromise) {
    formulasPromise = fetchJson<FormulaCard[]>(CORPUS_FILES.formulas, '核心公式库').catch(
      (err) => {
        formulasPromise = null;
        throw err;
      },
    );
  }
  return formulasPromise;
}

export function loadMethods(): Promise<MethodPlaybook[]> {
  if (!methodsPromise) {
    methodsPromise = fetchJson<MethodPlaybook[]>(CORPUS_FILES.methods, '高频母题套路库').catch(
      (err) => {
        methodsPromise = null;
        throw err;
      },
    );
  }
  return methodsPromise;
}

export function loadDrills(): Promise<DrillQuestion[]> {
  if (!drillsPromise) {
    drillsPromise = fetchJson<DrillQuestion[]>(CORPUS_FILES.drills, '实战刷题库').catch((err) => {
      drillsPromise = null;
      throw err;
    });
  }
  return drillsPromise;
}

export function loadPitfalls(): Promise<PitfallTrap[]> {
  if (!pitfallsPromise) {
    pitfallsPromise = fetchJson<PitfallTrap[]>(CORPUS_FILES.pitfalls, '概念排雷库').catch(
      (err) => {
        pitfallsPromise = null;
        throw err;
      },
    );
  }
  return pitfallsPromise;
}

export function loadSzuRoadmap(): Promise<SzuRoadmapData> {
  if (!szuRoadmapPromise) {
    szuRoadmapPromise = fetchJson<SzuRoadmapData>(
      CORPUS_FILES.szuRoadmap,
      '深圳大学数一备考路线',
    ).catch((err) => {
      szuRoadmapPromise = null;
      throw err;
    });
  }
  return szuRoadmapPromise;
}

export function loadAllCorpus(): Promise<MathCorpusBundle> {
  if (!bundlePromise) {
    bundlePromise = Promise.all([
      loadFormulas(),
      loadMethods(),
      loadDrills(),
      loadPitfalls(),
      loadSzuRoadmap(),
    ])
      .then(([formulas, methods, drills, pitfalls, szuRoadmap]) => ({
        formulas,
        methods,
        drills,
        pitfalls,
        szuRoadmap,
      }))
      .catch((err) => {
        bundlePromise = null;
        throw err;
      });
  }
  return bundlePromise;
}

export function clearCorpusCache(): void {
  formulasPromise = null;
  methodsPromise = null;
  drillsPromise = null;
  pitfallsPromise = null;
  szuRoadmapPromise = null;
  bundlePromise = null;
}

function normalizeQuery(raw?: string): string {
  return (raw ?? '').trim().toLowerCase();
}

function matchesFormulaQuery(card: FormulaCard, tokens: string[]): boolean {
  if (tokens.length === 0) return true;
  const haystack = [
    card.id,
    card.title,
    card.chapter,
    card.promptLatex,
    card.answerLatex,
    card.intuition,
    card.mnemonic ?? '',
    ...card.conditions,
    ...card.tags,
  ]
    .join(' ')
    .toLowerCase();
  return tokens.every((tok) => haystack.includes(tok));
}

export function searchFormulas(
  formulas: FormulaCard[],
  filter: Partial<MathFilterState>,
  progressMap?: Record<string, FormulaProgress>,
): FormulaCard[] {
  const query = normalizeQuery(filter.query);
  const tokens = query ? query.split(/\s+/).filter(Boolean) : [];
  const subject = filter.subject ?? 'all';
  const examFreq = filter.examFreq ?? 'all';
  const status = filter.status ?? 'all';
  const math1Only = Boolean(filter.math1Only);
  const sortBy = filter.sortBy ?? 'default';

  const matched = formulas.filter((card) => {
    if (subject !== 'all' && card.subject !== subject) return false;
    if (examFreq !== 'all' && card.examFreq !== examFreq) return false;
    if (math1Only && !card.math1Exclusive) return false;

    if (status !== 'all') {
      if (status === 'math1-exclusive') {
        if (!card.math1Exclusive) return false;
      } else {
        const prog = progressMap?.[card.id];
        if (status === 'starred') {
          if (!prog?.starred) return false;
        } else if (status === 'leech') {
          if (!prog?.leech) return false;
        } else if (status === 'new') {
          if (prog && prog.status !== 'new') return false;
        } else {
          if (!prog || prog.status !== status) return false;
        }
      }
    }

    return matchesFormulaQuery(card, tokens);
  });

  if (sortBy === 'default') return matched;

  const sorted = [...matched];
  if (sortBy === 'chapter') {
    sorted.sort((a, b) => a.chapter.localeCompare(b.chapter, 'zh-CN') || a.id.localeCompare(b.id));
  } else if (sortBy === 'due') {
    sorted.sort((a, b) => {
      const dueA = progressMap?.[a.id]?.due ?? Number.MAX_SAFE_INTEGER;
      const dueB = progressMap?.[b.id]?.due ?? Number.MAX_SAFE_INTEGER;
      return dueA - dueB;
    });
  } else if (sortBy === 'lapses') {
    sorted.sort((a, b) => {
      const lA = progressMap?.[a.id]?.lapses ?? 0;
      const lB = progressMap?.[b.id]?.lapses ?? 0;
      return lB - lA;
    });
  }
  return sorted;
}

export interface UnifiedCorpusSearchHit {
  type: 'formula' | 'method' | 'drill' | 'pitfall';
  id: string;
  title: string;
  subject: MathSubject;
  chapter: string;
  math1Exclusive?: boolean;
  score: number;
}

/**
 * Fast unified full-text search across formulas, methods, drills, and pitfalls for CommandPalette & Explorer.
 */
export function searchAllCorpus(
  corpus: Pick<MathCorpusBundle, 'formulas' | 'methods' | 'drills' | 'pitfalls'>,
  query: string,
  options?: { subject?: MathSubject | 'all'; limit?: number },
): UnifiedCorpusSearchHit[] {
  const q = normalizeQuery(query);
  const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
  const subject = options?.subject ?? 'all';
  const limit = options?.limit ?? 30;
  const hits: UnifiedCorpusSearchHit[] = [];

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

  for (const f of corpus.formulas) {
    if (subject !== 'all' && f.subject !== subject) continue;
    const body = `${f.chapter} ${f.promptLatex} ${f.answerLatex} ${f.intuition} ${f.tags.join(' ')}`;
    const score = scoreText(f.title, body);
    if (score > 0) {
      hits.push({
        type: 'formula',
        id: f.id,
        title: f.title,
        subject: f.subject,
        chapter: f.chapter,
        math1Exclusive: f.math1Exclusive,
        score: score + 0.5,
      });
    }
  }

  for (const m of corpus.methods) {
    if (subject !== 'all' && m.subject !== subject) continue;
    const body = `${m.chapter} ${m.triggerSignals.join(' ')} ${m.tags.join(' ')} ${m.pitfalls.join(' ')}`;
    const score = scoreText(m.title, body);
    if (score > 0) {
      hits.push({
        type: 'method',
        id: m.id,
        title: m.title,
        subject: m.subject,
        chapter: m.chapter,
        math1Exclusive: m.math1Exclusive,
        score: score + 0.3,
      });
    }
  }

  for (const p of corpus.pitfalls) {
    if (subject !== 'all' && p.subject !== subject) continue;
    const body = `${p.chapter} ${p.statement} ${p.myth} ${p.truth} ${p.examTip}`;
    const score = scoreText(p.title, body);
    if (score > 0) {
      hits.push({
        type: 'pitfall',
        id: p.id,
        title: p.title,
        subject: p.subject,
        chapter: p.chapter,
        math1Exclusive: p.math1Exclusive,
        score: score + 0.2,
      });
    }
  }

  for (const d of corpus.drills) {
    if (subject !== 'all' && d.subject !== subject) continue;
    const body = `${d.chapter} ${d.stem} ${d.hint} ${d.mistakeTags.join(' ')}`;
    const score = scoreText(`${d.chapter} · ${d.id}`, body);
    if (score > 0) {
      hits.push({
        type: 'drill',
        id: d.id,
        title: d.stem.length > 48 ? `${d.stem.slice(0, 48)}…` : d.stem,
        subject: d.subject,
        chapter: d.chapter,
        math1Exclusive: d.math1Exclusive,
        score,
      });
    }
  }

  hits.sort((a, b) => b.score - a.score);
  return hits.slice(0, limit);
}

export const corpusLoader: IMathCorpusLoader = {
  loadAllCorpus,
  loadFormulas,
  loadMethods,
  loadDrills,
  loadPitfalls,
  loadSzuRoadmap,
  searchFormulas,
  clearCorpusCache,
};
