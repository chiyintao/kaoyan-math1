export const drillsCalc1 = [
  {
    "id": "d-calc-001",
    "subject": "calculus",
    "chapter": "函数极限与连续",
    "type": "choice",
    "difficulty": 1,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "求极限 $\\lim_{x\\to 0}\\frac{\\tan x - \\sin x}{x^3} =$",
    "options": [
      {
        "key": "A",
        "text": "$\\frac{1}{6}$"
      },
      {
        "key": "B",
        "text": "$\\frac{1}{3}$"
      },
      {
        "key": "C",
        "text": "$\\frac{1}{2}$"
      },
      {
        "key": "D",
        "text": "$1$"
      }
    ],
    "answer": "C",
    "answerLatex": "\\frac{1}{2}",
    "hint": "提出公因子 $\\tan x$ 或分别用三阶泰勒展开。",
    "solutionSteps": [
      "$\\tan x = x+\\frac{x^3}{3}+o(x^3)$，$\\sin x = x-\\frac{x^3}{6}+o(x^3)$。",
      "相减得 $\\tan x - \\sin x = \\frac{1}{2}x^3 + o(x^3)$。",
      "除以 $x^3$ 取极限得 $\\frac{1}{2}$。"
    ],
    "mistakeTags": [
      "加减误用等价无穷小",
      "三阶系数记混"
    ],
    "relatedFormulaIds": [
      "f-calc-004",
      "f-calc-006"
    ]
  },
  {
    "id": "d-calc-002",
    "subject": "calculus",
    "chapter": "函数极限与连续",
    "type": "choice",
    "difficulty": 1,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "求极限 $\\lim_{x\\to 0}\\left(1 + \\sin 2x\\right)^{1/\\tan x} =$",
    "options": [
      {
        "key": "A",
        "text": "$1$"
      },
      {
        "key": "B",
        "text": "$e$"
      },
      {
        "key": "C",
        "text": "$e^2$"
      },
      {
        "key": "D",
        "text": "$e^{-2}$"
      }
    ],
    "answer": "C",
    "answerLatex": "e^2",
    "hint": "识别为 $1^\\infty$ 型，套用 $\\exp(\\lim(f-1)g)$。",
    "solutionSteps": [
      "指数部分 $\\lim_{x\\to 0}\\frac{\\sin 2x}{\\tan x}$。",
      "乘除等价无穷小替换：$\\frac{2x}{x} = 2$。",
      "还原自然指数得 $e^2$。"
    ],
    "mistakeTags": [
      "漏写自然常数 e"
    ],
    "relatedFormulaIds": [
      "f-calc-002",
      "f-calc-003"
    ]
  },
  {
    "id": "d-calc-003",
    "subject": "calculus",
    "chapter": "函数极限与连续",
    "type": "choice",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "target",
    "stem": "求极限 $\\lim_{x\\to 0}\\frac{\\cos x - e^{-x^2/2}}{x^4} =$",
    "options": [
      {
        "key": "A",
        "text": "$-\\frac{1}{12}$"
      },
      {
        "key": "B",
        "text": "$\\frac{1}{12}$"
      },
      {
        "key": "C",
        "text": "$-\\frac{1}{24}$"
      },
      {
        "key": "D",
        "text": "$\\frac{1}{8}$"
      }
    ],
    "answer": "A",
    "answerLatex": "-\\frac{1}{12}",
    "hint": "分母为 $x^4$，分子两项均展开到 $x^4$ 项。",
    "solutionSteps": [
      "$\\cos x = 1 - \\frac{x^2}{2} + \\frac{x^4}{24} + o(x^4)$。",
      "$e^{-x^2/2} = 1 - \\frac{x^2}{2} + \\frac{1}{2}\\left(-\\frac{x^2}{2}\\right)^2 + o(x^4) = 1 - \\frac{x^2}{2} + \\frac{x^4}{8} + o(x^4)$。",
      "系数相减：$\\frac{1}{24} - \\frac{1}{8} = \\frac{1-3}{24} = -\\frac{1}{12}$。"
    ],
    "mistakeTags": [
      "泰勒展开阶数不足",
      "符号算错"
    ],
    "relatedFormulaIds": [
      "f-calc-006",
      "f-calc-057"
    ]
  },
  {
    "id": "d-calc-004",
    "subject": "calculus",
    "chapter": "函数极限与连续",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "target",
    "stem": "已知 $\\lim_{x\\to 0}\\frac{e^x - 1 - ax - bx^2}{x^2} = 0$，则 $a + b =$",
    "answer": "3/2",
    "answerLatex": "\\frac{3}{2}",
    "hint": "将 $e^x$ 展开至 $x^2$，令各阶系数全为 0。",
    "solutionSteps": [
      "$e^x - 1 - ax - bx^2 = (1-a)x + \\left(\\frac{1}{2}-b\\right)x^2 + o(x^2)$。",
      "极限为 0 需 $1-a=0$ 且 $\\frac{1}{2}-b=0$。",
      "得 $a=1,\\ b=\\frac{1}{2}$，故 $a+b=\\frac{3}{2}$。"
    ],
    "mistakeTags": [
      "漏令一次项为零"
    ],
    "relatedFormulaIds": [
      "f-calc-006"
    ]
  },
  {
    "id": "d-calc-005",
    "subject": "calculus",
    "chapter": "函数极限与连续",
    "type": "choice",
    "difficulty": 1,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "函数 $f(x)=\\frac{e^{1/x}-1}{e^{1/x}+1}$ 在 $x=0$ 处是（）",
    "options": [
      {
        "key": "A",
        "text": "可去间断点"
      },
      {
        "key": "B",
        "text": "跳跃间断点"
      },
      {
        "key": "C",
        "text": "无穷间断点"
      },
      {
        "key": "D",
        "text": "振荡间断点"
      }
    ],
    "answer": "B",
    "answerLatex": "\\text{跳跃间断点}",
    "hint": "分别计算 $x\\to 0^+$ 与 $x\\to 0^-$ 的单侧极限。",
    "solutionSteps": [
      "$x\\to 0^+$ 时 $e^{1/x}\\to+\\infty$，分子分母同除 $e^{1/x}$ 得 $f(0^+)=1$。",
      "$x\\to 0^-$ 时 $e^{1/x}\\to 0$，得 $f(0^-)=-1$。",
      "左右极限均存在但不相等，故为跳跃间断点。"
    ],
    "mistakeTags": [
      "忽略指数函数左右极限不同"
    ],
    "relatedFormulaIds": [
      "f-calc-010"
    ]
  },
  {
    "id": "d-calc-006",
    "subject": "calculus",
    "chapter": "函数极限与连续",
    "type": "choice",
    "difficulty": 2,
    "examFreq": "A",
    "szuTier": "target",
    "stem": "求数列极限 $\\lim_{n\\to\\infty}\\left(\\frac{1}{n^2+1}+\\frac{2}{n^2+2}+\\cdots+\\frac{n}{n^2+n}\\right) =$",
    "options": [
      {
        "key": "A",
        "text": "$0$"
      },
      {
        "key": "B",
        "text": "$\\frac{1}{2}$"
      },
      {
        "key": "C",
        "text": "$1$"
      },
      {
        "key": "D",
        "text": "$\\ln 2$"
      }
    ],
    "answer": "B",
    "answerLatex": "\\frac{1}{2}",
    "hint": "分母介于 $n^2+1$ 与 $n^2+n$ 之间，用夹逼准则。",
    "solutionSteps": [
      "分子求和 $1+2+\\cdots+n=\\frac{n(n+1)}{2}$。",
      "夹逼得 $\\frac{n(n+1)}{2(n^2+n)} \\le S_n \\le \\frac{n(n+1)}{2(n^2+1)}$。",
      "两端极限均为 $\\frac{1}{2}$。"
    ],
    "mistakeTags": [
      "误套定积分定义"
    ],
    "relatedFormulaIds": [
      "f-calc-007"
    ]
  },
  {
    "id": "d-calc-007",
    "subject": "calculus",
    "chapter": "函数极限与连续",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "求数列极限 $\\lim_{n\\to\\infty}\\frac{1}{n}\\sum_{k=1}^{n}\\frac{1}{1+(k/n)^2} =$",
    "answer": "pi/4",
    "answerLatex": "\\frac{\\pi}{4}",
    "hint": "直接识别为 $[0,1]$ 上的定积分定义。",
    "solutionSteps": [
      "原式 $= \\int_0^1 \\frac{dx}{1+x^2}$。",
      "原函数为 $\\arctan x$，代入得 $\\arctan 1 - \\arctan 0 = \\frac{\\pi}{4}$。"
    ],
    "mistakeTags": [
      "积分上下限写错"
    ],
    "relatedFormulaIds": [
      "f-calc-032"
    ]
  },
  {
    "id": "d-calc-008",
    "subject": "calculus",
    "chapter": "函数极限与连续",
    "type": "choice",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "target",
    "stem": "当 $x\\to 0$ 时，$x - \\arcsin x$ 是 $x^k$ 的同阶无穷小，则 $k =$",
    "options": [
      {
        "key": "A",
        "text": "$1$"
      },
      {
        "key": "B",
        "text": "$2$"
      },
      {
        "key": "C",
        "text": "$3$"
      },
      {
        "key": "D",
        "text": "$4$"
      }
    ],
    "answer": "C",
    "answerLatex": "3",
    "hint": "记住 $\\arcsin x = x + \\frac{x^3}{6} + o(x^3)$。",
    "solutionSteps": [
      "$x - \\arcsin x = -\\frac{1}{6}x^3 + o(x^3)$。",
      "与 $x^3$ 同阶，故 $k=3$。"
    ],
    "mistakeTags": [
      "符号或阶数记混"
    ],
    "relatedFormulaIds": [
      "f-calc-004"
    ]
  },
  {
    "id": "d-calc-009",
    "subject": "calculus",
    "chapter": "函数极限与连续",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "A",
    "szuTier": "target",
    "stem": "求极限 $\\lim_{x\\to+\\infty}\\left(\\sqrt{x^2+2x} - x\\right) =$",
    "answer": "1",
    "answerLatex": "1",
    "hint": "分子有理化。",
    "solutionSteps": [
      "上下同乘 $\\sqrt{x^2+2x}+x$ 得 $\\frac{2x}{\\sqrt{x^2+2x}+x}$。",
      "分子分母同除 $x$（因 $x>0$）得 $\\frac{2}{\\sqrt{1+2/x}+1}\\to 1$。"
    ],
    "mistakeTags": [
      "x趋负无穷时忘记sqrt(x^2)=-x"
    ],
    "relatedFormulaIds": [
      "f-calc-003"
    ]
  },
  {
    "id": "d-calc-010",
    "subject": "calculus",
    "chapter": "函数极限与连续",
    "type": "choice",
    "difficulty": 3,
    "examFreq": "A",
    "szuTier": "sprint",
    "stem": "设 $x_1=1,\\ x_{n+1}=\\frac{1}{2}\\left(x_n+\\frac{3}{x_n}\\right)$，则 $\\lim_{n\\to\\infty}x_n =$",
    "options": [
      {
        "key": "A",
        "text": "$1$"
      },
      {
        "key": "B",
        "text": "$\\sqrt{3}$"
      },
      {
        "key": "C",
        "text": "$2$"
      },
      {
        "key": "D",
        "text": "$3$"
      }
    ],
    "answer": "B",
    "answerLatex": "\\sqrt{3}",
    "hint": "牛顿迭代求平方根格式，先用均值不等式证下界。",
    "solutionSteps": [
      "由 AM-GM，$x_{n+1}\\ge \\sqrt{x_n\\cdot\\frac{3}{x_n}}=\\sqrt{3}$（$n\\ge 1$）。",
      "对 $n\\ge 2$，$x_{n+1}-x_n=\\frac{3-x_n^2}{2x_n}\\le 0$，故从第 2 项起单调递减且有下界 $\\sqrt{3}$。",
      "取极限 $A=\\frac{1}{2}(A+\\frac{3}{A})\\implies A=\\sqrt{3}$。"
    ],
    "mistakeTags": [
      "误从第1项就认为单调递减（x1=1<x2=2）"
    ],
    "relatedFormulaIds": [
      "f-calc-007"
    ]
  },
  {
    "id": "d-calc-011",
    "subject": "calculus",
    "chapter": "一元函数微分学",
    "type": "choice",
    "difficulty": 1,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "设 $f(x)=|x-2|\\sin(x-2)$，则在 $x=2$ 处（）",
    "options": [
      {
        "key": "A",
        "text": "不连续"
      },
      {
        "key": "B",
        "text": "连续但不可导"
      },
      {
        "key": "C",
        "text": "可导且 $f'(2)=0$"
      },
      {
        "key": "D",
        "text": "可导且 $f'(2)=1$"
      }
    ],
    "answer": "C",
    "answerLatex": "\\text{可导且 }f'(2)=0",
    "hint": "套用导数定义算 $\\lim_{x\\to 2}\\frac{f(x)-f(2)}{x-2}$。",
    "solutionSteps": [
      "$f(2)=0$，差商为 $\\frac{|x-2|\\sin(x-2)}{x-2}=\\pm\\sin(x-2)$。",
      "当 $x\\to 2$ 时，有界量 $\\pm 1$ 乘无穷小 $\\sin(x-2)$ 极限为 $0$。",
      "故可导且 $f'(2)=0$。"
    ],
    "mistakeTags": [
      "见到绝对值就武断判不可导"
    ],
    "relatedFormulaIds": [
      "f-calc-012"
    ]
  },
  {
    "id": "d-calc-012",
    "subject": "calculus",
    "chapter": "一元函数微分学",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "参数方程 $\\begin{cases}x=t^2+1\\\\y=t^3-3t\\end{cases}$ 在 $t=1$ 处的 $\\frac{d^2y}{dx^2} =$",
    "answer": "3/2",
    "answerLatex": "\\frac{3}{2}",
    "hint": "套公式 $\\frac{y''x'-y'x''}{(x')^3}$。",
    "solutionSteps": [
      "$x'=2t,\\ x''=2,\\ y'=3t^2-3,\\ y''=6t$。",
      "在 $t=1$ 处：$x'=2,\\ x''=2,\\ y'=0,\\ y''=6$。",
      "$\\frac{d^2y}{dx^2}=\\frac{6\\times 2 - 0\\times 2}{2^3}=\\frac{12}{8}=\\frac{3}{2}$。"
    ],
    "mistakeTags": [
      "分母漏写立方或忘除x'(t)"
    ],
    "relatedFormulaIds": [
      "f-calc-013"
    ]
  },
  {
    "id": "d-calc-013",
    "subject": "calculus",
    "chapter": "一元函数微分学",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "A",
    "szuTier": "target",
    "stem": "设 $f(x)=x^2 e^{3x}$，则 $f^{(5)}(0) =$",
    "answer": "540",
    "answerLatex": "540",
    "hint": "用麦克劳林展开找 $x^5$ 系数，再乘 $5!$。",
    "solutionSteps": [
      "$x^2 e^{3x} = x^2\\sum_{n=0}^\\infty\\frac{3^n x^n}{n!}$，取 $n=3$ 得 $x^5$ 系数为 $\\frac{3^3}{3!}=\\frac{27}{6}=\\frac{9}{2}$。",
      "$f^{(5)}(0)=5!\\cdot\\frac{9}{2}=120\\times\\frac{9}{2}=540$。"
    ],
    "mistakeTags": [
      "忘记乘5!"
    ],
    "relatedFormulaIds": [
      "f-calc-015"
    ]
  },
  {
    "id": "d-calc-014",
    "subject": "calculus",
    "chapter": "一元函数微分学",
    "type": "choice",
    "difficulty": 1,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "曲线 $y = \\frac{x^2+1}{x-1}$ 的渐近线条数为（）",
    "options": [
      {
        "key": "A",
        "text": "0 条"
      },
      {
        "key": "B",
        "text": "1 条"
      },
      {
        "key": "C",
        "text": "2 条"
      },
      {
        "key": "D",
        "text": "3 条"
      }
    ],
    "answer": "C",
    "answerLatex": "\\text{2 条}",
    "hint": "分别检查铅直渐近线、水平渐近线与斜渐近线。",
    "solutionSteps": [
      "$x=1$ 为无穷间断点，得铅直渐近线 $x=1$。",
      "做多项式除法：$y = x + 1 + \\frac{2}{x-1}$。",
      "故 $x\\to\\pm\\infty$ 均有同一条斜渐近线 $y=x+1$，共 2 条。"
    ],
    "mistakeTags": [
      "误把x→+∞与x→-∞的同一斜渐近线算成两条"
    ],
    "relatedFormulaIds": [
      "f-calc-021"
    ]
  },
  {
    "id": "d-calc-015",
    "subject": "calculus",
    "chapter": "一元函数微分学",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "target",
    "stem": "曲线 $y = x\\arctan x$ 在 $x\\to+\\infty$ 方向的斜渐近线方程为",
    "answer": "y=pi/2*x-1",
    "answerLatex": "y=\\frac{\\pi}{2}x-1",
    "hint": "分别求 $k=\\lim y/x$ 与 $b=\\lim(y-kx)$。",
    "solutionSteps": [
      "$k=\\lim_{x\\to+\\infty}\\arctan x = \\frac{\\pi}{2}$。",
      "$b=\\lim_{x\\to+\\infty}x\\left(\\arctan x-\\frac{\\pi}{2}\\right)=\\lim_{x\\to+\\infty}\\frac{\\arctan x-\\frac{\\pi}{2}}{1/x}$。",
      "洛必达得 $\\lim\\frac{1/(1+x^2)}{-1/x^2}=-1$，故 $y=\\frac{\\pi}{2}x-1$。"
    ],
    "mistakeTags": [
      "误把截距 b 算成 0"
    ],
    "relatedFormulaIds": [
      "f-calc-021"
    ]
  },
  {
    "id": "d-calc-016",
    "subject": "calculus",
    "chapter": "一元函数微分学",
    "type": "choice",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "函数 $f(x)=(x-1)(x-2)^2(x-3)^3$ 的极值点个数为（）",
    "options": [
      {
        "key": "A",
        "text": "1 个"
      },
      {
        "key": "B",
        "text": "2 个"
      },
      {
        "key": "C",
        "text": "3 个"
      },
      {
        "key": "D",
        "text": "4 个"
      }
    ],
    "answer": "C",
    "answerLatex": "\\text{3 个}",
    "hint": "穿针引线法看 $f'(x)$ 或用多项式重根性质。",
    "solutionSteps": [
      "三次函数？不，共 6 次多项式，$f(x)$ 在 $1,2,3$ 处符号变化：$(-\\infty,1)$ 正，$(1,2)$ 负，$(2,3)$ 负，$(3,+\\infty)$ 正。",
      "在 $(1,2)$ 上连续且端点为 0、内部为负，必有极小值点；在 $x=2$ 处取局部极大值 $0$！",
      "在 $(2,3)$ 上内部为负、端点为 0，必有极小值点。故 $x=2$ 左右皆负且 $f(2)=0$ 是极大值；$(1,2)$ 内极小，$(2,3)$ 内极小，共 3 个极值点。"
    ],
    "mistakeTags": [
      "漏数端点重根x=2处的局部极大值"
    ],
    "relatedFormulaIds": [
      "f-calc-020"
    ]
  },
  {
    "id": "d-calc-017",
    "subject": "calculus",
    "chapter": "一元函数微分学",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "B",
    "math1Exclusive": true,
    "szuTier": "target",
    "stem": "曲线 $y=\\ln x$ 在点 $(1,0)$ 处的曲率半径 $R =$",
    "answer": "2sqrt(2)",
    "answerLatex": "2\\sqrt{2}",
    "hint": "套用曲率半径公式 $R=\\frac{(1+y'^2)^{3/2}}{|y''|}$。",
    "solutionSteps": [
      "$y'=\\frac{1}{x}\\Rightarrow y'(1)=1$；$y''=-\\frac{1}{x^2}\\Rightarrow y''(1)=-1$。",
      "$R=\\frac{(1+1^2)^{3/2}}{|-1|}=2^{3/2}=2\\sqrt{2}$。"
    ],
    "mistakeTags": [
      "分子分母写反（算出曲率K而非半径R）"
    ],
    "relatedFormulaIds": [
      "f-calc-022"
    ]
  },
  {
    "id": "d-calc-018",
    "subject": "calculus",
    "chapter": "一元函数微分学",
    "type": "choice",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "已知 $f'(x_0)=3$，则 $\\lim_{h\\to 0}\\frac{f(x_0+2h)-f(x_0-h)}{h} =$",
    "options": [
      {
        "key": "A",
        "text": "3"
      },
      {
        "key": "B",
        "text": "6"
      },
      {
        "key": "C",
        "text": "9"
      },
      {
        "key": "D",
        "text": "1"
      }
    ],
    "answer": "C",
    "answerLatex": "\\text{9}",
    "hint": "在分子中同时减 $f(x_0)$ 并加 $f(x_0)$ 拆成两个标准导数定义。",
    "solutionSteps": [
      "原式 $=2\\lim\\frac{f(x_0+2h)-f(x_0)}{2h}+\\lim\\frac{f(x_0-h)-f(x_0)}{-h}$。",
      "$=2f'(x_0)+f'(x_0)=3\\times 3=9$。"
    ],
    "mistakeTags": [
      "负号弄错算成2-1=1"
    ],
    "relatedFormulaIds": [
      "f-calc-012"
    ]
  },
  {
    "id": "d-calc-019",
    "subject": "calculus",
    "chapter": "一元函数微分学",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "A",
    "szuTier": "target",
    "stem": "设 $y = x^{\\sin x}\\ (x>0)$，则 $y'(\\pi/2) =$",
    "answer": "1",
    "answerLatex": "1",
    "hint": "对数求导法：$\\ln y = \\sin x\\ln x$。",
    "solutionSteps": [
      "$y' = x^{\\sin x}\\left(\\cos x\\ln x + \\frac{\\sin x}{x}\\right)$。",
      "代入 $x=\\frac{\\pi}{2}$：$\\cos\\frac{\\pi}{2}=0,\\ \\sin\\frac{\\pi}{2}=1$，得 $y'(\\frac{\\pi}{2})=\\frac{\\pi}{2}\\cdot\\frac{2}{\\pi}=1$！"
    ],
    "mistakeTags": [
      "算错π/2除以π/2"
    ],
    "relatedFormulaIds": [
      "f-calc-045"
    ]
  },
  {
    "id": "d-calc-020",
    "subject": "calculus",
    "chapter": "微分中值定理",
    "type": "guided",
    "difficulty": 3,
    "examFreq": "S",
    "szuTier": "target",
    "stem": "设 $f(x)$ 在 $[0,1]$ 连续、$(0,1)$ 可导，且 $f(0)=0,\\ f(1)=1$。证明：存在 $\\xi\\in(0,1)$ 使 $f'(\\xi) + \\frac{f(\\xi)}{\\xi} = \\frac{1}{\\xi}$。",
    "answer": "构造 F(x)=x f(x)-x",
    "answerLatex": "F(x)=x f(x)-x",
    "hint": "先同乘 $\\xi$ 去分母，再把 $1$ 移到左侧凑乘积求导。",
    "solutionSteps": [
      "去分母移项得 $\\xi f'(\\xi) + f(\\xi) - 1 = 0$。",
      "识别左端恰为 $[x f(x) - x]'$。",
      "令 $F(x)=x f(x)-x$，验证 $F(0)=0$ 且 $F(1)=1\\cdot 1 - 1 = 0$。",
      "由罗尔定理，存在 $\\xi\\in(0,1)$ 使 $F'(\\xi)=0$，即得证。"
    ],
    "mistakeTags": [
      "未先去分母就直接硬凑原函数"
    ],
    "relatedFormulaIds": [
      "f-calc-016"
    ]
  },
  {
    "id": "d-calc-021",
    "subject": "calculus",
    "chapter": "微分中值定理",
    "type": "guided",
    "difficulty": 3,
    "examFreq": "A",
    "szuTier": "sprint",
    "stem": "设 $f(x)$ 在 $[0,1]$ 上二阶可导，$f(0)=f(1)=0$，且 $|f''(x)|\\le M$。证明：$\\left|f\\left(\\frac{1}{2}\\right)\\right|\\le \\frac{M}{8}$。",
    "answer": "在 x=1/2 处二阶泰勒展开",
    "answerLatex": "\\left|f\\left(\\frac{1}{2}\\right)\\right|\\le\\frac{M}{8}",
    "hint": "在 $x_0=\\frac{1}{2}$ 处展开至二阶并分别代入 $x=0$ 与 $x=1$。",
    "solutionSteps": [
      "$0=f(0)=f(\\tfrac{1}{2})-\\tfrac{1}{2}f'(\\tfrac{1}{2})+\\tfrac{1}{8}f''(\\xi_1)$。",
      "$0=f(1)=f(\\tfrac{1}{2})+\\tfrac{1}{2}f'(\\tfrac{1}{2})+\\tfrac{1}{8}f''(\\xi_2)$。",
      "两式相加得 $2f(\\tfrac{1}{2})=-\\tfrac{1}{8}[f''(\\xi_1)+f''(\\xi_2)]$。",
      "取绝对值放缩：$\\left|f(\\tfrac{1}{2})\\right|\\le \\tfrac{1}{16}(M+M)=\\tfrac{M}{8}$。"
    ],
    "mistakeTags": [
      "展开点错选在0或1导致无法消去f'(1/2)"
    ],
    "relatedFormulaIds": [
      "f-calc-019"
    ]
  },
  {
    "id": "d-calc-022",
    "subject": "calculus",
    "chapter": "一元函数积分学",
    "type": "choice",
    "difficulty": 1,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "计算定积分 $\\int_0^{\\pi/2}\\sin^5 x\\,dx =$",
    "options": [
      {
        "key": "A",
        "text": "$\\frac{8}{15}$"
      },
      {
        "key": "B",
        "text": "$\\frac{4}{15}$"
      },
      {
        "key": "C",
        "text": "$\\frac{3\\pi}{16}$"
      },
      {
        "key": "D",
        "text": "$\\frac{8\\pi}{15}$"
      }
    ],
    "answer": "A",
    "answerLatex": "\\frac{8}{15}",
    "hint": "直接套用点火公式（Wallis 公式），奇数乘 1。",
    "solutionSteps": [
      "$\\int_0^{\\pi/2}\\sin^5 x\\,dx = \\frac{4}{5}\\cdot\\frac{2}{3}\\cdot 1 = \\frac{8}{15}$。"
    ],
    "mistakeTags": [
      "奇数次幂误乘π/2"
    ],
    "relatedFormulaIds": [
      "f-calc-026"
    ]
  },
  {
    "id": "d-calc-023",
    "subject": "calculus",
    "chapter": "一元函数积分学",
    "type": "blank",
    "difficulty": 1,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "计算不定积分 $\\int \\frac{dx}{x^2+4x+13} =$",
    "answer": "(1/3)arctan((x+2)/3)+C",
    "answerLatex": "\\frac{1}{3}\\arctan\\frac{x+2}{3}+C",
    "hint": "分母配方成 $(x+2)^2 + 3^2$。",
    "solutionSteps": [
      "$x^2+4x+13 = (x+2)^2 + 9$。",
      "套公式 $\\int\\frac{du}{u^2+a^2}=\\frac{1}{a}\\arctan\\frac{u}{a}+C$，得 $\\frac{1}{3}\\arctan\\frac{x+2}{3}+C$。"
    ],
    "mistakeTags": [
      "漏写前置系数1/3或常数C"
    ],
    "relatedFormulaIds": [
      "f-calc-023"
    ]
  },
  {
    "id": "d-calc-024",
    "subject": "calculus",
    "chapter": "一元函数积分学",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "计算定积分 $\\int_0^{\\pi/2}\\frac{\\sqrt{\\sin x}}{\\sqrt{\\sin x}+\\sqrt{\\cos x}}\\,dx =$",
    "answer": "pi/4",
    "answerLatex": "\\frac{\\pi}{4}",
    "hint": "区间再现 $t=\\frac{\\pi}{2}-x$ 后相加。",
    "solutionSteps": [
      "设原积分为 $I$，换元得 $I=\\int_0^{\\pi/2}\\frac{\\sqrt{\\cos x}}{\\sqrt{\\cos x}+\\sqrt{\\sin x}}\\,dx$。",
      "两式相加得 $2I=\\int_0^{\\pi/2} 1\\,dx = \\frac{\\pi}{2}\\implies I=\\frac{\\pi}{4}$。"
    ],
    "mistakeTags": [
      "忘记除以2"
    ],
    "relatedFormulaIds": [
      "f-calc-027"
    ]
  },
  {
    "id": "d-calc-025",
    "subject": "calculus",
    "chapter": "一元函数积分学",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "计算定积分 $\\int_{-\\pi}^{\\pi}\\left(x^3\\cos x + \\sin^2 x\\right)\\,dx =$",
    "answer": "pi",
    "answerLatex": "\\pi",
    "hint": "对称区间先去奇留偶。",
    "solutionSteps": [
      "$x^3\\cos x$ 为奇函数，在 $[-\\pi,\\pi]$ 积分为 $0$。",
      "$\\int_{-\\pi}^\\pi\\sin^2 x\\,dx = 2\\int_0^\\pi\\frac{1-\\cos 2x}{2}\\,dx = \\pi$。"
    ],
    "mistakeTags": [
      "二倍角公式系数算错"
    ],
    "relatedFormulaIds": [
      "f-calc-042"
    ]
  },
  {
    "id": "d-calc-026",
    "subject": "calculus",
    "chapter": "一元函数积分学",
    "type": "choice",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "设 $F(x)=\\int_0^{x^2}\\sin t\\,dt$，则 $F'(x) =$",
    "options": [
      {
        "key": "A",
        "text": "$\\sin(x^2)$"
      },
      {
        "key": "B",
        "text": "$2x\\sin(x^2)$"
      },
      {
        "key": "C",
        "text": "$-\\cos(x^2)$"
      },
      {
        "key": "D",
        "text": "$2x\\cos(x^2)$"
      }
    ],
    "answer": "B",
    "answerLatex": "2x\\sin(x^2)",
    "hint": "变限积分求导别忘乘上限的导数 $(x^2)'=2x$。",
    "solutionSteps": [
      "$F'(x)=\\sin(x^2)\\cdot (x^2)' = 2x\\sin(x^2)$。"
    ],
    "mistakeTags": [
      "漏乘内层上限导数2x"
    ],
    "relatedFormulaIds": [
      "f-calc-025"
    ]
  },
  {
    "id": "d-calc-027",
    "subject": "calculus",
    "chapter": "一元函数积分学",
    "type": "choice",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "反常积分 $\\int_0^{+\\infty}\\frac{\\ln(1+x)}{x^p}\\,dx$ 收敛的充要条件是（）",
    "options": [
      {
        "key": "A",
        "text": "$p > 1$"
      },
      {
        "key": "B",
        "text": "$p < 2$"
      },
      {
        "key": "C",
        "text": "$1 < p < 2$"
      },
      {
        "key": "D",
        "text": "$0 < p < 1$"
      }
    ],
    "answer": "C",
    "answerLatex": "1 < p < 2",
    "hint": "拆成 $\\int_0^1 + \\int_1^{+\\infty}$ 两段分别判别。",
    "solutionSteps": [
      "$x\\to 0^+$ 时 $\\frac{\\ln(1+x)}{x^p}\\sim \\frac{1}{x^{p-1}}$，收敛需 $p-1<1\\implies p<2$。",
      "$x\\to+\\infty$ 时对数增长慢于任意正幂 $x^\\varepsilon$，收敛需 $p>1$。",
      "取交集得 $1 < p < 2$。"
    ],
    "mistakeTags": [
      "只判断了一端导致多选"
    ],
    "relatedFormulaIds": [
      "f-calc-029"
    ]
  },
  {
    "id": "d-calc-028",
    "subject": "calculus",
    "chapter": "一元函数积分学",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "target",
    "stem": "计算反常积分 $\\int_0^{+\\infty} x^2 e^{-x}\\,dx =$",
    "answer": "2",
    "answerLatex": "2",
    "hint": "直接认出 Gamma 函数 $\\Gamma(3) = 2!$。",
    "solutionSteps": [
      "套用 $\\Gamma(s)=\\int_0^{+\\infty}x^{s-1}e^{-x}\\,dx$，此处 $s=3$。",
      "$\\Gamma(3)=2!=2$。"
    ],
    "mistakeTags": [
      "两次分部积分符号弄错"
    ],
    "relatedFormulaIds": [
      "f-calc-029"
    ]
  },
  {
    "id": "d-calc-029",
    "subject": "calculus",
    "chapter": "一元函数积分学",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "曲线 $y=x^2$ 与 $y=x$ 所围平面图形绕 $x$ 轴旋转一周的体积 $V =$",
    "answer": "2pi/15",
    "answerLatex": "\\frac{2\\pi}{15}",
    "hint": "圆片法：$\\pi\\int_0^1 (x^2 - x^4)\\,dx$。",
    "solutionSteps": [
      "交点为 $(0,0)$ 与 $(1,1)$，区间上 $x\\ge x^2$。",
      "$V=\\pi\\int_0^1\\left[x^2-(x^2)^2\\right]dx=\\pi\\left(\\frac{1}{3}-\\frac{1}{5}\\right)=\\frac{2\\pi}{15}$。"
    ],
    "mistakeTags": [
      "误写为π(x-x^2)^2"
    ],
    "relatedFormulaIds": [
      "f-calc-030"
    ]
  },
  {
    "id": "d-calc-030",
    "subject": "calculus",
    "chapter": "一元函数积分学",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "A",
    "szuTier": "target",
    "stem": "计算 $\\int_0^1 x e^{2x}\\,dx =$",
    "answer": "(e^2+1)/4",
    "answerLatex": "\\frac{e^2+1}{4}",
    "hint": "分部积分凑 $d(e^{2x}/2)$。",
    "solutionSteps": [
      "原式 $=\\left.\\frac{x}{2}e^{2x}\\right|_0^1 - \\frac{1}{2}\\int_0^1 e^{2x}\\,dx$。",
      "$=\\frac{e^2}{2} - \\frac{1}{4}(e^2 - 1) = \\frac{e^2+1}{4}$。"
    ],
    "mistakeTags": [
      "下限x=0处e^0=1漏减"
    ],
    "relatedFormulaIds": [
      "f-calc-024"
    ]
  },
  {
    "id": "d-calc-031",
    "subject": "calculus",
    "chapter": "常微分方程",
    "type": "choice",
    "difficulty": 1,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "微分方程 $y' + \\frac{2}{x}y = 3\\ (x>0)$ 满足 $y(1)=2$ 的特解为（）",
    "options": [
      {
        "key": "A",
        "text": "$y = x + \\frac{1}{x^2}$"
      },
      {
        "key": "B",
        "text": "$y = x + \\frac{1}{x}$"
      },
      {
        "key": "C",
        "text": "$y = 3x - \\frac{1}{x^2}$"
      },
      {
        "key": "D",
        "text": "$y = x^2 + \\frac{1}{x}$"
      }
    ],
    "answer": "A",
    "answerLatex": "y = x + \\frac{1}{x^2}",
    "hint": "积分因子 $\\mu(x) = e^{\\int \\frac{2}{x}dx} = x^2$。",
    "solutionSteps": [
      "两边同乘 $x^2$ 得 $(x^2 y)' = 3x^2$。",
      "积分得 $x^2 y = x^3 + C$，代入 $y(1)=2$ 得 $C=1$。",
      "故 $y = x + \\frac{1}{x^2}$。"
    ],
    "mistakeTags": [
      "积分因子少算平方"
    ],
    "relatedFormulaIds": [
      "f-calc-033"
    ]
  },
  {
    "id": "d-calc-032",
    "subject": "calculus",
    "chapter": "常微分方程",
    "type": "choice",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "二阶非齐次微分方程 $y'' - 4y' + 4y = x e^{2x}$ 的特解形式应设为（）",
    "options": [
      {
        "key": "A",
        "text": "$(ax+b)e^{2x}$"
      },
      {
        "key": "B",
        "text": "$x(ax+b)e^{2x}$"
      },
      {
        "key": "C",
        "text": "$x^2(ax+b)e^{2x}$"
      },
      {
        "key": "D",
        "text": "$ax^2 e^{2x}$"
      }
    ],
    "answer": "C",
    "answerLatex": "x^2(ax+b)e^{2x}",
    "hint": "先解特征方程 $(r-2)^2=0$ 看 $\\lambda=2$ 是几重根。",
    "solutionSteps": [
      "特征根 $r_1=r_2=2$ 为二重根。",
      "右端 $\\lambda=2$，故共振乘数 $k=2$。",
      "一次多项式需设满 $(ax+b)$，合为 $x^2(ax+b)e^{2x}$。"
    ],
    "mistakeTags": [
      "漏设常数项b或错判重数k=1"
    ],
    "relatedFormulaIds": [
      "f-calc-037"
    ]
  },
  {
    "id": "d-calc-033",
    "subject": "calculus",
    "chapter": "常微分方程",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "target",
    "stem": "已知 $y_1=e^x,\\ y_2=e^{2x},\\ y_3=x$ 是某二阶常系数非齐次线性方程的三个特解，若通解为 $y=x+C_1(e^x-x)+C_2(e^{2x}-x)$，则 $y_1+2y_2-2y_3$ 是（）",
    "answer": "非齐次方程的解",
    "answerLatex": "\\text{非齐次方程的解}",
    "hint": "检查线性组合系数之和 $1+2-2$。",
    "solutionSteps": [
      "系数和 $1 + 2 + (-2) = 1$。",
      "由解的结构定理，系数和为 $1$ 时仍为非齐次方程的解。"
    ],
    "mistakeTags": [
      "和系数和为0的齐次解记混"
    ],
    "relatedFormulaIds": [
      "f-calc-040"
    ]
  },
  {
    "id": "d-calc-034",
    "subject": "calculus",
    "chapter": "常微分方程",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "A",
    "math1Exclusive": true,
    "szuTier": "target",
    "stem": "欧拉方程 $x^2y'' - 2xy' + 2y = 0\\ (x>0)$ 的通解为",
    "answer": "C1x+C2x^2",
    "answerLatex": "C_1 x + C_2 x^2",
    "hint": "设 $y=x^r$ 得特征方程 $r(r-1)-2r+2=0$。",
    "solutionSteps": [
      "化简得 $r^2-3r+2=0\\implies r_1=1,\\ r_2=2$。",
      "通解为 $y = C_1 x + C_2 x^2$。"
    ],
    "mistakeTags": [
      "误套常系数方程写成e^x和e^{2x}"
    ],
    "relatedFormulaIds": [
      "f-calc-038"
    ]
  },
  {
    "id": "d-calc-035",
    "subject": "calculus",
    "chapter": "常微分方程",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "A",
    "szuTier": "target",
    "stem": "若 $y=f(x)$ 满足 $f(x) = 1 + \\int_0^x (x-t)f(t)\\,dt$，则 $f(x) =$",
    "answer": "cosh x",
    "answerLatex": "\\frac{e^x+e^{-x}}{2}",
    "hint": "提初值后连续求导两次化成二阶常系数方程。",
    "solutionSteps": [
      "代 $x=0$ 得 $f(0)=1$。",
      "一次求导 $f'(x)=\\int_0^x f(t)\\,dt$，得 $f'(0)=0$。",
      "二次求导 $f''(x)=f(x)$，特征根 $\\pm 1$，结合初值解得 $f(x)=\\frac{e^x+e^{-x}}{2}$。"
    ],
    "mistakeTags": [
      "忘记提取f'(0)=0初值"
    ],
    "relatedFormulaIds": [
      "f-calc-025",
      "f-calc-036"
    ]
  },
  {
    "id": "d-calc-036",
    "subject": "calculus",
    "chapter": "一元函数积分学",
    "type": "choice",
    "difficulty": 2,
    "examFreq": "A",
    "szuTier": "target",
    "stem": "求极限 $\\lim_{x\\to 0}\\frac{\\int_0^x t\\ln(1+t)\\,dt}{x^3} =$",
    "options": [
      {
        "key": "A",
        "text": "$\\frac{1}{6}$"
      },
      {
        "key": "B",
        "text": "$\\frac{1}{3}$"
      },
      {
        "key": "C",
        "text": "$\\frac{1}{2}$"
      },
      {
        "key": "D",
        "text": "$1$"
      }
    ],
    "answer": "B",
    "answerLatex": "\\frac{1}{3}",
    "hint": "洛必达一次再用等价无穷小 $\\ln(1+x)\\sim x$。",
    "solutionSteps": [
      "分子求导得 $x\\ln(1+x)\\sim x^2$。",
      "分母求导得 $3x^2$，比值极限为 $\\frac{1}{3}$。"
    ],
    "mistakeTags": [
      "忘记对分母x^3求导"
    ],
    "relatedFormulaIds": [
      "f-calc-025",
      "f-calc-003"
    ]
  },
  {
    "id": "d-calc-037",
    "subject": "calculus",
    "chapter": "一元函数微分学",
    "type": "choice",
    "difficulty": 3,
    "examFreq": "A",
    "szuTier": "sprint",
    "stem": "设 $f(x)$ 在 $x=0$ 的某邻域内二阶连续可导，且 $\\lim_{x\\to 0}\\frac{f(x)}{x^2}=1$，则（）",
    "options": [
      {
        "key": "A",
        "text": "$f(0)=0$ 且 $f'(0)=0$，无法确定 $x=0$ 是否为极值点"
      },
      {
        "key": "B",
        "text": "$x=0$ 是 $f(x)$ 的极大值点"
      },
      {
        "key": "C",
        "text": "$x=0$ 是 $f(x)$ 的极小值点"
      },
      {
        "key": "D",
        "text": "$x=0$ 是拐点横坐标"
      }
    ],
    "answer": "C",
    "answerLatex": "x=0\\text{ 是 }f(x)\\text{ 的极小值点}",
    "hint": "由极限保号性知 $x\\neq 0$ 附近 $f(x)>0$，且 $f(0)=0$。",
    "solutionSteps": [
      "分母 $x^2\\to 0$ 且极限存在 $\\implies f(0)=0$。",
      "在 $0$ 的去心邻域内 $\\frac{f(x)}{x^2}>0\\implies f(x)>0=f(0)$。",
      "直接由极值定义知 $x=0$ 为极小值点（且 $f''(0)=2$）。"
    ],
    "mistakeTags": [
      "被“无法确定”干扰"
    ],
    "relatedFormulaIds": [
      "f-calc-020"
    ]
  },
  {
    "id": "d-calc-038",
    "subject": "calculus",
    "chapter": "一元函数积分学",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "A",
    "szuTier": "target",
    "stem": "设 $f(x)$ 连续且满足 $f(x) = \\sin x + \\int_0^{\\pi/2} f(t)\\,dt$，则 $f(x) =$",
    "answer": "sin x + 2/(2-pi)",
    "answerLatex": "\\sin x + \\frac{2}{2-\\pi}",
    "hint": "定积分是常数 $A$，先设 $A=\\int_0^{\\pi/2}f(t)\\,dt$！",
    "solutionSteps": [
      "设 $A=\\int_0^{\\pi/2}f(t)\\,dt$，则 $f(x)=\\sin x + A$。",
      "代回积分：$A=\\int_0^{\\pi/2}(\\sin t + A)\\,dt = 1 + \\frac{\\pi}{2}A$。",
      "解得 $A = \\frac{2}{2-\\pi}$，故 $f(x)=\\sin x + \\frac{2}{2-\\pi}$。"
    ],
    "mistakeTags": [
      "把定积分误当变限积分求导"
    ],
    "relatedFormulaIds": [
      "f-calc-028"
    ]
  },
  {
    "id": "d-calc-039",
    "subject": "calculus",
    "chapter": "常微分方程",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "A",
    "szuTier": "target",
    "stem": "伯努利方程 $y' + y = y^2$ 满足 $y(0)=\\frac{1}{2}$ 的特解为",
    "answer": "1/(1+e^x)",
    "answerLatex": "y=\\frac{1}{1+e^x}",
    "hint": "令 $z=y^{-1}$ 转化为一阶线性方程。",
    "solutionSteps": [
      "同除 $y^2$ 并令 $z=y^{-1}$ 得 $-z'+z=1$，即 $z'-z=-1$。",
      "解得 $z = 1 + Ce^x$，由 $z(0)=2$ 得 $C=1$。",
      "还原得 $y = \\frac{1}{1+e^x}$。"
    ],
    "mistakeTags": [
      "伯努利变换漏掉负号"
    ],
    "relatedFormulaIds": [
      "f-calc-034"
    ]
  },
  {
    "id": "d-calc-040",
    "subject": "calculus",
    "chapter": "一元函数积分学",
    "type": "choice",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "计算定积分 $\\int_0^{\\pi} x\\sin x\\,dx =$",
    "options": [
      {
        "key": "A",
        "text": "$0$"
      },
      {
        "key": "B",
        "text": "$\\frac{\\pi}{2}$"
      },
      {
        "key": "C",
        "text": "$\\pi$"
      },
      {
        "key": "D",
        "text": "$2\\pi$"
      }
    ],
    "answer": "C",
    "answerLatex": "\\pi",
    "hint": "用区间再现脱去 $x$，或直接分部积分。",
    "solutionSteps": [
      "$\\int_0^\\pi x\\sin x\\,dx = \\frac{\\pi}{2}\\int_0^\\pi\\sin x\\,dx = \\frac{\\pi}{2}\\cdot 2 = \\pi$。"
    ],
    "mistakeTags": [
      "分部积分符号写反算出-π"
    ],
    "relatedFormulaIds": [
      "f-calc-027"
    ]
  },
  {
    "id": "d-calc-041",
    "subject": "calculus",
    "chapter": "一元函数微分学",
    "type": "blank",
    "difficulty": 1,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "曲线 $y=e^{2x}$ 在点 $(0,1)$ 处的法线方程为",
    "answer": "x+2y-2=0",
    "answerLatex": "x+2y-2=0",
    "hint": "法线斜率为切线斜率的负倒数。",
    "solutionSteps": [
      "$y'=2e^{2x}\\implies y'(0)=2$。",
      "法线斜率为 $-\\frac{1}{2}$，方程 $y-1=-\\frac{1}{2}(x-0)$，整理为 $x+2y-2=0$。"
    ],
    "mistakeTags": [
      "误把切线方程当法线方程"
    ],
    "relatedFormulaIds": [
      "f-calc-041"
    ]
  },
  {
    "id": "d-calc-042",
    "subject": "calculus",
    "chapter": "函数极限与连续",
    "type": "choice",
    "difficulty": 2,
    "examFreq": "A",
    "szuTier": "target",
    "stem": "极限 $\\lim_{n\\to\\infty}\\frac{\\sqrt[n]{n!}}{n} =$",
    "options": [
      {
        "key": "A",
        "text": "$0$"
      },
      {
        "key": "B",
        "text": "$\\frac{1}{e}$"
      },
      {
        "key": "C",
        "text": "$1$"
      },
      {
        "key": "D",
        "text": "$e$"
      }
    ],
    "answer": "B",
    "answerLatex": "\\frac{1}{e}",
    "hint": "取对数转化为 $[0,1]$ 上 $\\ln x$ 的定积分！",
    "solutionSteps": [
      "$\\ln\\frac{\\sqrt[n]{n!}}{n} = \\frac{1}{n}\\sum_{k=1}^n \\ln\\frac{k}{n} \\to \\int_0^1 \\ln x\\,dx$。",
      "$\\int_0^1\\ln x\\,dx = (x\\ln x - x)\\Big|_0^1 = -1$。",
      "故原极限 $= e^{-1} = \\frac{1}{e}$。"
    ],
    "mistakeTags": [
      "忘记指数还原写成-1"
    ],
    "relatedFormulaIds": [
      "f-calc-059",
      "f-calc-032"
    ]
  },
  {
    "id": "d-calc-043",
    "subject": "calculus",
    "chapter": "一元函数积分学",
    "type": "choice",
    "difficulty": 2,
    "examFreq": "A",
    "szuTier": "target",
    "stem": "在下列函数中，在 $[-1,1]$ 上存在原函数但不是初等函数，或在 $[-1,1]$ 上**不存在**原函数的是（）",
    "options": [
      {
        "key": "A",
        "text": "$e^{-x^2}$"
      },
      {
        "key": "B",
        "text": "$\\operatorname{sgn}(x)$"
      },
      {
        "key": "C",
        "text": "$|x|$"
      },
      {
        "key": "D",
        "text": "$\\frac{\\sin x}{x}\\ (x=0\\text{ 处补 }1)$"
      }
    ],
    "answer": "B",
    "answerLatex": "\\operatorname{sgn}(x)",
    "hint": "达布定理：含第一类间断点的函数必无原函数。",
    "solutionSteps": [
      "$e^{-x^2}$、$|x|$、补定义后的 $\\frac{\\sin x}{x}$ 均在 $[-1,1]$ 上连续，必有原函数。",
      "$\\operatorname{sgn}(x)$ 在 $x=0$ 处有跳跃间断点，必无原函数。"
    ],
    "mistakeTags": [
      "误以为e^{-x^2}原函数写不出初等形式就是无原函数"
    ],
    "relatedFormulaIds": [
      "f-calc-054"
    ]
  },
  {
    "id": "d-calc-044",
    "subject": "calculus",
    "chapter": "常微分方程",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "A",
    "math1Exclusive": true,
    "szuTier": "target",
    "stem": "全微分方程 $(2x+y)\\,dx + (x+2y)\\,dy = 0$ 过点 $(1,0)$ 的特解为",
    "answer": "x^2+xy+y^2=1",
    "answerLatex": "x^2+xy+y^2=1",
    "hint": "直接凑全微分 $d(x^2+xy+y^2)=0$。",
    "solutionSteps": [
      "验 $P_y=1=Q_x$，为全微分方程。",
      "凑得 $d(x^2+xy+y^2)=0\\implies x^2+xy+y^2=C$。",
      "代入 $(1,0)$ 得 $C=1$。"
    ],
    "mistakeTags": [
      "忘记代入初值定常数C"
    ],
    "relatedFormulaIds": [
      "f-calc-035"
    ]
  }
];
