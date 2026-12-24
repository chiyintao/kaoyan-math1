# 研数破晓 · KaoYanMath I — 架构设计与冻结契约文档

> **版本**：v1.0.0（Frozen Contracts — 深圳大学考研数学一终极学习工作台）  
> **技术栈**：Vite 8.4 + React 19.3 + TypeScript 7.1 (strict) + Tailwind CSS v4.3 + `katex@0.16` + `ts-fsrs@6.0.1` + `dexie@4.4.7` + `zustand@5.1.1` + `lucide-react@1.96.0` + `qrcode@1.5.4` + `vitest@5.1.2`  
> **设计定位**：本地离线优先、零广告、零题量限制、全量 KaTeX 精排的**深圳大学考研数学一（高数 56% / 线代 22% / 概率统计 22%）**终极学习与演算工作台。

---

## 1. 目录与文件布局规范

```text
d:\BaiduNetdiskDownload\kaoyan-math1\
├── index.html                           # 中文标题、相对 ./ PWA meta、默认 data-theme="paper"
├── package.json                         # 依赖与脚本（dev/build/typecheck/test/validate:corpus）
├── pnpm-lock.yaml
├── vite.config.ts                       # base: VITE_BASE ?? '/', lanSyncPlugin(), preview: 0.0.0.0:4174
├── vitest.config.ts                     # jsdom + globals + @ 别名
├── tsconfig.json / tsconfig.app.json / tsconfig.node.json
├── start.bat / start-lan.bat            # Windows 一键本机(4174)与局域网扫码直连启动器
├── .github/workflows/
│   ├── ci.yml                           # validate_math_corpus -> typecheck -> test -> build
│   └── deploy.yml                       # VITE_BASE=/kaoyan-math1/ 部署 GitHub Pages
├── server/
│   └── lanSyncPlugin.ts                 # Vite dev/preview 局域网快照同步中间件 (/api/sync, .sync-data/)
├── public/
│   ├── icon.svg                         # 靛蓝 + 朱砂圆规与积分号 ∫ 学术徽标
│   ├── icon-180.png / icon-192.png / icon-512.png  # Headless Edge 渲染的高清 PWA 图标
│   ├── manifest.webmanifest             # 相对路径 PWA 安装清单
│   ├── sw.js                            # 子路径安全离线 Service Worker（kaoyanmath-v1，放行 /api/*）
│   └── data/                            # 【@math-content 负责】5 份压缩 UTF-8 JSON 数据集
│       ├── formulas.json                # FormulaCard[] (≥ 220 条核心公式、定理与二级结论)
│       ├── methods.json                 # MethodPlaybook[] (≥ 65 套高频母题解题套路)
│       ├── drills.json                  # DrillQuestion[] (≥ 150 道选择/填空/引导解答题)
│       ├── pitfalls.json                # PitfallTrap[] (≥ 80 条概念排雷真假命题与反例)
│       └── szu_roadmap.json             # SzuRoadmapData (顶层对象：深大热门学院、分档、阶段与 180 分钟配速)
├── scripts/
│   ├── print_lan_qr.mjs                 # 局域网 IP 探测与终端二维码打印（默认端口 4174）
│   ├── data/*                           # 【@math-content】分科/分类型模块化语料源文件
│   ├── build_math_corpus.mjs            # 【@math-content】一键构建 public/data/*.json
│   └── validate_math_corpus.mjs         # 【@math-content】全量结构与 KaTeX throwOnError 编译校验
├── docs/
│   └── ARCHITECTURE.md                  # 本文档：冻结架构与精确导出契约
└── src/
    ├── main.tsx                         # 导入 katex/dist/katex.min.css + 生产环境 BASE_URL SW 注册
    ├── index.css                        # @import 'tailwindcss' + @theme inline 语义变量映射
    ├── styles/
    │   └── theme.css                    # 暖纸演算/深夜草稿/护眼墨韵三主题 + KaTeX 精排 + 动效（无噪点背景）
    ├── types/                           # 【冻结类型契约】所有模块必须从 '@/types' 导入
    │   ├── math.ts                      # 5 份 JSON 语料结构与 MathCorpusBundle
    │   ├── study.ts                     # FormulaProgress / MistakeRecord / ReviewLogEntry / DailyStats / UserSettings / BackupPayload
    │   ├── app.ts                       # AppRoute / DeckId / Service & MathStore 接口契约
    │   └── index.ts                     # Barrel 统一导出
    ├── App.tsx                          # 顶层编辑级布局壳、深大徽标、9 路由、3 主题、草稿纸与云同步触发器
    ├── db/
    │   └── database.ts                  # 【@math-engine】Dexie IndexedDB (KaoYanMathDB) 与备份/Anki 导出
    ├── engine/
    │   ├── fsrsEngine.ts                # 【@math-engine】ts-fsrs@6.0.1 调度、预览、防雪崩队列与遗忘曲线
    │   ├── corpusLoader.ts              # 【@math-engine】基于 import.meta.env.BASE_URL 的 5 份 JSON 并行加载与缓存
    │   ├── cloudSync.ts                 # 【@math-engine】GitHub Secret Gist + LAN 双向确定性三端合并同步
    │   └── mathVisuals.ts               # 【@math-engine】4 大交互可视化数值计算引擎（泰勒/黎曼/矩阵/概率分布）
    ├── audio/
    │   └── soundEngine.ts               # 【@math-engine】Web Audio 克制反馈音效（无 AudioContext 静默安全）
    ├── stores/
    │   └── useMathStore.ts              # 【@math-engine】Zustand 唯一全局状态源（完整实现 MathStore 契约）
    ├── components/
    │   ├── math/
    │   │   └── MathTex.tsx              # 【@math-ui】KaTeX 行内/块级与混排公式渲染组件
    │   └── ui/
    │       ├── PomodoroWidget.tsx       # 【@math-ui】顶栏紧凑/展开双形态专注番茄钟
    │       ├── OnboardingModal.tsx      # 【@math-ui】首次启动引导（选深大目标分、初试日期、节奏预设）
    │       ├── CelebrationOverlay.tsx   # 【@math-ui】微胶囊/每日目标/成就轻庆贺浮层
    │       ├── CommandPalette.tsx       # 【@math-ui】全局 Ctrl+K 速查公式/母题/快捷跳转（响应 kaoyanmath:open-palette）
    │       └── ScratchpadCanvas.tsx     # 【@math-ui】悬浮交互式演算草稿纸（响应 kaoyanmath:open-scratchpad）
    └── features/                        # 【@math-ui】9 大核心功能视图（严格按路径与命名导出）
        ├── dashboard/Dashboard.tsx
        ├── formulas/FormulaSession.tsx
        ├── methods/MethodPlaybooks.tsx
        ├── drill/DrillArena.tsx
        ├── pitfalls/PitfallLab.tsx
        ├── visuals/VisualMathLab.tsx
        ├── szu/SzuRoadmap.tsx
        ├── explorer/KnowledgeExplorer.tsx
        └── settings/SettingsCenter.tsx
```

