export const drillsCalc2 = [
  {
    "id": "d-calc-045",
    "subject": "calculus",
    "chapter": "空间解析几何",
    "type": "blank",
    "difficulty": 1,
    "examFreq": "A",
    "math1Exclusive": true,
    "szuTier": "must",
    "stem": "点 $P(2,-1,3)$ 到平面 $2x + 2y - z + 4 = 0$ 的距离 $d =$",
    "answer": "1",
    "answerLatex": "1",
    "hint": "套点到平面距离公式 $\\frac{|Ax_0+By_0+Cz_0+D|}{\\sqrt{A^2+B^2+C^2}}$。",
    "solutionSteps": [
      "分子 $=|2(2)+2(-1)-3+4|=|4-2-3+4|=3$。",
      "分母 $=\\sqrt{4+4+1}=3$，故 $d=\\frac{3}{3}=1$。"
    ],
    "mistakeTags": [
      "忘记带常数项D"
    ],
    "relatedFormulaIds": [
      "f-calc-062"
    ]
  },
  {
    "id": "d-calc-046",
    "subject": "calculus",
    "chapter": "空间解析几何",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "math1Exclusive": true,
    "szuTier": "must",
    "stem": "曲面 $z = x^2 + 2y^2$ 在点 $(1,1,3)$ 处的切平面方程为",
    "answer": "2x+4y-z-3=0",
    "answerLatex": "2x+4y-z-3=0",
    "hint": "法向量 $\\vec{n}=(z_x, z_y, -1)$。",
    "solutionSteps": [
      "$z_x=2x=2,\\ z_y=4y=4$，故 $\\vec{n}=(2,4,-1)$。",
      "切平面：$2(x-1)+4(y-1)-(z-3)=0$，整理得 $2x+4y-z-3=0$。"
    ],
    "mistakeTags": [
      "法向量第三个分量错写为+1"
    ],
    "relatedFormulaIds": [
      "f-calc-064"
    ]
  },
  {
    "id": "d-calc-047",
    "subject": "calculus",
    "chapter": "空间解析几何",
    "type": "choice",
    "difficulty": 1,
    "examFreq": "A",
    "math1Exclusive": true,
    "szuTier": "must",
    "stem": "$yOz$ 面上的曲线 $z^2 = 2y$ 绕 $y$ 轴旋转一周所得曲面方程为（）",
    "options": [
      {
        "key": "A",
        "text": "$x^2+z^2=2y$"
      },
      {
        "key": "B",
        "text": "$x^2+y^2=2z$"
      },
      {
        "key": "C",
        "text": "$z^2=2\\sqrt{x^2+y^2}$"
      },
      {
        "key": "D",
        "text": "$x^2+z^2=4y^2$"
      }
    ],
    "answer": "A",
    "answerLatex": "x^2+z^2=2y",
    "hint": "绕哪个轴转哪个坐标不变，另一个替换为正负根号平方和。",
    "solutionSteps": [
      "绕 $y$ 轴旋转，$y$ 保持不变，将 $z$ 替换为 $\\pm\\sqrt{x^2+z^2}$。",
      "代入得 $x^2+z^2=2y$（旋转抛物面）。"
    ],
    "mistakeTags": [
      "把绕y轴和绕z轴替换搞反"
    ],
    "relatedFormulaIds": [
      "f-calc-063"
    ]
  },
  {
    "id": "d-calc-048",
    "subject": "calculus",
    "chapter": "多元函数微分学",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "math1Exclusive": true,
    "szuTier": "must",
    "stem": "函数 $u = x^2y + y^2z$ 在点 $(1,1,1)$ 处沿向量 $\\vec{l}=(1,2,2)$ 的方向导数为",
    "answer": "10/3",
    "answerLatex": "\\frac{10}{3}",
    "hint": "先算梯度 $\\nabla u$，再点积**单位化**方向向量 $\\vec{l}^0$。",
    "solutionSteps": [
      "$\\nabla u=(2xy,\\ x^2+2yz,\\ y^2)\\big|_{(1,1,1)}=(2,3,1)$。",
      "$|\\vec{l}|=\\sqrt{1+4+4}=3\\implies \\vec{l}^0=(\\frac{1}{3},\\frac{2}{3},\\frac{2}{3})$。",
      "方向导数 $=\\frac{2\\times 1+3\\times 2+1\\times 2}{3}=\\frac{10}{3}$。"
    ],
    "mistakeTags": [
      "忘记除以向量模长3"
    ],
    "relatedFormulaIds": [
      "f-calc-065"
    ]
  },
  {
    "id": "d-calc-049",
    "subject": "calculus",
    "chapter": "多元函数微分学",
    "type": "choice",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "设 $f(x,y)=\\begin{cases}\\frac{xy}{\\sqrt{x^2+y^2}},&(x,y)\\neq(0,0)\\\\0,&(x,y)=(0,0)\\end{cases}$，则在 $(0,0)$ 处（）",
    "options": [
      {
        "key": "A",
        "text": "不连续"
      },
      {
        "key": "B",
        "text": "连续且偏导不存在"
      },
      {
        "key": "C",
        "text": "连续、偏导存在但不可微"
      },
      {
        "key": "D",
        "text": "可微"
      }
    ],
    "answer": "C",
    "answerLatex": "\\text{连续、偏导存在但不可微}",
    "hint": "先极坐标看连续，再定义算偏导，最后套可微极限。",
    "solutionSteps": [
      "极坐标下 $|f|=r|\\cos\\theta\\sin\\theta|\\le r\\to 0$，故连续。",
      "$f_x(0,0)=\\lim_{x\\to 0}\\frac{f(x,0)-0}{x}=0$，同理 $f_y(0,0)=0$。",
      "$\\frac{f(x,y)-0}{\\sqrt{x^2+y^2}}=\\frac{xy}{x^2+y^2}$，沿 $y=x$ 极限为 $\\frac{1}{2}\\neq 0$，故不可微。"
    ],
    "mistakeTags": [
      "误以为连续且偏导存在就一定可微"
    ],
    "relatedFormulaIds": [
      "f-calc-066"
    ]
  },
  {
    "id": "d-calc-050",
    "subject": "calculus",
    "chapter": "多元函数微分学",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "设 $z = f(x^2, y/x)$，$f$ 可微且 $f'_1(1,2)=3,\\ f'_2(1,2)=-1$，则 $z_x(1,2) =$",
    "answer": "8",
    "answerLatex": "8",
    "hint": "套用复合函数链式法则 $z_x = f'_1 u_x + f'_2 v_x$。",
    "solutionSteps": [
      "$u=x^2\\Rightarrow u_x=2x$；$v=\\frac{y}{x}\\Rightarrow v_x=-\\frac{y}{x^2}$。",
      "代入 $(1,2)$ 得 $u=1,v=2,u_x=2,v_x=-2$。",
      "$z_x(1,2)=3\\times 2 + (-1)\\times(-2) = 6 + 2 = 8$。"
    ],
    "mistakeTags": [
      "对y/x求x偏导漏负号"
    ],
    "relatedFormulaIds": [
      "f-calc-067"
    ]
  },
  {
    "id": "d-calc-051",
    "subject": "calculus",
    "chapter": "多元函数微分学",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "target",
    "stem": "由 $e^z + z - xyz = 1$ 确定隐函数 $z=z(x,y)$，则在 $(1,1,0)$ 处 $\\frac{\\partial z}{\\partial x} =$",
    "answer": "0",
    "answerLatex": "0",
    "hint": "直接套用 $z_x = -\\frac{F_x}{F_z}$。",
    "solutionSteps": [
      "设 $F=e^z+z-xyz-1$，则 $F_x=-yz,\\ F_z=e^z+1-xy$。",
      "代入 $(1,1,0)$ 得 $F_x=0,\\ F_z=1+1-1=1\\neq 0$，故 $z_x(1,1,0)=0$。"
    ],
    "mistakeTags": [
      "未检查分母Fz是否为0"
    ],
    "relatedFormulaIds": [
      "f-calc-068"
    ]
  },
  {
    "id": "d-calc-052",
    "subject": "calculus",
    "chapter": "多元函数微分学",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "二元函数 $f(x,y) = x^3 + y^3 - 3xy$ 的极小值为",
    "answer": "-1",
    "answerLatex": "-1",
    "hint": "求驻点后用 $AC-B^2$ 判别。",
    "solutionSteps": [
      "$f_x=3x^2-3y=0,\\ f_y=3y^2-3x=0$，解得 $(0,0)$ 和 $(1,1)$。",
      "$A=6x,\\ B=-3,\\ C=6y$。",
      "$(0,0)$：$AC-B^2=-9<0$ 无极值；$(1,1)$：$AC-B^2=27>0,\\ A=6>0$，取极小值 $f(1,1)=-1$。"
    ],
    "mistakeTags": [
      "忘记写极小值点对应的函数值-1"
    ],
    "relatedFormulaIds": [
      "f-calc-069"
    ]
  },
  {
    "id": "d-calc-053",
    "subject": "calculus",
    "chapter": "多元函数微分学",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "函数 $f(x,y) = 3x + 4y$ 在圆周 $x^2 + y^2 = 1$ 上的最大值为",
    "answer": "5",
    "answerLatex": "5",
    "hint": "拉格朗日乘数法或柯西不等式秒解。",
    "solutionSteps": [
      "由柯西不等式 $(3x+4y)^2\\le (3^2+4^2)(x^2+y^2)=25$。",
      "在 $(\\frac{3}{5},\\frac{4}{5})$ 处取最大值 $5$。"
    ],
    "mistakeTags": [
      "忘记平方开根号"
    ],
    "relatedFormulaIds": [
      "f-calc-070"
    ]
  },
  {
    "id": "d-calc-054",
    "subject": "calculus",
    "chapter": "多元函数微分学",
    "type": "choice",
    "difficulty": 2,
    "examFreq": "A",
    "szuTier": "target",
    "stem": "若 $(2ax+y)\\,dx + (x+by)\\,dy$ 是某二元函数的全微分，则常数 $a, b$ 满足（）",
    "options": [
      {
        "key": "A",
        "text": "$a=1,\\ b=1$"
      },
      {
        "key": "B",
        "text": "$a$ 任意，$b$ 任意"
      },
      {
        "key": "C",
        "text": "$2a=b$"
      },
      {
        "key": "D",
        "text": "$a=b$"
      }
    ],
    "answer": "B",
    "answerLatex": "a\\text{ 任意，}b\\text{ 任意}",
    "hint": "检验充要条件 $P_y = Q_x$。",
    "solutionSteps": [
      "$P_y = 1$，$Q_x = 1$，恒相等！",
      "因此无论 $a, b$ 取何实数均为全微分（原函数 $ax^2+xy+\\frac{b}{2}y^2$）。"
    ],
    "mistakeTags": [
      "死算以为一定能求出唯一a,b"
    ],
    "relatedFormulaIds": [
      "f-calc-071"
    ]
  },
  {
    "id": "d-calc-055",
    "subject": "calculus",
    "chapter": "多元函数微分学",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "A",
    "szuTier": "target",
    "stem": "设二元函数 $u(x,y)$ 满足 $\\frac{\\partial^2 u}{\\partial x\\partial y}=2$，且 $u(x,0)=x^2,\\ u(0,y)=y^2$，则 $u(1,1) =$",
    "answer": "4",
    "answerLatex": "4",
    "hint": "二次偏积分得 $u=2xy+\\varphi(x)+\\psi(y)$。",
    "solutionSteps": [
      "代入 $y=0$ 得 $\\varphi(x)=x^2$；代入 $x=0$ 得 $\\psi(y)=y^2$（均满足 $u(0,0)=0$）。",
      "故 $u(x,y)=x^2+2xy+y^2=(x+y)^2$，于是 $u(1,1)=4$。"
    ],
    "mistakeTags": [
      "积分常数漏写成任意一元函数"
    ],
    "relatedFormulaIds": [
      "f-calc-107"
    ]
  },
  {
    "id": "d-calc-056",
    "subject": "calculus",
    "chapter": "重积分",
    "type": "blank",
    "difficulty": 1,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "交换积分次序并计算：$\\int_0^1 dy \\int_y^1 e^{x^2}\\,dx =$",
    "answer": "(e-1)/2",
    "answerLatex": "\\frac{e-1}{2}",
    "hint": "三角形区域 $0\\le y\\le x\\le 1$ 改为先对 $y$ 积分。",
    "solutionSteps": [
      "原式 $=\\int_0^1 dx\\int_0^x e^{x^2}\\,dy = \\int_0^1 x e^{x^2}\\,dx$。",
      "凑微分得 $\\left.\\frac{1}{2}e^{x^2}\\right|_0^1 = \\frac{e-1}{2}$。"
    ],
    "mistakeTags": [
      "上下限写反"
    ],
    "relatedFormulaIds": [
      "f-calc-094"
    ]
  },
  {
    "id": "d-calc-057",
    "subject": "calculus",
    "chapter": "重积分",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "设 $D: x^2+y^2\\le 4$，计算 $\\iint_D (x^2+y^2)\\,d\\sigma =$",
    "answer": "8pi",
    "answerLatex": "8\\pi",
    "hint": "极坐标变换别忘雅可比因子 $r$。",
    "solutionSteps": [
      "$\\int_0^{2\\pi}d\\theta\\int_0^2 r^2\\cdot r\\,dr = 2\\pi\\cdot\\left.\\frac{r^4}{4}\\right|_0^2 = 2\\pi\\cdot 4 = 8\\pi$。"
    ],
    "mistakeTags": [
      "漏乘极坐标因子r算出16π/3"
    ],
    "relatedFormulaIds": [
      "f-calc-072"
    ]
  },
  {
    "id": "d-calc-058",
    "subject": "calculus",
    "chapter": "重积分",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "设 $D: x^2+y^2\\le 2x$，计算 $\\iint_D \\sqrt{x^2+y^2}\\,dxdy =$",
    "answer": "32/9",
    "answerLatex": "\\frac{32}{9}",
    "hint": "偏心圆极坐标 $r\\le 2\\cos\\theta,\\ \\theta\\in[-\\pi/2,\\pi/2]$。",
    "solutionSteps": [
      "利用关于 $x$ 轴对称得 $2\\int_0^{\\pi/2}d\\theta\\int_0^{2\\cos\\theta} r^2\\,dr$。",
      "$=\\frac{16}{3}\\int_0^{\\pi/2}\\cos^3\\theta\\,d\\theta = \\frac{16}{3}\\cdot\\frac{2}{3} = \\frac{32}{9}$。"
    ],
    "mistakeTags": [
      "角度范围错写成[0,π]或[0,2π]"
    ],
    "relatedFormulaIds": [
      "f-calc-072",
      "f-calc-026"
    ]
  },
  {
    "id": "d-calc-059",
    "subject": "calculus",
    "chapter": "重积分",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "设 $D: (x-1)^2+(y+2)^2\\le 9$，计算 $\\iint_D (2x - y + 1)\\,d\\sigma =$",
    "answer": "45pi",
    "answerLatex": "45\\pi",
    "hint": "直接用形心坐标 $(1,-2)$ 乘圆面积 $9\\pi$。",
    "solutionSteps": [
      "形心值 $=2(1) - (-2) + 1 = 5$。",
      "结果 $=5\\times (9\\pi) = 45\\pi$。"
    ],
    "mistakeTags": [
      "负号看错把-(-2)算成-2"
    ],
    "relatedFormulaIds": [
      "f-calc-116"
    ]
  },
  {
    "id": "d-calc-060",
    "subject": "calculus",
    "chapter": "重积分",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "math1Exclusive": true,
    "szuTier": "target",
    "stem": "设 $\\Omega: x^2+y^2+z^2\\le 1$，计算三重积分 $\\iiint_\\Omega (x^2+y^2+z^2)\\,dV =$",
    "answer": "4pi/5",
    "answerLatex": "\\frac{4\\pi}{5}",
    "hint": "球坐标 $dV = r^2\\sin\\varphi\\,drd\\varphi d\\theta$。",
    "solutionSteps": [
      "$\\int_0^{2\\pi}d\\theta\\int_0^\\pi\\sin\\varphi\\,d\\varphi\\int_0^1 r^4\\,dr = 2\\pi\\cdot 2\\cdot\\frac{1}{5}=\\frac{4\\pi}{5}$。"
    ],
    "mistakeTags": [
      "球坐标体积元漏乘r^2或sinφ"
    ],
    "relatedFormulaIds": [
      "f-calc-074"
    ]
  },
  {
    "id": "d-calc-061",
    "subject": "calculus",
    "chapter": "重积分",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "math1Exclusive": true,
    "szuTier": "target",
    "stem": "设 $\\Omega$ 由 $z=x^2+y^2$ 与 $z=1$ 围成，计算 $\\iiint_\\Omega z\\,dV =$",
    "answer": "pi/3",
    "answerLatex": "\\frac{\\pi}{3}",
    "hint": "先二后一截面法，水平截面面积为 $\\pi z$。",
    "solutionSteps": [
      "$\\int_0^1 z\\,dz\\iint_{x^2+y^2\\le z}dxdy = \\int_0^1 z\\cdot(\\pi z)\\,dz = \\frac{\\pi}{3}$。"
    ],
    "mistakeTags": [
      "误把圆半径写成z导致面积写成πz^2"
    ],
    "relatedFormulaIds": [
      "f-calc-075"
    ]
  },
  {
    "id": "d-calc-062",
    "subject": "calculus",
    "chapter": "重积分",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "A",
    "math1Exclusive": true,
    "szuTier": "target",
    "stem": "设 $\\Omega$ 为上半球 $x^2+y^2+z^2\\le R^2,\\ z\\ge 0$（均质），其质心竖坐标 $\\bar{z} =$",
    "answer": "3R/8",
    "answerLatex": "\\frac{3}{8}R",
    "hint": "分子球坐标计算 $\\iiint z\\,dV$，除以半球体积 $\\frac{2}{3}\\pi R^3$。",
    "solutionSteps": [
      "分子 $=\\int_0^{2\\pi}d\\theta\\int_0^{\\pi/2}\\cos\\varphi\\sin\\varphi\\,d\\varphi\\int_0^R r^3\\,dr = 2\\pi\\cdot\\frac{1}{2}\\cdot\\frac{R^4}{4}=\\frac{\\pi R^4}{4}$。",
      "$\\bar{z}=\\frac{\\pi R^4/4}{2\\pi R^3/3}=\\frac{3}{8}R$。"
    ],
    "mistakeTags": [
      "除成整球体积而非半球体积"
    ],
    "relatedFormulaIds": [
      "f-calc-076"
    ]
  },
  {
    "id": "d-calc-063",
    "subject": "calculus",
    "chapter": "重积分",
    "type": "choice",
    "difficulty": 2,
    "examFreq": "A",
    "szuTier": "target",
    "stem": "设 $D: x^2+y^2\\le 1$，$I_1=\\iint_D (x+y)^2\\,d\\sigma,\\ I_2=\\iint_D (x^2+y^2)\\,d\\sigma$，则（）",
    "options": [
      {
        "key": "A",
        "text": "$I_1 > I_2$"
      },
      {
        "key": "B",
        "text": "$I_1 = I_2$"
      },
      {
        "key": "C",
        "text": "$I_1 < I_2$"
      },
      {
        "key": "D",
        "text": "无法比较"
      }
    ],
    "answer": "B",
    "answerLatex": "I_1 = I_2",
    "hint": "展开 $(x+y)^2 = x^2+2xy+y^2$ 利用奇偶性消交叉项。",
    "solutionSteps": [
      "$2xy$ 在圆盘上关于 $x$ 为奇函数，积分为 $0$。",
      "故 $I_1 = I_2$。"
    ],
    "mistakeTags": [
      "误以为交叉项积分为正"
    ],
    "relatedFormulaIds": [
      "f-calc-073"
    ]
  },
  {
    "id": "d-calc-064",
    "subject": "calculus",
    "chapter": "曲线曲面积分",
    "type": "blank",
    "difficulty": 1,
    "examFreq": "S",
    "math1Exclusive": true,
    "szuTier": "must",
    "stem": "设 $L$ 为圆周 $x^2+y^2=4$，计算第一型曲线积分 $\\int_L (x^2+y^2+1)\\,ds =$",
    "answer": "20pi",
    "answerLatex": "20\\pi",
    "hint": "先将圆周方程代入被积函数化简为常数 $5$。",
    "solutionSteps": [
      "$\\int_L 5\\,ds = 5\\times (2\\pi\\times 2) = 20\\pi$。"
    ],
    "mistakeTags": [
      "忘记圆周长是2πR而非面积πR^2"
    ],
    "relatedFormulaIds": [
      "f-calc-077"
    ]
  },
  {
    "id": "d-calc-065",
    "subject": "calculus",
    "chapter": "曲线曲面积分",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "math1Exclusive": true,
    "szuTier": "must",
    "stem": "设 $L$ 为正向单位圆周 $x^2+y^2=1$，计算 $\\oint_L (x^2-y)\\,dx + (2x+e^y)\\,dy =$",
    "answer": "3pi",
    "answerLatex": "3\\pi",
    "hint": "直接套用格林公式。",
    "solutionSteps": [
      "$Q_x - P_y = 2 - (-1) = 3$。",
      "$\\iint_{x^2+y^2\\le 1} 3\\,d\\sigma = 3\\pi$。"
    ],
    "mistakeTags": [
      "Q_x-P_y减反或符号弄错"
    ],
    "relatedFormulaIds": [
      "f-calc-078"
    ]
  },
  {
    "id": "d-calc-066",
    "subject": "calculus",
    "chapter": "曲线曲面积分",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "math1Exclusive": true,
    "szuTier": "target",
    "stem": "设 $L$ 为逆时针绕原点一周的封闭曲线，计算 $\\oint_L \\frac{-y\\,dx+x\\,dy}{x^2+4y^2} =$",
    "answer": "pi",
    "answerLatex": "\\pi",
    "hint": "原点为奇点，套用挖洞二级结论 $\\frac{2\\pi}{\\sqrt{ab}}$。",
    "solutionSteps": [
      "此处 $a=1,\\ b=4$，挖小椭圆 $x^2+4y^2=\\varepsilon^2$。",
      "结果 $=\\frac{2\\pi}{\\sqrt{1\\times 4}} = \\pi$。"
    ],
    "mistakeTags": [
      "直接用Q_x-P_y=0错算成0"
    ],
    "relatedFormulaIds": [
      "f-calc-121"
    ]
  },
  {
    "id": "d-calc-067",
    "subject": "calculus",
    "chapter": "曲线曲面积分",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "math1Exclusive": true,
    "szuTier": "must",
    "stem": "设 $\\Sigma$ 为球面 $x^2+y^2+z^2=9$，计算第一型曲面积分 $\\iint_\\Sigma x^2\\,dS =$",
    "answer": "108pi",
    "answerLatex": "108\\pi",
    "hint": "轮换对称性：$\\iint x^2\\,dS = \\frac{1}{3}\\iint (x^2+y^2+z^2)\\,dS$。",
    "solutionSteps": [
      "原式 $=\\frac{1}{3}\\cdot 9\\cdot (4\\pi\\cdot 9) = 108\\pi$。"
    ],
    "mistakeTags": [
      "球面面积写成4/3πR^3（体积）"
    ],
    "relatedFormulaIds": [
      "f-calc-080"
    ]
  },
  {
    "id": "d-calc-068",
    "subject": "calculus",
    "chapter": "曲线曲面积分",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "math1Exclusive": true,
    "szuTier": "must",
    "stem": "设 $\\Sigma$ 为球面 $x^2+y^2+z^2=R^2$ 外侧，计算 $\\oiint_\\Sigma x^3\\,dydz+y^3\\,dzdx+z^3\\,dxdy =$",
    "answer": "12piR^5/5",
    "answerLatex": "\\frac{12\\pi R^5}{5}",
    "hint": "高斯公式转化为三重积分，散度为 $3(x^2+y^2+z^2)$。",
    "solutionSteps": [
      "$\\iiint_\\Omega 3(x^2+y^2+z^2)\\,dV = 3\\cdot 4\\pi\\int_0^R r^4\\,dr = \\frac{12\\pi R^5}{5}$。"
    ],
    "mistakeTags": [
      "漏乘系数3"
    ],
    "relatedFormulaIds": [
      "f-calc-082"
    ]
  },
  {
    "id": "d-calc-069",
    "subject": "calculus",
    "chapter": "曲线曲面积分",
    "type": "guided",
    "difficulty": 3,
    "examFreq": "S",
    "math1Exclusive": true,
    "szuTier": "target",
    "stem": "设 $\\Sigma$ 为上半球面 $z=\\sqrt{1-x^2-y^2}$ 上侧，计算 $\\iint_\\Sigma (x+y^2)\\,dydz + (y+z^2)\\,dzdx + (z+x^2)\\,dxdy$。",
    "answer": "9pi/4",
    "answerLatex": "\\frac{9\\pi}{4}",
    "hint": "补底盘 $z=0$ 下侧使之封闭，再套用高斯公式！",
    "solutionSteps": [
      "补面 $\\Sigma_1: z=0,\\ x^2+y^2\\le 1$ 取下侧，其上 $dydz=dzdx=0,\\ z=0$，故 $\\iint_{\\Sigma_1} = \\iint_{x^2+y^2\\le 1} (-x^2)\\,dxdy = -\\frac{\\pi}{4}$。",
      "封闭后高斯公式：散度 $P_x+Q_y+R_z = 1+1+1=3$，总通量 $=3\\cdot\\frac{2\\pi}{3}=2\\pi$。",
      "原积分 $= 2\\pi - \\left(-\\frac{\\pi}{4}\\right) = \\frac{9\\pi}{4}$。"
    ],
    "mistakeTags": [
      "补面符号搞反导致写成2π-π/4"
    ],
    "relatedFormulaIds": [
      "f-calc-082"
    ]
  },
  {
    "id": "d-calc-070",
    "subject": "calculus",
    "chapter": "曲线曲面积分",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "A",
    "math1Exclusive": true,
    "szuTier": "target",
    "stem": "设 $\\Gamma$ 为圆周 $x^2+y^2=1,\\ z=2$（从 $z$ 轴正向看逆时针），计算 $\\oint_\\Gamma y\\,dx+z\\,dy+x\\,dz =$",
    "answer": "-pi",
    "answerLatex": "-\\pi",
    "hint": "斯托克斯公式取平面圆盘 $z=2$ 上侧。",
    "solutionSteps": [
      "旋度 $\\operatorname{rot}\\vec{F}=(R_y-Q_z,\\ P_z-R_x,\\ Q_x-P_y)=(-1,-1,-1)$。",
      "单位法向 $\\vec{n}^0=(0,0,1)$，点积恒为 $-1$。",
      "积分 $=\\iint (-1)\\,dS = -\\pi$。"
    ],
    "mistakeTags": [
      "旋度行列式符号算反"
    ],
    "relatedFormulaIds": [
      "f-calc-083"
    ]
  },
  {
    "id": "d-calc-071",
    "subject": "calculus",
    "chapter": "曲线曲面积分",
    "type": "choice",
    "difficulty": 2,
    "examFreq": "A",
    "math1Exclusive": true,
    "szuTier": "target",
    "stem": "已知 $\\Sigma$ 为 $x^2+y^2+z^2=1$ 外侧，则 $\\oiint_\\Sigma \\frac{x\\,dydz+y\\,dzdx+z\\,dxdy}{(x^2+y^2+z^2)^{3/2}} =$",
    "options": [
      {
        "key": "A",
        "text": "$0$"
      },
      {
        "key": "B",
        "text": "$2\\pi$"
      },
      {
        "key": "C",
        "text": "$4\\pi$"
      },
      {
        "key": "D",
        "text": "$-4\\pi$"
      }
    ],
    "answer": "C",
    "answerLatex": "4\\pi",
    "hint": "直接将球面方程 $x^2+y^2+z^2=1$ 代入分母转为普通高斯公式！",
    "solutionSteps": [
      "在球面上分母恒等于 $1$，原式化为 $\\oiint_\\Sigma x\\,dydz+y\\,dzdx+z\\,dxdy$。",
      "套高斯公式：$\\iiint_\\Omega 3\\,dV = 3\\cdot\\frac{4\\pi}{3} = 4\\pi$。"
    ],
    "mistakeTags": [
      "误以为内部有奇点无法计算或直接套散度=0得出0"
    ],
    "relatedFormulaIds": [
      "f-calc-082"
    ]
  },
  {
    "id": "d-calc-072",
    "subject": "calculus",
    "chapter": "曲线曲面积分",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "A",
    "math1Exclusive": true,
    "szuTier": "target",
    "stem": "若 $\\vec{F}=(y^2+2xz,\\ 2xy+z^2,\\ x^2+2yz)$，则在空间沿任意曲线从 $(0,0,0)$ 到 $(1,1,1)$ 的积分 $\\int \\vec{F}\\cdot d\\vec{r} =$",
    "answer": "3",
    "answerLatex": "3",
    "hint": "先验证 $\\operatorname{rot}\\vec{F}=\\vec{0}$，再找势函数 $u(x,y,z)$。",
    "solutionSteps": [
      "旋度三分量：$2y-2y=0,\\ 2x-2x=0,\\ 2y-2y=0$，为保守场。",
      "观察凑得势函数 $u = xy^2 + x^2z + yz^2$。",
      "$u(1,1,1)-u(0,0,0) = 1+1+1 = 3$。"
    ],
    "mistakeTags": [
      "找势函数时漏掉交叉项"
    ],
    "relatedFormulaIds": [
      "f-calc-096"
    ]
  },
  {
    "id": "d-calc-073",
    "subject": "calculus",
    "chapter": "无穷级数",
    "type": "choice",
    "difficulty": 1,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "下列级数中条件收敛的是（）",
    "options": [
      {
        "key": "A",
        "text": "$\\sum_{n=1}^\\infty\\frac{(-1)^n}{n^2}$"
      },
      {
        "key": "B",
        "text": "$\\sum_{n=1}^\\infty\\frac{(-1)^n}{\\sqrt{n}}$"
      },
      {
        "key": "C",
        "text": "$\\sum_{n=1}^\\infty\\frac{(-1)^n n}{n+1}$"
      },
      {
        "key": "D",
        "text": "$\\sum_{n=1}^\\infty\\frac{1}{n}$"
      }
    ],
    "answer": "B",
    "answerLatex": "\\sum_{n=1}^\\infty\\frac{(-1)^n}{\\sqrt{n}}",
    "hint": "条件收敛 = 自身收敛且加绝对值后发散。",
    "solutionSteps": [
      "A 绝对收敛；C 通项不趋 0 发散；D 调和级数发散。",
      "B 满足莱布尼茨判别法收敛，加绝对值为 $p=\\frac{1}{2}$ 级数发散，故条件收敛。"
    ],
    "mistakeTags": [
      "混同绝对收敛与条件收敛"
    ],
    "relatedFormulaIds": [
      "f-calc-086",
      "f-calc-087"
    ]
  },
  {
    "id": "d-calc-074",
    "subject": "calculus",
    "chapter": "无穷级数",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "幂级数 $\\sum_{n=1}^\\infty\\frac{(x-1)^n}{n\\cdot 2^n}$ 的收敛域为",
    "answer": "[-1,3)",
    "answerLatex": "[-1,3)",
    "hint": "先求半径 $R=2$，再单独把端点 $x=-1$ 与 $x=3$ 代入检验。",
    "solutionSteps": [
      "$|x-1|<2\\implies -1<x<3$。",
      "$x=-1$：$\\sum\\frac{(-1)^n}{n}$ 交错收敛；$x=3$：$\\sum\\frac{1}{n}$ 发散。",
      "收敛域为 $[-1,3)$。"
    ],
    "mistakeTags": [
      "忽略中心偏移写成[-2,2)或漏验端点"
    ],
    "relatedFormulaIds": [
      "f-calc-088"
    ]
  },
  {
    "id": "d-calc-075",
    "subject": "calculus",
    "chapter": "无穷级数",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "求和常数项级数 $\\sum_{n=1}^\\infty\\frac{n}{2^n} =$",
    "answer": "2",
    "answerLatex": "2",
    "hint": "套用母式 $\\sum_{n=1}^\\infty n q^n = \\frac{q}{(1-q)^2}$。",
    "solutionSteps": [
      "取 $q=\\frac{1}{2}$：$\\frac{1/2}{(1-1/2)^2} = \\frac{1/2}{1/4} = 2$。"
    ],
    "mistakeTags": [
      "误套从n=0开始的公式"
    ],
    "relatedFormulaIds": [
      "f-calc-122"
    ]
  },
  {
    "id": "d-calc-076",
    "subject": "calculus",
    "chapter": "无穷级数",
    "type": "guided",
    "difficulty": 3,
    "examFreq": "S",
    "szuTier": "target",
    "stem": "求幂级数 $\\sum_{n=0}^\\infty \\frac{x^{n+1}}{n+1}$ 的和函数 $S(x)$ 及收敛域。",
    "answer": "-ln(1-x), [-1,1)",
    "answerLatex": "S(x)=-\\ln(1-x),\\ x\\in[-1,1)",
    "hint": "先求导消去分母 $n+1$，化为几何级数后再积分还原。",
    "solutionSteps": [
      "收敛半径 $R=1$；$x=-1$ 交错收敛，$x=1$ 调和发散，收敛域 $[-1,1)$。",
      "在 $(-1,1)$ 内求导：$S'(x)=\\sum_{n=0}^\\infty x^n = \\frac{1}{1-x}$。",
      "积回得 $S(x)=S(0)+\\int_0^x\\frac{dt}{1-t}=-\\ln(1-x)$；由阿贝尔定理在 $x=-1$ 处亦成立。"
    ],
    "mistakeTags": [
      "忘记写收敛域或错判端点"
    ],
    "relatedFormulaIds": [
      "f-calc-089"
    ]
  },
  {
    "id": "d-calc-077",
    "subject": "calculus",
    "chapter": "无穷级数",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "A",
    "szuTier": "target",
    "stem": "已知幂级数 $\\sum_{n=0}^\\infty a_n(x+1)^n$ 在 $x=2$ 处条件收敛，则其收敛半径 $R =$",
    "answer": "3",
    "answerLatex": "3",
    "hint": "条件收敛点必在收敛区间端点处。",
    "solutionSteps": [
      "中心点 $x_0 = -1$。",
      "$R = |2 - (-1)| = 3$。"
    ],
    "mistakeTags": [
      "直接把端点2当成半径R"
    ],
    "relatedFormulaIds": [
      "f-calc-093"
    ]
  },
  {
    "id": "d-calc-078",
    "subject": "calculus",
    "chapter": "无穷级数",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "A",
    "math1Exclusive": true,
    "szuTier": "target",
    "stem": "将 $f(x)=x^2\\ (x\\in[-\\pi,\\pi])$ 展开成傅里叶级数，其在 $x=\\pi$ 处的和 $S(\\pi) =$",
    "answer": "pi^2",
    "answerLatex": "\\pi^2",
    "hint": "偶函数周期延拓在端点连续！",
    "solutionSteps": [
      "$f(-\\pi^+) = (-\\pi)^2 = \\pi^2,\\ f(\\pi^-)=\\pi^2$。",
      "由狄利克雷定理 $S(\\pi)=\\frac{\\pi^2+\\pi^2}{2}=\\pi^2$。"
    ],
    "mistakeTags": [
      "盲目套奇数函数结论误写0"
    ],
    "relatedFormulaIds": [
      "f-calc-091"
    ]
  },
  {
    "id": "d-calc-079",
    "subject": "calculus",
    "chapter": "无穷级数",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "A",
    "math1Exclusive": true,
    "szuTier": "target",
    "stem": "将 $f(x)=1\\ (0<x<\\pi)$ 展开成正弦级数，则和函数在 $x=0$ 与 $x=-\\frac{\\pi}{2}$ 处的值之和 $S(0)+S(-\\frac{\\pi}{2}) =$",
    "answer": "-1",
    "answerLatex": "-1",
    "hint": "正弦级数做奇延拓。",
    "solutionSteps": [
      "奇延拓后 $S(0)=0$，且 $S(-\\frac{\\pi}{2})=-f(\\frac{\\pi}{2})=-1$。",
      "之和 $=0+(-1)=-1$。"
    ],
    "mistakeTags": [
      "忘记奇延拓在x=0处必跳为0"
    ],
    "relatedFormulaIds": [
      "f-calc-092"
    ]
  },
  {
    "id": "d-calc-080",
    "subject": "calculus",
    "chapter": "无穷级数",
    "type": "choice",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "target",
    "stem": "判别级数 $\\sum_{n=2}^\\infty \\frac{1}{n\\ln n}$ 与 $\\sum_{n=2}^\\infty \\frac{1}{n(\\ln n)^2}$ 的敛散性（）",
    "options": [
      {
        "key": "A",
        "text": "均收敛"
      },
      {
        "key": "B",
        "text": "均发散"
      },
      {
        "key": "C",
        "text": "前者发散，后者收敛"
      },
      {
        "key": "D",
        "text": "前者收敛，后者发散"
      }
    ],
    "answer": "C",
    "answerLatex": "\\text{前者发散，后者收敛}",
    "hint": "直接用积分判别法 $\\int_2^\\infty \\frac{dx}{x(\\ln x)^p}$。",
    "solutionSteps": [
      "令 $u=\\ln x$，化为 $\\int_{\\ln 2}^\\infty \\frac{du}{u^p}$。",
      "$p=1$ 发散，$p=2>1$ 收敛。"
    ],
    "mistakeTags": [
      "误套p=1就认为全部发散"
    ],
    "relatedFormulaIds": [
      "f-calc-100"
    ]
  },
  {
    "id": "d-calc-081",
    "subject": "calculus",
    "chapter": "无穷级数",
    "type": "choice",
    "difficulty": 2,
    "examFreq": "A",
    "szuTier": "target",
    "stem": "级数 $\\sum_{n=1}^\\infty (-1)^n \\frac{\\ln n}{n}$ 是（）",
    "options": [
      {
        "key": "A",
        "text": "绝对收敛"
      },
      {
        "key": "B",
        "text": "条件收敛"
      },
      {
        "key": "C",
        "text": "发散"
      },
      {
        "key": "D",
        "text": "无法判断"
      }
    ],
    "answer": "B",
    "answerLatex": "\\text{条件收敛}",
    "hint": "绝对值大于调和级数，自身用莱布尼茨判断。",
    "solutionSteps": [
      "当 $n\\ge 3$ 时 $\\frac{\\ln n}{n} > \\frac{1}{n}$，故绝对值级数发散。",
      "函数 $g(x)=\\frac{\\ln x}{x}$ 的导数 $\\frac{1-\\ln x}{x^2}<0\\ (x>e)$，从第 3 项起单调递减且趋于 $0$。",
      "故条件收敛。"
    ],
    "mistakeTags": [
      "忽略“从某项起单调递减”即可"
    ],
    "relatedFormulaIds": [
      "f-calc-086"
    ]
  },
  {
    "id": "d-calc-082",
    "subject": "calculus",
    "chapter": "无穷级数",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "常数项级数 $\\sum_{n=0}^\\infty \\frac{(-1)^n}{(2n)!}\\left(\\frac{\\pi}{3}\\right)^{2n}$ 的和为",
    "answer": "1/2",
    "answerLatex": "\\frac{1}{2}",
    "hint": "逆向识别 $\\cos x$ 的麦克劳林级数。",
    "solutionSteps": [
      "原式 $= \\cos\\frac{\\pi}{3} = \\frac{1}{2}$。"
    ],
    "mistakeTags": [
      "混淆sin与cos的奇偶次幂"
    ],
    "relatedFormulaIds": [
      "f-calc-090"
    ]
  },
  {
    "id": "d-calc-083",
    "subject": "calculus",
    "chapter": "无穷级数",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "A",
    "szuTier": "target",
    "stem": "已知 $\\sum_{n=0}^\\infty \\frac{x^n}{n!} = e^x$，则 $\\sum_{n=0}^\\infty \\frac{n+1}{n!} =$",
    "answer": "2e",
    "answerLatex": "2e",
    "hint": "拆成 $\\sum\\frac{n}{n!} + \\sum\\frac{1}{n!}$。",
    "solutionSteps": [
      "$\\sum_{n=1}^\\infty\\frac{1}{(n-1)!} + \\sum_{n=0}^\\infty\\frac{1}{n!} = e + e = 2e$。"
    ],
    "mistakeTags": [
      "拆分下标时漏掉n=0项"
    ],
    "relatedFormulaIds": [
      "f-calc-090"
    ]
  },
  {
    "id": "d-calc-084",
    "subject": "calculus",
    "chapter": "曲线曲面积分",
    "type": "choice",
    "difficulty": 3,
    "examFreq": "A",
    "math1Exclusive": true,
    "szuTier": "sprint",
    "stem": "设 $L$ 为逆时针圆周 $x^2+y^2=1$，则 $\\oint_L (x^2+y^2)\\,ds$ 与 $\\oint_L (x\\,dy-y\\,dx)$ 之值为（）",
    "options": [
      {
        "key": "A",
        "text": "$2\\pi,\\ 2\\pi$"
      },
      {
        "key": "B",
        "text": "$2\\pi,\\ \\pi$"
      },
      {
        "key": "C",
        "text": "$\\pi,\\ 2\\pi$"
      },
      {
        "key": "D",
        "text": "$2\\pi,\\ 0$"
      }
    ],
    "answer": "A",
    "answerLatex": "2\\pi,\\ 2\\pi",
    "hint": "第一型直接代入 $r=1$ 乘周长；第二型套格林面积公式。",
    "solutionSteps": [
      "$\\oint_L 1\\,ds = 2\\pi$。",
      "$\\oint_L (x\\,dy-y\\,dx) = \\iint_D (1-(-1))\\,d\\sigma = 2\\pi$。"
    ],
    "mistakeTags": [
      "漏掉格林公式中1-(-1)=2"
    ],
    "relatedFormulaIds": [
      "f-calc-077",
      "f-calc-078"
    ]
  },
  {
    "id": "d-calc-085",
    "subject": "calculus",
    "chapter": "重积分",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "A",
    "szuTier": "target",
    "stem": "计算 $\\lim_{r\\to 0^+}\\frac{1}{r^4}\\iint_{x^2+y^2\\le r^2}\\sin(x^2+y^2)\\,d\\sigma =$",
    "answer": "pi/2",
    "answerLatex": "\\frac{\\pi}{2}",
    "hint": "转极坐标后再用等价无穷小 $\\sin\\rho^2\\sim\\rho^2$。",
    "solutionSteps": [
      "极坐标下积分 $=\\int_0^{2\\pi}d\\theta\\int_0^r \\rho\\sin(\\rho^2)\\,d\\rho = \\pi(1-\\cos r^2)$。",
      "除以 $r^4$ 取极限：$\\pi\\cdot\\frac{\\frac{1}{2}r^4}{r^4}=\\frac{\\pi}{2}$。"
    ],
    "mistakeTags": [
      "忘记1-cos(r^2)~r^4/2"
    ],
    "relatedFormulaIds": [
      "f-calc-098"
    ]
  },
  {
    "id": "d-calc-086",
    "subject": "calculus",
    "chapter": "多元函数微分学",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "target",
    "stem": "函数 $z=x^2-y^2$ 在闭圆盘 $x^2+y^2\\le 4$ 上的最大值与最小值之差为",
    "answer": "8",
    "answerLatex": "8",
    "hint": "内部仅驻点 $(0,0)$ 值为 0；边界极坐标 $4\\cos 2\\theta$。",
    "solutionSteps": [
      "边界上 $z=4(\\cos^2\\theta-\\sin^2\\theta)=4\\cos 2\\theta\\in[-4,4]$。",
      "最大值 $4$，最小值 $-4$，差值 $4-(-4)=8$。"
    ],
    "mistakeTags": [
      "把半径2的平方4误当成8"
    ],
    "relatedFormulaIds": [
      "f-calc-117"
    ]
  }
];
