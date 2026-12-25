# 研数破晓 · KaoYanMath I (v3.0) — 架构设计与冻结契约文档

> **版本**：v3.0.0（Course-First Frozen Contracts — 通用考研数学一 301 系统精讲与实战学习平台）  
> **技术栈**：Vite 8.4 + React 19.3 + TypeScript (strict) + Tailwind CSS v4.3 + `katex@0.16` + `ts-fsrs@6.0.1` + `dexie@4.4.7` + `zustand@5.1.1` + `lucide-react@1.96.0` + `qrcode@1.5.4` + `vitest@5.1.2`  
> **设计定位**：本地离线优先、零高校硬编码、课程主线驱动的**考研数学一（301：高数 56% / 线代 22% / 概率统计 22%）**系统学习与实战演算平台。

---

## 1. 目录与文件布局规范

```text
d:\BaiduNetdiskDownload\kaoyan-math1\
├── index.html                           # 通用数一(301)标题、相对 ./ PWA meta、默认 data-theme="paper"
├── package.json                         # 依赖与脚本（dev/build/typecheck/test/validate:corpus）
├── vite.config.ts                       # base: VITE_BASE ?? '/', lanSyncPlugin(), preview: 0.0.0.0:4174
├── vitest.config.ts                     # jsdom + globals + @ 别名
├── start.bat / start-lan.bat            # Windows 一键本机(4174)与局域网扫码直连启动器
├── server/
│   └── lanSyncPlugin.ts                 # Vite dev/preview 局域网快照同步中间件 (/api/sync, .sync-data/)
├── public/
│   ├── icon.svg / icon-180/192/512.png  # PWA 学术徽标
│   ├── manifest.webmanifest             # 通用考研数学一(301)离线 PWA 清单
│   ├── sw.js                            # 子路径安全离线 Service Worker（放行 /api/*）
│   └── data/
│       ├── curriculum_manifest.json     # 25 章 · 70 节课程主线、验证 B 站公开课 BV、名师检索模板、180 分钟配速
│       └── courses/                     # 4 大模块化懒加载课程 JSON（CourseModuleData）
│           ├── calculus_upper.json      # 高等数学（上）Ch.01–07（22 节）
│           ├── calculus_lower.json      # 高等数学（下）Ch.08–12（17 节，含 8 节数一专属）
│           ├── linear_algebra.json      # 线性代数 Ch.13–18（15 节，含数一专属向量空间）
│           └── probability_stats.json   # 概率论与数理统计 Ch.19–25（16 节，含数一专属区间估计/假设检验）
├── scripts/
│   ├── print_lan_qr.mjs                 # 局域网 IP 探测与终端二维码打印
│   └── validate_math_corpus.mjs         # Manifest DAG + 4 课程全量校验 + KaTeX throwOnError + 零高校硬编码检查
├── docs/
│   ├── ARCHITECTURE.md                  # 本文档：v3.0 冻结架构与导出契约
│   └── LEARNING_SCIENCE_AUDIT.md        # 课程优先与学习科学教学法设计依据
└── src/
    ├── main.tsx / index.css / styles/theme.css
    ├── types/                           # 【冻结类型契约】所有模块必须从 '@/types' 导入
    │   ├── math.ts                      # CurriculumManifest / CourseModuleData / LessonSpec / ConceptBlock / WorkedExample / LessonExercise / HandbookFormula / ExamPaperRecord
    │   ├── study.ts                     # LessonProgress / LessonVideoBinding / LessonNote / ErrorCause / FsrsScheduleState / MistakeRecord / WeakTheoremRecord / UserSettings / BackupPayload v3
    │   ├── app.ts                       # AppRoute / RightPaneMode / ICurriculumLoader / IMathFsrsEngine / IMathDatabaseService / MathStore
    │   └── index.ts
    ├── db/database.ts                   # Dexie v3 持久层与 BackupPayload v3 / Anki TSV 导出
    ├── engine/
    │   ├── corpusLoader.ts              # Manifest 与 4 大课程懒加载、B 站 BV/URL 解析、公式手册抽取
    │   ├── fsrsEngine.ts                # ts-fsrs@6.0.1 调度（专用于错题重做与薄弱定理巩固）
    │   ├── knowledgeGraph.ts            # 24 节点前置 DAG、FIRe 隐式复习信用传播、根因诊断与盲盒组卷
    │   ├── mathVisuals.ts               # 6 大交互可视化数值引擎（limit-eps/taylor/integral/double-int/matrix-eigen/prob-dist）
    │   ├── problemGenerator.ts          # 12 类精确有理数程序化计算题生成器
    │   └── cloudSync.ts                 # GitHub Secret Gist + LAN 三端双向确定性合并同步（KYM3:）
    ├── audio/soundEngine.ts             # Web Audio 克制反馈音效
    ├── stores/useMathStore.ts           # Zustand 唯一全局状态源
    ├── components/
    │   ├── math/MathTex.tsx             # KaTeX 行内/块级与混排公式渲染
    │   ├── lesson/
    │   │   ├── BilibiliVideoPanel.tsx   # 配套名师网课检索、已核验公开课按需展开播放与自定义 BV 绑定
    │   │   └── InlineVisualLab.tsx      # 内嵌于概念段落的 6 大交互式 SVG 实验台
    │   └── ui/                          # OnboardingModal / CommandPalette / ScratchpadCanvas(分屏草稿纸+笔记) / PomodoroWidget / CloudSyncCard / primitives
    └── features/                        # 5 大主导航视图 + 沉浸式精讲教室
        ├── curriculum/CurriculumHome.tsx
        ├── lesson/LessonClassroom.tsx
        ├── practice/PracticeArena.tsx
        ├── review/MistakeReviewCenter.tsx
        ├── handbook/FormulaHandbook.tsx
        └── settings/SettingsCenter.tsx
```