---

## 2. 静态 JSON 语料契约（`public/data/`）

所有 5 份文件必须满足：**UTF-8（无 BOM）**、**压缩 JSON**、**100% 通过 `katex.renderToString(..., { throwOnError: true, strict: 'ignore' })`**，并与 [`src/types/math.ts`](file:///d:/BaiduNetdiskDownload/kaoyan-math1/src/types/math.ts) 字段完全一致：

| 相对路径（经 `BASE_URL` 拼接） | TS 类型 | 顶层形态 | 最低规模与关键规则 |
| --- | --- | --- | --- |
| `data/formulas.json` | `FormulaCard[]` | JSON 数组 | ≥ 220 条（高数 ~125+ / 线代 ~50+ / 概率 ~45+），`id` 全局唯一；数一独有考点标记 `math1Exclusive: true` |
| `data/methods.json` | `MethodPlaybook[]` | JSON 数组 | ≥ 65 套高频母题套路；每套含 `triggerSignals`、`steps`、`classicExample`、`pitfalls` |
| `data/drills.json` | `DrillQuestion[]` | JSON 数组 | ≥ 150 道（高数 ~84 / 线代 ~33 / 概率 ~33），`choice` 题必须含 4 个 `A/B/C/D` 选项且 `answer ∈ {'A','B','C','D'}`，全部标注 `szuTier` |
| `data/pitfalls.json` | `PitfallTrap[]` | JSON 数组 | ≥ 80 条真假命题辨析，含 `statement`、`isTrue`、`myth`、`truth`、可选 `counterexampleLatex` 与 `examTip` |
| `data/szu_roadmap.json` | `SzuRoadmapData` | **JSON 对象** | `university: '深圳大学'`，含 `colleges`、`scoreTiers`（105/120/135）、`phases`（4 阶段）与 `examTimePlan`（10单选50+6填空30+6解答70=150分/180分钟） |

> **子路径安全注意**：`corpusLoader.ts` 必须使用 `${import.meta.env.BASE_URL}data/...`（或兼容 Vite/Vitest 无 `BASE_URL` 时的 `/` 回退），确保部署到 GitHub Pages `/kaoyan-math1/` 与本地 `/` 均 100% 命中静态数据！

---

## 3. 核心基础设施模块导出契约（`@math-engine` 负责）

### 3.1 `src/db/database.ts`（Dexie IndexedDB 持久层）

- **数据库名**：`KaoYanMathDB`（Dexie v4，版本 `1`）
- **Stores Schema**：
  - `formulaProgress`: `'formulaId, due, status, starred, mastered, leech, lastReviewedAt'`
  - `mistakes`: `'itemId, itemType, subject, resolved, lastWrongAt'`
  - `reviewLogs`: `'++id, itemId, reviewedAt, mode'`
  - `dailyStats`: `'date'`
  - `settings`: `'id'`（单例主键 `'default'`）
  - `customNotes`: `'itemId, updatedAt'`
  - `bookmarks`: `'itemId, itemType, createdAt'`
- **必须具名导出**：
  - `export class KaoYanMathDB extends Dexie` 与单例 `export const db: KaoYanMathDB`
  - `export const dbService: IMathDatabaseService`
  - `export function getLocalDateKey(date?: Date | number): string`（本地时区 `YYYY-MM-DD`，杜绝 UTC 跨午夜断签）
  - `export function validateBackupPayload(raw: unknown): BackupPayload`（强校验 `version === 1 && appName === 'KaoYanMath'`，供 `cloudSync.ts` 与 `SettingsCenter` 复用）
  - 便捷具名导出：`getAllProgress`, `getProgress`, `saveProgress`, `bulkSaveProgress`, `deleteProgress`, `getAllMistakes`, `getMistake`, `saveMistake`, `deleteMistake`, `addReviewLog`, `deleteReviewLog`, `getRecentReviewLogs`, `getAllDailyStats`, `getDailyStats`, `upsertDailyStats`, `getSettings`, `saveSettings`, `getAllNotes`, `saveNote`, `deleteNote`, `getAllBookmarks`, `toggleBookmark`, `exportBackup`, `importBackup`, `exportAnkiTsv`, `clearAllUserData`。
- **容错规则**：`getSettings()` 必须以 `{ ...DEFAULT_USER_SETTINGS, ...stored }` 兜底合并；`importBackup(payload, mode?: 'replace' | 'merge')` 必须在 Dexie `rw` 事务中原子写入。

### 3.2 `src/engine/fsrsEngine.ts`（FSRS-6 调度引擎）

- 基于 `ts-fsrs@6.0.1` 同步 API（`fsrs()`, `generatorParameters()`, `createEmptyCard()`, `Rating`, `State`），开启 `enable_fuzz: true`、`enable_short_term: true`、单步直观日内短步 `learning_steps: ['10m']`、`relearning_steps: ['10m']`、`maximum_interval: 36500`，`request_retention` 钳位至 `[0.80, 0.97]`。
- **必须具名导出**：
  - `export const fsrsEngine: IMathFsrsEngine`
  - 具名纯函数：`createInitialProgress`, `previewRatings`, `applyReview`, `getRetrievability`, `isDue`, `formatInterval`, `buildFormulaQueue`（可同时具名别名导出 `buildStudyQueue = buildFormulaQueue`）, `getReviewForecast`, `getForgettingCurveData`, `getExamQuotaPlan`
  - 工作量预估工具：`export function estimateDailyWorkload(activeCards: number, requestRetention: number, dailyNew: number): { estimatedDailyReviews: number; loadLevel: 'light' | 'balanced' | 'intense' }`
- **四档中文标签（统一标准）**：`1: '忘了'`, `2: '模糊'`, `3: '认识'`, `4: '太简单'`（快捷键 `'1' | '2' | '3' | '4'`）。
- **Leech 判定**：`nextLapses >= (leechThreshold ?? 5)`。

### 3.3 `src/engine/corpusLoader.ts`（静态语料加载与检索）

- **必须具名导出**：
  - `export const CORPUS_FILES`（相对文件名映射）
  - `export const corpusLoader: IMathCorpusLoader`
  - 具名函数：`loadAllCorpus`, `loadFormulas`, `loadMethods`, `loadDrills`, `loadPitfalls`, `loadSzuRoadmap`, `searchFormulas`, `clearCorpusCache`。
- `loadAllCorpus()` 使用 `Promise.all` 并行加载 5 份 JSON，单例缓存 Promise，失败时清除缓存支持 `retryInitialize()`。

### 3.4 `src/engine/cloudSync.ts`（GitHub Gist & 局域网三端同步）

- **供 `src/App.tsx` 与 `SettingsCenter.tsx` 导入的精确签名**：
  - `export type SyncProvider = 'none' | 'github-gist' | 'lan'`
  - `export interface SyncConfig { provider: SyncProvider; githubToken: string; gistId: string; autoSync: boolean; lastSyncedAt: number | null; deviceName: string }`
  - `export interface SyncResult { provider: SyncProvider; syncedAt: number; gistId?: string; progressCount: number; mistakesCount: number; dailyStatsCount: number; reviewLogCount: number; notesCount: number; bookmarksCount: number; createdRemote?: boolean }`
  - `export interface LanSyncStatus { available: boolean; hasSnapshot: boolean; updatedAt: string | null }`
  - `export function getDefaultSyncConfig(): SyncConfig`
  - `export function loadSyncConfig(): SyncConfig`（localStorage key: `'kaoyanmath_sync_config'`）
  - `export function saveSyncConfig(patch: Partial<SyncConfig>): SyncConfig`
  - `export function clearSyncConfig(): void`
  - `export function encodePairingCode(token: string, gistId: string): string`（统一前缀 `'KYLX1:'`）
  - `export function decodePairingCode(code: string): { token: string; gistId: string }`（解析 `'KYLX1:'`）
  - `export function mergeBackupPayloads(local: BackupPayload, remote: BackupPayload): BackupPayload`（确定性合并 `formulaProgress`、`mistakes`、`dailyStats`、`reviewLogs`、`customNotes`、`bookmarks` 与共享习惯字段）
  - `export async function syncWithGitHubGist(config: SyncConfig, exportLocal: () => Promise<BackupPayload>, applyMerged: (payload: BackupPayload) => Promise<void>): Promise<SyncResult>`（Gist 文件名 `'kaoyanmath-sync.json'`）
  - `export async function checkLanSyncStatus(): Promise<LanSyncStatus>`（请求 `/api/sync/status`，`.github.io` 域名自动返回 unavailable）
  - `export async function syncWithLanServer(exportLocal: () => Promise<BackupPayload>, applyMerged: (payload: BackupPayload) => Promise<void>): Promise<SyncResult>`（双向合并读写 `/api/sync`）

### 3.5 `src/audio/soundEngine.ts`（Web Audio 克制反馈音效）

- **必须具名导出**：
  - `export const soundEngine: ISoundEngine`
  - `export function playEffect(type: SoundEffectType, enabled?: boolean): void`
- 在无 `AudioContext` / `jsdom` 环境中必须静默安全返回，绝不抛异常。

### 3.6 `src/stores/useMathStore.ts`（Zustand 唯一全局状态源）

- **必须具名导出**：
  - `export const useMathStore = create<MathStore>(...)`（100% 满足 `@/types` 中的 `MathStore` 契约）
- **核心联动规则**：
  - `initializeApp()` 幂等并行水合 `corpusLoader.loadAllCorpus()` + Dexie 全部 7 张表，并建立 `formulaById`、`methodById`、`drillById`、`pitfallById` O(1) 索引。
  - `recordFormulaReview` / `undoLastReview` 维护最多 20 步撤销栈并精确同步 `DailyStats`、触发新晋顽固公式轻提示及微胶囊/每日目标里程碑。
  - `recordDrillAttempt` / `recordPitfallAttempt` 同步更新 `DailyStats`；答错时自动调用 `logMistake` 记入结构化错题本（保留错因分类与累错次数）。
  - `applyPacePreset('gentle' | 'steady' | 'sprint')`：推荐档位 `gentle (8新/40复/微目标3)`、`steady (15新/80复/微目标5)`、`sprint (25新/120复/微目标8)`。
  - `getEffectiveStreakInfo()` 实现 1 天连击守护盾逻辑与每 7 天奖励新盾机制。

---

## 4. UI 组件与 9 大功能视图契约（`@math-ui` 负责）

### 4.1 数学排版与全局 UI 组件

| 文件路径 | 精确具名导出 | 职责与交互要求 |
| --- | --- | --- |
| `src/components/math/MathTex.tsx` | `MathTex`, `RichMathText` | `MathTex({ tex, display?, className? })` 使用 `katex.renderToString(tex, { displayMode: display, throwOnError: false, strict: 'ignore' })` 渲染单条 LaTeX；`RichMathText({ text, className? })` 自动解析混排文本中的 `$$...$$` 块级公式与 `$...$` 行内公式并安全转义普通文本，支持零崩溃渲染 |
| `src/components/ui/PomodoroWidget.tsx` | `PomodoroWidget` | 接受 `PomodoroWidgetProps`，支持 `compact` 顶栏紧凑胶囊与面板展开，完成自动调用 `recordPomodoroComplete` 与 `soundEngine.playEffect('pomodoro')` |
| `src/components/ui/OnboardingModal.tsx` | `OnboardingModal` | Portal 挂载；首次启动选择深圳大学目标分（105/120/135）、目标初试日期与学习节奏，完成后调用 `completeOnboarding` |
| `src/components/ui/CelebrationOverlay.tsx` | `CelebrationOverlay` | Portal 挂载；响应 `celebrationEvent`，克制优雅的里程碑庆贺弹层，支持 `Esc` 或点击关闭 |
| `src/components/ui/CommandPalette.tsx` | `CommandPalette` | Portal 挂载；监听 `Ctrl+K` / `Cmd+K` 与自定义事件 `'kaoyanmath:open-palette'`，提供公式/母题/题库/概念排雷毫秒级检索与 9 模块快捷跳转 |
| `src/components/ui/ScratchpadCanvas.tsx` | `ScratchpadCanvas` | Portal 挂载；监听自定义事件 `'kaoyanmath:open-scratchpad'`（也可设快捷键如 `Alt+D`），提供流畅 HTML5 Canvas 手写/鼠标演算草稿纸（多色笔迹、橡皮擦、粗细切换、网格/横线底纸切换、撤销、清空、最小化/关闭，适配触屏 Pointer Events） |

### 4.2 9 大功能视图（全部具名导出，无必填 Props）

| 路由 (`AppRoute`) | 文件路径 | 精确具名导出 | 核心体验必达项 |
| --- | --- | --- | --- |
| `dashboard` | `src/features/dashboard/Dashboard.tsx` | `Dashboard` | 深大数一目标分与初试倒计时卡、今日待复习/剩余新公式/未攻克错题/连击盾 4 KPI、三科（高数56%/线代22%/概率22%）掌握进度条、14 天 FSRS 复习负荷预测与自然遗忘 vs FSRS 留存对比图、近 12 周热力图、8 枚数一成就与一键行动按钮 |
| `formulas` | `src/features/formulas/FormulaSession.tsx` | `FormulaSession` | 3D 翻卡（`.flip-scene` / `.flip-card`）、正面题目/定理提示公式（`promptLatex`）+ 章节/数一专属标 + 快捷展开草稿纸、背面精确公式（`answerLatex`）+ 成立条件 + 几何/结构直觉 + 二级结论 + 经典例题 + 个人笔记；全键盘流（`Space` 翻面、`1-4` 评分、`Z` 撤销、`S` 标星、`M` 斩公式）+ 7 题微胶囊喘息反馈 |
| `methods` | `src/features/methods/MethodPlaybooks.tsx` | `MethodPlaybooks` | 按高数/线代/概率及数一专属筛选 65+ 高频母题套路；清晰展示「考题触发信号 → 分步操作蓝图 → 经典母题分步展开 → 易错暗坑」，支持收藏与标记已研读（`recordMethodStudied`） |
| `drill` | `src/features/drill/DrillArena.tsx` | `DrillArena` | 支持按科目/题型（`choice`/`blank`/`guided`）/深大档位（`must`/`target`/`sprint`）/「专攻错题本」筛选刷题；选择题直接作答，填空与引导解答支持先自算/看提示再核对详解与自评；答错可选择 6 大错因标签并沉淀至结构化错题本，支持关联公式一键跳转 |
| `pitfalls` | `src/features/pitfalls/PitfallLab.tsx` | `PitfallLab` | 80+ 数一高频真假命题辨析闪电战：先判断「真 / 假」→ 翻转揭示「常见误区」「严格结论」「致命反例（KaTeX）」「考场口诀」；答错自动记入错题本并支持连击计分 |
| `visuals` | `src/features/visuals/VisualMathLab.tsx` | `VisualMathLab` | 至少 3 个高互动 SVG/Canvas 数学可视化实验台：① **泰勒展开逼近实验**（拖动阶数 $n$ 实时观察 $\sin x / e^x / \ln(1+x)$ 逼近误差）；② **2×2 矩阵线性变换与特征向量/行列式几何演示**（拖动矩阵元素实时观察单位圆/网格形变、特征方向与面积缩放 $|\det A|$）；③ **概率分布与中心极限定理动态模拟**（调节样本量 $n$ 与分布类型观察样本均值直方图逼近正态曲线） |
| `szu` | `src/features/szu/SzuRoadmap.tsx` | `SzuRoadmap` | 渲染 `szu_roadmap.json`：深圳大学热门数一学院与典型数学目标参考（附官方研招网/深大研招网核验提示）、105/120/135 三档分值拆解交互卡片（点击可一键设为当前目标分）、4 阶段复习路线图与 180 分钟（10单选+6填空+6解答）考场时间配速表 |
| `explorer` | `src/features/explorer/KnowledgeExplorer.tsx` | `KnowledgeExplorer` | 全量知识库统一检索（切换公式 / 母题 / 题库 / 概念排雷四标签），支持学科、考频、数一专属、掌握状态与关键词过滤，支持响应 `focusedItemId` 自动定位并展开详情，公式支持一键推入今日 FSRS 复习队列 |
| `settings` | `src/features/settings/SettingsCenter.tsx` | `SettingsCenter` | 三套演算主题可视化切换、深圳大学目标院校/专业/目标分与初试日期配置、FSRS 每日上限与 `requestRetention`（含复习债预警）、音效与微胶囊开关、GitHub Secret Gist 与局域网 Wi-Fi（配对码 `KYLX1:` + 一键合并同步）、Anki TSV 导出、JSON 备份导入导出与二次确认重置 |

---

## 5. 视觉与主题规范（`src/styles/theme.css`）

- **纯净无噪点**：全站禁止使用杂乱点阵背景或通用紫色渐变；统一通过 CSS 语义变量（`var(--bg-canvas)`, `var(--bg-surface)`, `var(--accent-primary)`, `var(--accent-vermilion)` 等）与 Tailwind `@theme inline` 类编写样式，确保 `paper`（暖纸演算）、`midnight`（深夜草稿）、`forest`（护眼墨韵）三套主题全部高对比度、无硬编码白底/黑字。
- **KaTeX 工具类**：
  - `.ky-formula-box`：公式展示浅底圆角容器（自带横向平滑滚动，防移动端长公式撑破布局）
  - `.math-rich-text`：中英文与行内 `$...$` 混排微调间距
  - `.math-display-lg`：公式记忆卡主视觉放大公式字号
  - `.katex-inherit`：在彩色按钮或警示条内让公式继承父元素前景色
- **学科语义徽标类**：`.subject-calculus`、`.subject-linear`、`.subject-probability`、`.badge-math1-exclusive`。
- **全局事件协议**：
  - `window.dispatchEvent(new CustomEvent('kaoyanmath:open-palette'))` → 打开 `CommandPalette`
  - `window.dispatchEvent(new CustomEvent('kaoyanmath:open-scratchpad'))` → 打开 `ScratchpadCanvas`

---

## 6. v2.0 学习科学增量契约（100% Additive · 兼容 v1.0）

为支撑渐隐例题（Faded Worked Examples）、无限参数化计算生成器、FIRe 知识图谱前置依赖诊断与元认知防错觉校准，在冻结类型中以**纯可选增量**扩展：

- **`src/types/math.ts`**：
  - `FadedStepCheckpoint`（`stepIndex`, `prompt`, `options`, `correctIndex`, `explanation`），作为可选字段 `fadedCheckpoint?: FadedStepCheckpoint` 挂载在 `MethodPlaybook`；
  - `GeneratedMathProblem`（程序化生成的计算题结构，绑定 `knowledgeNodeId` 与 `acceptAnswers`）；
  - `KnowledgeNode` & `KnowledgeNodeStatus`（三层前置依赖图节点与 FIRe 隐式复习掌握度状态 `'unstarted' | 'fragile' | 'developing' | 'mastered'`）。
- **`src/types/study.ts`**：
  - `ConfidenceLevel = 'sure' | 'guess' | 'blank'`；
  - `MistakeRecord` & `ReviewLogEntry` 新增可选 `confidence?: ConfidenceLevel`、`illusionFlag?: boolean`；
  - `DailyStats` 新增可选 `sureCorrectCount?: number`、`sureWrongCount?: number`、`generatedSolvedCount?: number`。
