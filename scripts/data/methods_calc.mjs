const r = String.raw;

const mk = (id, title, chapter, examFreq, triggerSignals, steps, classicExample, pitfalls, tags, math1Exclusive) => ({
  id, title, subject: 'calculus', chapter, examFreq,
  ...(math1Exclusive ? { math1Exclusive: true } : {}),
  triggerSignals, steps, classicExample, pitfalls, tags,
});

export const methodsCalc = [
  mk('m-calc-001', '泰勒展开求 0/0 型未定式极限', '函数极限与连续', 'S',
    ['分母是 $x^k$ 或等价于 $cx^k$', '分子含三角/指数/对数相加减且一阶项抵消'],
    [
      { stepTitle: '定阶', explanation: '用等价无穷小先确定分母阶数 $k$，目标展开阶数即为 $k$。' },
      { stepTitle: '化乘积为低阶', explanation: '乘除因子先用等价无穷小替换，减少展开项数。' },
      { stepTitle: '展分子并对齐余项', explanation: '分子每一项展至 $x^k$ 并写 $+o(x^k)$，相消后读取首非零项系数比。', latex: r`A(x)-B(x)=c x^k + o(x^k)` },
    ],
    {
      prompt: r`求极限 $\lim_{x\to 0}\frac{e^x - 1 - x - \frac{1}{2}x^2}{x - \sin x}$`,
      steps: [
        { label: '定阶', content: '分母 $x-\\sin x \\sim \\frac{1}{6}x^3$，故分子展到 $x^3$。' },
        { label: '展开', content: '分子 $= \\left(1+x+\\frac{x^2}{2}+\\frac{x^3}{6}+o(x^3)\\right)-1-x-\\frac{x^2}{2}=\\frac{x^3}{6}+o(x^3)$。', latex: r`\frac{x^3/6}{x^3/6}=1` },
      ],
      answerLatex: r`1`,
    },
    ['不要在加减项中提前用一阶等价无穷小替换', '复合函数展开时注意内层阶数（如 $\\cos(x^2)$ 展到 $x^4$）'],
    ['极限', '泰勒展开', '必考']),

  mk('m-calc-002', '1的无穷次幂指函数万能模板', '函数极限与连续', 'S',
    ['底数 $f(x)\\to 1$ 且指数 $g(x)\\to\\infty$', '常含 $\\left(\\frac{a^x+b^x}{2}\\right)^{1/x}$ 结构'],
    [
      { stepTitle: '改写标准型', explanation: '利用对数指数恒等式直接改写。', latex: r`L=\exp\left(\lim [f(x)-1]g(x)\right)` },
      { stepTitle: '计算指数极限', explanation: '对 $[f(x)-1]g(x)$ 化简，必要时用泰勒展开或通分。' },
      { stepTitle: '还原指数', explanation: '别忘了最终答案是 $e^{A}$ 而非 $A$！' },
    ],
    {
      prompt: r`求 $\lim_{x\to 0}\left(\frac{2^x+3^x}{2}\right)^{1/x}$`,
      steps: [
        { label: '凑一', content: '底数减 1 $=\\frac{(2^x-1)+(3^x-1)}{2}$。' },
        { label: '等价', content: '指数部分 $\\sim \\frac{x\\ln 2+x\\ln 3}{2x}=\\ln\\sqrt{6}$。' },
      ],
      answerLatex: r`\sqrt{6}`,
    },
    ['最终结果漏写 $e^{\\cdots}$', '指数中含 $-x$ 时符号看错'],
    ['极限', '幂指函数', '秒杀']),

  mk('m-calc-003', '变限积分型 0/0 极限求法', '函数极限与连续', 'S',
    ['分子或分母含 $\\int_0^{g(x)} f(t)\\,dt$'],
    [
      { stepTitle: '先估阶数', explanation: '若 $f(t)\\sim ct^k$，则 $\\int_0^{g(x)} f(t)dt \\sim \\frac{c}{k+1}[g(x)]^{k+1}$。' },
      { stepTitle: '剥离参变量', explanation: '若被积函数含 $x$，先通过换元或拆分把 $x$ 提到积分号外。' },
      { stepTitle: '洛必达求导', explanation: '用变限积分求导法则一次求导出答案。' },
    ],
    {
      prompt: r`求 $\lim_{x\to 0}\frac{\int_0^x (x-t)\sin t\,dt}{x^3}$`,
      steps: [
        { label: '拆分', content: '分子 $=x\\int_0^x\\sin t\\,dt-\\int_0^x t\\sin t\\,dt$。' },
        { label: '洛必达', content: '一次求导得 $\\frac{\\int_0^x\\sin t\\,dt}{3x^2}$，再用等价 $\\sin t\\sim t$ 得 $\\frac{x^2/2}{3x^2}=\\frac{1}{6}$。' },
      ],
      answerLatex: r`\frac{1}{6}`,
    },
    ['直接对被积含 $x$ 的积分套普通变限求导公式'],
    ['极限', '变限积分', '高频']),

  mk('m-calc-004', '夹逼准则与定积分定义求 $n$ 项和极限', '函数极限与连续', 'S',
    ['出现 $\\sum_{k=1}^n$ 求极限'],
    [
      { stepTitle: '辨认变化尺度', explanation: '若分母最大项与最小项主部相同（如 $\\frac{1}{n^2+k}$），用夹逼放缩。' },
      { stepTitle: '定积分识别', explanation: '若分母变化尺度与 $n$ 同阶（如 $\\frac{n}{n^2+k^2}$），提 $\\frac{1}{n}$ 配成 $\\frac{k}{n}$ 黎曼和。' },
      { stepTitle: '混合型处理', explanation: '含高阶小项时先夹逼掉无关项再转定积分。' },
    ],
    {
      prompt: r`求 $\lim_{n\to\infty}\sum_{k=1}^n\frac{1}{\sqrt{n^2+k}}$`,
      steps: [
        { label: '放缩', content: '分母介于 $\\sqrt{n^2+1}$ 与 $\\sqrt{n^2+n}$ 之间。' },
        { label: '夹逼', content: '$\\frac{n}{\\sqrt{n^2+n}}\\le S_n\\le\\frac{n}{\\sqrt{n^2+1}}$，两端均趋于 $1$。' },
      ],
      answerLatex: r`1`,
    },
    ['误把变动小的项拆成定积分导致积分结果为 0'],
    ['数列极限', '夹逼', '黎曼和']),

  mk('m-calc-005', '递推数列单调有界证明与求极限', '函数极限与连续', 'S',
    ['题干给出 $x_{n+1}=f(x_n)$ 与初值 $x_1$'],
    [
      { stepTitle: '预判极限', explanation: '先令 $A=f(A)$ 算出候选极限 $A$，确定有界区间。' },
      { stepTitle: '判单调性', explanation: '若 $f\'(x)>0$，则 $\{x_n\}$ 单调，方向由 $x_2-x_1$ 决定；也可用作差法或不等式 $AM\\ge GM$。' },
      { stepTitle: '证有界并取极限', explanation: '数学归纳法证有界，由单调有界准则存在极限 $A$，代回方程舍去非法根。' },
    ],
    {
      prompt: r`设 $x_1=1,\ x_{n+1}=\sqrt{2+x_n}$，求 $\lim_{n\to\infty}x_n$`,
      steps: [
        { label: '预判', content: '$A=\\sqrt{2+A}\\implies A=2$。' },
        { label: '归纳单调有界', content: '显然 $x_n<2$；且 $x_{n+1}^2-x_n^2=2+x_n-x_n^2=(2-x_n)(1+x_n)>0$，递增。' },
      ],
      answerLatex: r`2`,
    },
    ['未证明极限存在就直接令两端取极限解方程', '若 $f\'(x)<0$ 数列振荡，需拆奇偶子列分别单调'],
    ['数列极限', '单调有界', '证明大题']),

  mk('m-calc-006', '已知极限反求未知参数', '函数极限与连续', 'S',
    ['$\\lim_{x\\to 0}\\frac{f(x;a,b)}{x^k}=C$（非零常数或 0）'],
    [
      { stepTitle: '由分母趋 0 推分子趋 0', explanation: '极限存在且分母趋 0，先列第一个方程。' },
      { stepTitle: '泰勒展开逐阶归零', explanation: '把分子展到 $x^k$ 阶，令 $0,1,\\dots,k-1$ 阶系数全为 $0$。' },
      { stepTitle: '比对 $k$ 阶系数', explanation: '令 $x^k$ 系数比等于 $C$ 解出全部参数。' },
    ],
    {
      prompt: r`已知 $\lim_{x\to 0}\frac{e^x - ax - b}{x^2} = c$ 存在，求 $a,b,c$`,
      steps: [
        { label: '展开', content: '分子 $=(1-b)+(1-a)x+\\frac{1}{2}x^2+o(x^2)$。' },
        { label: '比较系数', content: '$1-b=0,\\ 1-a=0,\\ c=\\frac{1}{2}$。' },
      ],
      answerLatex: r`a=1,\ b=1,\ c=\frac{1}{2}`,
    },
    ['忽略“低阶项必须全部为 0”导致少方程'],
    ['极限', '反求参数', '选填必考']),

  mk('m-calc-007', '间断点个数与类型判定标准流程', '函数极限与连续', 'S',
    ['含分式分母为零、$|x|$、$e^{1/x}$、$\\arctan(1/x)$、$\\lim_{n\\to\\infty}f_n(x)$'],
    [
      { stepTitle: '找出全部可疑点', explanation: '无定义点（分母零点、对数零点）以及分段函数衔接点。' },
      { stepTitle: '拆左右极限', explanation: '遇绝对值、$e^{1/x}$、反三角倒数必须分别算 $x_0^-$ 与 $x_0^+$。' },
      { stepTitle: '归类标签', explanation: '均存在相等=可去，不等=跳跃；至少一侧不存在=第二类（无穷/振荡）。' },
    ],
    {
      prompt: r`判定 $f(x)=\frac{x^2-x}{x(x^2-1)}$ 的所有间断点类型`,
      steps: [
        { label: '可疑点', content: '$x=0,\\ x=1,\\ x=-1$。' },
        { label: '约分取限', content: '$f(x)=\\frac{1}{x+1}$ ($x\\neq 0,1$)，故 $0,1$ 为可去，$-1$ 为无穷间断点。' },
      ],
      answerLatex: r`x=0,1\text{ 可去};\ x=-1\text{ 无穷}`,
    },
    ['忘记写定义域原函数的零点（误把约分后的点当连续点）'],
    ['间断点', '分类', '必考']),

  mk('m-calc-008', '分段点与绝对值函数可导性判定', '一元函数微分学', 'S',
    ['题目出现 $|g(x)|h(x)$ 或分段表达式问可导'],
    [
      { stepTitle: '先验连续性', explanation: '不连续必然不可导，先检查左右极限是否等于函数值。' },
      { stepTitle: '套左右导数定义', explanation: '计算 $\\lim_{h\\to 0^\\pm}\\frac{f(x_0+h)-f(x_0)}{h}$。' },
      { stepTitle: '速判绝对值因子', explanation: '若 $g(x_0)=0$ 且 $g\'(x_0)\\neq 0$，则 $|g(x)|h(x)$ 在 $x_0$ 可导 $\\iff h(x_0)=0$。' },
    ],
    {
      prompt: r`讨论 $f(x)=|x^2-1|\cos\frac{\pi x}{2}$ 在 $x=1$ 处可导性`,
      steps: [
        { label: '验连续', content: '$f(1)=0$ 连续。' },
        { label: '用结论', content: '$h(1)=\\cos\\frac{\\pi}{2}=0$，故在 $x=1$ 处必可导且 $f\'(1)=0$。' },
      ],
      answerLatex: r`\text{可导且 }f'(1)=0`,
    },
    ['在分段点直接用分段求导公式取极限而未先确认连续性'],
    ['可导性', '绝对值', '高频']),

  mk('m-calc-009', '隐函数与参数方程二阶导数求解', '一元函数微分学', 'S',
    ['$x=x(t),y=y(t)$ 或 $F(x,y)=0$ 求 $\\frac{d^2y}{dx^2}$'],
    [
      { stepTitle: '求一阶导', explanation: '参数方程写 $y\'_x = y\'(t)/x\'(t)$；隐函数两边对 $x$ 求导解出 $y\'$。' },
      { stepTitle: '再次求导', explanation: '参数方程务必再除以 $x\'(t)$；隐函数把已算出的 $y\'$ 代回化简。' },
      { stepTitle: '数值点先代后算', explanation: '若只求某一点 $t_0$ 处的二阶导，一阶导化出后直接代入数值可减少大量代数错。' },
    ],
    {
      prompt: r`已知 $x=t+\sin t,\ y=1-\cos t$，求 $t=\frac{\pi}{2}$ 处 $\frac{d^2y}{dx^2}$`,
      steps: [
        { label: '一阶导', content: '$y\'_x = \\frac{\\sin t}{1+\\cos t}$。' },
        { label: '二阶导', content: '$\\frac{d}{dt}\\left(\\frac{\\sin t}{1+\\cos t}\\right)=\\frac{1}{1+\\cos t}$，再除以 $x\'(t)=1+\\cos t$ 得 $\\frac{1}{(1+\\cos t)^2}$。' },
      ],
      answerLatex: r`\left.\frac{1}{(1+\cos t)^2}\right|_{t=\pi/2} = 1`,
    },
    ['参数方程二阶导忘记除 $x\'(t)$', '误写成 $y\'\'(t)/x\'\'(t)$'],
    ['参数方程', '隐函数', '二阶导']),

  mk('m-calc-010', '求曲线全部渐近线三步法', '一元函数微分学', 'S',
    ['求曲线 $y=f(x)$ 的渐近线条数或方程'],
    [
      { stepTitle: '扫铅直', explanation: '找出无穷间断点（分母零点、$\\ln$ 零点），验证至少一侧极限为 $\\infty$。' },
      { stepTitle: '扫水平', explanation: '分别计算 $x\\to+\\infty$ 和 $x\\to-\\infty$ 时的极限。' },
      { stepTitle: '扫斜', explanation: '仅对无水平渐近线的那一侧，算 $k=\\lim f(x)/x$（非零有限），再算 $b=\\lim[f(x)-kx]$。' },
    ],
    {
      prompt: r`求 $y=x+\frac{1}{x}$ 的渐近线`,
      steps: [
        { label: '铅直', content: '$x=0$ 处极限无穷，铅直渐近线 $x=0$。' },
        { label: '斜渐近线', content: '$k=1,\\ b=0$，斜渐近线 $y=x$。' },
      ],
      answerLatex: r`x=0,\quad y=x`,
    },
    ['含 $e^x$ 或 $\\sqrt{x^2}=|x|$ 时忘记区分 $+\\infty$ 与 $-\\infty$ 两侧'],
    ['渐近线', '选填必考', '步骤']),

  mk('m-calc-011', '罗尔定理辅助函数构造“微分方程法”', '微分中值定理', 'S',
    ['证明存在 $\\xi$ 使含 $f(\\xi), f\'(\\xi)$ 的等式等于 0'],
    [
      { stepTitle: '去下标', explanation: '将 $\\xi$ 全部换成 $x$。' },
      { stepTitle: '解微分方程', explanation: '把待证等式当成一阶微分方程求出通解，把任意常数 $C$ 孤立在一侧。' },
      { stepTitle: '套罗尔', explanation: '设 $F(x)=C(x)$，验证端点 $F(a)=F(b)$ 即可一次得证！' },
    ],
    {
      prompt: r`设 $f(0)=f(1)=0$，证 $\exists\xi\in(0,1)$ 使 $f'(\xi)+2\xi f(\xi)=0$`,
      steps: [
        { label: '解方程', content: '$f\'+2xf=0\\implies \\frac{f\'}{f}=-2x\\implies f(x)e^{x^2}=C$。' },
        { label: '构造函数', content: '设 $F(x)=e^{x^2}f(x)$，满足 $F(0)=F(1)=0$，由罗尔定理得证。' },
      ],
      answerLatex: r`F(x)=e^{x^2}f(x)`,
    },
    ['验证辅助函数端点值时算错指数符号'],
    ['罗尔定理', '辅助函数', '证明大题']),

  mk('m-calc-012', '双中值 $\\xi,\\eta$ 问题三大拆解套路', '微分中值定理', 'S',
    ['结论同时出现两个中值 $\\xi$ 和 $\\eta$'],
    [
      { stepTitle: '同区间独立型', explanation: '不含 $\\xi\\neq\\eta$ 约束时，直接分别套拉格朗日/柯西即可。' },
      { stepTitle: '要求 $\\xi\\neq\\eta$ 型', explanation: '寻找中间分点 $c\\in(a,b)$（常用中点或由介值定理找 $f(c)=\\cdots$），拆成 $[a,c]$ 与 $[c,b]$。' },
      { stepTitle: '嵌套型', explanation: '对含高阶导或复合式连续使用两次拉格朗日/柯西。' },
    ],
    {
      prompt: r`设 $f(0)=0,f(1)=1$，证 $\exists\xi\neq\eta\in(0,1)$ 使 $f'(\xi)+f'(\eta)=2$`,
      steps: [
        { label: '拆区间', content: '取分点 $c=\\frac{1}{2}$，在 $[0,\\frac{1}{2}]$ 与 $[\\frac{1}{2},1]$ 上分别套拉格朗日。' },
        { label: '相加', content: '$\\frac{1}{2}[f\'(\\xi)+f\'(\\eta)]=f(1)-f(0)=1\\implies f\'(\\xi)+f\'(\\eta)=2$。' },
      ],
      answerLatex: r`f'(\xi)+f'(\eta)=2`,
    },
    ['题目明确要求 $\\xi\\neq\\eta$ 却在同一区间用两次拉格朗日'],
    ['双中值', '中值定理', '压轴证明']),

  mk('m-calc-013', '带积分的零点/中值定理证明', '微分中值定理', 'A',
    ['条件含 $\\int_a^b f(x)\\,dx = 0$ 或类似积分等式'],
    [
      { stepTitle: '设原函数', explanation: '令 $F(x)=\\int_a^x f(t)\\,dt$，立得 $F(a)=F(b)=0$。' },
      { stepTitle: '积分中值找点', explanation: '若 $f$ 连续且 $\\int_a^b f=0$，则必有 $c\\in(a,b)$ 使 $f(c)=0$。' },
      { stepTitle: '二次罗尔', explanation: '利用得到的多个零点连续使用罗尔定理降到所需导数阶数。' },
    ],
    {
      prompt: r`设 $f\in C[0,1]$ 且 $\int_0^1 f(x)dx=0,\ \int_0^1 xf(x)dx=0$`,
      steps: [
        { label: '分部', content: '设 $F(x)=\\int_0^x f(t)dt$，则 $\\int_0^1 xF\'(x)dx = F(1)-\\int_0^1 F(x)dx=0$。' },
        { label: '罗尔', content: '令 $G(x)=\\int_0^x F(t)dt$，再利用 $F(0)=F(1)=0$ 得零点。' },
      ],
      answerLatex: r`F(x)=\int_0^x f(t)\,dt`,
    },
    ['忽略对 $f$ 连续性的引用'],
    ['积分中值', '零点定理', '证明']),

  mk('m-calc-014', '不等式证明：作差求导 vs 拉格朗日 vs 泰勒', '一元函数微分学', 'S',
    ['证明 $g(x) > h(x)$ 或 $f(b)-f(a)$ 型上下界'],
    [
      { stepTitle: '单变量不等式', explanation: '优先移项构造函数求导；若求导仍复杂，对导函数继续求二阶导。' },
      { stepTitle: '双变量对称不等式', explanation: '固定一变量视为常量求导，或令 $t=b/a$ 齐次化为单变量。' },
      { stepTitle: '含二阶导条件', explanation: '必在端点或极值点做二阶泰勒展开。' },
    ],
    {
      prompt: r`证明 $\ln(1+x) > \frac{x}{1+x}\ (x>0)$`,
      steps: [
        { label: '拉格朗日', content: '对 $f(t)=\\ln(1+t)$ 在 $[0,x]$ 上用拉格朗日得 $\\ln(1+x)=\\frac{x}{1+\\xi}$。' },
        { label: '放缩', content: '因 $0<\\xi<x$，故 $\\frac{x}{1+\\xi}>\\frac{x}{1+x}$。' },
      ],
      answerLatex: r`\frac{x}{1+x}<\ln(1+x)<x`,
    },
    ['忘了验证端点 $x=0$ 处等号成立且严格递增'],
    ['不等式', '拉格朗日', '技巧']),

  mk('m-calc-015', '有理分式不定积分“遮盖法”拆部分分式', '一元函数积分学', 'S',
    ['被积函数为多项式之比 $P(x)/Q(x)$'],
    [
      { stepTitle: '假分式先长除', explanation: '分子次数 $\\ge$ 分母次数时先做多项式除法化为多项式+真分式。' },
      { stepTitle: '因式分解并遮盖', explanation: '对于一次单根因子 $(x-a)$，遮盖 $(x-a)$ 代入 $x=a$ 秒得对应分子系数！' },
      { stepTitle: '二次不可约配型', explanation: '拆成 $\\frac{A(2x+p)+B}{x^2+px+q}$，分别积出 $\\ln$ 与 $\\arctan$。' },
    ],
    {
      prompt: r`拆解 $\frac{2x+1}{(x-1)(x+2)}$`,
      steps: [
        { label: '遮盖 x=1', content: '$A=\\frac{2(1)+1}{1+2}=1$。' },
        { label: '遮盖 x=-2', content: '$B=\\frac{2(-2)+1}{-2-1}=1$。' },
      ],
      answerLatex: r`\ln|x-1|+\ln|x+2|+C`,
    },
    ['分子出现重根 $(x-a)^2$ 时漏设 $\\frac{A_1}{x-a}$ 项'],
    ['不定积分', '有理分式', '遮盖法']),

  mk('m-calc-016', '无理根式不定积分三角与根式代换', '一元函数积分学', 'A',
    ['被积函数含 $\\sqrt{a^2-x^2}$、$\\sqrt{a^2+x^2}$、$\\sqrt{x^2-a^2}$ 或 $\\sqrt[n]{ax+b}$'],
    [
      { stepTitle: '选标准代换', explanation: '$\\sqrt{a^2-x^2}\\to a\\sin t$；$\\sqrt{a^2+x^2}\\to a\\tan t$；$\\sqrt{x^2-a^2}\\to a\\sec t$。' },
      { stepTitle: '简单根式直接去根', explanation: '含单根式 $\\sqrt[n]{ax+b}$ 直接令 $t=\\sqrt[n]{ax+b}$ 整体去根号。' },
      { stepTitle: '画直角三角形回代', explanation: '算完关于 $t$ 的原函数后，画直角三角形写回 $x$ 的代数式！' },
    ],
    {
      prompt: r`求 $\int \frac{dx}{x^2\sqrt{1-x^2}}$`,
      steps: [
        { label: '代换', content: '令 $x=\\sin t$，积分变为 $\\int \\csc^2 t\\,dt = -\\cot t + C$。' },
        { label: '回代', content: '直角三角形得 $\\cot t = \\frac{\\sqrt{1-x^2}}{x}$。' },
      ],
      answerLatex: r`-\frac{\sqrt{1-x^2}}{x}+C`,
    },
    ['定积分换元时忘记同步替换上下限', '不定积分代换完忘记回代'],
    ['不定积分', '三角代换', '根式']),

  mk('m-calc-017', '区间再现与奇偶性秒算定积分', '一元函数积分学', 'S',
    ['上下限互补（如 $[0,\\pi/2]$ 或 $[0,\\pi]$）且分子分母呈对称形式'],
    [
      { stepTitle: '先查对称区间奇偶', explanation: '$[-a,a]$ 上奇函数项直接划掉。' },
      { stepTitle: '做 $t=a+b-x$ 变换', explanation: '写出变换后的积分 $I\'$，与原式 $I$ 相加求 $2I$。' },
      { stepTitle: '含 $x$ 因子脱衣', explanation: '$\\int_0^\\pi xf(\\sin x)dx = \\frac{\\pi}{2}\\int_0^\\pi f(\\sin x)dx$ 直接消去 $x$。' },
    ],
    {
      prompt: r`求 $\int_0^\pi \frac{x\sin x}{1+\cos^2 x}\,dx$`,
      steps: [
        { label: '脱 x', content: '$=\\frac{\\pi}{2}\\int_0^\\pi \\frac{\\sin x}{1+\\cos^2 x}dx$。' },
        { label: '凑微分', content: '令 $u=\\cos x$，得 $\\frac{\\pi}{2}\\int_{-1}^1\\frac{du}{1+u^2}=\\frac{\pi^2}{4}$。' },
      ],
      answerLatex: r`\frac{\pi^2}{4}`,
    },
    ['误把含 $\\cos x$ 的偶次函数套用 $\\cos(\\pi-x)=\\cos x$ 而忘变号'],
    ['定积分', '区间再现', '秒杀']),

  mk('m-calc-018', '反常积分收敛性判断“两端切割法”', '一元函数积分学', 'S',
    ['积分区间含 $\\pm\\infty$ 且内部或端点还存在瑕点（分母为 0）'],
    [
      { stepTitle: '列全部奇点', explanation: '把无界端点与所有使被积函数趋无穷的瑕点标在数轴上。' },
      { stepTitle: '逐段切开', explanation: '用中间普通点切成若干段，每段只保留**一个**反常端点。' },
      { stepTitle: '等价 $p$ 判别', explanation: '各段用泰勒/等价无穷小化为 $1/x^p$（无穷看 $p>1$，瑕点看 $p<1$），全部收敛才收敛。' },
    ],
    {
      prompt: r`判断 $\int_0^{+\infty}\frac{x^{a-1}}{1+x}\,dx$ 的收敛范围`,
      steps: [
        { label: '0 端瑕点', content: '$\\sim x^{a-1}=\\frac{1}{x^{1-a}}$，收敛需 $1-a<1\\implies a>0$。' },
        { label: '无穷端', content: '$\\sim \\frac{1}{x^{2-a}}$，收敛需 $2-a>1\\implies a<1$。' },
      ],
      answerLatex: r`0 < a < 1`,
    },
    ['只检查了无穷远端而忽略了 $x=0$ 处的瑕点'],
    ['反常积分', '收敛性', '选填高频']),

  mk('m-calc-019', '旋转体体积与平面面积建模流程', '一元函数积分学', 'S',
    ['求两曲线围成图形绕 $x$ 轴、$y$ 轴或直线 $x=c$ 旋转的体积'],
    [
      { stepTitle: '画图找交点', explanation: '精确标出上下边界或左右边界及交点坐标。' },
      { stepTitle: '选圆片法/柱壳法', explanation: '绕 $x$ 轴优先圆片 $\\pi(y_{\\text{上}}^2-y_{\\text{下}}^2)dx$；绕 $y$ 轴且 $y(x)$ 好表示时优先柱壳 $2\\pi x|y_{\\text{上}}-y_{\\text{下}}|dx$。' },
      { stepTitle: '绕偏轴平移半径', explanation: '绕 $x=c$ 旋转时半径写 $|x-c|$，别漏绝对值。' },
    ],
    {
      prompt: r`求 $y=x^2$ 与 $y=x$ 围成区域绕 $y$ 轴旋转体积`,
      steps: [
        { label: '柱壳法', content: '$V=2\\pi\\int_0^1 x(x-x^2)\\,dx = 2\\pi\\left(\\frac{1}{3}-\\frac{1}{4}\\right)$。' },
      ],
      answerLatex: r`\frac{\pi}{6}`,
    },
    ['误写成 $\\pi(y_{\\text{上}}-y_{\\text{下}})^2$ 而非 $\\pi(y_{\\text{上}}^2-y_{\\text{下}}^2)$'],
    ['旋转体', '定积分应用', '必考']),

  mk('m-calc-020', '一阶微分方程识别与“倒置线性法”', '常微分方程', 'S',
    ['一阶方程既非明显分离变量也非关于 $y$ 的线性方程'],
    [
      { stepTitle: '按优先级识别', explanation: '可分离 $\\to$ 齐次 $\\to$ 一阶线性 $\\to$ 伯努利 $\\to$ 全微分。' },
      { stepTitle: '倒置 $x, y$ 地位', explanation: '若 $y\'$ 出现复杂而在 $dx/dy$ 视角下关于 $x$ 是一次的，立即互换自变量与因变量！' },
      { stepTitle: '检查奇解', explanation: '做除法分离变量时，记得单独核验分母为 0 得到的常数解。' },
    ],
    {
      prompt: r`求解 $y' = \frac{y}{x + y^2}$`,
      steps: [
        { label: '倒置', content: '$\\frac{dx}{dy} - \\frac{1}{y}x = y$，关于 $x$ 是一阶线性！' },
        { label: '积分因子', content: '$\\mu(y)=\\frac{1}{y}\\implies \\frac{d}{dy}(x/y)=1\\implies x=y^2+Cy$。' },
      ],
      answerLatex: r`x = y^2 + Cy`,
    },
    ['倒置求通解后忘记补回 $y=0$ 这一特解'],
    ['微分方程', '倒置法', '技巧']),

  mk('m-calc-021', '二阶常系数非齐次特解待定模板', '常微分方程', 'S',
    ['$y\'\'+py\'+qy=f(x)$ 且右端为指数/多项式/正余弦组合'],
    [
      { stepTitle: '求特征根', explanation: '写出齐次通解，锁定重特征根集合。' },
      { stepTitle: '拆分叠加', explanation: '右端若有相加项（如 $e^x + \\cos x$），利用叠加原理分别设特解求和。' },
      { stepTitle: '定 $k$ 并代回', explanation: '对照 $\\lambda+i\\omega$ 在特征根中的重数 $k$，乘 $x^k$ 后代回对比系数。' },
    ],
    {
      prompt: r`求解 $y'' - 2y' + y = e^x$ 的特解`,
      steps: [
        { label: '特征根', content: '$(r-1)^2=0\\implies r=1$ 为二重根，$\\lambda=1\\implies k=2$。' },
        { label: '设特解', content: '设 $y^*=Ax^2e^x$，代入得 $2Ae^x=e^x\\implies A=\\frac{1}{2}$。' },
      ],
      answerLatex: r`y^* = \frac{1}{2}x^2 e^x`,
    },
    ['忘记检验重数直接设 $Ae^x$ 导致系数消成 $0=1$'],
    ['微分方程', '特解', '高频大题']),

  mk('m-calc-022', '积分方程转化为微分方程求解', '常微分方程', 'S',
    ['题干同时出现 $f(x)$ 与 $\\int_0^x f(t)\\,dt$ 或 $\\int_0^x (x-t)f(t)\\,dt$'],
    [
      { stepTitle: '提取初值', explanation: '先代入令积分上下限相等的 $x_0$，读出 $f(x_0)$。' },
      { stepTitle: '连续求导脱积分', explanation: '每求一次导脱去一层积分号（遇 $x-t$ 先拆开），同时再记一个 $f\'(x_0)$ 初值。' },
      { stepTitle: '解 ODE 定常数', explanation: '求解得到的常微分方程，并用前面提取的全部初值确定特解。' },
    ],
    {
      prompt: r`设 $f(x)=1+2\int_0^x f(t)\,dt$，求 $f(x)$`,
      steps: [
        { label: '初值', content: '$x=0\\implies f(0)=1$。' },
        { label: '求导', content: '$f\'(x)=2f(x)\\implies f(x)=Ce^{2x}$，代入得 $C=1$。' },
      ],
      answerLatex: r`f(x)=e^{2x}`,
    },
    ['忘在求导之前先代入 $x=0$ 记录初始条件'],
    ['积分方程', '微分方程', '综合高频']),

  mk('m-calc-023', '欧拉方程与变系数方程求解模板', '常微分方程', 'A',
    ['出现 $x^2y\'\'+pxy\'+qy=f(x)$'],
    [
      { stepTitle: '对数代换', explanation: '令 $x=e^t$（若 $x<0$ 令 $x=-e^t$），记 $D=d/dt$。' },
      { stepTitle: '替换算子', explanation: '$xy\'=Dy,\\ x^2y\'\'=D(D-1)y$，同时把右端 $x$ 全换为 $e^t$。' },
      { stepTitle: '解常系数并回代', explanation: '求出关于 $t$ 的通解后用 $t=\\ln|x|$ 换回。' },
    ],
    {
      prompt: r`求解 $x^2y'' - 2xy' + 2y = x^3\ (x>0)$`,
      steps: [
        { label: '变换', content: '$[D(D-1)-2D+2]y=(D-1)(D-2)y=e^{3t}$。' },
        { label: '通解', content: '$y=C_1e^t+C_2e^{2t}+\\frac{1}{2}e^{3t}=C_1x+C_2x^2+\\frac{1}{2}x^3$。' },
      ],
      answerLatex: r`y=C_1x+C_2x^2+\frac{1}{2}x^3`,
    },
    ['把 $x^2y\'\'$ 误写为 $D^2y$ 而漏掉 $-Dy$'],
    ['欧拉方程', '数一专属', '微分方程'], true),

  mk('m-calc-024', '空间直线/平面位置关系与对称点求解', '空间解析几何', 'A',
    ['求点关于平面的对称点、直线在平面上的投影直线、两异面直线距离'],
    [
      { stepTitle: '投影平面法', explanation: '过已知直线 $L$ 且垂直已知平面 $\\pi$ 的平面法向为 $\\vec{n}_1=\\vec{s}\\times\\vec{n}$。' },
      { stepTitle: '交线出投影', explanation: '联立该投影平面与 $\\pi$ 即得投影直线方程。' },
      { stepTitle: '对称点参数法', explanation: '过点作法线参数方程代入平面解 $t_0$，对称点对应 $2t_0$！' },
    ],
    {
      prompt: r`求点 $P(1,2,3)$ 关于平面 $x+y+z=0$ 的对称点`,
      steps: [
        { label: '法线参数', content: '$(1+t,2+t,3+t)$ 代入平面得 $6+3t=0\\implies t_0=-2$。' },
        { label: '对称点', content: '取 $2t_0=-4$ 得 $(-3,-2,-1)$。' },
      ],
      answerLatex: r`(-3,-2,-1)`,
    },
    ['求对称点误用 $t_0$（那是垂足不是对称点）'],
    ['空间几何', '对称点', '数一专属'], true),

  mk('m-calc-025', '多元复合函数二阶偏导数“路径树法”', '多元函数微分学', 'S',
    ['抽象函数 $z=f(u(x,y),v(x,y))$ 求 $z_{xx}, z_{xy}$'],
    [
      { stepTitle: '标序号防混淆', explanation: '一律记对第 1、2 个槽位的偏导为 $f\'_1, f\'_2$，禁止写模糊的 $f\'_u$。' },
      { stepTitle: '展开一阶导', explanation: '$z_x = f\'_1 u_x + f\'_2 v_x$。' },
      { stepTitle: '二次链式展开', explanation: '对 $f\'_1$ 再求偏导必须写成 $f\'\'_{11}u_y + f\'\'_{12}v_y$，乘积求导切勿漏项。' },
    ],
    {
      prompt: r`设 $z=f(x+y, xy)$（$f$ 二阶连续可偏导），求 $z_{xy}$`,
      steps: [
        { label: '一阶', content: '$z_x = f\'_1 + y f\'_2$。' },
        { label: '二阶', content: '$z_{xy} = (f\'\'_{11}+xf\'\'_{12}) + f\'_2 + y(f\'\'_{21}+xf\'\'_{22})$。' },
      ],
      answerLatex: r`f'_{2}+f''_{11}+(x+y)f''_{12}+xyf''_{22}`,
    },
    ['二阶求导时漏掉对因子 $y$ 本身的求导项 $f\'_2$'],
    ['偏导数', '抽象函数', '必考大题']),

  mk('m-calc-026', '多元函数在原点处连续、偏导、可微判定', '多元函数微分学', 'S',
    ['分段定义二元函数，问原点 $(0,0)$ 是否连续/偏导存在/可微'],
    [
      { stepTitle: '先测连续', explanation: '沿 $y=kx$ 或 $y=kx^2$ 测极限，与 $f(0,0)$ 不同则直接不连续（且必不可微）。' },
      { stepTitle: '按定义算偏导', explanation: '先代 $y=0$ 再对 $x$ 求导得 $f_x(0,0)$，切忌套分式求导公式。' },
      { stepTitle: '定义法验可微', explanation: '检查 $\\lim_{\\rho\\to 0}\\frac{f(x,y)-f(0,0)-Ax-By}{\\sqrt{x^2+y^2}}=0$。' },
    ],
    {
      prompt: r`判断 $f(x,y)=\frac{xy}{\sqrt{x^2+y^2}}$（原点为 0）的可微性`,
      steps: [
        { label: '偏导', content: '$f_x(0,0)=f_y(0,0)=0$。' },
        { label: '可微极限', content: '极坐标下 $\\frac{r^2\\cos\\theta\\sin\\theta}{r^2}=\\cos\\theta\\sin\\theta$ 极限不存在 $\\implies$ 不可微。' },
      ],
      answerLatex: r`\text{连续、偏导存在但不可微}`,
    },
    ['看到偏导存在且连续就误判为可微'],
    ['可微判定', '概念大题', '高频']),

  mk('m-calc-027', '隐函数偏导与二元极值联合大题模板', '多元函数微分学', 'S',
    ['方程 $F(x,y,z)=0$ 确定 $z=z(x,y)$，求 $z$ 的极值'],
    [
      { stepTitle: '令 $z_x=z_y=0$', explanation: '等价于联立 $F_x=0,\\ F_y=0,\\ F(x,y,z)=0$ 解出所有驻点 $(x_0,y_0,z_0)$。' },
      { stepTitle: '简化二阶偏导', explanation: '在驻点处因 $z_x=z_y=0$，直接得到 $A=-F_{xx}/F_z,\\ B=-F_{xy}/F_z,\\ C=-F_{yy}/F_z$！' },
      { stepTitle: '套 Hessian 判别', explanation: '算 $AC-B^2$ 与 $A$ 符号确定极大极小值。' },
    ],
    {
      prompt: r`由 $x^2+y^2+z^2-2z=0$ 确定 $z(x,y)$，求极大值`,
      steps: [
        { label: '驻点', content: '$F_x=2x=0,\\ F_y=2y=0\\implies z=0$ 或 $2$。' },
        { label: '判定', content: '在 $(0,0,2)$ 处 $F_z=2\\implies A=C=-1,B=0\\implies$ 极大值 $2$。' },
      ],
      answerLatex: r`z_{\max}=2`,
    },
    ['忘记同时解出两个分支 $z=0$（极小）与 $z=2$（极大）'],
    ['隐函数极值', 'Hessian', '必考大题']),

  mk('m-calc-028', '方向导数与梯度综合解题模板', '多元函数微分学', 'S',
    ['求函数在某点沿给定曲线切线方向或指向另一点方向的方向导数'],
    [
      { stepTitle: '求梯度', explanation: '算出 $\\nabla u(P_0) = (u_x, u_y, u_z)$。' },
      { stepTitle: '定单位方向向量', explanation: '“由 $A$ 指向 $B$” 取 $\\overrightarrow{AB}/|\\overrightarrow{AB}|$；沿曲线取切向量单位化。' },
      { stepTitle: '点积收尾', explanation: '计算 $\\nabla u \\cdot \\vec{l}^0$，注意题目是否问“最大方向导数”（直接答 $|\\nabla u|$）。' },
    ],
    {
      prompt: r`求 $u=x^2y+z^2$ 在 $A(1,1,1)$ 沿 $A\to B(2,3,3)$ 方向导数`,
      steps: [
        { label: '梯度与方向', content: '$\\nabla u=(2,1,2)$，$\\vec{l}^0=\\frac{1}{3}(1,2,2)$。' },
        { label: '点积', content: '$\\frac{2+2+4}{3}=\\frac{8}{3}$。' },
      ],
      answerLatex: r`\frac{8}{3}`,
    },
    ['忘记除以方向向量模长 $|\\vec{l}|$（数一最高频失分错误）'],
    ['方向导数', '梯度', '数一专属'], true),

  mk('m-calc-029', '二重积分“选坐标系+对称性+换序”三板斧', '重积分', 'S',
    ['给定区域 $D$ 计算 $\\iint_D f(x,y)\\,dxdy$'],
    [
      { stepTitle: '第一斧：看对称', explanation: '利用 $x,y$ 轴对称砍奇留偶，利用 $y=x$ 轮换对称合并化简。' },
      { stepTitle: '第二斧：选坐标', explanation: '含 $x^2+y^2$ 或圆域/扇形必上极坐标（别漏 $r$）；含 $e^{y^2}$ 等不可积项必交换积分次序。' },
      { stepTitle: '第三斧：拆区域', explanation: '分段绝对值或 $\\max(x,y)$ 沿分界线切开再分别积。' },
    ],
    {
      prompt: r`计算 $\iint_{x^2+y^2\le 1}(x^2 + xy^3 + y^2)\,d\sigma$`,
      steps: [
        { label: '去奇', content: '$xy^3$ 关于 $x$ 为奇函数，积分为 $0$。' },
        { label: '极坐标', content: '$\\int_0^{2\\pi}d\\theta\\int_0^1 r^3\\,dr = \\frac{\\pi}{2}$。' },
      ],
      answerLatex: r`\frac{\pi}{2}`,
    },
    ['极坐标变换漏乘雅可比因子 $r$', '偏心圆误写角度范围为 $[0,2\\pi]$'],
    ['二重积分', '极坐标', '必考大题']),

  mk('m-calc-030', '二重积分交换积分次序与分段函数处理', '重积分', 'S',
    ['累次积分内层积不出，或被积函数含 $|x-y|, \\max(x,y)$'],
    [
      { stepTitle: '还原不等式画图', explanation: '把上下限写回 $x,y$ 不等式组并在坐标平面精确画出区域边界。' },
      { stepTitle: '按新方向穿针', explanation: '水平或竖直穿针找入点出点，边界更换函数处拆分为两块积分之和。' },
      { stepTitle: '边界点核验', explanation: '特别核查抛物线/圆与直线交点，保证两个区域无重叠无遗漏。' },
    ],
    {
      prompt: r`计算 $\int_0^1 dx\int_{\sqrt{x}}^1 \sin(y^3)\,dy$`,
      steps: [
        { label: '画图换序', content: '区域为 $0\\le y\\le 1,\\ 0\\le x\\le y^2$。' },
        { label: '计算', content: '$\\int_0^1 y^2\\sin(y^3)\\,dy = \\frac{1-\\cos 1}{3}$。' },
      ],
      answerLatex: r`\frac{1-\cos 1}{3}`,
    },
    ['把 $y=\\sqrt{x}$ 反解为 $x=y^2$ 时误写成 $y=x^2$'],
    ['二重积分', '交换次序', '高频']),

  mk('m-calc-031', '三重积分选型决策（直角/柱/球/截面法）', '重积分', 'S',
    ['计算 $\\iiint_\\Omega f(x,y,z)\\,dV$'],
    [
      { stepTitle: '对称砍项', explanation: '先用三个坐标面对称性消去所有奇函数项。' },
      { stepTitle: '看体定坐标', explanation: '只含 $z$ 优先“先二后一”切片；球/圆锥配球坐标 $r^2\\sin\\varphi$；圆柱/抛物面配柱坐标 $r$。' },
      { stepTitle: '偏心球巧算', explanation: '如 $x^2+y^2+z^2\\le 2az$ 直接用 $r\\le 2a\\cos\\varphi,\\ \\varphi\\in[0,\\pi/2]$。' },
    ],
    {
      prompt: r`计算 $\Omega: x^2+y^2\le z^2,\ 0\le z\le 1$ 上 $\iiint_\Omega z^2\,dV$`,
      steps: [
        { label: '截面法', content: '水平截面为半径 $z$ 的圆盘，面积 $\\pi z^2$。' },
        { label: '积分', content: '$\\int_0^1 z^2\\cdot (\\pi z^2)\\,dz = \\frac{\\pi}{5}$。' },
      ],
      answerLatex: r`\frac{\pi}{5}`,
    },
    ['球坐标体积元误漏 $\\sin\\varphi$ 或把 $r^2$ 写成 $r$'],
    ['三重积分', '球坐标', '数一专属'], true),

  mk('m-calc-032', '格林公式补线封闭与奇点挖洞法', '曲线曲面积分', 'S',
    ['平面第二型曲线积分，路径复杂或非封闭或分母含 $x^2+y^2$'],
    [
      { stepTitle: '算旋度 $Q_x-P_y$', explanation: '如果为 0 且无奇点，立即判定路径无关并改走折线或找原函数。' },
      { stepTitle: '非封闭补线', explanation: '用最简直线段（最好沿坐标轴）补封闭，套格林公式后再减掉补线积分。' },
      { stepTitle: '含奇点挖洞', explanation: '围绕奇点挖一个小圆/小椭圆（顺时针负向），把外环转化为极简单的小环积分！' },
    ],
    {
      prompt: r`算 $\oint_L\frac{x\,dy-y\,dx}{x^2+y^2}$，$L$ 为顺时针绕原点正方形`,
      steps: [
        { label: '挖洞', content: '在 $L$ 内取逆时针小圆 $C: x^2+y^2=\\varepsilon^2$，区域无奇点且 $Q_x-P_y=0$。' },
        { label: '定向', content: '因 $L$ 顺时针，结果 $=-\\oint_C = -2\\pi$。' },
      ],
      answerLatex: r`-2\pi`,
    },
    ['忽略曲线是顺时针方向导致最终结果正负号写反'],
    ['格林公式', '挖洞', '数一压轴'], true),

  mk('m-calc-033', '高斯公式补面封闭与奇点挖球法', '曲线曲面积分', 'S',
    ['三维第二型曲面积分 $\\iint_\\Sigma P\\,dydz+Q\\,dzdx+R\\,dxdy$'],
    [
      { stepTitle: '验散度', explanation: '算 $P_x+Q_y+R_z$，若明显简单且 $\\Sigma$ 近封闭则果断用高斯公式。' },
      { stepTitle: '补平面盖子', explanation: '补平面如 $z=0$ 或 $z=1$，盖子上的法向常数化，常使积分极简或直接为 0。' },
      { stepTitle: '原点奇点挖球', explanation: '若散度在原点奇异且等于 0，挖小正球面 $S_\\varepsilon$ 直接代入 $r=\\varepsilon$ 化简！' },
    ],
    {
      prompt: r`计算 $\Sigma: z=\sqrt{1-x^2-y^2}$ 上侧的 $\iint_\Sigma x\,dydz+y\,dzdx+z\,dxdy$`,
      steps: [
        { label: '补底面', content: '补圆盘 $z=0$ 下侧，底面上 $z=0, dydz=dzdx=0$，通量为 $0$。' },
        { label: '高斯公式', content: '$\\iiint_{\\text{上半球}} 3\\,dV = 3\\cdot\\frac{2\\pi}{3} = 2\\pi$。' },
      ],
      answerLatex: r`2\pi`,
    },
    ['忘记减去补面上的积分，或搞错补面的外侧法向（上/下侧）'],
    ['高斯公式', '补面', '数一压轴'], true),

  mk('m-calc-034', '斯托克斯公式求空间闭曲线积分', '曲线曲面积分', 'S',
    ['空间闭曲线 $\\Gamma$ 上的 $\\oint_\\Gamma P\\,dx+Q\\,dy+R\\,dz$'],
    [
      { stepTitle: '算旋度', explanation: '写出行列式算出 $\\operatorname{rot}\\vec{F}=(R_y-Q_z,P_z-R_x,Q_x-P_y)$。' },
      { stepTitle: '选最平曲面 $\\Sigma$', explanation: '题目通常由平面截柱面/球面得 $\\Gamma$，直接选该平面切片作 $\\Sigma$！' },
      { stepTitle: '右手定则定法向', explanation: '按 $\\Gamma$ 方向卷四指，大拇指指向即为单位法向 $\\vec{n}^0$，转成第一型积分计算。' },
    ],
    {
      prompt: r`已知 $\Gamma$ 为 $z=1, x^2+y^2=1$（从上往下逆时针），求 $\oint_\Gamma y\,dx+z\,dy+x\,dz$`,
      steps: [
        { label: '旋度', content: '$\\operatorname{rot}\\vec{F}=(-1,-1,-1)$。' },
        { label: '点积面积', content: '取平面 $z=1$ 上侧 $\\vec{n}^0=(0,0,1)$，积分 $=\\iint (-1)\\,dS = -\\pi$。' },
      ],
      answerLatex: r`-\pi`,
    },
    ['搞错右手螺旋法则法向正负号'],
    ['斯托克斯', '旋度', '数一专属'], true),

  mk('m-calc-035', '常数项级数敛散性判断决策树', '无穷级数', 'S',
    ['判断含 $n!, a^n, n^p, \\ln n, (-1)^n$ 的级数绝对/条件收敛或发散'],
    [
      { stepTitle: '必先看通项极限', explanation: '$\\lim u_n \\neq 0$ 直接秒判发散。' },
      { stepTitle: '正项选工具', explanation: '含 $n!, a^n$ 上比值；含 $(\\cdot)^n$ 上根值；含代数/三角等价与 $p$ 级数比较；含 $\\ln n$ 上积分判别。' },
      { stepTitle: '交错看绝对', explanation: '先判 $\\sum|u_n|$；若发散再验莱布尼茨单调递减归零（注意不能直接等价替换，须泰勒拆项）。' },
    ],
    {
      prompt: r`判断 $\sum_{n=1}^\infty (-1)^n\ln\left(1+\frac{1}{n}\right)$ 敛散性`,
      steps: [
        { label: '绝对值', content: '$\\ln(1+\\frac{1}{n})\\sim\\frac{1}{n}$，调和级数发散，不绝对收敛。' },
        { label: '莱布尼茨', content: '$u_n=\\ln(1+\\frac{1}{n})$ 严格递减且趋于 $0$，故条件收敛。' },
      ],
      answerLatex: r`\text{条件收敛}`,
    },
    ['对一般交错级数直接做等价无穷小替换'],
    ['级数敛散性', '决策树', '必考']),

  mk('m-calc-036', '幂级数求和函数标准四步法', '无穷级数', 'S',
    ['求 $\\sum_{n=0}^\\infty a_n x^n$ 的收敛域与和函数 $S(x)$'],
    [
      { stepTitle: '定收敛域', explanation: '先算半径 $R$，再把两个端点 $x=\\pm R$ 分别代入检验收敛性。' },
      { stepTitle: '消 $n$ 化几何级数', explanation: '分母含 $n$ 先求导消掉，分子含 $n$ 先积分消掉；裂项拆成标准 $\\frac{1}{1-x}$ 组合。' },
      { stepTitle: '还原并补 $S(0)$', explanation: '从 $0$ 到 $x$ 逐项积分/求导还原 $S(x)$，并检查端点收敛性是否允许取等号、分段补出 $S(0)$！' },
    ],
    {
      prompt: r`求 $\sum_{n=1}^\infty \frac{x^n}{n}$ 的和函数`,
      steps: [
        { label: '收敛域', content: '$R=1$，$x=-1$ 收，$x=1$ 发，域 $[-1,1)$。' },
        { label: '求导积分', content: '$S\'(x)=\\sum_{n=1}^\\infty x^{n-1}=\\frac{1}{1-x}\\implies S(x)=\\int_0^x\\frac{dt}{1-t}=-\\ln(1-x)$。' },
      ],
      answerLatex: r`S(x)=-\ln(1-x),\quad x\in[-1,1)`,
    },
    ['还原积分时忘记加上初值 $S(0)$', '最终和函数漏写收敛区间范围或错开闭端点'],
    ['幂级数', '和函数', '必考大题']),

  mk('m-calc-037', '傅里叶级数求点值与系数速算法', '无穷级数', 'A',
    ['展开傅里叶级数、正弦/余弦级数，或求展开式在某点的和 $S(x_0)$'],
    [
      { stepTitle: '识别延拓方式', explanation: '正弦级数=奇延拓，余弦级数=偶延拓，全区间直接周期 $2l$ 延拓。' },
      { stepTitle: '画延拓图读点值', explanation: '遇到问 $S(x_0)$，先周期平移到 $(-l, l]$，连续点代 $f$，间断/端点取左右极限均值！' },
      { stepTitle: '系数积分简化', explanation: '能利用奇偶性消去 $a_n$ 或 $b_n$ 的先消，含多项式配分部积分。' },
    ],
    {
      prompt: r`$f(x)=x^2\ (x\in[0,\pi])$ 展开为正弦级数，求 $S(-\pi/2)$ 与 $S(3\pi)$`,
      steps: [
        { label: '奇延拓', content: '$S(-\\pi/2)=-f(\\pi/2)=-\\frac{\\pi^2}{4}$。' },
        { label: '端点', content: '$3\\pi$ 等价于 $\\pi$ 奇延拓间断点，左右极限对称抵消得 $0$。' },
      ],
      answerLatex: r`S(-\pi/2)=-\frac{\pi^2}{4},\quad S(3\pi)=0`,
    },
    ['把正弦级数在 $x=\\pi$ 处误代成 $f(\\pi)=\\pi^2$'],
    ['傅里叶级数', '狄利克雷', '数一专属'], true),

  mk('m-calc-038', '多元函数条件极值消元与拉格朗日法', '多元函数微分学', 'S',
    ['求在约束 $g(x,y,z)=0$ 下的目标最值'],
    [
      { stepTitle: '先看能否消元/参数化', explanation: '椭圆/圆域用三角代换最省力；线性约束直接代入消元。' },
      { stepTitle: '建拉格朗日方程', explanation: '列出 $f_x+\\lambda g_x=0,\\ f_y+\\lambda g_y=0,\\ f_z+\\lambda g_z=0,\\ g=0$。' },
      { stepTitle: '对称求 $\\lambda$ 并比大小', explanation: '各方程乘 $x,y,z$ 相加常能瞬间解出 $\\lambda$，把全部候选点代入比最大值与最小值。' },
    ],
    {
      prompt: r`求 $x^2+2y^2=1$ 上 $xy$ 的最大值`,
      steps: [
        { label: '参数化', content: '设 $x=\\cos t,\\ y=\\frac{1}{\\sqrt{2}}\\sin t$。' },
        { label: '求最值', content: '$xy = \\frac{1}{2\\sqrt{2}}\\sin 2t \\le \\frac{\\sqrt{2}}{4}$。' },
      ],
      answerLatex: r`\frac{\sqrt{2}}{4}`,
    },
    ['拉格朗日解方程组时盲目约去可能为 0 的变量 $x,y$ 导致漏解'],
    ['条件极值', '拉格朗日', '必考']),
];
