# 研数破晓 · KaoYanMath I (v3.0) 学习科学与教学法设计说明

> 设计目标：以循证学习科学（Cognitive & Learning Sciences）与标杆数学自研平台最佳实践（Khan Academy、Brilliant.org、Math Academy、Paul's Online Math Notes、Seeing Theory、Immersive Linear Algebra、Desmos 及一线考研数学教学方法）为依据，彻底告别“把数学当英语单词背闪卡”的误区，建立**课程优先、第一性原理推导、主动思考检查点与错题精准间隔重做**的完整闭环。

---

## 一、v3.0 十大教学法与学生体验准则

| # | 准则 | 循证依据 / 标杆启发 | v3.0 工程化落地 |
|---|---|---|---|
| **1** | **线性课程主线取代割裂工具栏** | Khan Academy 单元—课时掌握度脊柱 | 默认首页即 `高数上 → 高数下 → 线代 → 概率` 25 章 70 节顺序大纲，配 `未开始 / 学习中 / 练习过 / 已掌握` 四态胶囊与明确 `prerequisites` 前置课提示，零基础第一天就清楚唯一行动路径。 |
| **2** | **先人话直觉，再严谨符号** | Brilliant.org + 3Blue1Brown | 每节课与每个 `ConceptBlock` 均先用通俗几何/物理直觉建立心智模型，再给出严谨 LaTeX 定义与适用前提，降低初学者的外在认知负荷（Sweller CLT）。 |
| **3** | **交互可视化内嵌于概念段落** | Seeing Theory + Immersive Linear Algebra | 6 大交互 SVG 实验（极限 $\varepsilon$-$\delta$、泰勒逼近、黎曼和与切线、二重积分与极坐标、$2\times 2$ 矩阵变换与特征向量、正态/$t$/$\chi^2$ 抽样分布）直接嵌在对应概念下方，拖动滑块同时联动公式与几何图像，无需跳出课堂。 |
| **4** | **表面清爽、推导一键可展开** | Paul's Online Math Notes | 概念卡片默认突出核心公式与琥珀色「适用条件（缺一不可）」，将 ≥ 2–4 步不跳步逐行证明与二级结论收于手风琴中，兼顾“精读推导”与“快速复查”。 |
| **5** | **用“识别信号 + 思路检查点”打破“听懂课做不出题”** | Renkl 渐隐例题（Faded Worked Examples） | 全课程 140 道精讲例题均标注 `triggerSignals`（题干关键词触发器），并在关键转折处暂停弹出互动思路抉择 `thinkingPrompt`，逼迫大脑先选对切入策略再展开完整步骤。 |
| **6** | **零“显然易得”详解 + 选择题逐项排雷** | Paul's Notes 完整板书标准 | 全课程 350 道分层习题均配置渐进 `hint` → `strategyAnalysis` → ≥ 3–5 步不跳步 `solutionSteps` → `commonMistakes`，全部选择题均附 `A/B/C/D` 逐项错因解剖（`optionAnalyses`）。 |
| **7** | **三层微阶梯 + 四维错因根因诊断** | 微阶梯递进 + 即时补弱 | 每节习题严格覆盖 `basic`（基础巩固）→ `reinforce`（强化变式）→ `exam`（真题综合）；错题标记 `概念不清 / 思路卡壳 / 计算失误 / 审题漏条件`，一键定位前置薄弱课或跳转无限计算训练营。 |
| **8** | **桌面/平板并排分屏草稿纸与笔记** | Desmos / GeoGebra 演算人机工学 | 在 `lg+` 宽屏与 iPad 横屏提供非遮挡右侧抽屉，在**手写演算草稿纸**（支持 Apple Pencil/触屏/鼠标）与**本节 Markdown + KaTeX 笔记**间一键切换，窄屏手机自动回落底部面板。 |
| **9** | **FSRS-6 回归“错题重做 + 薄弱定理”，叠加 FIRe 隐式复习** | Dunlosky (2013) + Math Academy FIRe | 不对普通新课强塞每日单词式翻卡；仅**错题重做**（隐藏解析闭卷重算）与**手动标记的薄弱定理**进入 FSRS-6 调度。掌握高阶课（如高斯公式、正交对角化）时通过 24 节点 DAG 自动向前置课回传 `implicitCredit`，学线代/概率时防止高数遗忘。 |
| **10** | **离线友好、可持续的 B 站名师伴学槽位** | 零死链外部伴学架构 | 内置已实测核验的 B 站公开课（宋浩系统课、3Blue1Brown 直观启蒙，按需点击才加载 iframe，保证秒开与离线可用）+ 主流考研名师章节直达检索（武忠祥 / 张宇 / 汤家凤 / 李永乐 / 余丙森 / 方浩），并支持每节课自定义绑定个人网课 `BV` 号与分 P。 |

---

## 二、离线与考场迁移铁律

任何线上平台都是纸笔演算的加速器，而非替代品。为最大化考研数学一（301）实战得分，建议坚持：

1. **动笔演算铁律**：所有填空题、解答题及无限计算营题目，先在分屏草稿纸或纸质草稿本完整写清变形步骤，杜绝“纯眼算”。
2. **闭卷重做铁律**：在「错题复盘」队列中，必须重新独立写出关键步骤后再点击核对解析，严禁仅靠“眼熟”点“彻底吃透”。
3. **限时全真模拟**：强化与冲刺阶段按标准 180 分钟（10 选择 50 分 + 6 填空 30 分 + 6 解答 70 分 = 150 分）在纸面完成近年数学一（301）真题，并利用「专项刷题 → 真题套卷」记录各科得分与薄弱课回溯。

---

## 三、核心参考文献

- Dunlosky, J., Rawson, K. A., Marsh, E. J., Nathan, M. J., & Willingham, D. T. (2013). *Improving students' learning with effective learning techniques.* Psychological Science in the Public Interest, 14(1), 4–58.
- Roediger, H. L., & Karpicke, J. D. (2006). *Test-enhanced learning: Taking memory tests improves long-term retention.* Psychological Science, 17(3), 249–255.
- Rohrer, D., & Taylor, K. (2007); Rohrer, D. (2012). *Interleaved mathematics practice.* Instructional Science / Educational Psychology Review.
- Sweller, J. (1988). *Cognitive load during problem solving.* Cognitive Science, 12(2), 257–285.
- Renkl, A., Atkinson, R. K., Maier, U. H., & Staley, R. (2002). *From example study to problem solving: Smooth transitions help learning.* Journal of Experimental Education, 70(4), 293–315.
- Skycak, J. (2024). *The Math Academy Way: Using the Power of Science to Supercharge Student Learning* (FIRe: Fractional Implicit Repetition).
