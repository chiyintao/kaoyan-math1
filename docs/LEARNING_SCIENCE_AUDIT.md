# 研数破晓 · KaoYanMath I v2.0 认知科学审计报告

> 审计目标：以循证学习科学（Cognitive & Learning Sciences）与高阶应试训练实践（含「知能行考研数学」核心机制）为标尺，坦诚审视 v1.0 版本的教学法短板，并逐一映射至 v2.0 已落地的工程化升级。

---

## 一、核心文献与方法论基准

| 理论 / 产品基准 | 核心结论（Effect / 机制） | 考研数学一的关键启示 |
|---|---|---|
| **Dunlosky et al. (2013)** *Psychological Science in the Public Interest* | **练习提取（Practice Testing）** 与 **分散练习（Distributed Practice）** 为仅有的两项“高效用（High Utility）”学习策略；划重点与重复阅读为低效用，易制造“熟练度幻觉（Illusion of Competence）”。 | 数学学习不能停留在翻公式卡片和看解析点头，必须强制闭卷提取与跨日间隔调度。 |
| **Roediger & Karpicke (2006)** *Testing Effect* | 主动回忆测试在延迟保持测验上的留存率显著高于同等时长的重复学习，且能暴露真实元认知偏差。 | 做题与回忆前应要求学习者显式评估自身把握度，而非事后自我感觉良好。 |
| **Rohrer & Taylor (2007); Rohrer (2012)** *Interleaved Mathematics Practice* | 数学题型的**交错混合练习（Interleaving）**相比分章节集中刷题（Blocking），在真实测验中大幅提升“辨识该用哪条定理/方法”的迁移能力。 | 考研考场最大失分并非不会套公式，而是去掉章节标题后认不出题型；必须引入无标签混合盲测。 |
| **Sweller 认知负荷理论 & Renkl 渐隐例题（Faded Worked Examples）** | 完整例题降低新手外在认知负荷，但过早暴露全部解答会诱发被动浏览；**渐隐步骤（Fading）**要求学习者在关键决策点自主接棒，完成从“模仿例题”到“独立解题”的过渡。 | 68 套高频母题不能只是静态文本展开，必须在中途挖空关键转折步（如选辅助函数、补面方向、积分限分段、边界型 MLE）。 |
| **Math Academy — FIRe (Fractional Implicit Repetition)** | 数学知识呈现强有向无环图（DAG）前置依赖结构：掌握高阶节点（如高斯公式）会隐式激活并巩固前置节点（如三重积分、散度、极/球坐标），从而避免低效重复复习。 | 孤立调度 226 条公式会把时间耗散在已掌握基础项上，需要知识图谱驱动的掌握度传播与薄弱前置预警。 |
| **知能行考研数学实践机制** | **无章节提示综测（盲测）** + **前置知识诊断** + **无限变式计算脱敏** + **反“以为会了”元认知校准**（自信答错即重点报警）。 | 静态 156 道练习题易被背下答案，需搭配参数化随机生成计算题与信心度校准记录。 |

---

## 二、v1.0 短板坦诚审计 → v2.0 工程化落地映射

