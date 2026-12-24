const r = String.raw;

/**
 * 36 Sweller/Renkl Faded Worked-Example Checkpoints keyed by MethodPlaybook.id.
 * Each forces a pivotal strategic decision mid-solution (auxiliary function, coordinate system,
 * Green vs Gauss vs Stokes, convergence test, matrix strategy, convolution bounds, MLE boundary).
 */
export const fadedCheckpoints = {
  // ── Calculus (20) ──
  'm-calc-001': {
    stepIndex: 2,
    prompt: r`分母 $x-\sin x \sim \frac{1}{6}x^3$，分子为 $e^x - 1 - x - \frac{1}{2}x^2$，展开应采取哪种策略？`,
    options: [
      r`直接将 $e^x - 1$ 等价替换为 $x$`,
      r`将 $e^x$ 展至 $x^3$ 并保留 $+o(x^3)$ 余项`,
      r`仅展开至 $x^2$ 即可`,
    ],
    correctIndex: 1,
    explanation: r`遵循“上下同阶”原则：分母主部为 $x^3$，低阶项相消后必须展开至 $x^3$ 才能提取有效主部 $\frac{1}{6}x^3$。`,
  },
  'm-calc-002': {
    stepIndex: 0,
    prompt: r`面对 $1^\infty$ 型极限 $\lim_{x\to 0}\left(\frac{2^x+3^x}{2}\right)^{1/x}$，第一步最稳妥的等价变形是？`,
    options: [
      r`直接把底数代入极限 $1$，得 $1^\infty = 1$`,
      r`写为 $\exp\left(\lim_{x\to 0}\frac{\frac{2^x+3^x}{2}-1}{x}\right)$`,
      r`直接对底数分子分母分别求导`,
    ],
    correctIndex: 1,
    explanation: r`$1^\infty$ 是未定式不可直接代入；标准动作是转化为 $e^{\lim[f(x)-1]g(x)}$，再拆分 $(2^x-1)+(3^x-1)$ 求极限。`,
  },
  'm-calc-003': {
    stepIndex: 1,
    prompt: r`求 $\lim_{x\to 0}\frac{\int_0^x (x-t)\sin t\,dt}{x^3}$ 时，对分子求导前最关键的一步是？`,
    options: [
      r`直接套公式把 $t$ 换成 $x$ 得 $(x-x)\sin x = 0$`,
      r`先拆成 $x\int_0^x\sin t\,dt - \int_0^x t\sin t\,dt$，把 $x$ 移出积分号`,
      r`把上限 $x$ 当作常数先求内层积分`,
    ],
    correctIndex: 1,
    explanation: r`被积函数含有自变量 $x$ 时严禁直接套普通变限积分求导公式，必须先拆项或换元剥离 $x$。`,
  },
  'm-calc-004': {
    stepIndex: 0,
    prompt: r`区分 $\sum_{k=1}^n\frac{1}{\sqrt{n^2+k}}$ 与 $\sum_{k=1}^n\frac{n}{n^2+k^2}$ 的核心判据是？`,
    options: [
      r`看分母最小项与最大项之比极限：趋于 $1$ 用夹逼，否则转定积分`,
      r`凡是含根号一律用夹逼，不含根号一律转定积分`,
      r`全部直接用洛必达法则求导`,
    ],
    correctIndex: 0,
    explanation: r`变化尺度相对主体极小（主部齐次同阶）用夹逼；变动项与主体同量级（能配出 $k/n$）用定积分定义。`,
  },
  'm-calc-005': {
    stepIndex: 1,
    prompt: r`对于递推数列 $x_{n+1}=f(x_n)$，当 $f'(x)>0$ 时如何判定数列单调方向？`,
    options: [
      r`只要 $f'(x)>0$ 就一定单调递增`,
      r`单调性已保证，只需比较首两项 $x_2-x_1$ 的正负`,
      r`必须解出通项公式 $x_n$ 才能判断`,
    ],
    correctIndex: 1,
    explanation: r`若 $f$ 严格递增且 $x_2>x_1$，归纳可得 $f(x_2)>f(x_1)$ 即 $x_3>x_2$，一路递增；反之则一路递减。`,
  },
  'm-calc-007': {
    stepIndex: 1,
    prompt: r`遇到含 $e^{1/x}$、$\arctan(1/x)$ 或 $|x|$ 的间断点判定，关键动作是？`,
    options: [
      r`直接代入 $x=0$ 看是否报错`,
      r`必须拆开计算左极限 $x_0^-$ 与右极限 $x_0^+$`,
      r`直接分子分母同时洛必达`,
    ],
    correctIndex: 1,
    explanation: r`这些函数在 $0^-$ 与 $0^+$ 处行为截然不同（如 $e^{1/x}\to 0$ vs $+\infty$），合算必错。`,
  },
  'm-calc-009': {
    stepIndex: 1,
    prompt: r`参数方程 $x=x(t), y=y(t)$ 求得 $y'_x = \varphi(t)$ 后，求二阶导 $\frac{d^2y}{dx^2}$ 应写为？`,
    options: [
      r`$\varphi'(t)$`,
      r`$\frac{y''(t)}{x''(t)}$`,
      r`$\frac{\varphi'(t)}{x'(t)}$`,
    ],
    correctIndex: 2,
    explanation: r`链式法则要求 $\frac{d}{dx}\varphi(t) = \frac{d\varphi}{dt}\cdot\frac{dt}{dx} = \frac{\varphi'(t)}{x'(t)}$，切忌漏除 $x'(t)$。`,
  },
  'm-calc-011': {
    stepIndex: 1,
    prompt: r`欲证 $\exists\xi\in(0,1)$ 使 $f'(\xi)+2\xi f(\xi)=0$（已知 $f(0)=f(1)=0$），应构造哪个辅助函数？`,
    options: [
      r`$F(x)=e^{-x^2}f(x)$`,
      r`$F(x)=e^{x^2}f(x)$`,
      r`$F(x)=x^2 f(x)$`,
    ],
    correctIndex: 1,
    explanation: r`求导验算：$[e^{x^2}f(x)]' = e^{x^2}[f'(x)+2xf(x)]$，令其为零正得待证式，且 $F(0)=F(1)=0$。`,
  },
  'm-calc-012': {
    stepIndex: 1,
    prompt: r`证明题明确要求存在**互异**中值 $\xi\neq\eta\in(a,b)$ 使 $f'(\xi)+f'(\eta)=2$ 时，关键操作是？`,
    options: [
      r`在同一区间 $[a,b]$ 上连续使用两次拉格朗日定理`,
      r`选取中间分点 $c\in(a,b)$，把 $[a,b]$ 拆为 $[a,c]$ 与 $[c,b]$ 分别用定理`,
      r`改用一次柯西中值定理`,
    ],
    correctIndex: 1,
    explanation: r`拆成两个互不重叠的开区间 $(a,c)$ 与 $(c,b)$，才能严格保证 $\xi\neq\eta$！`,
  },
  'm-calc-015': {
    stepIndex: 0,
    prompt: r`对有理真分式 $\frac{2x+1}{(x-1)(x+2)}$ 拆部分分式时，最快求 $(x-1)$ 上分子系数 $A$ 的方法是？`,
    options: [
      r`遮盖 $(x-1)$ 后代入 $x=1$ 得 $A=\frac{3}{3}=1$`,
      r`直接代入 $x=0$ 得 $A=-\frac{1}{2}$`,
      r`通分展开解三元线性方程组`,
    ],
    correctIndex: 0,
    explanation: r`Heaviside 遮盖法对所有一次单根因子一步秒出系数，避免繁琐通分联立。`,
  },
  'm-calc-017': {
    stepIndex: 2,
    prompt: r`计算 $\int_0^\pi \frac{x\sin x}{1+\cos^2 x}\,dx$ 时，第一步应选用？`,
    options: [
      r`直接分部积分，令 $u=x,\ dv=\frac{\sin x}{1+\cos^2 x}dx$`,
      r`利用区间再现脱去 $x$，化为 $\frac{\pi}{2}\int_0^\pi \frac{\sin x}{1+\cos^2 x}\,dx$`,
      r`使用万能代换 $t=\tan(x/2)$`,
    ],
    correctIndex: 1,
    explanation: r`因 $\frac{\sin x}{1+\cos^2 x}$ 满足 $f(\pi-x)=f(x)$，套公式瞬间消掉 $x$，再凑 $u=\cos x$ 一行得 $\frac{\pi^2}{4}$。`,
  },
  'm-calc-018': {
    stepIndex: 1,
    prompt: r`判断反常积分 $\int_0^{+\infty}\frac{x^{a-1}}{1+x}\,dx$ 收敛性时，正确的拆法是？`,
    options: [
      r`只需看 $x\to+\infty$ 一端：$2-a>1\implies a<1$`,
      r`用 $x=1$ 切分为 $\int_0^1 + \int_1^{+\infty}$，要求**两端同时**收敛`,
      r`直接使用牛顿-莱布尼茨公式代入 $0$ 与 $+\infty$`,
    ],
    correctIndex: 1,
    explanation: r`同时含瑕点（$x=0$）与无穷限（$+\infty$）时必须切割后分别判别并取交集，得 $0<a<1$。`,
  },
  'm-calc-020': {
    stepIndex: 1,
    prompt: r`求解一阶方程 $y'=\frac{y}{x+y^2}$ 时，最巧妙的化简策略是？`,
    options: [
      r`硬套关于 $y$ 的伯努利代换`,
      r`互换自变量与因变量，改写为 $\frac{dx}{dy}-\frac{1}{y}x=y$（关于 $x$ 线性）`,
      r`作为全微分方程直接找原函数`,
    ],
    correctIndex: 1,
    explanation: r`倒置 $x,y$ 地位后瞬间变为标准一阶线性方程，用积分因子 $\mu(y)=1/y$ 秒解。`,
  },
  'm-calc-021': {
    stepIndex: 2,
    prompt: r`求 $y''-2y'+y=e^x$ 的特解形式时，由于特征根 $r_1=r_2=1$，应设？`,
    options: [
      r`$y^* = A e^x$`,
      r`$y^* = A x e^x$`,
      r`$y^* = A x^2 e^x$`,
    ],
    correctIndex: 2,
    explanation: r`$\lambda=1$ 作为特征根的重数 $k=2$，必须乘 $x^2$ 避开齐次解空间。`,
  },
  'm-calc-029': {
    stepIndex: 1,
    prompt: r`计算 $\iint_{x^2+y^2\le 1}(x^2+xy^3+y^2)\,dxdy$ 时，最佳策略组合是？`,
    options: [
      r`直接在直角坐标下写 $\int_{-1}^1 dx\int_{-\sqrt{1-x^2}}^{\sqrt{1-x^2}}$`,
      r`先用对称性砍掉奇函数项 $xy^3$，再转极坐标（别忘乘 $r$）`,
      r`交换 $x$ 与 $y$ 积分次序`,
    ],
    correctIndex: 1,
    explanation: r`圆域先砍奇留偶，再转极坐标得 $\int_0^{2\pi}d\theta\int_0^1 r^3 dr=\frac{\pi}{2}$，计算量减 90%。`,
  },
  'm-calc-030': {
    stepIndex: 0,
    prompt: r`面对无法初等积分的 $\int_0^1 dx\int_{\sqrt{x}}^1 \sin(y^3)\,dy$，第一步应？`,
    options: [
      r`将 $\sin(y^3)$ 展成麦克劳林级数逐项积分`,
      r`画出区域 $0\le x\le y^2,\ 0\le y\le 1$，交换为先对 $x$ 积分`,
      r`做极坐标变换`,
    ],
    correctIndex: 1,
    explanation: r`交换次序后内层吐出因子 $y^2$，正好与 $\sin(y^3)$ 凑出 $d(y^3)/3$！`,
  },
  'm-calc-031': {
    stepIndex: 1,
    prompt: r`计算圆锥 $\Omega: x^2+y^2\le z^2,\ 0\le z\le 1$ 上的 $\iiint_\Omega z^2\,dV$，最快的方法是？`,
    options: [
      r`“先二后一”水平截面法：$\int_0^1 z^2\cdot(\pi z^2)\,dz$`,
      r`直角坐标硬拆三重限积分`,
      r`令 $x=r\cos\theta, y=r\sin\theta$ 硬做三层三角代换`,
    ],
    correctIndex: 0,
    explanation: r`被积函数仅含 $z$ 且水平截面为简单圆盘时，“先二后一”截面法一步秒算得 $\frac{\pi}{5}$。`,
  },
  'm-calc-032': {
    stepIndex: 2,
    prompt: r`计算 $\oint_L\frac{x\,dy-y\,dx}{x^2+y^2}$（$L$ 为顺时针绕原点正方形），为什么不能直接套格林公式得 $0$？`,
    options: [
      r`因为正方形不是光滑曲线`,
      r`因为内部包含分母为零的奇点 $(0,0)$，必须挖洞并保留顺时针负号`,
      r`因为 $Q_x-P_y$ 并不等于 $0$`,
    ],
    correctIndex: 1,
    explanation: r`区域非单连通且原点偏导无定义，挖去逆时针小圆后由外环顺时针方向得 $-2\pi$。`,
  },
  'm-calc-033': {
    stepIndex: 1,
    prompt: r`求上半球面 $z=\sqrt{1-x^2-y^2}$ 上侧的 $\iint_\Sigma x\,dydz+y\,dzdx+z\,dxdy$ 时，应如何补面？`,
    options: [
      r`补底盘 $z=0$ **下侧**，算完高斯总通量后减去底盘积分`,
      r`补底盘 $z=0$ **上侧**，与原积分直接相加`,
      r`直接套高斯公式无需补面`,
    ],
    correctIndex: 0,
    explanation: r`高斯公式要求封闭曲面均取**外侧**，故底盘 $z=0$ 须取下侧（且其上通量恰好为 0）。`,
  },
  'm-calc-036': {
    stepIndex: 1,
    prompt: r`求幂级数 $\sum_{n=1}^\infty \frac{x^n}{n}$ 的和函数 $S(x)$ 时，消除分母 $n$ 的标准动作是？`,
    options: [
      r`先逐项积分把分母变成 $n(n+1)$`,
      r`先在收敛区间内逐项求导得 $S'(x)=\frac{1}{1-x}$，再从 $0$ 积回`,
      r`直接套用等比级数求和公式`,
    ],
    correctIndex: 1,
    explanation: r`记住口诀“分母有 $n$ 先求导，分子有 $n$ 先积分”，求完导变几何级数再积分还原并补 $S(0)$。`,
  },

  // ── Linear Algebra (8) ──
  'm-lin-002': {
    stepIndex: 0,
    prompt: r`求已知行列式 $D$ 的余子式线性组合 $M_{21}-M_{22}+M_{23}$ 时，首要防错步骤是？`,
    options: [
      r`直接把第 2 行换成 $(1,-1,1)$ 算行列式`,
      r`先按 $M_{ij}=(-1)^{i+j}A_{ij}$ 把余子式统一换成代数余子式符号`,
      r`先算出每个 $M_{ij}$ 的具体数值`,
    ],
    correctIndex: 1,
    explanation: r`行替换法则仅针对**代数余子式 $A_{ij}$** 成立，遇 $M_{ij}$ 务必先乘 $(-1)^{i+j}$ 换符号！`,
  },
  'm-lin-003': {
    stepIndex: 0,
    prompt: r`化简 $3$ 阶可逆矩阵行列式 $|(2A)^{-1}-3A^*|$（已知 $|A|=2$）的第一步是？`,
    options: [
      r`直接把行列式拆成 $|(2A)^{-1}| - |3A^*|$`,
      r`利用 $A^*=|A|A^{-1}$ 统一改写为 $c A^{-1}$，再用 $|cA^{-1}|=c^3/|A|$`,
      r`猜一个 3 阶对角矩阵代进去`,
    ],
    correctIndex: 1,
    explanation: r`行列式没有加法分配律；统一换成 $A^{-1}$ 合并同类项后提取 $c^n$ 是最快通法。`,
  },
  'm-lin-005': {
    stepIndex: 0,
    prompt: r`已知 $A^2-3A-2E=O$，求 $(A-E)^{-1}$ 时应使用哪种方法？`,
    options: [
      r`凑因式法：写成 $(A-E)(A-2E)=4E$，两边除 $4$ 出逆`,
      r`对 $(A-E\mid E)$ 做初等行变换`,
      r`用伴随矩阵公式求 $(A-E)^*$`,
    ],
    correctIndex: 0,
    explanation: r`抽象矩阵没有具体元素，凑因式法 $(A-E)Q(A)=kE$ 一步得 $(A-E)^{-1}=\frac{1}{4}(A-2E)$。`,
  },
  'm-lin-006': {
    stepIndex: 1,
    prompt: r`证明 $r(A^TA)=r(A)$ 最简洁严格的桥梁是？`,
    options: [
      r`直接写 $r(A^TA)\le r(A)$ 就结束`,
      r`证明 $A^TAx=0$ 与 $Ax=0$ 同解（左乘 $x^T$ 得 $\|Ax\|^2=0$）`,
      r`假设 $A$ 可逆，两边同时求行列式`,
    ],
    correctIndex: 1,
    explanation: r`一般矩阵 $A$ 可能长方形不可逆；证同解后由基础解系维数相等 $n-r(A^TA)=n-r(A)$ 严密得证。`,
  },
  'm-lin-008': {
    stepIndex: 0,
    prompt: r`讨论含参数方阵方程组 $Ax=b$ 解的情况时，第一步最省力的动作是？`,
    options: [
      r`直接带着参数 $a$ 对 $(A\mid b)$ 做初等行变换并随意除以 $(a-1)$`,
      r`先算 $|A|=0$ 锁定奇异参数值，再逐一代回 $(A\mid b)$ 比秩`,
      r`直接套用克拉默法则`,
    ],
    correctIndex: 1,
    explanation: r`先判 $|A|=0$ 可彻底杜绝含参行变换中除零丢解！`,
  },
  'm-lin-010': {
    stepIndex: 1,
    prompt: r`判定矩阵 $A$（$n$ 阶）含 $k$ 重特征值 $\lambda_i$ 时能否相似对角化，关键检验式是？`,
    options: [
      r`$r(\lambda_i E - A) = n - k$`,
      r`$|\lambda_i E - A| = 0$`,
      r`$\operatorname{tr}(A) = \sum \lambda_i$`,
    ],
    correctIndex: 0,
    explanation: r`只有几何重数 $n-r(\lambda_i E-A)$ 等于代数重数 $k$，才能拼出 $n$ 个线性无关特征向量。`,
  },
  'm-lin-011': {
    stepIndex: 2,
    prompt: r`对实对称矩阵 $A$ 做正交对角化时，哪一步**必须**使用施密特正交化？`,
    options: [
      r`所有特征向量之间无论特征值是否相同都必须做`,
      r`仅在同一重特征值对应的线性无关特征向量内部做`,
      r`实对称矩阵完全不需要施密特正交化`,
    ],
    correctIndex: 1,
    explanation: r`不同特征值的特征向量已自动正交；重特征值内部基向量未必正交，必须正交化后再统一单位化。`,
  },
  'm-lin-014': {
    stepIndex: 0,
    prompt: r`用配方法化不含平方项的二次型 $f=2x_1x_2+2x_2x_3$ 为标准形，第一步应？`,
    options: [
      r`直接写 $x_1^2+x_2^2$`,
      r`作可逆代换 $x_1=y_1+y_2,\ x_2=y_1-y_2,\ x_3=y_3$ 人工造出平方项`,
      r`先除以 $x_2$ 降次`,
    ],
    correctIndex: 1,
    explanation: r`利用 $(y_1+y_2)(y_1-y_2)=y_1^2-y_2^2$ 即可安全产生平方项并确保变换矩阵可逆。`,
  },

  // ── Probability & Statistics (8) ──
  'm-prob-001': {
    stepIndex: 1,
    prompt: r`已知某病患病率 1%，检测真阳 99%、假阳 5%，某人阳性求真患病概率时，分母应是？`,
    options: [
      r`仅真阳性项 $0.01\times 0.99$`,
      r`全概率 $0.01\times 0.99 + 0.99\times 0.05$`,
      r`直接取假阳性率 $0.05$`,
    ],
    correctIndex: 1,
    explanation: r`贝叶斯分母必须是“出现阳性”的全概率总和，缺漏假阳性分枝是最常见错误。`,
  },
  'm-prob-002': {
    stepIndex: 1,
    prompt: r`已知 $X\sim U(-1,2)$ 求 $Y=X^2$ 的密度，正确处理分段区间的方法是？`,
    options: [
      r`直接套用 $f_Y(y)=\frac{1}{2\sqrt{y}}[f_X(\sqrt{y})+f_X(-\sqrt{y})]$ 不分段`,
      r`按 $0<y<1$（双支）与 $1\le y<4$（单支）分别写分布函数再求导`,
      r`只考虑 $X>0$ 的区间忽略 $[-1,0]$`,
    ],
    correctIndex: 1,
    explanation: r`因为支撑集 $[-1,2]$ 不对称，超过 $y=1$ 后 $-\sqrt{y}$ 跌出支撑集，必须切分两段处理！`,
  },
  'm-prob-004': {
    stepIndex: 1,
    prompt: r`在三角形 $D: 0<y<x<1$ 上求边缘密度 $f_Y(y)$ 时，积分变量与上下限应为？`,
    options: [
      r`$\int_0^y f(x,y)\,dx$`,
      r`$\int_y^1 f(x,y)\,dx$（且注明 $0<y<1$）`,
      r`$\int_0^1 f(x,y)\,dx$`,
    ],
    correctIndex: 1,
    explanation: r`固定 $y\in(0,1)$ 水平穿针，$x$ 从左边界 $y$ 穿到右边界 $1$，并务必写清分段范围。`,
  },
  'm-prob-005': {
    stepIndex: 1,
    prompt: r`$X\sim U(0,1)$ 与 $Y\sim E(1)$ 独立，用卷积求 $Z=X+Y$ 密度时，积分限为？`,
    options: [
      r`$\int_0^1 e^{-(z-x)}\,dx$（对所有 $z>0$）`,
      r`$\int_0^{\min(1,z)} e^{-(z-x)}\,dx$（按 $0<z<1$ 与 $z\ge 1$ 分段）`,
      r`$\int_0^z e^{-(z-x)}\,dx$（对所有 $z>0$）`,
    ],
    correctIndex: 1,
    explanation: r`联立 $0<x<1$ 与 $z-x>0$（即 $x<z$）得到上限 $\min(1,z)$，转折点为 $z=1$。`,
  },
  'm-prob-009': {
    stepIndex: 1,
    prompt: r`100 个独立器件寿命均服从 $E(0.5)$（$\mu=2,\ \sigma^2=4$），用 CLT 近似标准化 $Z=\frac{\sum X_i - n\mu}{?}$ 分母是？`,
    options: [
      r`$100\times 2 = 200$`,
      r`$\sqrt{100}\times 2 = 20$`,
      r`$\sqrt{100}\times 4 = 40$`,
    ],
    correctIndex: 1,
    explanation: r`独立和的方差为 $n\sigma^2=400$，故标准差为 $\sqrt{n}\sigma = 20$！`,
  },
  'm-prob-010': {
    stepIndex: 2,
    prompt: r`独立同分布 $X_1,\dots,X_6\sim N(0,\sigma^2)$，欲使 $c\frac{(X_1+X_2)^2}{X_3^2+X_4^2+X_5^2+X_6^2}\sim F(1,4)$，常数 $c$ 是？`,
    options: [
      r`$c = \frac{1}{2}$`,
      r`$c = 2$`,
      r`$c = 4$`,
    ],
    correctIndex: 1,
    explanation: r`分子需除 $2\sigma^2$ 得 $\chi^2(1)/1$，分母需除 $4\sigma^2$ 得 $\chi^2(4)/4$，两系数之比为 $\frac{4}{2}=2$。`,
  },
  'm-prob-011': {
    stepIndex: 2,
    prompt: r`求总体密度 $f(x;\theta)=\frac{2x}{\theta^2}\ (0<x<\theta)$ 的最大似然估计 $\hat{\theta}_{\text{MLE}}$ 时，正确方法是？`,
    options: [
      r`对 $\ln L(\theta)$ 求导令其为 $0$`,
      r`写出约束 $\theta\ge X_{(n)}$，由 $L(\theta)\propto\theta^{-2n}$ 单调递减取左端点 $X_{(n)}$`,
      r`令 $E(X)=\bar{X}$ 反解 $\theta$`,
    ],
    correctIndex: 1,
    explanation: r`参数 $\theta$ 出现在变量支撑集上界，导数恒负无驻点，必须凭单调性取最小合法值 $X_{(n)}$！`,
  },
  'm-prob-013': {
    stepIndex: 1,
    prompt: r`构造未知方差 $\sigma^2$ 的 $1-\alpha$ 双侧置信区间时，分母左右分位数摆放正确的是？`,
    options: [
      r`左端除 $\chi^2_{\alpha/2}(n-1)$，右端除 $\chi^2_{1-\alpha/2}(n-1)$`,
      r`左端除 $\chi^2_{1-\alpha/2}(n-1)$，右端除 $\chi^2_{\alpha/2}(n-1)$`,
      r`两侧都除 $\chi^2_\alpha(n-1)$`,
    ],
    correctIndex: 0,
    explanation: r`国内采用上侧分位数，$\chi^2_{\alpha/2}>\chi^2_{1-\alpha/2}$，取倒数反解 $\sigma^2$ 后大数放左边分母！`,
  },
};
