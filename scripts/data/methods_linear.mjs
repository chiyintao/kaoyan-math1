const r = String.raw;

const mk = (id, title, chapter, examFreq, triggerSignals, steps, classicExample, pitfalls, tags, math1Exclusive) => ({
  id, title, subject: 'linear', chapter, examFreq,
  ...(math1Exclusive ? { math1Exclusive: true } : {}),
  triggerSignals, steps, classicExample, pitfalls, tags,
});

export const methodsLinear = [
  mk('m-lin-001', '行和相等与爪型行列式秒算', '行列式', 'A',
    ['行列式每行/每列元素之和完全相同', '仅对角线与第 1 行第 1 列非零（爪型）'],
    [
      { stepTitle: '行和相等', explanation: '把其余各列全加到第 1 列，提出公因式后第一列全变 1。' },
      { stepTitle: '逐行消零', explanation: '用第 1 行减去下面各行化为上三角或下三角矩阵。' },
      { stepTitle: '爪型消爪', explanation: '利用对角元 $a_i$ 将第 1 行元素全部消为 0，直接乘主对角元！' },
    ],
    {
      prompt: r`计算 $\begin{vmatrix}a&b&b&b\\b&a&b&b\\b&b&a&b\\b&b&b&a\end{vmatrix}$`,
      steps: [
        { label: '提行和', content: '提出 $a+3b$，第 1 列全变 $1$。' },
        { label: '消元', content: '各行减第 1 行得上三角，对角元为 $1, a-b, a-b, a-b$。' },
      ],
      answerLatex: r`(a+3b)(a-b)^3`,
    },
    ['爪型消爪除以对角元时未讨论 $a_i=0$ 的特殊情形'],
    ['行列式', '速算', '高频']),

  mk('m-lin-002', '代数余子式线性组合替换法', '行列式', 'S',
    ['给出具体行列式 $D$，要求 $\\sum c_j A_{ij}$ 或 $\\sum c_j M_{ij}$'],
    [
      { stepTitle: '先统一符号', explanation: '若题干给余子式 $M_{ij}$，先按 $M_{ij}=(-1)^{i+j}A_{ij}$ 换成代数余子式！' },
      { stepTitle: '构造新矩阵', explanation: '保留其他行不动，把第 $i$ 行元素整体替换成系数 $(c_1,\\dots,c_n)$。' },
      { stepTitle: '算新行列式', explanation: '新行列式值即等于目标和；若是按异行元素替换，直接得 $0$。' },
    ],
    {
      prompt: r`若 $D=\begin{vmatrix}1&2&3\\4&5&6\\7&8&10\end{vmatrix}$，求 $A_{21}-A_{22}+A_{23}$`,
      steps: [
        { label: '替换第2行', content: '计算 $\\begin{vmatrix}1&2&3\\\\1&-1&1\\\\7&8&10\\end{vmatrix}$。' },
        { label: '展开', content: '第 1 行减第 2 行或直接按行展开得 $9$。' },
      ],
      answerLatex: r`9`,
    },
    ['把余子式 $M_{ij}$ 直接当成代数余子式 $A_{ij}$ 导致错正负号'],
    ['代数余子式', '替换法', '选填必考']),

  mk('m-lin-003', '抽象矩阵伴随与逆综合化简', '矩阵', 'S',
    ['表达式同时含 $A^*, A^{-1}, |kA|, (A^*)^*$'],
    [
      { stepTitle: '统一换逆', explanation: '可逆前提下，用 $A^*=|A|A^{-1}$ 把所有伴随矩阵全部转成逆矩阵！' },
      { stepTitle: '提取标量系数', explanation: '行列式外提标量一律记为 $k^n$；伴随外提标量一律记为 $k^{n-1}$。' },
      { stepTitle: '乘回合并', explanation: '把同类项合并成 $|c A^{-1}| = c^n/|A|$ 秒出结果。' },
    ],
    {
      prompt: r`3 阶方阵 $|A|=2$，求 $|(2A)^{-1}-3A^*|$`,
      steps: [
        { label: '化为逆', content: '$(2A)^{-1}=\\frac{1}{2}A^{-1}$，$3A^*=3|A|A^{-1}=6A^{-1}$。' },
        { label: '计算', content: '$\\left|-\\frac{11}{2}A^{-1}\\right|=\\left(-\\frac{11}{2}\\right)^3\\cdot\\frac{1}{2}=-\\frac{1331}{16}$。' },
      ],
      answerLatex: r`-\frac{1331}{16}`,
    },
    ['忽略题目阶数 $n$ 把 $k^{n-1}$ 误算成 $k^n$'],
    ['伴随矩阵', '行列式', '必考']),

  mk('m-lin-004', '矩阵高次幂 $A^n$ 四大通用解法', '矩阵', 'S',
    ['题目要求计算 $A^{10}$ 或 $A^n$'],
    [
      { stepTitle: '看秩一', explanation: '若各行成比例，写成 $A=\\alpha\\beta^T$，用 $A^n=(\\beta^T\\alpha)^{n-1}A$。' },
      { stepTitle: '拆对角+幂零', explanation: '若 $A=cE+B$ 且 $B^2=O$ 或 $B^3=O$，用二项式展开只有 2~3 项！' },
      { stepTitle: '相似对角化', explanation: '一般情况用 $A^n=P\\Lambda^n P^{-1}$ 解决。' },
    ],
    {
      prompt: r`设 $A=\begin{pmatrix}1&2\\0&1\end{pmatrix}$，求 $A^n$`,
      steps: [
        { label: '拆分', content: '$A=E+B$，其中 $B=\\begin{pmatrix}0&2\\\\0&0\\end{pmatrix}$ 满足 $B^2=O$。' },
        { label: '展开', content: '$A^n = E + nB = \\begin{pmatrix}1&2n\\\\0&1\\end{pmatrix}$。' },
      ],
      answerLatex: r`\begin{pmatrix}1&2n\\0&1\end{pmatrix}`,
    },
    ['二项式展开未验证两矩阵可交换（$E$ 与任何矩阵可交换）'],
    ['矩阵高次幂', '秩一矩阵', '高频']),

  mk('m-lin-005', '凑因式法求抽象矩阵 $(A+cE)^{-1}$', '矩阵', 'S',
    ['已知 $A^2+aA+bE=O$，求某个线性组合的逆矩阵'],
    [
      { stepTitle: '长除凑目标因子', explanation: '将 $(A+cE)$ 从多项式方程中强行凑出来。' },
      { stepTitle: '余项移右侧', explanation: '写成 $(A+cE)(A+dE) = k E$ 的形式（$k\\neq 0$）。' },
      { stepTitle: '除系数出逆', explanation: '立即得到 $(A+cE)^{-1} = \\frac{1}{k}(A+dE)$。' },
    ],
    {
      prompt: r`已知 $A^2-3A-2E=O$，求 $(A-E)^{-1}$`,
      steps: [
        { label: '凑因式', content: '$(A-E)(A-2E)=A^2-3A+2E=4E$。' },
        { label: '出逆', content: '$(A-E)^{-1}=\\frac{1}{4}(A-2E)$。' },
      ],
      answerLatex: r`\frac{1}{4}(A-2E)`,
    },
    ['移项时漏改常数项符号'],
    ['抽象求逆', '凑因式', '高频']),

  mk('m-lin-006', '证明抽象矩阵的秩不等式与等式', '矩阵', 'S',
    ['要求证明 $r(A)+r(B)=n$ 或 $r(A)=r(B)$'],
    [
      { stepTitle: '夹逼证等', explanation: '证明 $r(A)\\le r(B)$ 与 $r(B)\\le r(A)$ 双方向不等式。' },
      { stepTitle: '同解方程组桥梁', explanation: '证 $Ax=0$ 与 $Bx=0$ 同解，再用维数公式得 $r(A)=r(B)$！' },
      { stepTitle: '西尔维斯特压界', explanation: '看到 $AB=O$ 立写 $r(A)+r(B)\\le n$；看到 $A+B=E$ 结合 $r(A)+r(B)\\ge r(E)=n$ 夹死等式。' },
    ],
    {
      prompt: r`证明 $r(A^TA)=r(A)$`,
      steps: [
        { label: '同解', content: '若 $Ax=0$ 则 $A^TAx=0$；反之若 $A^TAx=0$，左乘 $x^T$ 得 $\\|Ax\\|^2=0\\implies Ax=0$。' },
        { label: '维数公式', content: '$n-r(A^TA)=n-r(A)\\implies r(A^TA)=r(A)$。' },
      ],
      answerLatex: r`r(A^TA)=r(A)`,
    },
    ['只证明了单向蕴含关系就下同解结论'],
    ['矩阵的秩', '同解证明', '压轴']),

  mk('m-lin-007', '向量组线性相关/无关证明两板斧', '向量', 'S',
    ['已知 $\\alpha_1,\\dots,\\alpha_s$ 线性无关，判断或证明另一组向量无关'],
    [
      { stepTitle: '定义法', explanation: '设线性组合 $\\sum k_i\\beta_i=0$，整理成 $\\alpha_i$ 组合令系数全 0 解 $k_i$。' },
      { stepTitle: '矩阵法', explanation: '写成 $(\\beta_1,\\dots,\\beta_s)=(\\alpha_1,\\dots,\\alpha_s)C$，算行列式 $|C|\\neq 0$（或 $r(C)=s$）秒证！' },
    ],
    {
      prompt: r`$\alpha_1,\alpha_2,\alpha_3$ 无关，判 $\alpha_1+\alpha_2,\ \alpha_2+\alpha_3,\ \alpha_3+\alpha_1$`,
      steps: [
        { label: '过渡阵', content: '$C=\\begin{pmatrix}1&0&1\\\\1&1&0\\\\0&1&1\\end{pmatrix}$，$|C|=2\\neq 0$。' },
      ],
      answerLatex: r`\text{线性无关}`,
    },
    ['若 $C$ 不是方阵则看 $r(C)=s$（列满秩）而非行列式'],
    ['线性无关', '过渡矩阵', '高频']),

  mk('m-lin-008', '含参数线性方程组讨论与通解', '线性方程组', 'S',
    ['$Ax=b$ 含参数 $a,b$，求有唯一解/无穷解/无解条件及通解'],
    [
      { stepTitle: '方阵先判 $|A|$', explanation: '若 $A$ 为方阵，算 $|A|=0$ 迅速锁定全部奇异参数值，免去复杂含参消元！' },
      { stepTitle: '分参数代回消元', explanation: '把使 $|A|=0$ 的每个参数代回增广矩阵 $(A\\mid b)$ 化阶梯形比秩。' },
      { stepTitle: '写标准通解', explanation: '设自由变量，务必写明 $k_1, k_2 \\in \\mathbb{R}$ 并代入原方程验算。' },
    ],
    {
      prompt: r`求解 $x_1+x_2=1,\ ax_1+x_2=b$ 何时无穷解`,
      steps: [
        { label: '判行列式', content: '$|A|=1-a=0\\implies a=1$。' },
        { label: '代回增广', content: '当 $a=1$ 时需 $b=1$ 才满足 $r(A)=r(A,b)=1$。' },
      ],
      answerLatex: r`a=1,\ b=1`,
    },
    ['在行变换中随意除以含参数的表达式 $(a-1)$ 而丢解'],
    ['含参方程组', '通解', '必考大题']),

  mk('m-lin-009', '求两齐次/非齐次方程组公共解', '线性方程组', 'A',
    ['已知方程组 (I) 与 (II)，求它们的公共解或证明同解'],
    [
      { stepTitle: '双方程联立', explanation: '两套均给方程时，直接拼成大矩阵 $\\begin{pmatrix}A\\\\B\\end{pmatrix}x=0$ 消元求解。' },
      { stepTitle: '通解代入法', explanation: '一方给方程、一方给基础解系时，把通解 $c_1\\xi_1+c_2\\xi_2$ 代入另一方程解出 $c_i$ 关系！' },
      { stepTitle: '双基础解系法', explanation: '两边均给解向量时，令 $c_1\\xi_1+\\cdots = d_1\\eta_1+\\cdots$ 移项成齐次方程解出系数。' },
    ],
    {
      prompt: r`已知 (I) 解为 $k(1,1,0)^T$，(II) 为 $x_1-x_2+x_3=0$，求公共解`,
      steps: [
        { label: '代入', content: '$k-k+0=0$ 恒成立，故公共解即 $k(1,1,0)^T$。' },
      ],
      answerLatex: r`k(1,1,0)^T`,
    },
    ['双基础解系法求完系数后忘记代回算出 $x$ 向量本身'],
    ['公共解', '基础解系', '高频']),

  mk('m-lin-010', '含参数矩阵能否相似对角化判定', '特征值与特征向量', 'S',
    ['矩阵含参数 $a,b$，求可相似对角化的条件并求 $P$'],
    [
      { stepTitle: '算特征多项式', explanation: '先通过行/列变换把含 $\\lambda$ 的公因子提出来，避免硬展三次方程！' },
      { stepTitle: '锁重特征值', explanation: '单特征值必贡献 1 个无关向量，只需对 $k$ 重特征值检查 $n - r(\\lambda E - A) = k$。' },
      { stepTitle: '拼 $P$ 与 $\\Lambda$', explanation: '$P$ 的列顺序与 $\\Lambda$ 对角元顺序必须严格一一对应。' },
    ],
    {
      prompt: r`已知 $A=\begin{pmatrix}2&a&0\\0&2&0\\0&0&1\end{pmatrix}$ 可对角化，求 $a$`,
      steps: [
        { label: '检重根', content: '$\\lambda=2$ 为二重根，需 $r(2E-A)=3-2=1$。' },
        { label: '定参数', content: '$2E-A=\\begin{pmatrix}0&-a&0\\\\0&0&0\\\\0&0&1\\end{pmatrix}\\implies a=0$。' },
      ],
      answerLatex: r`a=0`,
    },
    ['$P$ 的特征向量列顺序与 $\\Lambda$ 对角线顺序错位'],
    ['相似对角化', '重特征值', '必考大题']),

  mk('m-lin-011', '实对称矩阵正交对角化四步流水线', '特征值与特征向量', 'S',
    ['求正交矩阵 $Q$ 使 $Q^TAQ=\\Lambda$（或化二次型为标准形）'],
    [
      { stepTitle: '求特征值', explanation: '利用行和/列和相等或对称结构速算特征值，**用迹和行列式立刻自检！**' },
      { stepTitle: '求特征向量', explanation: '解 $(\\lambda_i E-A)x=0$；重根只需选基础解系。' },
      { stepTitle: '重根内施密特', explanation: '仅对同一重特征值内部做施密特正交化（不同特征值已自动正交，仍可内积自检）。' },
      { stepTitle: '逐列单位化', explanation: '所有向量除以自身模长拼成正交阵 $Q$。' },
    ],
    {
      prompt: r`对 $A=\begin{pmatrix}2&1\\1&2\end{pmatrix}$ 正交对角化`,
      steps: [
        { label: '特征值', content: '$\\lambda_1=3,\\ \\lambda_2=1$（验：和=4，积=3）。' },
        { label: '单位正交', content: '$q_1=\\frac{1}{\\sqrt{2}}(1,1)^T,\\ q_2=\\frac{1}{\\sqrt{2}}(1,-1)^T$。' },
      ],
      answerLatex: r`Q=\frac{1}{\sqrt{2}}\begin{pmatrix}1&1\\1&-1\end{pmatrix},\ \Lambda=\operatorname{diag}(3,1)`,
    },
    ['重根特征向量忘记做施密特正交化就直接单位化'],
    ['实对称矩阵', '正交化', '必考大题']),

  mk('m-lin-012', '已知特征值与部分特征向量反求实对称矩阵', '特征值与特征向量', 'S',
    ['给出 $A^T=A$ 及部分特征值/特征向量，要求反求矩阵 $A$'],
    [
      { stepTitle: '正交补全未知向量', explanation: '利用“不同特征值的特征向量正交”列出正交方程，求解其余特征向量。' },
      { stepTitle: '确定剩余特征值', explanation: '利用已知秩 $r(A)<n$（必有 0 特征值）或 $\\operatorname{tr}(A)=\\sum\\lambda_i$ 补全特征值。' },
      { stepTitle: '谱分解秒出 $A$', explanation: '直接套 $A=\\sum \\lambda_i e_i e_i^T$，无需算 $Q^{-1}$！' },
    ],
    {
      prompt: r`3 阶实对称 $A$ 满足 $r(A)=1$，且 $\lambda=3$ 对应 $(1,-1,1)^T$，求 $A$`,
      steps: [
        { label: '补特征值', content: '因 $r(A)=1$，另两个特征值为 $0,0$。' },
        { label: '谱分解', content: '$e_1=\\frac{1}{\\sqrt{3}}(1,-1,1)^T\\implies A=3e_1e_1^T=\\begin{pmatrix}1&-1&1\\\\-1&1&-1\\\\1&-1&1\\end{pmatrix}$。' },
      ],
      answerLatex: r`\begin{pmatrix}1&-1&1\\-1&1&-1\\1&-1&1\end{pmatrix}`,
    },
    ['忘记先对特征向量单位化就直接算 $\\lambda_i\\xi_i\\xi_i^T$'],
    ['反求矩阵', '谱分解', '压轴秒杀']),

  mk('m-lin-013', '两矩阵相似判定三步筛查', '特征值与特征向量', 'S',
    ['选择题给出四个矩阵问哪两个相似，或问 $A$ 是否相似于 $\\Lambda$'],
    [
      { stepTitle: '第一筛：基本不变量', explanation: '速比迹 $\\operatorname{tr}$、行列式 $|A|$、秩 $r(A)$，不同直接淘汰。' },
      { stepTitle: '第二筛：特征多项式', explanation: '确保所有特征值及代数重数完全一致。' },
      { stepTitle: '第三筛：几何重数', explanation: '计算重特征值处的 $r(\\lambda_i E - A)$，相等才可能相似（对角阵或可对角化阵必相似）。' },
    ],
    {
      prompt: r`判断 $\begin{pmatrix}0&1&0\\0&0&1\\0&0&0\end{pmatrix}$ 与 $\begin{pmatrix}0&1&0\\0&0&0\\0&0&0\end{pmatrix}$ 是否相似`,
      steps: [
        { label: '比秩', content: '前者秩为 2，后者秩为 1，直接不相似。' },
      ],
      answerLatex: r`\text{不相似}`,
    },
    ['只看特征值相同就误以为两矩阵一定相似'],
    ['相似判定', '选填高频', '不变量']),

  mk('m-lin-014', '不含平方项二次型的配方法与可逆变换', '二次型', 'A',
    ['二次型如 $f=2x_1x_2+2x_1x_3-4x_2x_3$ 求标准形与可逆矩阵 $C$'],
    [
      { stepTitle: '人工造平方项', explanation: '作代换 $x_1=y_1+y_2,\\ x_2=y_1-y_2,\\ x_3=y_3$，交叉项立刻吐出 $y_1^2-y_2^2$。' },
      { stepTitle: '逐变量配方', explanation: '先凑全含 $y_1$ 的项，再凑剩余 $y_2$ 的项，直至无交叉项。' },
      { stepTitle: '逆推矩阵 $C$', explanation: '把两步变换矩阵相乘得到 $x=Cy$，验 $|C|\\neq 0$！' },
    ],
    {
      prompt: r`用配方法化 $f=2x_1x_2+2x_2x_3$ 为标准形`,
      steps: [
        { label: '造平方', content: '$x_1=y_1+y_2,\\ x_2=y_1-y_2,\\ x_3=y_3\\implies 2y_1^2-2y_2^2+2y_1y_3-2y_2y_3$。' },
        { label: '配方', content: '$=2(y_1+\\frac{1}{2}y_3)^2-2(y_2+\\frac{1}{2}y_3)^2$。' },
      ],
      answerLatex: r`2z_1^2 - 2z_2^2`,
    },
    ['配方结束后未验算变换矩阵 $C$ 是否可逆（行列式必须非零）'],
    ['二次型', '配方法', '合同']),

  mk('m-lin-015', '正定性与二次型最值（瑞利商）', '二次型', 'S',
    ['求参数范围使 $x^TAx$ 正定，或求 $x^TAx=c$ 条件下 $x^Tx$ 最值'],
    [
      { stepTitle: '先对称化矩阵', explanation: '交叉项系数对半拆到 $a_{ij}$ 与 $a_{ji}$。' },
      { stepTitle: '正定判参数', explanation: '数字矩阵优先顺序主子式全 $>0$；对称高阶或抽象阵优先看特征值全 $>0$。' },
      { stepTitle: '瑞利商求最值', explanation: '$\\lambda_{\\min}\\le\\frac{x^TAx}{x^Tx}\\le\\lambda_{\\max}$，极值在对应单位特征向量处取得。' },
    ],
    {
      prompt: r`在 $x_1^2+x_2^2=1$ 上求 $f=2x_1^2+2x_1x_2+2x_2^2$ 最大值`,
      steps: [
        { label: '特征值', content: '$A=\\begin{pmatrix}2&1\\\\1&2\\end{pmatrix}$ 特征值为 $3$ 与 $1$。' },
        { label: '最值', content: '最大值为 $\\lambda_{\\max}=3$。' },
      ],
      answerLatex: r`3`,
    },
    ['写出二次型矩阵时忘记把交叉项 $2x_1x_2$ 的系数除以 2'],
    ['正定', '瑞利商', '必考']),

  mk('m-lin-016', '过渡矩阵与坐标变换（数一专属）', '向量空间', 'A',
    ['给出两组基 $\\alpha$ 与 $\\beta$，求过渡矩阵及某向量在新基下的坐标'],
    [
      { stepTitle: '明确方向', explanation: '从基 $\\alpha$ 到基 $\\beta$ 的过渡矩阵满足 $(\\beta_1,\\dots,\\beta_n)=(\\alpha_1,\\dots,\\alpha_n)P$。' },
      { stepTitle: '同步行变换', explanation: '构造增广阵 $(A\\mid B)$ 做初等行变换化为 $(E\\mid P)$。' },
      { stepTitle: '反求新坐标', explanation: '由 $x=Py$ 得新坐标 $y=P^{-1}x$，切莫乘反！' },
    ],
    {
      prompt: r`若从 $\alpha$ 到 $\beta$ 的过渡阵为 $P$，已知向量在 $\alpha$ 下坐标 $x$，求 $\beta$ 下坐标`,
      steps: [
        { label: '公式', content: '$\\alpha x=\\beta y=\\alpha P y\\implies y=P^{-1}x$。' },
      ],
      answerLatex: r`y = P^{-1}x`,
    },
    ['把 $y=P^{-1}x$ 与 $x=Py$ 方向记反'],
    ['基变换', '过渡矩阵', '数一专属'], true),
];