| # | v1.0 真实短板 | 触发的认知偏差 / 丢分风险 | v2.0 对应升级模块（已冻结契约） |
|---|---|---|---|
| **1** | **静态母题被动阅读**：68 套 `MethodPlaybook` 仅支持逐行点击“查看下一步”，学习者几乎零提取负荷就能读完。 | **熟练度幻觉**（Sweller/Renkl）：看解析觉得“构造 $e^{x^2}f(x)$ 好自然”，考场自己动笔卡死 10 分钟。 | **`fadedCheckpoint` 渐隐步骤检查点**：在 `methods.json` 中为 **36** 套高频核心母题注入关键转折步三选一诊断（`stepIndex`, `prompt`, `options[3]`, `correctIndex`, `explanation`），强制学习者先做决策再解锁后续步骤，全部通过 KaTeX 编译校验。 |
| **2** | **分章节刷题暗示性过强**：`DrillArena` 按章节/题型挑选题目，题干外露章节名等于提前泄题。 | **阻塞效应**（Rohrer, 2007/2012）：章节标题替你完成了“题型识别”，一旦进入 180 分钟真题混排便识别失效。 | **无标签交错盲测模式（Interleaved Blind Test）**：打乱高数/线代/概率与章节顺序、隐藏章节标签与提示，模拟真实考场选填切换体验。 |
| **3** | **缺乏元认知信心校准**：仅记录对/错与错因，无法区分“蒙对的侥幸项”与“极度自信却踩坑的高危盲点”。 | **过度自信偏差**（Roediger & Karpicke, 2006）：高信心答错（`illusionFlag`）是最容易在考场反复重演的失分黑洞。 | **`ConfidenceLevel = 'sure' | 'guess' | 'blank'` 与 `illusionFlag`**：答题/回忆前采集把握度，记录 `sureCorrectCount` / `sureWrongCount` 并把“确定却答错”自动标记为重点破幻觉对象。 |
| **4** | **固定题库易记答案、计算手感缺无限变式**：156 道精选题非常适合建立母题模板，但二刷后容易凭记忆报出选项字母。 | **伪掌握与计算手生**：考研数学一 80 分选填无步骤分，考场失误往往死于二阶导/行列式/积分系数算错。 | **`GeneratedMathProblem` 参数化变式题生成器**：针对极限、求导、不定/定积分、行列式/特征值、分布数字特征等高频计算生成无限新题与完整 KaTeX 步骤，实时追踪 `generatedSolvedCount`。 |
| **5** | **公式孤立存储、缺少前置依赖诊断**：226 张公式卡虽有 FSRS-6 调度，但无法告诉你“曲面积分总卡壳，其实根源是球坐标或隐函数偏导不稳”。 | **无效硬刚高阶题**（Math Academy FIRe）：缺前置地基直接死磕压轴题，认知负荷过载挫败感极强。 | **`KnowledgeNode` / `KnowledgeNodeStatus` 知识图谱与 FIRe 掌握度传播**：按 `tier 1/2/3` 建模前置 DAG，区分 `directMastery` 与 `fireCredit`，自动高亮 `weakPrereqs` 并划分 `unstarted / fragile / developing / mastered` 四态。 |
| **6** | **深大院校参考信息颗粒度不足**：v1.0 仅列出宽泛学院与通用提醒，缺乏近年真实公开复试线区间与科目核验警示。 | **信息差风险**：部分专硕存在 301(数一) vs 302(数二) 年际调整，未提前核验将导致备考范围错配。 | **2022–2026 深圳大学真实公开参考数据升级**：更新 `szu_roadmap.json` 至官方学院代码（如 `104 电子与信息工程学院`、`110 计算机与软件学院`）与公开复试线参考（`085401`、`085402`、`085403`、`085404` 深理工联培等），并明确提示每年 9 月核查 `yz.szu.edu.cn` 官方 301/302 目录。 |

---

## 三、仍需考生在工具外完成的闭环（诚实边界说明）

没有任何网页应用能替代考场纸笔演算的物理阻力。为了最大化迁移效率，使用本系统时请严格执行以下三条铁律：

1. **草稿纸铁律**：所有 `blank`、`guided` 及参数化计算题，务必先在纸质草稿本上完整写出至少 3 行推导，严禁“纯眼算猜答案”。
2. **周度全真限时套卷**：10 月起必须按 **8:30–11:30** 严格断网完成整套数学一真题，锻炼 180 分钟连续高压下的体力与跳题决断。
3. **官方招生目录复核**：本工具内深圳大学各专业复试线为公开历史参考值；报名与最终确定复习范围前，请务必以当年 9 月中国研究生招生信息网（研招网）与深圳大学研究生招生网（`yz.szu.edu.cn`）最新官方公告为准。

---

## 四、参考文献（简目）

- Dunlosky, J., Rawson, K. A., Marsh, E. J., Nathan, M. J., & Willingham, D. T. (2013). *Improving students' learning with effective learning techniques.* Psychological Science in the Public Interest, 14(1), 4–58.
- Roediger, H. L., & Karpicke, J. D. (2006). *Test-enhanced learning: Taking memory tests improves long-term retention.* Psychological Science, 17(3), 249–255.
- Rohrer, D., & Taylor, K. (2007). *The shuffling of mathematics problems improves learning.* Instructional Science, 35(6), 481–498.
- Rohrer, D. (2012). *Interleaving helps students distinguish among similar concepts.* Educational Psychology Review, 24(3), 355–367.
- Sweller, J. (1988). *Cognitive load during problem solving.* Cognitive Science, 12(2), 257–285.
- Renkl, A., Atkinson, R. K., Maier, U. H., & Staley, R. (2002). *From example study to problem solving: Smooth transitions help learning.* Journal of Experimental Education, 70(4), 293–315.
- Skycak, J. (2024). *The Math Academy Way: Using the Power of Science to Supercharge Student Learning* (FIRe: Fractional Implicit Repetition).
