# Changelog

All notable changes to **研数破晓 · KaoYanMath I** are documented in this file.

## [v3.0.0] - 2026-12-25

### Complete Course-First Rebuild (Universal Kaoyan Math I · 301)
- **100% Universal Positioning**: Removed all hardcoded university/major branding and rebuilt the platform as a clean, universal **考研数学一（301）系统精讲与实战学习平台** with customizable exam date, target score, personal memo, and per-subject preferred Bilibili teacher presets.
- **Canonical 25-Chapter · 70-Lesson Linear Curriculum Spine** (`public/data/curriculum_manifest.json` + `public/data/courses/*.json`):
  - **高等数学（上）** (`calculus_upper.json`): Ch.01–Ch.07, 22 lessons, 48 concepts, 44 pitfalls, 44 worked examples, 110 tiered exercises.
  - **高等数学（下）** (`calculus_lower.json`): Ch.08–Ch.12, 17 lessons (incl. 8 Math-I exclusive modules: 梯度/方向导数、三重积分、线面积分与格林/高斯/斯托克斯、傅里叶级数), 44 concepts, 34 pitfalls, 34 worked examples, 85 tiered exercises.
  - **线性代数** (`linear_algebra.json`): Ch.13–Ch.18, 15 lessons (incl. Math-I exclusive 向量空间与基变换), 44 concepts, 30 pitfalls, 30 worked examples, 75 tiered exercises.
  - **概率论与数理统计** (`probability_stats.json`): Ch.19–Ch.25, 16 lessons (incl. Math-I exclusive 区间估计与假设检验), 45 concepts, 32 pitfalls, 32 worked examples, 80 tiered exercises.
  - **Total Corpus**: 25 chapters, 70 lessons, 181 concepts with non-skipping expandable derivations, 140 conceptual pitfall checks, 140 active-checkpoint worked examples, 350 tiered exercises (`basic` + `reinforce` + `exam`, full A–D distractor autopsies on all MCQs), **24,888 KaTeX expressions verified with 0 errors**.
- **6-Step Interactive Lesson Classroom & Side-by-Side Workspace**:
  - Replaced the flashcard-first loop with a linear **课程大纲 → 精讲教室** workflow featuring: verified Bilibili open-course companions (宋浩 / 3Blue1Brown) + teacher chapter search + custom user `BV`+`?p=N` binding; intuition-first concepts with expandable proofs & **6 inline interactive SVG visual labs** (`limit-eps`, `taylor`, `integral`, `double-int`, `matrix-eigen`, `prob-dist`); instant T/F pitfall checks; active-thinking checkpoint worked examples; 3-tier lesson exercises with non-skipping solutions; and a non-blocking desktop/iPad right split pane (`草稿纸` / `本节笔记 Markdown+KaTeX`).
- **FSRS-6 Refocused on Mistake Re-solving & Weak-Theorem Review**:
  - Demoted FSRS-6 (`ts-fsrs@6.0.1`) strictly to **错题重做** (with 4-category root-cause taxonomy: `概念不清 / 思路卡壳 / 计算失误 / 审题漏条件` + paper-book mistake logging) and explicitly bookmarked **薄弱定理复查**, paired with 24-node FIRe prerequisite implicit review propagation.
- **Engine, Persistence & 3-Device Sync**:
  - Upgraded Dexie schema (`lessonProgress`, `videoBindings`, `mistakes`, `weakTheorems`, `examPapers`, `reviewLogs`, `dailyStats`, `settings`, `notes`), `BackupPayload v3`, and `KYM3:` 3-device GitHub Gist / LAN sync.

## [v2.0.0] - 2026-12-25

### Learning Science Foundations
- Introduced procedural calculation generation across 12 core Math I categories (`src/engine/problemGenerator.ts`), 24-node FIRe prerequisite knowledge graph (`src/engine/knowledgeGraph.ts`), Rohrer interleaved blind testing, metacognitive confidence calibration (`sure` / `guess` / `blank`), and faded worked-example checkpoints.

## [v1.0.0] - 2026-12-25

### Initial Offline-First Foundation
- Established Vite 8 + React 19 + TypeScript (strict) + Tailwind CSS v4 + KaTeX 0.16 + Dexie + Zustand PWA architecture with offline Service Worker, LAN QR sync middleware, 3 handcrafted themes (`paper` / `midnight` / `forest`), and interactive math visualization helpers.
