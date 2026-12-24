const r = String.raw;

const mk = (id, title, chapter, examFreq, triggerSignals, steps, classicExample, pitfalls, tags, math1Exclusive) => ({
  id, title, subject: 'probability', chapter, examFreq,
  ...(math1Exclusive ? { math1Exclusive: true } : {}),
  triggerSignals, steps, classicExample, pitfalls, tags,
});

export const methodsProb = [
  mk('m-prob-001', '全概率与贝叶斯树状图解题法', '随机事件与概率', 'S',
    ['题干含分阶段随机试验（选箱子/诊断试剂/信道传输）'],
    [
      { stepTitle: '划完备原因组', explanation: '确定第一阶段互斥完备事件 $A_1,\\dots,A_n$ 并标出先验概率 $P(A_i)$。' },
      { stepTitle: '画条件分枝', explanation: '标出每个 $A_i$ 条件下结果 $B$ 发生的概率 $P(B\\mid A_i)$。' },
      { stepTitle: '正向加/反向除', explanation: '求 $P(B)$ 用全概率相加；已知 $B$ 发生反求原因 $A_k$ 用贝叶斯“该枝除以总和”。' },
    ],
    {
      prompt: r`三门患病率 1%，检测真阳 99%、假阳 5%，某人呈阳性，求真患病概率`,
      steps: [
        { label: '全概率', content: '$P(+)=0.01\\times 0.99+0.99\\times 0.05=0.0594$。' },
        { label: '贝叶斯', content: '$P(D\\mid +)=\\frac{0.0099}{0.0594}=\\frac{1}{6}\\approx 16.7\\%$。' },
      ],
      answerLatex: r`\frac{1}{6}`,
    },
    ['把条件概率 $P(B\\mid A_i)$ 与联合概率 $P(A_iB)$ 混为一谈'],
    ['全概率', '贝叶斯', '高频']),

  mk('m-prob-002', '一维随机变量函数分布（非单调/分段法）', '一维随机变量', 'S',
    ['已知 $X$ 密度求 $Y=X^2, |X|, e^X, \\min(X,1)$ 等分布'],
    [
      { stepTitle: '先标 $Y$ 值域', explanation: '根据 $X$ 支撑集确定 $Y$ 的真实可能范围，并检查是否出现离散质量点！' },
      { stepTitle: '写分布函数', explanation: '$F_Y(y)=P(g(X)\\le y)$，解不等式化回 $F_X$ 的表达式。' },
      { stepTitle: '分段求导', explanation: '对连续区间求导得 $f_Y(y)$；若出现跳跃点（如 $Y=\\min(X,1)$），必须单列概率质量。' },
    ],
    {
      prompt: r`设 $X\sim U(-1,2)$，求 $Y=X^2$ 的概率密度`,
      steps: [
        { label: '分两段讨论', content: '当 $0<y<1$ 时 $P(-\\sqrt{y}\\le X\\le\\sqrt{y})=\\frac{2\\sqrt{y}}{3}$；当 $1\\le y<4$ 时 $P(-1\\le X\\le\\sqrt{y})=\\frac{\\sqrt{y}+1}{3}$。' },
        { label: '求导', content: '两段分别求导得 $\\frac{1}{3\\sqrt{y}}$ 与 $\\frac{1}{6\\sqrt{y}}$。' },
      ],
      answerLatex: r`f_Y(y)=\begin{cases}\frac{1}{3\sqrt{y}},&0<y<1\\ \frac{1}{6\sqrt{y}},&1\le y<4\\ 0,&\text{其他}\end{cases}`,
    },
    ['面对不对称区间 $[-1,2]$ 强行套对称公式漏掉 $[1,4]$ 分段'],
    ['函数分布', '分布函数法', '必考']),

  mk('m-prob-003', '概率积分变换与分布函数识别技巧', '一维随机变量', 'A',
    ['已知 $X$ 连续分布函数 $F(x)$，求 $Y=F(X)$ 或 $Y=-\\ln F(X)$ 的分布'],
    [
      { stepTitle: '定义法一步展开', explanation: '$P(F(X)\\le y)=P(X\\le F^{-1}(y))=F(F^{-1}(y))=y\\ (0<y<1)$。' },
      { stepTitle: '识出均匀分布', explanation: '牢记 $F(X)\\sim U(0,1)$ 且 $1-F(X)\\sim U(0,1)$。' },
      { stepTitle: '衍生变换', explanation: '由此秒得 $-\\ln F(X)\\sim E(1)$、$-2\\ln F(X)\\sim\\chi^2(2)$。' },
    ],
    {
      prompt: r`设 $X\sim E(2)$，求 $Y=1-e^{-2X}$ 的分布`,
      steps: [
        { label: '识别', content: '$F_X(x)=1-e^{-2x}$ 正是 $X$ 的分布函数，故 $Y=F_X(X)\\sim U(0,1)$。' },
      ],
      answerLatex: r`Y \sim U(0,1)`,
    },
    ['要求 $F_X(x)$ 必须严格连续，离散型不成立'],
    ['概率积分变换', '均匀分布', '秒杀']),

  mk('m-prob-004', '二维联合/边缘/条件密度“画图定限法”', '二维随机变量', 'S',
    ['给出非矩形区域（如三角形、圆盘）上的联合密度 $f(x,y)$'],
    [
      { stepTitle: '精准画支撑域', explanation: '把 $f(x,y)>0$ 的不等式全画在 $xy$ 平面，标出交点坐标。' },
      { stepTitle: '算边缘密度', explanation: '求 $f_X(x)$ 固定 $x$ 竖向穿针定 $y$ 限，并写清非零 $x$ 范围（否则扣分！）。' },
      { stepTitle: '算条件密度', explanation: '直接除 $f_{Y\\mid X}=f/f_X$，务必写明 $f_X(x)>0$ 与 $y$ 范围。' },
    ],
    {
      prompt: r`$D: 0<y<x<1$ 上 $f(x,y)=2$，求 $f_Y(y)$`,
      steps: [
        { label: '水平穿针', content: '固定 $y\\in(0,1)$，$x$ 从 $y$ 穿到 $1$。' },
        { label: '积分', content: '$f_Y(y)=\\int_y^1 2\\,dx = 2(1-y)\\ (0<y<1)$。' },
      ],
      answerLatex: r`f_Y(y)=\begin{cases}2(1-y),&0<y<1\\0,&\text{其他}\end{cases}`,
    },
    ['只写了表达式却漏写“$0<y<1$，其他为 0”'],
    ['二维密度', '边缘密度', '必考大题']),

  mk('m-prob-005', '卷积公式求 $Z=X+Y$ 分段积分法', '二维随机变量', 'S',
    ['已知 $(X,Y)$ 联合密度，求 $Z=X+Y$ 或 $Z=aX+bY$ 概率密度'],
    [
      { stepTitle: '写标准卷积式', explanation: '$f_Z(z)=\\int_{-\\infty}^{+\\infty} f(x,z-x)\\,dx$。' },
      { stepTitle: '列联合不等式', explanation: '把 $x$ 与 $y=z-x$ 分别满足的所有支撑不等式全解出关于 $x$ 的上下界。' },
      { stepTitle: '画图找转折点', explanation: '确定每个 $z$ 区间上实际有效的 $\\max$ 下界与 $\\min$ 上界，逐段积分！' },
    ],
    {
      prompt: r`$X\sim U(0,1),\ Y\sim E(1)$ 独立，求 $Z=X+Y$ 密度`,
      steps: [
        { label: '不等式', content: '$0<x<1$ 且 $z-x>0\\implies 0<x<\\min(1,z)$。' },
        { label: '分段积分', content: '$0<z<1:\\ \\int_0^z e^{-(z-x)}dx=1-e^{-z}$；$z\\ge 1:\\ \\int_0^1 e^{-(z-x)}dx=(e-1)e^{-z}$。' },
      ],
      answerLatex: r`f_Z(z)=\begin{cases}1-e^{-z},&0<z<1\\(e-1)e^{-z},&z\ge 1\\0,&z\le 0\end{cases}`,
    },
    ['没有按转折点 $z=1$ 分段导致在 $z>1$ 时积分上限仍错用 $z$'],
    ['卷积公式', '和的分布', '必考大题']),

  mk('m-prob-006', '离散+连续混合型二维函数分布（全概率法）', '二维随机变量', 'S',
    ['$X$ 为离散（如 0-1 分布），$Y$ 为连续（如正态/均匀），求 $Z=X+Y$ 或 $XY$'],
    [
      { stepTitle: '套全概率公式', explanation: '将 $F_Z(z)=P(Z\\le z)$ 按 $X$ 的所有可能取值拆开：$\\sum P(X=k)P(g(k,Y)\\le z\\mid X=k)$。' },
      { stepTitle: '检查有无离散点', explanation: '如 $Z=XY$ 且 $X$ 可取 0，则 $P(Z=0)\\ge P(X=0)>0$，必为混合型分布！' },
      { stepTitle: '求导与验算', explanation: '对连续部分求导，验算离散点概率+连续密度积分=1。' },
    ],
    {
      prompt: r`$P(X=-1)=P(X=1)=\frac{1}{2}$ 与 $Y\sim N(0,1)$ 独立，求 $Z=XY$ 分布`,
      steps: [
        { label: '全概率', content: '$F_Z(z)=\\frac{1}{2}P(Y\\le z)+\\frac{1}{2}P(-Y\\le z)=\\Phi(z)$。' },
      ],
      answerLatex: r`Z \sim N(0,1)`,
    },
    ['遇到 $Z=XY$ 且 $P(X=0)>0$ 仍试图写纯概率密度函数'],
    ['混合分布', '全概率', '高频压轴']),

  mk('m-prob-007', '二维均匀分布与几何概率计算', '二维随机变量', 'A',
    ['$(X,Y)$ 服从某区域 $D$ 上均匀分布，求 $P(Y>X^2)$ 等'],
    [
      { stepTitle: '算总面积 $S_D$', explanation: '确保 $f(x,y)=1/S_D$。' },
      { stepTitle: '画目标交集', explanation: '画出事件曲线与 $D$ 的公共面积 $S_A$，用面积比 $S_A/S_D$ 一步出概率！' },
    ],
    {
      prompt: r`$(X,Y)\sim U([0,1]\times[0,1])$，求 $P(X+Y\le 1)$`,
      steps: [
        { label: '面积比', content: '下三角形面积 $\\frac{1}{2}$ 除以正方形面积 $1$。' },
      ],
      answerLatex: r`\frac{1}{2}`,
    },
    ['误以为正方形均匀分布下不独立或边缘非均匀'],
    ['二维均匀', '几何概型', '选填']),

  mk('m-prob-008', '复杂随机变量期望与方差拆分法', '数字特征', 'S',
    ['求 $E(X), D(X)$，直接算分布律极繁琐（如抽球配对、示性函数求和）'],
    [
      { stepTitle: '定义示性变量', explanation: '令 $X=\\sum I_i$，每个 $I_i$ 只取 $0$ 或 $1$。' },
      { stepTitle: '利用期望线性性', explanation: '完全无需独立性，直接 $EX=\\sum P(I_i=1)$ 秒杀！' },
      { stepTitle: '求方差算交叉项', explanation: '$DX=\\sum DI_i + 2\\sum_{i<j}\\operatorname{Cov}(I_i,I_j)$。' },
    ],
    {
      prompt: r`$n$ 封信随机装入 $n$ 个信封，求装对信封数的期望`,
      steps: [
        { label: '示性求和', content: '$X=\\sum_{i=1}^n I_i$，每封信装对概率 $P(I_i=1)=\\frac{1}{n}$。' },
        { label: '线性累加', content: '$EX = n\\cdot\\frac{1}{n} = 1$（与 $n$ 无关！）。' },
      ],
      answerLatex: r`1`,
    },
    ['在计算方差 $D(\\sum I_i)$ 时忘了写两两协方差项（装信问题并非独立）'],
    ['示性变量', '期望方差', '秒杀']),

  mk('m-prob-009', '中心极限定理近似概率三步法', '大数定律与中心极限定理', 'S',
    ['题干出现“独立重复 $n$ 次（$n$ 很大，如 100/400）求总和超过某值的概率”'],
    [
      { stepTitle: '写出单次分布', explanation: '明确单个 $X_i$ 的均值 $\\mu$ 与方差 $\\sigma^2$。' },
      { stepTitle: '总和标准化', explanation: '$Z = \\frac{\\sum X_i - n\\mu}{\\sqrt{n}\\sigma}$ 近似服从 $N(0,1)$。' },
      { stepTitle: '查表/写 $\\Phi$', explanation: '题目求 $P(\\sum X_i\\ge c)$ 转化为 $1-\\Phi(\\cdot)$。' },
    ],
    {
      prompt: r`100 个独立器件寿命均服从 $E(0.5)$，近似求总寿命超过 220 的概率`,
      steps: [
        { label: '单次数字特征', content: '$\\mu=2,\\ \\sigma^2=4\\implies \\sigma=2$。' },
        { label: '标准化', content: '$P\\left(Z>\\frac{220-200}{10\\times 2}\\right)=1-\\Phi(1)$。' },
      ],
      answerLatex: r`1-\Phi(1)`,
    },
    ['分母把 $\\sqrt{n}\\sigma$ 错写成 $\\sqrt{n}\\sigma^2$ 或 $n\\sigma$'],
    ['中心极限定理', 'CLT', '必考']),

  mk('m-prob-010', '正态样本凑三大抽样分布（$\\chi^2/t/F$）', '数理统计', 'S',
    ['给定 $X_1,\\dots,X_n\\stackrel{\\text{i.i.d.}}{\\sim}N(\\mu,\\sigma^2)$，判断某统计量服从的分布'],
    [
      { stepTitle: '标准化消除 $\\sigma$', explanation: '把所有正态项减均值除以 $\\sigma$ 变 $Z_i\\sim N(0,1)$。' },
      { stepTitle: '核查独立性', explanation: '检查分子分母变量是否无重叠（或利用 $\\bar{X}\\perp S^2$ 与和差独立）。' },
      { stepTitle: '配平自由度常数', explanation: '记住 $t(k)$ 须除以 $\\sqrt{k}$，$F(k_1,k_2)$ 分子分母各除对应自由度。' },
    ],
    {
      prompt: r`$X_1,\dots,X_6\stackrel{\text{i.i.d.}}{\sim}N(0,\sigma^2)$，问 $\frac{(X_1+X_2)^2}{X_3^2+X_4^2+X_5^2+X_6^2}$ 乘何常数服从 $F$`,
      steps: [
        { label: '分子分母', content: '分子 $\\frac{(X_1+X_2)^2}{2\\sigma^2}\\sim\\chi^2(1)$；分母除以 $4\\sigma^2$ 得 $\\chi^2(4)/4$。' },
        { label: '系数', content: '比值为 $\\frac{4}{2}=2$ 倍，服从 $F(1,4)$。' },
      ],
      answerLatex: r`2\cdot\frac{(X_1+X_2)^2}{X_3^2+X_4^2+X_5^2+X_6^2}\sim F(1,4)`,
    },
    ['未检查分子分母是否独立（如把 $X_1$ 同时放进分子分母）'],
    ['三大抽样分布', '凑型', '选填必考']),

  mk('m-prob-011', '矩估计与最大似然估计标准全流程（大题模板）', '参数估计', 'S',
    ['概率论压轴第 22 题常规题型：求矩估计量、MLE、并检验无偏/求方差'],
    [
      { stepTitle: '矩估计', explanation: '算 $E(X)$（或 $E(X^2)$）令其等于 $\\bar{X}$（或 $A_2$），反解出 $\\hat{\\theta}_{\\text{MoM}}$。' },
      { stepTitle: '写似然函数', explanation: '乘积 $L(\\theta)=\\prod f(x_i;\\theta)$，**一定要同时写明 $\\theta$ 的支撑约束范围**！' },
      { stepTitle: '求导或看单调性', explanation: '内部驻点对 $\\ln L(\\theta)$ 求导置零；边界参数用单调性取 $X_{(1)}$ 或 $X_{(n)}$，再换回大写随机变量加帽！' },
    ],
    {
      prompt: r`总体 $f(x;\theta)=\frac{2x}{\theta^2}\ (0<x<\theta)$，求 $\hat{\theta}_{\text{MoM}}$ 与 $\hat{\theta}_{\text{MLE}}$`,
      steps: [
        { label: '矩估计', content: '$EX=\\int_0^\\theta \\frac{2x^2}{\\theta^2}dx=\\frac{2}{3}\\theta=\\bar{X}\\implies\\hat{\\theta}_{\\text{MoM}}=\\frac{3}{2}\\bar{X}$。' },
        { label: 'MLE', content: '$L(\\theta)=\\frac{2^n\\prod x_i}{\\theta^{2n}}\\ (\\theta\\ge X_{(n)})$，单调递减 $\\implies\\hat{\\theta}_{\\text{MLE}}=X_{(n)}$。' },
      ],
      answerLatex: r`\hat{\theta}_{\text{MoM}}=\frac{3}{2}\bar{X},\quad \hat{\theta}_{\text{MLE}}=X_{(n)}`,
    },
    ['求导法直接套用到边界参数 $U(0,\\theta)$ 上', '结果写成小写 $x_i$ 而不是大写随机变量 $X_i$'],
    ['矩估计', 'MLE', '必考压轴']),

  mk('m-prob-012', '估计量无偏性与方差/相合性验证', '参数估计', 'S',
    ['参数估计大题第 (2)/(3) 问：证明无偏、求无偏修正系数、求 $D(\\hat{\\theta})$'],
    [
      { stepTitle: '次序统计量先求密度', explanation: '若 $\\hat{\\theta}=X_{(n)}$ 或 $X_{(1)}$，先写出 $F_{X_{(n)}}=[F(x)]^n$ 求导得密度再算期望方差！' },
      { stepTitle: '无偏修正', explanation: '若 $E(\\hat{\\theta})=c\\theta$，则令 $\\tilde{\\theta}=\\frac{1}{c}\\hat{\\theta}$ 即无偏。' },
      { stepTitle: '相合性证明', explanation: '验 $\\lim_{n\\to\\infty}E(\\hat{\\theta})=\\theta$ 与 $\\lim_{n\\to\\infty}D(\\hat{\\theta})=0$（切比雪夫保证）。' },
    ],
    {
      prompt: r`$X_1,\dots,X_n\stackrel{\text{i.i.d.}}{\sim}U(0,\theta)$，求 $X_{(n)}$ 的无偏修正与相合性`,
      steps: [
        { label: '期望', content: '$f_{X_{(n)}}(x)=\\frac{nx^{n-1}}{\\theta^n}\\implies E(X_{(n)})=\\frac{n}{n+1}\\theta$。' },
        { label: '修正', content: '无偏估计 $\\tilde{\\theta}=\\frac{n+1}{n}X_{(n)}$，且 $D(X_{(n)})=\\frac{n\\theta^2}{(n+1)^2(n+2)}\\to 0$，相合。' },
      ],
      answerLatex: r`\tilde{\theta}=\frac{n+1}{n}X_{(n)}`,
    },
    ['误以为最大似然估计量一定是无偏估计量'],
    ['无偏性', '相合性', '压轴']),

  mk('m-prob-013', '单/双正态总体置信区间构造（数一专属）', '区间估计', 'A',
    ['求未知均值 $\\mu$ 或方差 $\\sigma^2$ 的 $1-\\alpha$ 置信区间或单侧限'],
    [
      { stepTitle: '按已知条件选枢轴量', explanation: '$\\sigma$ 已知选 $Z$；$\\sigma$ 未知选 $T$；求方差选 $\\chi^2$。' },
      { stepTitle: '写分位数不等式', explanation: '双侧用 $\\alpha/2$，单侧用 $\\alpha$（切忌混淆！）。' },
      { stepTitle: '反解目标参数', explanation: '注意 $\\sigma^2$ 在分母时不等号翻转，左端除以大数 $\\chi^2_{\\alpha/2}$。' },
    ],
    {
      prompt: r`$n=16$ 正态样本，$\bar{x}=10,\ s=4$，求 $\mu$ 的 95% 双侧置信区间`,
      steps: [
        { label: '选 $T$', content: '$\\sigma$ 未知，用 $t_{0.025}(15)$，半径 $=\\frac{s}{\\sqrt{n}}t_{0.025}(15)=t_{0.025}(15)$。' },
      ],
      answerLatex: r`[10 - t_{0.025}(15),\ 10 + t_{0.025}(15)]`,
    },
    ['把方差区间分母的 $\\chi^2_{\\alpha/2}$ 与 $\\chi^2_{1-\\alpha/2}$ 左右写反'],
    ['置信区间', '枢轴量', '数一专属'], true),

  mk('m-prob-014', '假设检验五步规范流程（数一专属）', '假设检验', 'A',
    ['在显著性水平 $\\alpha$ 下检验均值/方差是否符合标准值'],
    [
      { stepTitle: '提出原假设与备择假设', explanation: '带等号放 $H_0$，想重点证明/担心的放 $H_1$。' },
      { stepTitle: '选定检验统计量', explanation: '根据是否已知 $\\sigma$ 选 $Z, T$ 或 $\\chi^2$ 统计量并算出观测值。' },
      { stepTitle: '确定拒绝域并下结论', explanation: '看 $H_1$ 方向写单/双侧拒绝域；落入则拒绝 $H_0$，否则不拒绝 $H_0$（别说“证明 $H_0$ 为真”）。' },
    ],
    {
      prompt: r`若要检验零件平均寿命是否“低于”标准 $\mu_0$，如何设立假设`,
      steps: [
        { label: '设假设', content: '$H_0:\\mu\\ge\\mu_0,\\ H_1:\\mu<\\mu_0$（左侧检验）。' },
        { label: '拒绝域', content: '$T \\le -t_\\alpha(n-1)$。' },
      ],
      answerLatex: r`T \le -t_\alpha(n-1)`,
    },
    ['把单侧检验的临界值误查成 $t_{\\alpha/2}$', '计算第二类错误 $\\beta$ 时未固定 $H_1$ 的具体备择值'],
    ['假设检验', '拒绝域', '数一专属'], true),
];
