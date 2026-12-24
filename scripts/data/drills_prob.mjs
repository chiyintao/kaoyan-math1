export const drillsProb = [
  {
    "id": "d-prob-001",
    "subject": "probability",
    "chapter": "随机事件与概率",
    "type": "blank",
    "difficulty": 1,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "已知 $P(A)=0.4,\\ P(B)=0.5$，且 $A,B$ 相互独立，则 $P(A\\cup B) =$",
    "answer": "0.7",
    "answerLatex": "0.7",
    "hint": "$P(A\\cup B)=P(A)+P(B)-P(A)P(B)$。",
    "solutionSteps": [
      "$0.4 + 0.5 - 0.4\\times 0.5 = 0.9 - 0.2 = 0.7$。"
    ],
    "mistakeTags": [
      "忘记减交集概率"
    ],
    "relatedFormulaIds": [
      "f-prob-001"
    ]
  },
  {
    "id": "d-prob-002",
    "subject": "probability",
    "chapter": "随机事件与概率",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "甲盒有 2 红 1 白球，乙盒有 1 红 2 白球。等概率选一盒再任取一球，已知取到红球，则该球来自甲盒的概率为",
    "answer": "2/3",
    "answerLatex": "\\frac{2}{3}",
    "hint": "套用贝叶斯公式。",
    "solutionSteps": [
      "全概率 $P(R)=\\frac{1}{2}\\cdot\\frac{2}{3}+\\frac{1}{2}\\cdot\\frac{1}{3}=\\frac{1}{2}$。",
      "贝叶斯 $P(\\text{甲}\\mid R)=\\frac{\\frac{1}{2}\\cdot\\frac{2}{3}}{\\frac{1}{2}}=\\frac{2}{3}$。"
    ],
    "mistakeTags": [
      "分子漏乘先验概率1/2"
    ],
    "relatedFormulaIds": [
      "f-prob-003"
    ]
  },
  {
    "id": "d-prob-003",
    "subject": "probability",
    "chapter": "随机事件与概率",
    "type": "choice",
    "difficulty": 1,
    "examFreq": "A",
    "szuTier": "must",
    "stem": "若 $0<P(A)<1,\\ 0<P(B)<1$ 且 $A,B$ 互斥，则 $P(A\\mid B)$ 与 $P(A\\mid \\bar{B})$ 的关系为（）",
    "options": [
      {
        "key": "A",
        "text": "$P(A\\mid B)=0,\\ P(A\\mid\\bar{B})>P(A)$"
      },
      {
        "key": "B",
        "text": "$P(A\\mid B)=P(A)$"
      },
      {
        "key": "C",
        "text": "$P(A\\mid B)+P(A\\mid\\bar{B})=1$"
      },
      {
        "key": "D",
        "text": "$P(A\\mid\\bar{B})=0$"
      }
    ],
    "answer": "A",
    "answerLatex": "P(A\\mid B)=0,\\ P(A\\mid\\bar{B})>P(A)",
    "hint": "互斥意味着 $P(AB)=0$。",
    "solutionSteps": [
      "$P(A\\mid B)=0$；$P(A\\mid\\bar{B})=\\frac{P(A\\bar{B})}{P(\\bar{B})}=\\frac{P(A)}{1-P(B)}>P(A)$。"
    ],
    "mistakeTags": [
      "误套互补条件公式选C"
    ],
    "relatedFormulaIds": [
      "f-prob-002"
    ]
  },
  {
    "id": "d-prob-004",
    "subject": "probability",
    "chapter": "一维随机变量",
    "type": "blank",
    "difficulty": 1,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "设随机变量 $X\\sim P(\\lambda)$（泊松分布），且 $P(X=1)=P(X=2)$，则 $D(X) =$",
    "answer": "2",
    "answerLatex": "2",
    "hint": "泊松分布方差等于参数 $\\lambda$。",
    "solutionSteps": [
      "$\\lambda e^{-\\lambda}=\\frac{\\lambda^2}{2}e^{-\\lambda}\\implies \\lambda=2$。",
      "故 $D(X)=\\lambda=2$。"
    ],
    "mistakeTags": [
      "忘记泊松分布D(X)=E(X)=λ"
    ],
    "relatedFormulaIds": [
      "f-prob-006"
    ]
  },
  {
    "id": "d-prob-005",
    "subject": "probability",
    "chapter": "一维随机变量",
    "type": "blank",
    "difficulty": 1,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "设 $X\\sim E(2)$（指数分布），则条件概率 $P(X > 3 \\mid X > 1) =$",
    "answer": "e^{-4}",
    "answerLatex": "e^{-4}",
    "hint": "直接套用指数分布无记忆性。",
    "solutionSteps": [
      "$P(X>3\\mid X>1)=P(X>2)=e^{-2\\times 2}=e^{-4}$。"
    ],
    "mistakeTags": [
      "把参数2当均值导致写成e^{-1}"
    ],
    "relatedFormulaIds": [
      "f-prob-007"
    ]
  },
  {
    "id": "d-prob-006",
    "subject": "probability",
    "chapter": "一维随机变量",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "设 $X\\sim N(1,4)$，已知 $\\Phi(1)\\approx 0.8413$，则 $P(|X-1|\\le 2)\\approx$",
    "answer": "0.6826",
    "answerLatex": "0.6826",
    "hint": "标准化后即 $P(|Z|\\le 1)=2\\Phi(1)-1$。",
    "solutionSteps": [
      "标准差 $\\sigma=\\sqrt{4}=2$，故 $P(|X-1|\\le 2)=P(|Z|\\le 1)=2(0.8413)-1=0.6826$。"
    ],
    "mistakeTags": [
      "把方差4当成标准差"
    ],
    "relatedFormulaIds": [
      "f-prob-008"
    ]
  },
  {
    "id": "d-prob-007",
    "subject": "probability",
    "chapter": "一维随机变量",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "target",
    "stem": "设 $X\\sim U(0,1)$，则随机变量 $Y = -\\ln X$ 服从的参数为 $\\lambda$ 的指数分布中 $\\lambda =$",
    "answer": "1",
    "answerLatex": "1",
    "hint": "用分布函数法 $F_Y(y)=P(-\\ln X\\le y)$。",
    "solutionSteps": [
      "$F_Y(y)=P(X\\ge e^{-y})=1-e^{-y}\\ (y>0)$，故 $Y\\sim E(1),\\ \\lambda=1$。"
    ],
    "mistakeTags": [
      "不等号方向反转出错"
    ],
    "relatedFormulaIds": [
      "f-prob-009"
    ]
  },
  {
    "id": "d-prob-008",
    "subject": "probability",
    "chapter": "一维随机变量",
    "type": "choice",
    "difficulty": 1,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "若 $X\\sim B(10, 0.3)$，则 $E(X^2) =$",
    "options": [
      {
        "key": "A",
        "text": "$2.1$"
      },
      {
        "key": "B",
        "text": "$9$"
      },
      {
        "key": "C",
        "text": "$11.1$"
      },
      {
        "key": "D",
        "text": "$6.9$"
      }
    ],
    "answer": "C",
    "answerLatex": "11.1",
    "hint": "$E(X^2) = D(X) + [E(X)]^2$。",
    "solutionSteps": [
      "$EX=10\\times 0.3=3$，$DX=10\\times 0.3\\times 0.7=2.1$。",
      "$E(X^2)=2.1 + 3^2 = 11.1$。"
    ],
    "mistakeTags": [
      "误把E(X^2)当成(EX)^2=9"
    ],
    "relatedFormulaIds": [
      "f-prob-017",
      "f-prob-006"
    ]
  },
  {
    "id": "d-prob-009",
    "subject": "probability",
    "chapter": "二维随机变量",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "设 $(X,Y)$ 在三角形区域 $D:\\ 0<x<y<1$ 上服从均匀分布，则 $f_X\\left(\\frac{1}{2}\\right) =$",
    "answer": "1",
    "answerLatex": "1",
    "hint": "先算三角形面积为 $\\frac{1}{2}$，故联合密度为 $2$。",
    "solutionSteps": [
      "$f_X(x)=\\int_x^1 2\\,dy = 2(1-x)\\ (0<x<1)$。",
      "代入 $x=\\frac{1}{2}$ 得 $f_X(\\frac{1}{2})=2\\times\\frac{1}{2}=1$。"
    ],
    "mistakeTags": [
      "积分限写成0到x"
    ],
    "relatedFormulaIds": [
      "f-prob-011"
    ]
  },
  {
    "id": "d-prob-010",
    "subject": "probability",
    "chapter": "二维随机变量",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "设 $X\\sim N(2, 5)$，$Y\\sim N(1, 4)$ 且相互独立，则 $D(X - 2Y) =$",
    "answer": "21",
    "answerLatex": "21",
    "hint": "方差减法仍相加，标量 $-2$ 提出来平方为 $4$。",
    "solutionSteps": [
      "$D(X-2Y) = D(X) + (-2)^2 D(Y) = 5 + 4\\times 4 = 21$。"
    ],
    "mistakeTags": [
      "错算成5-16或5+8"
    ],
    "relatedFormulaIds": [
      "f-prob-010",
      "f-prob-017"
    ]
  },
  {
    "id": "d-prob-011",
    "subject": "probability",
    "chapter": "二维随机变量",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "设 $X_1,X_2,X_3\\stackrel{\\text{i.i.d.}}{\\sim}E(1)$，则 $M=\\min(X_1,X_2,X_3)$ 的数学期望 $E(M) =$",
    "answer": "1/3",
    "answerLatex": "\\frac{1}{3}",
    "hint": "独立指数分布的最小值仍服从指数分布，参数相加。",
    "solutionSteps": [
      "$F_M(z)=1-(e^{-z})^3=1-e^{-3z}\\implies M\\sim E(3)$。",
      "故 $E(M)=\\frac{1}{3}$。"
    ],
    "mistakeTags": [
      "误套最大值公式或忘记求倒数"
    ],
    "relatedFormulaIds": [
      "f-prob-014"
    ]
  },
  {
    "id": "d-prob-012",
    "subject": "probability",
    "chapter": "二维随机变量",
    "type": "choice",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "设 $X, Y$ 服从单位圆盘 $x^2+y^2\\le 1$ 上的均匀分布，则 $X$ 与 $Y$（）",
    "options": [
      {
        "key": "A",
        "text": "既独立又相关"
      },
      {
        "key": "B",
        "text": "独立但不相关"
      },
      {
        "key": "C",
        "text": "不独立但相关"
      },
      {
        "key": "D",
        "text": "不独立且不相关"
      }
    ],
    "answer": "D",
    "answerLatex": "\\text{不独立且不相关}",
    "hint": "看支撑集是否矩形判独立；看对称性算 $E(XY)$ 判相关。",
    "solutionSteps": [
      "圆盘不是笛卡尔积矩形区域，故必不独立。",
      "由奇偶对称性 $EX=EY=E(XY)=0\\implies\\operatorname{Cov}(X,Y)=0$，故不相关。"
    ],
    "mistakeTags": [
      "错选“不独立但相关”"
    ],
    "relatedFormulaIds": [
      "f-prob-012",
      "f-prob-019"
    ]
  },
  {
    "id": "d-prob-013",
    "subject": "probability",
    "chapter": "二维随机变量",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "target",
    "stem": "设 $X, Y\\stackrel{\\text{i.i.d.}}{\\sim}U(0,1)$，则 $Z=X+Y$ 的概率密度在 $z=\\frac{3}{2}$ 处的值 $f_Z(\\frac{3}{2}) =$",
    "answer": "1/2",
    "answerLatex": "\\frac{1}{2}",
    "hint": "三角分布密度：$0<z\\le 1$ 为 $z$，$1<z<2$ 为 $2-z$。",
    "solutionSteps": [
      "因 $\\frac{3}{2}\\in(1,2)$，故 $f_Z(\\frac{3}{2}) = 2 - \\frac{3}{2} = \\frac{1}{2}$。"
    ],
    "mistakeTags": [
      "误代第一段z算出3/2"
    ],
    "relatedFormulaIds": [
      "f-prob-013"
    ]
  },
  {
    "id": "d-prob-014",
    "subject": "probability",
    "chapter": "二维随机变量",
    "type": "guided",
    "difficulty": 3,
    "examFreq": "S",
    "szuTier": "target",
    "stem": "设 $X\\sim U(0,1)$ 与 $Y\\sim E(1)$ 相互独立，求 $Z=X+Y$ 的概率密度 $f_Z(z)$。",
    "answer": "分段: 1-e^{-z} 与 (e-1)e^{-z}",
    "answerLatex": "f_Z(z)=\\begin{cases}1-e^{-z},&0<z<1\\\\(e-1)e^{-z},&z\\ge 1\\\\0,&z\\le 0\\end{cases}",
    "hint": "使用卷积公式 $f_Z(z)=\\int f_X(x)f_Y(z-x)\\,dx$，按转折点 $z=1$ 分段。",
    "solutionSteps": [
      "被积非零条件：$0<x<1$ 且 $z-x>0\\implies 0<x<\\min(1,z)$。",
      "当 $z\\le 0$ 时，$f_Z(z)=0$。",
      "当 $0<z<1$ 时，$f_Z(z)=\\int_0^z e^{-(z-x)}\\,dx = e^{-z}(e^z-1)=1-e^{-z}$。",
      "当 $z\\ge 1$ 时，$f_Z(z)=\\int_0^1 e^{-(z-x)}\\,dx = (e-1)e^{-z}$。"
    ],
    "mistakeTags": [
      "漏掉z≥1分段或积分上限错写"
    ],
    "relatedFormulaIds": [
      "f-prob-013"
    ]
  },
  {
    "id": "d-prob-015",
    "subject": "probability",
    "chapter": "数字特征",
    "type": "blank",
    "difficulty": 1,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "设 $E(X)=2,\\ E(Y)=3,\\ \\operatorname{Cov}(X,Y)=-1$，则 $E(XY) =$",
    "answer": "5",
    "answerLatex": "5",
    "hint": "$\\operatorname{Cov}(X,Y) = E(XY) - E(X)E(Y)$。",
    "solutionSteps": [
      "$E(XY) = \\operatorname{Cov}(X,Y) + EX\\cdot EY = -1 + 2\\times 3 = 5$。"
    ],
    "mistakeTags": [
      "移项符号写反算出7"
    ],
    "relatedFormulaIds": [
      "f-prob-019"
    ]
  },
  {
    "id": "d-prob-016",
    "subject": "probability",
    "chapter": "数字特征",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "已知 $D(X)=4,\\ D(Y)=9,\\ \\rho_{XY}=-\\frac{1}{2}$，则 $D(X+Y) =$",
    "answer": "7",
    "answerLatex": "7",
    "hint": "先算 $\\operatorname{Cov}(X,Y)=\\rho\\sqrt{DX\\cdot DY}$。",
    "solutionSteps": [
      "$\\operatorname{Cov}(X,Y)=-\\frac{1}{2}\\times 2\\times 3 = -3$。",
      "$D(X+Y)=4 + 9 + 2(-3) = 7$。"
    ],
    "mistakeTags": [
      "忘记乘系数2"
    ],
    "relatedFormulaIds": [
      "f-prob-017",
      "f-prob-019"
    ]
  },
  {
    "id": "d-prob-017",
    "subject": "probability",
    "chapter": "数字特征",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "A",
    "szuTier": "target",
    "stem": "设 $Z\\sim N(0,1)$，则 $E(Z^4) =$",
    "answer": "3",
    "answerLatex": "3",
    "hint": "标准正态四阶中心矩双阶乘 $(4-1)!! = 3$。",
    "solutionSteps": [
      "熟记结论：$E(Z^{2k})=(2k-1)!!$，故 $E(Z^4)=3\\times 1=3$。"
    ],
    "mistakeTags": [
      "误答1或4"
    ],
    "relatedFormulaIds": [
      "f-prob-021"
    ]
  },
  {
    "id": "d-prob-018",
    "subject": "probability",
    "chapter": "数字特征",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "A",
    "szuTier": "target",
    "stem": "设 $X\\sim U(-1,1)$，$Y=X^2$，则相关系数 $\\rho_{XY} =$",
    "answer": "0",
    "answerLatex": "0",
    "hint": "奇函数在对称区间上期望为 0。",
    "solutionSteps": [
      "$EX=0,\\ E(XY)=E(X^3)=0\\implies\\operatorname{Cov}(X,Y)=0\\implies\\rho_{XY}=0$。"
    ],
    "mistakeTags": [
      "误以为Y=X^2强相关导致ρ=1"
    ],
    "relatedFormulaIds": [
      "f-prob-043"
    ]
  },
  {
    "id": "d-prob-019",
    "subject": "probability",
    "chapter": "数字特征",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "A",
    "szuTier": "target",
    "stem": "将 5 封不同信件随机装入 5 个对应信封，则恰好装对信封数的数学期望为",
    "answer": "1",
    "answerLatex": "1",
    "hint": "定义 5 个 0-1 示性变量求和，利用期望线性性。",
    "solutionSteps": [
      "$X=\\sum_{i=1}^5 I_i$，每个 $E(I_i)=P(I_i=1)=\\frac{1}{5}$。",
      "$E(X)=5\\times\\frac{1}{5}=1$。"
    ],
    "mistakeTags": [
      "误算排列组合耗费5分钟"
    ],
    "relatedFormulaIds": [
      "f-prob-017"
    ]
  },
  {
    "id": "d-prob-020",
    "subject": "probability",
    "chapter": "大数定律与中心极限定理",
    "type": "blank",
    "difficulty": 1,
    "examFreq": "A",
    "szuTier": "must",
    "stem": "已知 $E(X)=5,\\ D(X)=2$，由切比雪夫不等式得 $P(|X-5|\\ge 2) \\le$",
    "answer": "1/2",
    "answerLatex": "\\frac{1}{2}",
    "hint": "套公式 $\\frac{DX}{\\varepsilon^2}$。",
    "solutionSteps": [
      "$\\varepsilon=2\\implies \\frac{2}{2^2}=\\frac{1}{2}$。"
    ],
    "mistakeTags": [
      "分母忘记平方"
    ],
    "relatedFormulaIds": [
      "f-prob-022"
    ]
  },
  {
    "id": "d-prob-021",
    "subject": "probability",
    "chapter": "大数定律与中心极限定理",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "A",
    "szuTier": "target",
    "stem": "设 $X_1,\\dots,X_n\\stackrel{\\text{i.i.d.}}{\\sim}U(0,2)$，则 $\\frac{1}{n}\\sum_{i=1}^n X_i^2 \\xrightarrow{P}$",
    "answer": "4/3",
    "answerLatex": "\\frac{4}{3}",
    "hint": "由辛钦大数定律，极限等于 $E(X_1^2)$。",
    "solutionSteps": [
      "$E(X_1^2)=\\int_0^2 x^2\\cdot\\frac{1}{2}\\,dx = \\frac{1}{2}\\cdot\\frac{8}{3}=\\frac{4}{3}$。"
    ],
    "mistakeTags": [
      "错算成(EX_1)^2=1"
    ],
    "relatedFormulaIds": [
      "f-prob-023"
    ]
  },
  {
    "id": "d-prob-022",
    "subject": "probability",
    "chapter": "大数定律与中心极限定理",
    "type": "choice",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "设 $X_1,\\dots,X_{100}$ 独立同分布，均服从 $0$-$1$ 分布（$p=0.5$），由中心极限定理近似求 $P\\left(\\sum X_i \\le 60\\right)\\approx$",
    "options": [
      {
        "key": "A",
        "text": "$\\Phi(1)$"
      },
      {
        "key": "B",
        "text": "$\\Phi(2)$"
      },
      {
        "key": "C",
        "text": "$\\Phi(0.5)$"
      },
      {
        "key": "D",
        "text": "$1-\\Phi(2)$"
      }
    ],
    "answer": "B",
    "answerLatex": "\\Phi(2)",
    "hint": "总和均值 $50$，方差 $100\\times 0.25=25$，标准差 $5$。",
    "solutionSteps": [
      "$\\frac{60 - 50}{5} = 2$，故约为 $\\Phi(2)$。"
    ],
    "mistakeTags": [
      "分母错用方差25而非标准差5"
    ],
    "relatedFormulaIds": [
      "f-prob-024"
    ]
  },
  {
    "id": "d-prob-023",
    "subject": "probability",
    "chapter": "数理统计",
    "type": "choice",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "设 $X_1,\\dots,X_n\\stackrel{\\text{i.i.d.}}{\\sim}N(\\mu,\\sigma^2)$（$\\mu$ 已知，$\\sigma^2$ 未知），下列不是统计量的是（）",
    "options": [
      {
        "key": "A",
        "text": "$\\bar{X}$"
      },
      {
        "key": "B",
        "text": "$\\frac{1}{n}\\sum(X_i-\\mu)^2$"
      },
      {
        "key": "C",
        "text": "$S^2$"
      },
      {
        "key": "D",
        "text": "$\\frac{\\bar{X}-\\mu}{\\sigma/\\sqrt{n}}$"
      }
    ],
    "answer": "D",
    "answerLatex": "\\frac{\\bar{X}-\\mu}{\\sigma/\\sqrt{n}}",
    "hint": "统计量不得包含任何**未知**参数。",
    "solutionSteps": [
      "D 中含有未知参数 $\\sigma$，因此不是统计量；B 只含已知参数 $\\mu$，是合法统计量！"
    ],
    "mistakeTags": [
      "误以为只要含希腊字母就不是统计量"
    ],
    "relatedFormulaIds": [
      "f-prob-044"
    ]
  },
  {
    "id": "d-prob-024",
    "subject": "probability",
    "chapter": "数理统计",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "设 $X_1,\\dots,X_n\\stackrel{\\text{i.i.d.}}{\\sim}N(0,1)$，若 $c(X_1-X_2)^2\\sim\\chi^2(1)$，则常数 $c =$",
    "answer": "1/2",
    "answerLatex": "\\frac{1}{2}",
    "hint": "先算 $X_1-X_2$ 的方差再标准化。",
    "solutionSteps": [
      "$X_1-X_2\\sim N(0,2)\\implies \\frac{X_1-X_2}{\\sqrt{2}}\\sim N(0,1)$。",
      "平方得 $\\frac{1}{2}(X_1-X_2)^2\\sim\\chi^2(1)$，故 $c=\\frac{1}{2}$。"
    ],
    "mistakeTags": [
      "误写c=1或c=2"
    ],
    "relatedFormulaIds": [
      "f-prob-026"
    ]
  },
  {
    "id": "d-prob-025",
    "subject": "probability",
    "chapter": "数理统计",
    "type": "choice",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "设 $X_1,X_2,X_3,X_4\\stackrel{\\text{i.i.d.}}{\\sim}N(0,\\sigma^2)$，则统计量 $\\frac{X_1+X_2}{\\sqrt{X_3^2+X_4^2}}$ 服从（）",
    "options": [
      {
        "key": "A",
        "text": "$t(1)$"
      },
      {
        "key": "B",
        "text": "$t(2)$"
      },
      {
        "key": "C",
        "text": "$F(1,2)$"
      },
      {
        "key": "D",
        "text": "$N(0,1)$"
      }
    ],
    "answer": "B",
    "answerLatex": "t(2)",
    "hint": "分子分母同除 $\\sqrt{2}\\sigma$ 凑 $t$ 分布定义。",
    "solutionSteps": [
      "$\\frac{(X_1+X_2)/(\\sqrt{2}\\sigma)}{\\sqrt{(X_3^2+X_4^2)/(2\\sigma^2)}}=\\frac{Z}{\\sqrt{\\chi^2(2)/2}}\\sim t(2)$。"
    ],
    "mistakeTags": [
      "忘记分子分母系数√2正好抵消"
    ],
    "relatedFormulaIds": [
      "f-prob-026"
    ]
  },
  {
    "id": "d-prob-026",
    "subject": "probability",
    "chapter": "数理统计",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "target",
    "stem": "设 $X_1,\\dots,X_9\\stackrel{\\text{i.i.d.}}{\\sim}N(\\mu,\\sigma^2)$，则样本方差 $S^2$ 的方差 $D(S^2) =$",
    "answer": "sigma^4/4",
    "answerLatex": "\\frac{\\sigma^4}{4}",
    "hint": "套用公式 $D(S^2)=\\frac{2\\sigma^4}{n-1}$。",
    "solutionSteps": [
      "因 $\\frac{(n-1)S^2}{\\sigma^2}\\sim\\chi^2(n-1)$ 方差为 $2(n-1)$，得 $D(S^2)=\\frac{2\\sigma^4}{n-1}$。",
      "代入 $n=9$ 得 $\\frac{2\\sigma^4}{8}=\\frac{\\sigma^4}{4}$。"
    ],
    "mistakeTags": [
      "分母错代n=9而非n-1=8"
    ],
    "relatedFormulaIds": [
      "f-prob-027"
    ]
  },
  {
    "id": "d-prob-027",
    "subject": "probability",
    "chapter": "数理统计",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "A",
    "szuTier": "target",
    "stem": "已知 $T\\sim t(n)$，则 $T^2$ 服从的分布为",
    "answer": "F(1,n)",
    "answerLatex": "F(1,n)",
    "hint": "直接写 $t$ 与 $F$ 转换恒等式。",
    "solutionSteps": [
      "$T=\\frac{Z}{\\sqrt{\\chi^2(n)/n}}\\implies T^2=\\frac{Z^2/1}{\\chi^2(n)/n}\\sim F(1,n)$。"
    ],
    "mistakeTags": [
      "参数顺序写反成F(n,1)"
    ],
    "relatedFormulaIds": [
      "f-prob-026"
    ]
  },
  {
    "id": "d-prob-028",
    "subject": "probability",
    "chapter": "参数估计",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "设总体 $X\\sim U(0,\\theta)$，$X_1,\\dots,X_n$ 为样本，则 $\\theta$ 的矩估计量 $\\hat{\\theta}_{\\text{MoM}}$ 与最大似然估计量 $\\hat{\\theta}_{\\text{MLE}}$ 分别为",
    "answer": "2Xbar, X_(n)",
    "answerLatex": "\\hat{\\theta}_{\\text{MoM}}=2\\bar{X},\\ \\hat{\\theta}_{\\text{MLE}}=\\max X_i",
    "hint": "矩估计用一阶矩 $EX=\\theta/2$；MLE 用边界单调性。",
    "solutionSteps": [
      "$\\frac{\\theta}{2}=\\bar{X}\\implies \\hat{\\theta}_{\\text{MoM}}=2\\bar{X}$。",
      "$L(\\theta)=\\theta^{-n}\\ (\\theta\\ge X_{(n)})$ 单调递减，故在左端点取最大：$\\hat{\\theta}_{\\text{MLE}}=X_{(n)}$。"
    ],
    "mistakeTags": [
      "对边界型MLE盲目求导"
    ],
    "relatedFormulaIds": [
      "f-prob-028",
      "f-prob-029"
    ]
  },
  {
    "id": "d-prob-029",
    "subject": "probability",
    "chapter": "参数估计",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "接上题，设 $X_1,\\dots,X_n\\stackrel{\\text{i.i.d.}}{\\sim}U(0,\\theta)$，则使 $c\\max(X_1,\\dots,X_n)$ 为 $\\theta$ 的无偏估计量的常数 $c =$",
    "answer": "(n+1)/n",
    "answerLatex": "\\frac{n+1}{n}",
    "hint": "先算 $E(X_{(n)})=\\frac{n}{n+1}\\theta$。",
    "solutionSteps": [
      "$f_{X_{(n)}}(x)=\\frac{n x^{n-1}}{\\theta^n}\\ (0<x<\\theta)\\implies E(X_{(n)})=\\int_0^\\theta\\frac{nx^n}{\\theta^n}dx=\\frac{n}{n+1}\\theta$。",
      "取倒数修正得 $c=\\frac{n+1}{n}$。"
    ],
    "mistakeTags": [
      "把修正系数写反成n/(n+1)"
    ],
    "relatedFormulaIds": [
      "f-prob-030"
    ]
  },
  {
    "id": "d-prob-030",
    "subject": "probability",
    "chapter": "参数估计",
    "type": "guided",
    "difficulty": 3,
    "examFreq": "S",
    "szuTier": "target",
    "stem": "设总体 $X\\sim E(\\lambda)$（密度 $\\lambda e^{-\\lambda x},\\ x>0$），$X_1,\\dots,X_n$ 为样本，求 $\\lambda$ 的最大似然估计量 $\\hat{\\lambda}_{\\text{MLE}}$ 及 $P(X>1)$ 的 MLE。",
    "answer": "1/Xbar, e^{-1/Xbar}",
    "answerLatex": "\\hat{\\lambda}=\\frac{1}{\\bar{X}},\\quad \\widehat{P(X>1)}=e^{-1/\\bar{X}}",
    "hint": "对数似然求导置零，再利用 MLE 的不变性！",
    "solutionSteps": [
      "$L(\\lambda)=\\lambda^n e^{-\\lambda\\sum x_i}\\implies \\ln L(\\lambda)=n\\ln\\lambda - \\lambda\\sum x_i$。",
      "求导置零：$\\frac{n}{\\lambda}-\\sum x_i=0\\implies \\hat{\\lambda}=\\frac{n}{\\sum X_i}=\\frac{1}{\\bar{X}}$。",
      "因 $P(X>1)=e^{-\\lambda}$，由 MLE 不变性得 $\\widehat{P(X>1)}=e^{-1/\\bar{X}}$。"
    ],
    "mistakeTags": [
      "忘记使用MLE不变性重算或结果写成小写x"
    ],
    "relatedFormulaIds": [
      "f-prob-029"
    ]
  },
  {
    "id": "d-prob-031",
    "subject": "probability",
    "chapter": "参数估计",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "A",
    "szuTier": "target",
    "stem": "设总体 $X\\sim U(-\\theta, \\theta)\\ (\\theta>0)$，则用二阶矩求得的矩估计量为",
    "answer": "sqrt(3 A2)",
    "answerLatex": "\\hat{\\theta}=\\sqrt{\\frac{3}{n}\\sum_{i=1}^n X_i^2}",
    "hint": "因一阶矩 $E(X)=0$ 消去了 $\\theta$，改用二阶矩 $E(X^2)$。",
    "solutionSteps": [
      "$E(X^2)=D(X)=\\frac{(2\\theta)^2}{12}=\\frac{\\theta^2}{3}$。",
      "令 $\\frac{\\theta^2}{3}=A_2=\\frac{1}{n}\\sum X_i^2$，得 $\\hat{\\theta}=\\sqrt{3A_2}$。"
    ],
    "mistakeTags": [
      "错用一阶矩导致无解"
    ],
    "relatedFormulaIds": [
      "f-prob-028"
    ]
  },
  {
    "id": "d-prob-032",
    "subject": "probability",
    "chapter": "区间估计",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "A",
    "math1Exclusive": true,
    "szuTier": "target",
    "stem": "从正态总体 $N(\\mu, 4)$ 中抽样本量 $n=16$，得 $\\bar{x}=10$，则 $\\mu$ 的 95% 双侧置信区间为（用 $z_{0.025}$ 表示）",
    "answer": "[10-0.5z, 10+0.5z]",
    "answerLatex": "[10-0.5z_{0.025},\\ 10+0.5z_{0.025}]",
    "hint": "$\\sigma=2$ 已知，半径为 $\\frac{\\sigma}{\\sqrt{n}}z_{\\alpha/2}$。",
    "solutionSteps": [
      "$\\frac{\\sigma}{\\sqrt{n}}=\\frac{2}{\\sqrt{16}}=\\frac{1}{2}=0.5$。",
      "置信区间为 $[10-0.5z_{0.025},\\ 10+0.5z_{0.025}]$。"
    ],
    "mistakeTags": [
      "把方差4当成标准差导致半径写成1"
    ],
    "relatedFormulaIds": [
      "f-prob-031"
    ]
  },
  {
    "id": "d-prob-033",
    "subject": "probability",
    "chapter": "区间估计",
    "type": "choice",
    "difficulty": 2,
    "examFreq": "A",
    "math1Exclusive": true,
    "szuTier": "target",
    "stem": "正态总体 $N(\\mu,\\sigma^2)$（$\\mu,\\sigma^2$ 均未知）中 $\\sigma^2$ 的 $1-\\alpha$ 双侧置信区间为（）",
    "options": [
      {
        "key": "A",
        "text": "$\\left[\\frac{(n-1)S^2}{\\chi^2_{1-\\alpha/2}(n-1)},\\frac{(n-1)S^2}{\\chi^2_{\\alpha/2}(n-1)}\\right]$"
      },
      {
        "key": "B",
        "text": "$\\left[\\frac{(n-1)S^2}{\\chi^2_{\\alpha/2}(n-1)},\\frac{(n-1)S^2}{\\chi^2_{1-\\alpha/2}(n-1)}\\right]$"
      },
      {
        "key": "C",
        "text": "$\\left[\\frac{nS^2}{\\chi^2_{\\alpha/2}(n)},\\frac{nS^2}{\\chi^2_{1-\\alpha/2}(n)}\\right]$"
      },
      {
        "key": "D",
        "text": "$\\left[\\frac{(n-1)S^2}{\\chi^2_{\\alpha}(n-1)},\\frac{(n-1)S^2}{\\chi^2_{1-\\alpha}(n-1)}\\right]$"
      }
    ],
    "answer": "B",
    "answerLatex": "\\left[\\frac{(n-1)S^2}{\\chi^2_{\\alpha/2}(n-1)},\\frac{(n-1)S^2}{\\chi^2_{1-\\alpha/2}(n-1)}\\right]",
    "hint": "上侧分位数 $\\chi^2_{\\alpha/2} > \\chi^2_{1-\\alpha/2}$，做分母时大的放左边。",
    "solutionSteps": [
      "由 $P(\\chi^2_{1-\\alpha/2}\\le \\frac{(n-1)S^2}{\\sigma^2}\\le \\chi^2_{\\alpha/2})=1-\\alpha$ 取倒数翻不等号得 B。"
    ],
    "mistakeTags": [
      "左右分位数位置写反错选A"
    ],
    "relatedFormulaIds": [
      "f-prob-032"
    ]
  },
  {
    "id": "d-prob-034",
    "subject": "probability",
    "chapter": "假设检验",
    "type": "choice",
    "difficulty": 2,
    "examFreq": "A",
    "math1Exclusive": true,
    "szuTier": "target",
    "stem": "在假设检验中，显著性水平 $\\alpha$ 表示的是（）",
    "options": [
      {
        "key": "A",
        "text": "原假设为假时拒绝原假设的概率"
      },
      {
        "key": "B",
        "text": "原假设为真时拒绝原假设的概率"
      },
      {
        "key": "C",
        "text": "原假设为假时接受原假设的概率"
      },
      {
        "key": "D",
        "text": "原假设为真时接受原假设的概率"
      }
    ],
    "answer": "B",
    "answerLatex": "\\text{原假设为真时拒绝原假设的概率}",
    "hint": "$\\alpha$ 即“弃真”概率。",
    "solutionSteps": [
      "$\\alpha = P(\\text{拒绝 }H_0\\mid H_0\\text{ 为真})$，即犯第一类错误的概率上限。"
    ],
    "mistakeTags": [
      "混淆弃真α与取伪β"
    ],
    "relatedFormulaIds": [
      "f-prob-033"
    ]
  },
  {
    "id": "d-prob-035",
    "subject": "probability",
    "chapter": "参数估计",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "A",
    "szuTier": "target",
    "stem": "设总体 $X$ 服从移位指数分布 $f(x;\\theta)=e^{-(x-\\theta)}\\ (x\\ge\\theta)$，则 $\\theta$ 的最大似然估计量 $\\hat{\\theta}_{\\text{MLE}} =$",
    "answer": "X_(1)",
    "answerLatex": "\\min_{1\\le i\\le n} X_i",
    "hint": "似然函数约束 $\\theta \\le X_{(1)}$ 且关于 $\\theta$ 单调递增。",
    "solutionSteps": [
      "$L(\\theta)=e^{-\\sum x_i + n\\theta}\\ (\\theta\\le \\min x_i)$。",
      "因 $L(\\theta)$ 单调递增，最大值在右端点 $\\hat{\\theta}_{\\text{MLE}}=\\min_{1\\le i\\le n}X_i$ 处取得。"
    ],
    "mistakeTags": [
      "混淆最大值X_(n)与最小值X_(1)"
    ],
    "relatedFormulaIds": [
      "f-prob-045"
    ]
  }
];