---

## 2. 模块化课程语料契约（`public/data/`）

所有课程 JSON 必须满足：**UTF-8 无 BOM**、**100% 通过 `scripts/validate_math_corpus.mjs`（0 KaTeX 错误、0 `*Latex` 字段内 `$` 符、0 高校硬编码）**：

| 文件 | TS 契约 | 规模（v3.0 实测） |
| --- | --- | --- |
| `public/data/curriculum_manifest.json` | `CurriculumManifest` | 4 课程模块 · 25 章（`ch-01`..`ch-25`）· 70 节（`les-01-01`..`les-25-02`）· 13 节数一专属 · 7 个已核验 B 站公开课 BV · 10 组主流名师检索模板 · 150 分 / 180 分钟通用 301 配速 |
| `public/data/courses/calculus_upper.json` | `CourseModuleData` | 高数上 Ch.01–07：22 节 · 48 概念块 · 44 排雷 · 44 精讲例题 · 110 分层习题 |
| `public/data/courses/calculus_lower.json` | `CourseModuleData` | 高数下 Ch.08–12：17 节 · 44 概念块 · 34 排雷 · 34 精讲例题 · 85 分层习题 |
| `public/data/courses/linear_algebra.json` | `CourseModuleData` | 线代 Ch.13–18：15 节 · 44 概念块 · 30 排雷 · 30 精讲例题 · 75 分层习题 |
| `public/data/courses/probability_stats.json` | `CourseModuleData` | 概率统计 Ch.19–25：16 节 · 45 概念块 · 32 排雷 · 32 精讲例题 · 80 分层习题 |

### 每节精讲课（`LessonSpec`）强校验质量下限
- `intuition`：≥ 30 字大白话几何/物理直觉引入；
- `concepts`：≥ 2 个 `ConceptBlock`，每块包含纯 LaTeX `definitionLatex`（禁 `$`）、非空 `conditions` 与 ≥ 2 步不跳步 `derivationSteps`；
- `pitfalls`：≥ 1 条真假命题概念排雷；
- `workedExamples`：≥ 2 道典型例题，每道必须含 `triggerSignals`、互动思路检查点（`thinkingPrompt` + 3–4 项 `thinkingOptions` + `thinkingExplanation`）、≥ 3 步不跳步 `steps`、纯 LaTeX `answerLatex` 与 `takeaway`；
- `exercises`：≥ 4 道分级习题，必须完整覆盖 `basic` + `reinforce` + `exam` 三档，每题含 `hint`、`strategyAnalysis`、≥ 3 步不跳步 `solutionSteps`、`commonMistakes`，且所有 `choice` 选择题必须提供 `A/B/C/D` 四项完整 `optionAnalyses`。

---

## 3. 核心路由与交互工作流

| 路由 (`AppRoute`) | 定位 | 核心闭环 |
| --- | --- | --- |
| `curriculum` | 课程大纲（默认首页） | 「继续学习」续学卡片 + 四阶段 25 章 70 节手风琴树 + 四态掌握度胶囊 + 前置课提示 |
| `lesson` | 精讲教室（核心学习场景） | 6 步单页课堂（① B 站配套网课与自定义 BV 绑定 → ② 直觉引入/核心概念可展开推导/内嵌 6 大可视化实验 → ③ 随堂概念排雷 → ④ 思路检查点例题 → ⑤ 分层精练与关联无限计算 → ⑥ 小结与上下节跳转）+ 桌面/平板 `lg+` 无遮挡分屏草稿纸与本节 Markdown+KaTeX 笔记 |
| `practice` | 专项刷题 | 章节分层精练 · 12 类无限计算营 · Rohrer 盲盒穿插综测（含信心度校准） · 通用数一（301）历年真题记录与 180 分钟配速 |
| `review` | 错题与薄弱定理复盘 | FSRS-6 驱动的**错题重做**（隐藏解析先算再评分）+ 手动收藏的**薄弱定理复查** + 纸质习题集错题录入 + 四维错因分布与前置课根因跳转 |
| `handbook` | 公式手册与知识图谱 | 从课程概念自动汇总的定理/公式/二级结论速查词典 + 24 节点前置依赖知识图谱（一键跳转原课推导） |
| `settings` | 设置与三端同步 | 三套主题（暖纸演算 / 深夜草稿 / 护眼墨韵）、自定义考研日期与目标分、高数/线代/概率偏好名师、GitHub Gist / LAN 三端同步（`KYM3:`）与 JSON / Anki 导出 |
