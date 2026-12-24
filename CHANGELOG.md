# Changelog

All notable changes to **研数破晓 · KaoYanMath I** are documented in this file.

## [v2.0.0] - 2026-12-25

### Learning Science & SZU 085401 Upgrade
- **Additive Cognitive-Science Contracts** (`src/types/math.ts`, `src/types/study.ts`, `docs/ARCHITECTURE.md`):
  - Added `FadedStepCheckpoint`, `MethodPlaybook.fadedCheckpoint`, `GeneratedMathProblem`, `KnowledgeNode`, `KnowledgeNodeStatus`, `ConfidenceLevel`, and optional metacognitive calibration / generated-solve telemetry fields (`confidence`, `illusionFlag`, `sureCorrectCount`, `sureWrongCount`, `generatedSolvedCount`).
- **Real Shenzhen University Data & Faded Worked Examples** (`public/data/szu_roadmap.json`, `public/data/methods.json`, `docs/LEARNING_SCIENCE_AUDIT.md`):
  - Upgraded `szu_roadmap.json` with verified 2024–2026 SZU reference cutoff lines (`085401`: 273/292/295, `085402`: 274/265/266, `085403`: 306/277/287, `081200`: 290–340 range, `085404` 深理工联培: 297/312) and annual `yz.szu.edu.cn` 301/302 verification reminders.
  - Added **36** Sweller/Renkl `fadedCheckpoint` strategic decision prompts to core `MethodPlaybook` entries and expanded `scripts/validate_math_corpus.mjs` to validate all nested KaTeX fields (**4,903 expressions, 0 errors**).
  - Published `docs/LEARNING_SCIENCE_AUDIT.md` grounding v2.0 upgrades in Dunlosky (2013), Rohrer (2007/2012), Sweller CLT + Renkl Faded Worked Examples, Roediger & Karpicke (2006), and Math Academy FIRe.
- **Procedural Calculation Engine & FIRe Knowledge Graph** (`src/engine/problemGenerator.ts`, `src/engine/knowledgeGraph.ts`):
  - Built 12 randomized Math I calculation generators with exact rational arithmetic and flexible math expression verification (tested across **120 generated problems / 600+ KaTeX expressions**).
  - Built 24-node directed prerequisite knowledge graph with FIRe implicit repetition credit, weak-prerequisite root-cause diagnosis, and Rohrer interleaved Blind 综测 queue builder.
- **Anti-Illusion & SZU 085401 Companion UI**:
  - Added **盲盒综测** (pre-answer confidence anchor + 虚假熟练警报) and **无限计算过关营** (12 generators + 5连对徽章) to `DrillArena.tsx`, plus inline paper/past-exam mistake entry (`kaoyanmath_paper_mistakes`).
  - Added **半填空实战** interactive checkpoints to `MethodPlaybooks.tsx`, **24 节点知识图谱诊断** to `KnowledgeExplorer.tsx`, and metacognitive calibration strip + quick-launch CTAs to `Dashboard.tsx`.
  - Pinned **`085401 新一代电子信息技术`** hero card, **4-subject total score simulator**, and **2010–2026 past-paper tracker** in `SzuRoadmap.tsx`.
- **QA & Visual Fixes**:
  - Normalized all 51 `choice` `answerLatex` entries in `drills.json` (0 KaTeX errors), portaled `FormulaSession` floating FSRS rating dock to `document.body`, and rendered all `$...$` titles via `<RichMathText />`.
  - Verified **52/52** Vitest tests, dual root & `/kaoyan-math1/` builds, and **103/103** live `1440×900` Edge E2E assertions (`docs/VERIFICATION_REPORT.md`).

## [v1.0.0] - 2026-12-25

### Initial Release
- **Foundation & PWA**: Independent Vite 8 + React 19 + TypeScript 7 (strict) + Tailwind CSS v4 + KaTeX 0.16 workspace (`d:\BaiduNetdiskDownload\kaoyan-math1`), subpath-safe offline PWA (`public/sw.js` `kaoyanmath-v1`, headless Edge rendered `180/192/512` compass+`∫` icons), LAN snapshot sync plugin (`server/lanSyncPlugin.ts`), `start.bat` / `start-lan.bat` (port 4174 + QR), GitHub CI & Pages deploy workflows.
- **Core Math I Corpus**: 226 formulas (`44` Math I exclusive), 68 method playbooks, 156 drills, 84 pitfall traps, and SZU roadmap with 180-minute exam pacing (`150` points).
- **FSRS-6 Engine, Persistence & Sync**: `ts-fsrs@6.0.1` scheduling (`learning_steps: ['10m']`, labels `忘了/模糊/认识/太简单`), Dexie IndexedDB (`KaoYanMathDB`, 7 tables), Anki TSV & JSON backup/import, deterministic 3-device GitHub Secret Gist (`KYLX1:` pairing) & LAN sync, Web Audio SFX, and numerical engines for 4 interactive SVG visual labs.
- **Editorial UI & 9 Flagship Views**: 3 handcrafted themes (`paper` 暖纸演算 / `midnight` 深夜草稿 / `forest` 护眼墨韵), `MathTex`/`RichMathText`, portaled `ScratchpadCanvas` (`D`), `CommandPalette` (`Ctrl+K`), `OnboardingModal`, `CelebrationOverlay`, `PomodoroWidget`, and all 9 feature views.
