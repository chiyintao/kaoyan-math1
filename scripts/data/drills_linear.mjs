export const drillsLinear = [
  {
    "id": "d-lin-001",
    "subject": "linear",
    "chapter": "行列式",
    "type": "blank",
    "difficulty": 1,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "设 $A$ 为 $3$ 阶方阵且 $|A|=2$，则 $|2A^{-1}| =$",
    "answer": "4",
    "answerLatex": "4",
    "hint": "提取标量 $2$ 时别忘加上 $3$ 次方。",
    "solutionSteps": [
      "$|2A^{-1}| = 2^3 |A|^{-1} = 8\\times \\frac{1}{2} = 4$。"
    ],
    "mistakeTags": [
      "漏写阶数幂次"
    ],
    "relatedFormulaIds": [
      "f-lin-001"
    ]
  },
  {
    "id": "d-lin-002",
    "subject": "linear",
    "chapter": "行列式",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "设 $A$ 为 $3$ 阶方阵，$|A|=3$，则 $|(2A)^* - A^{-1}| =$",
    "answer": "1331/3",
    "answerLatex": "\\frac{1331}{3}",
    "hint": "将 $(2A)^*$ 统一化成 $A^{-1}$ 的标量倍！",
    "solutionSteps": [
      "$(2A)^* = 2^{3-1}A^* = 4|A|A^{-1} = 12A^{-1}$。",
      "原式 $=|12A^{-1} - A^{-1}| = |11A^{-1}| = \\frac{11^3}{3} = \\frac{1331}{3}$。"
    ],
    "mistakeTags": [
      "伴随提取系数错写成k^n"
    ],
    "relatedFormulaIds": [
      "f-lin-008"
    ]
  },
  {
    "id": "d-lin-003",
    "subject": "linear",
    "chapter": "行列式",
    "type": "choice",
    "difficulty": 1,
    "examFreq": "A",
    "szuTier": "must",
    "stem": "计算三阶行列式 $\\begin{vmatrix}2&1&1\\\\1&2&1\\\\1&1&2\\end{vmatrix} =$",
    "options": [
      {
        "key": "A",
        "text": "$2$"
      },
      {
        "key": "B",
        "text": "$4$"
      },
      {
        "key": "C",
        "text": "$6$"
      },
      {
        "key": "D",
        "text": "$8$"
      }
    ],
    "answer": "B",
    "answerLatex": "4",
    "hint": "行和相等提 $4$，或用特征值 $4,1,1$ 相乘。",
    "solutionSteps": [
      "各列加到第 1 列提 $4$，其余两行减第 1 行得上三角对角元 $1,1,1$。",
      "值为 $4\\times 1\\times 1 = 4$。"
    ],
    "mistakeTags": [
      "计算粗心"
    ],
    "relatedFormulaIds": [
      "f-lin-004"
    ]
  },
  {
    "id": "d-lin-004",
    "subject": "linear",
    "chapter": "行列式",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "已知 $D = \\begin{vmatrix}1&2&3\\\\2&3&4\\\\3&5&6\\end{vmatrix}$，则 $A_{21} + A_{22} + A_{23} =$",
    "answer": "1",
    "answerLatex": "1",
    "hint": "把第 2 行替换为 $(1,1,1)$ 算新行列式。",
    "solutionSteps": [
      "$\\begin{vmatrix}1&2&3\\\\1&1&1\\\\3&5&6\\end{vmatrix}$：第 3 行减第 1 行得 $(2,3,3)$，再减 $2$ 倍第 2 行得 $(0,1,1)$。",
      "第 1 行减第 2 行得 $(0,1,2)$。按第 2 行展开：$-1\\cdot(1\\cdot 1 - 2\\cdot 1) = 1$！"
    ],
    "mistakeTags": [
      "替换后符号算错"
    ],
    "relatedFormulaIds": [
      "f-lin-005"
    ]
  },
  {
    "id": "d-lin-005",
    "subject": "linear",
    "chapter": "行列式",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "A",
    "szuTier": "target",
    "stem": "计算范德蒙行列式 $\\begin{vmatrix}1&1&1&1\\\\1&2&3&4\\\\1&4&9&16\\\\1&8&27&64\\end{vmatrix} =$",
    "answer": "12",
    "answerLatex": "12",
    "hint": "套用公式 $\\prod_{1\\le j<i\\le 4}(x_i-x_j)$。",
    "solutionSteps": [
      "$(2-1)(3-1)(4-1)(3-2)(4-2)(4-3) = 1\\cdot 2\\cdot 3\\cdot 1\\cdot 2\\cdot 1 = 12$。"
    ],
    "mistakeTags": [
      "漏乘其中一对差值"
    ],
    "relatedFormulaIds": [
      "f-lin-002"
    ]
  },
  {
    "id": "d-lin-006",
    "subject": "linear",
    "chapter": "行列式",
    "type": "choice",
    "difficulty": 2,
    "examFreq": "A",
    "szuTier": "target",
    "stem": "设 $A$ 为 $2$ 阶阵且 $|A|=2$，$B$ 为 $3$ 阶阵且 $|B|=-3$，则 $\\begin{vmatrix}O&A\\\\B&O\\end{vmatrix} =$",
    "options": [
      {
        "key": "A",
        "text": "$-6$"
      },
      {
        "key": "B",
        "text": "$6$"
      },
      {
        "key": "C",
        "text": "$12$"
      },
      {
        "key": "D",
        "text": "$-12$"
      }
    ],
    "answer": "A",
    "answerLatex": "-6",
    "hint": "副对角分块符号因子为 $(-1)^{mn}$。",
    "solutionSteps": [
      "$m=2,\\ n=3\\implies (-1)^{2\\times 3} = +1$。",
      "结果 $=(+1)\\cdot 2\\cdot(-3) = -6$。"
    ],
    "mistakeTags": [
      "误用(-1)^n导致符号错误"
    ],
    "relatedFormulaIds": [
      "f-lin-003"
    ]
  },
  {
    "id": "d-lin-007",
    "subject": "linear",
    "chapter": "矩阵",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "设 $\\alpha=(1,2,-1)^T,\\ \\beta=(1,1,1)^T$，$A=\\alpha\\beta^T$，则 $A^5 =$",
    "answer": "16A",
    "answerLatex": "16A",
    "hint": "秩一矩阵幂公式 $A^k = (\\beta^T\\alpha)^{k-1}A$。",
    "solutionSteps": [
      "内积 $\\beta^T\\alpha = 1\\cdot 1 + 1\\cdot 2 + 1\\cdot(-1) = 2$。",
      "$A^5 = 2^{5-1}A = 16A$。"
    ],
    "mistakeTags": [
      "幂次误写成k而非k-1"
    ],
    "relatedFormulaIds": [
      "f-lin-011"
    ]
  },
  {
    "id": "d-lin-008",
    "subject": "linear",
    "chapter": "矩阵",
    "type": "choice",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "设 $A$ 为 $4$ 阶方阵且 $r(A)=3$，则其伴随矩阵的秩 $r(A^*) =$",
    "options": [
      {
        "key": "A",
        "text": "$0$"
      },
      {
        "key": "B",
        "text": "$1$"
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
    "answer": "B",
    "answerLatex": "1",
    "hint": "记住伴随矩阵秩的三分法。",
    "solutionSteps": [
      "$n=4,\\ r(A)=3=n-1\\implies r(A^*)=1$。"
    ],
    "mistakeTags": [
      "误答0或3"
    ],
    "relatedFormulaIds": [
      "f-lin-008"
    ]
  },
  {
    "id": "d-lin-009",
    "subject": "linear",
    "chapter": "矩阵",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "target",
    "stem": "设方阵 $A$ 满足 $A^2 - 2A - 4E = O$，则 $(A+E)^{-1} =$",
    "answer": "A-3E",
    "answerLatex": "A-3E",
    "hint": "将方程配凑出 $(A+E)$ 因子。",
    "solutionSteps": [
      "$(A+E)(A-3E) = A^2 - 2A - 3E$。",
      "由 $A^2-2A=4E$ 得 $(A+E)(A-3E) = 4E-3E = E$。",
      "故 $(A+E)^{-1} = A - 3E$。"
    ],
    "mistakeTags": [
      "常数项移项变号错"
    ],
    "relatedFormulaIds": [
      "f-lin-009"
    ]
  },
  {
    "id": "d-lin-010",
    "subject": "linear",
    "chapter": "矩阵",
    "type": "choice",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "设 $A$ 为 $3\\times 4$ 矩阵，$B$ 为 $4\\times 2$ 矩阵，且 $AB=O$。若 $B\\neq O$，则 $r(A)$ 的最大可能值为（）",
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
    "hint": "套用 $r(A)+r(B)\\le n=4$。",
    "solutionSteps": [
      "因 $B\\neq O$，故 $r(B)\\ge 1$。",
      "$r(A)\\le 4 - r(B) \\le 4 - 1 = 3$。"
    ],
    "mistakeTags": [
      "误把n取成3或2"
    ],
    "relatedFormulaIds": [
      "f-lin-012"
    ]
  },
  {
    "id": "d-lin-011",
    "subject": "linear",
    "chapter": "矩阵",
    "type": "choice",
    "difficulty": 2,
    "examFreq": "A",
    "szuTier": "target",
    "stem": "设 $A,B$ 均为 $n$ 阶可逆矩阵，则 $\\begin{pmatrix}O&A\\\\B&O\\end{pmatrix}^{-1} =$",
    "options": [
      {
        "key": "A",
        "text": "$\\begin{pmatrix}O&A^{-1}\\\\B^{-1}&O\\end{pmatrix}$"
      },
      {
        "key": "B",
        "text": "$\\begin{pmatrix}O&B^{-1}\\\\A^{-1}&O\\end{pmatrix}$"
      },
      {
        "key": "C",
        "text": "$\\begin{pmatrix}A^{-1}&O\\\\O&B^{-1}\\end{pmatrix}$"
      },
      {
        "key": "D",
        "text": "$\\begin{pmatrix}B^{-1}&O\\\\O&A^{-1}\\end{pmatrix}$"
      }
    ],
    "answer": "B",
    "answerLatex": "\\begin{pmatrix}O&B^{-1}\\\\A^{-1}&O\\end{pmatrix}",
    "hint": "副对角分块求逆不仅各自求逆还要互换位置。",
    "solutionSteps": [
      "乘回验证：$\\begin{pmatrix}O&A\\\\B&O\\end{pmatrix}\\begin{pmatrix}O&B^{-1}\\\\A^{-1}&O\\end{pmatrix}=\\begin{pmatrix}E&O\\\\O&E\\end{pmatrix}$。"
    ],
    "mistakeTags": [
      "忘记互换A^{-1}和B^{-1}位置"
    ],
    "relatedFormulaIds": [
      "f-lin-010"
    ]
  },
  {
    "id": "d-lin-012",
    "subject": "linear",
    "chapter": "矩阵",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "A",
    "szuTier": "target",
    "stem": "设 $A$ 满足 $A^3 = O$，则 $(E - A)^{-1} =$",
    "answer": "E+A+A^2",
    "answerLatex": "E+A+A^2",
    "hint": "类比等比级数求和并乘回检验。",
    "solutionSteps": [
      "$(E-A)(E+A+A^2) = E - A^3 = E - O = E$。",
      "故 $(E-A)^{-1} = E + A + A^2$。"
    ],
    "mistakeTags": [
      "符号误写正负交替"
    ],
    "relatedFormulaIds": [
      "f-lin-043"
    ]
  },
  {
    "id": "d-lin-013",
    "subject": "linear",
    "chapter": "向量",
    "type": "choice",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "设 $\\alpha_1,\\alpha_2,\\alpha_3$ 线性无关，则下列向量组线性相关的是（）",
    "options": [
      {
        "key": "A",
        "text": "$\\alpha_1+\\alpha_2,\\ \\alpha_2+\\alpha_3,\\ \\alpha_3+\\alpha_1$"
      },
      {
        "key": "B",
        "text": "$\\alpha_1-\\alpha_2,\\ \\alpha_2-\\alpha_3,\\ \\alpha_3-\\alpha_1$"
      },
      {
        "key": "C",
        "text": "$\\alpha_1,\\ \\alpha_1+\\alpha_2,\\ \\alpha_1+\\alpha_2+\\alpha_3$"
      },
      {
        "key": "D",
        "text": "$\\alpha_1+2\\alpha_2,\\ \\alpha_2,\\ \\alpha_3$"
      }
    ],
    "answer": "B",
    "answerLatex": "\\alpha_1-\\alpha_2,\\ \\alpha_2-\\alpha_3,\\ \\alpha_3-\\alpha_1",
    "hint": "直接看哪一组向量相加等于零向量。",
    "solutionSteps": [
      "B 中三个向量之和 $(\\alpha_1-\\alpha_2)+(\\alpha_2-\\alpha_3)+(\\alpha_3-\\alpha_1)=0$，系数为 $(1,1,1)\\neq 0$，必线性相关！"
    ],
    "mistakeTags": [
      "盲目全算三阶行列式浪费时间"
    ],
    "relatedFormulaIds": [
      "f-lin-017"
    ]
  },
  {
    "id": "d-lin-014",
    "subject": "linear",
    "chapter": "线性方程组",
    "type": "blank",
    "difficulty": 1,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "设 $A$ 为 $3\\times 5$ 矩阵，且 $r(A)=2$，则齐次方程组 $Ax=0$ 的基础解系所含向量个数为",
    "answer": "3",
    "answerLatex": "3",
    "hint": "基础解系维数 = 未知数个数 $n$ 减去 $r(A)$。",
    "solutionSteps": [
      "$n=5,\\ r(A)=2\\implies n-r(A)=5-2=3$。"
    ],
    "mistakeTags": [
      "错用行数3减2得到1"
    ],
    "relatedFormulaIds": [
      "f-lin-019"
    ]
  },
  {
    "id": "d-lin-015",
    "subject": "linear",
    "chapter": "线性方程组",
    "type": "choice",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "已知 $\\eta_1,\\eta_2,\\eta_3$ 是非齐次方程组 $Ax=b$ 的三个解，则下列一定是 $Ax=b$ 的解的是（）",
    "options": [
      {
        "key": "A",
        "text": "$\\eta_1+\\eta_2-\\eta_3$"
      },
      {
        "key": "B",
        "text": "$\\eta_1+\\eta_2+\\eta_3$"
      },
      {
        "key": "C",
        "text": "$\\eta_1-\\eta_2$"
      },
      {
        "key": "D",
        "text": "$2\\eta_1-\\eta_2+\\eta_3$"
      }
    ],
    "answer": "A",
    "answerLatex": "\\eta_1+\\eta_2-\\eta_3",
    "hint": "非齐次解线性组合系数之和必须等于 $1$。",
    "solutionSteps": [
      "A: $1+1-1=1$，满足 $A(\\eta_1+\\eta_2-\\eta_3)=b+b-b=b$。"
    ],
    "mistakeTags": [
      "选成系数和为0的齐次解C"
    ],
    "relatedFormulaIds": [
      "f-lin-020"
    ]
  },
  {
    "id": "d-lin-016",
    "subject": "linear",
    "chapter": "线性方程组",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "target",
    "stem": "若方程组 $\\begin{cases}x_1+x_2=1\\\\2x_1+ax_2=b\\end{cases}$ 有无穷多解，则 $a + b =$",
    "answer": "4",
    "answerLatex": "4",
    "hint": "两方程成比例。",
    "solutionSteps": [
      "$\\frac{2}{1}=\\frac{a}{1}=\\frac{b}{1}\\implies a=2,\\ b=2$。",
      "$a+b=4$。"
    ],
    "mistakeTags": [
      "漏检增广列比例"
    ],
    "relatedFormulaIds": [
      "f-lin-019"
    ]
  },
  {
    "id": "d-lin-017",
    "subject": "linear",
    "chapter": "特征值与特征向量",
    "type": "blank",
    "difficulty": 1,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "设 $3$ 阶方阵 $A$ 的特征值为 $1, -2, 3$，则 $|A^2 + E| =$",
    "answer": "100",
    "answerLatex": "100",
    "hint": "先算 $A^2+E$ 的特征值 $\\lambda_i^2+1$ 再相乘。",
    "solutionSteps": [
      "特征值为 $1^2+1=2,\\ (-2)^2+1=5,\\ 3^2+1=10$。",
      "行列式 $=2\\times 5\\times 10 = 100$。"
    ],
    "mistakeTags": [
      "算错(-2)^2=-4"
    ],
    "relatedFormulaIds": [
      "f-lin-027",
      "f-lin-007"
    ]
  },
  {
    "id": "d-lin-018",
    "subject": "linear",
    "chapter": "特征值与特征向量",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "设 $3$ 阶方阵 $A$ 的特征值为 $1, 2, -1$，则 $|A^* - E| =$",
    "answer": "6",
    "answerLatex": "6",
    "hint": "先算 $|A|=-2$，再算 $A^*$ 特征值 $|A|/\\lambda_i$。",
    "solutionSteps": [
      "$|A|=1\\times 2\\times(-1)=-2$。",
      "$A^*$ 特征值为 $-2, -1, 2$。",
      "$A^*-E$ 特征值为 $-3, -2, 1$，乘积为 $6$！"
    ],
    "mistakeTags": [
      "误把-1减1算成0"
    ],
    "relatedFormulaIds": [
      "f-lin-027"
    ]
  },
  {
    "id": "d-lin-019",
    "subject": "linear",
    "chapter": "特征值与特征向量",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "设 $A = \\begin{pmatrix}1&a&0\\\\0&1&0\\\\0&0&2\\end{pmatrix}$ 可相似对角化，则常数 $a =$",
    "answer": "0",
    "answerLatex": "0",
    "hint": "检查二重特征值 $\\lambda=1$ 是否满足 $r(E-A)=3-2=1$。",
    "solutionSteps": [
      "$E-A=\\begin{pmatrix}0&-a&0\\\\0&0&0\\\\0&0&-1\\end{pmatrix}$。",
      "要使 $r(E-A)=1$，必有 $a=0$。"
    ],
    "mistakeTags": [
      "把r(E-A)误算成2"
    ],
    "relatedFormulaIds": [
      "f-lin-028"
    ]
  },
  {
    "id": "d-lin-020",
    "subject": "linear",
    "chapter": "特征值与特征向量",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "已知 $3$ 阶实对称矩阵 $A$ 的特征值为 $1, 1, 4$，且 $\\lambda=4$ 的单位特征向量为 $e_3=\\frac{1}{\\sqrt{3}}(1,1,1)^T$，则 $A$ 的主对角线元素之和 $\\operatorname{tr}(A) =$",
    "answer": "6",
    "answerLatex": "6",
    "hint": "迹等于全部特征值之和。",
    "solutionSteps": [
      "$\\operatorname{tr}(A) = 1 + 1 + 4 = 6$。"
    ],
    "mistakeTags": [
      "忘记重根要重复计入"
    ],
    "relatedFormulaIds": [
      "f-lin-007"
    ]
  },
  {
    "id": "d-lin-021",
    "subject": "linear",
    "chapter": "特征值与特征向量",
    "type": "guided",
    "difficulty": 3,
    "examFreq": "S",
    "szuTier": "target",
    "stem": "设 $3$ 阶实对称矩阵 $A$ 满足 $r(A)=1$，且 $\\lambda=3$ 对应的特征向量为 $\\xi=(1,-1,1)^T$，求矩阵 $A$。",
    "answer": "3 e1 e1^T",
    "answerLatex": "\\begin{pmatrix}1&-1&1\\\\-1&1&-1\\\\1&-1&1\\end{pmatrix}",
    "hint": "因 $r(A)=1$ 知另两特征值均为 $0$，直接用谱分解 $A=3e_1e_1^T$。",
    "solutionSteps": [
      "实对称矩阵的秩等于非零特征值个数，故特征值为 $3, 0, 0$。",
      "单位化 $e_1 = \\frac{1}{\\sqrt{3}}(1,-1,1)^T$。",
      "谱分解：$A = 3e_1e_1^T = 3\\cdot\\frac{1}{3}\\begin{pmatrix}1&-1&1\\\\-1&1&-1\\\\1&-1&1\\end{pmatrix} = \\begin{pmatrix}1&-1&1\\\\-1&1&-1\\\\1&-1&1\\end{pmatrix}$。"
    ],
    "mistakeTags": [
      "忘记单位化直接写3ξξ^T"
    ],
    "relatedFormulaIds": [
      "f-lin-034"
    ]
  },
  {
    "id": "d-lin-022",
    "subject": "linear",
    "chapter": "特征值与特征向量",
    "type": "choice",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "下列矩阵中，与对角矩阵 $\\operatorname{diag}(1,1,2)$ 相似的是（）",
    "options": [
      {
        "key": "A",
        "text": "$\\begin{pmatrix}1&1&0\\\\0&1&0\\\\0&0&2\\end{pmatrix}$"
      },
      {
        "key": "B",
        "text": "$\\begin{pmatrix}1&0&0\\\\1&1&0\\\\0&0&2\\end{pmatrix}$"
      },
      {
        "key": "C",
        "text": "$\\begin{pmatrix}1&0&0\\\\0&1&1\\\\0&0&2\\end{pmatrix}$"
      },
      {
        "key": "D",
        "text": "$\\begin{pmatrix}1&1&1\\\\0&1&1\\\\0&0&2\\end{pmatrix}$"
      }
    ],
    "answer": "C",
    "answerLatex": "\\begin{pmatrix}1&0&0\\\\0&1&1\\\\0&0&2\\end{pmatrix}",
    "hint": "检查各选项中二重特征值 $\\lambda=1$ 对应的 $r(E-A)$ 是否为 $1$！",
    "solutionSteps": [
      "A 中 $r(E-A)=2$；B 中 $E-A$ 有第 2、3 行线性无关，故 $r(E-A)=2$；D 中 $r(E-A)=2$，三者均不可对角化。",
      "C 中 $E-A=\\begin{pmatrix}0&0&0\\\\0&0&-1\\\\0&0&-1\\end{pmatrix}$ 秩为 $1$，满足 $3-r(E-A)=2$，可对角化且与 $\\operatorname{diag}(1,1,2)$ 相似。"
    ],
    "mistakeTags": [
      "未检查重特征值几何重数"
    ],
    "relatedFormulaIds": [
      "f-lin-031"
    ]
  },
  {
    "id": "d-lin-023",
    "subject": "linear",
    "chapter": "二次型",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "二次型 $f(x_1,x_2,x_3) = x_1^2 + x_2^2 + x_3^2 + 2a(x_1x_2+x_2x_3+x_1x_3)$ 正定的充要条件是 $a$ 满足",
    "answer": "(-1/2,1)",
    "answerLatex": "-\\frac{1}{2} < a < 1",
    "hint": "矩阵各行和为 $1+2a$，另两特征值均为 $1-a$。",
    "solutionSteps": [
      "特征值为 $1+2a,\\ 1-a,\\ 1-a$。",
      "正定要求全 $>0$：$1+2a>0$ 且 $1-a>0\\implies -\\frac{1}{2}<a<1$。"
    ],
    "mistakeTags": [
      "漏掉左边界-1/2"
    ],
    "relatedFormulaIds": [
      "f-lin-049"
    ]
  },
  {
    "id": "d-lin-024",
    "subject": "linear",
    "chapter": "二次型",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "已知实对称矩阵 $A=\\begin{pmatrix}2&1\\\\1&2\\end{pmatrix}$，则在单位圆 $x_1^2+x_2^2=1$ 上二次型 $x^TAx$ 的最大值为",
    "answer": "3",
    "answerLatex": "3",
    "hint": "瑞利商定理：最大值为 $A$ 的最大特征值。",
    "solutionSteps": [
      "$|\\lambda E-A|=(\\lambda-2)^2-1=0\\implies \\lambda=3,1$。",
      "最大值为 $\\lambda_{\\max}=3$。"
    ],
    "mistakeTags": [
      "忘记写交叉项对称化"
    ],
    "relatedFormulaIds": [
      "f-lin-035"
    ]
  },
  {
    "id": "d-lin-025",
    "subject": "linear",
    "chapter": "二次型",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "target",
    "stem": "二次型 $f(x_1,x_2) = 2x_1x_2$ 的正惯性指数 $p$ 与负惯性指数 $q$ 分别为",
    "answer": "1, 1",
    "answerLatex": "p=1,\\ q=1",
    "hint": "矩阵 $\\begin{pmatrix}0&1\\\\1&0\\end{pmatrix}$ 特征值为 $\\pm 1$。",
    "solutionSteps": [
      "正特征值 1 个、负特征值 1 个，故 $p=1,\\ q=1$。"
    ],
    "mistakeTags": [
      "以为无平方项惯性指数为0"
    ],
    "relatedFormulaIds": [
      "f-lin-037"
    ]
  },
  {
    "id": "d-lin-026",
    "subject": "linear",
    "chapter": "二次型",
    "type": "choice",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "设 $A, B$ 均为 $n$ 阶正定矩阵，则下列矩阵中**不一定**正定的是（）",
    "options": [
      {
        "key": "A",
        "text": "$A+B$"
      },
      {
        "key": "B",
        "text": "$A^{-1}$"
      },
      {
        "key": "C",
        "text": "$A^*$"
      },
      {
        "key": "D",
        "text": "$AB$"
      }
    ],
    "answer": "D",
    "answerLatex": "AB",
    "hint": "正定矩阵首先必须是对称矩阵！",
    "solutionSteps": [
      "$A+B,\\ A^{-1},\\ A^*$ 均保持对称且特征值全正，必正定。",
      "$(AB)^T=BA$，仅当 $AB=BA$ 时才对称正定。"
    ],
    "mistakeTags": [
      "误以为特征值全正就一定正定"
    ],
    "relatedFormulaIds": [
      "f-lin-038"
    ]
  },
  {
    "id": "d-lin-027",
    "subject": "linear",
    "chapter": "二次型",
    "type": "choice",
    "difficulty": 2,
    "examFreq": "A",
    "szuTier": "target",
    "stem": "若 $3$ 阶实对称矩阵 $A$ 的特征值为 $2, -1, 0$，则二次型 $x^TAx$ 的规范形为（）",
    "options": [
      {
        "key": "A",
        "text": "$2y_1^2-y_2^2$"
      },
      {
        "key": "B",
        "text": "$y_1^2-y_2^2$"
      },
      {
        "key": "C",
        "text": "$y_1^2+y_2^2-y_3^2$"
      },
      {
        "key": "D",
        "text": "$y_1^2+y_2^2$"
      }
    ],
    "answer": "B",
    "answerLatex": "y_1^2-y_2^2",
    "hint": "规范形系数只能由 $1, -1, 0$ 组成。",
    "solutionSteps": [
      "$p=1,\\ q=1,\\ r=2$，故规范形为 $y_1^2 - y_2^2$。"
    ],
    "mistakeTags": [
      "把标准形A当成规范形B"
    ],
    "relatedFormulaIds": [
      "f-lin-037"
    ]
  },
  {
    "id": "d-lin-028",
    "subject": "linear",
    "chapter": "矩阵",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "A",
    "szuTier": "target",
    "stem": "设 $A$ 为 $3$ 阶实反对称矩阵，则行列式 $|A| =$",
    "answer": "0",
    "answerLatex": "0",
    "hint": "$|A|=|A^T|=|-A|=(-1)^3|A|=-|A|$。",
    "solutionSteps": [
      "由 $|A|=-|A|$ 立得 $|A|=0$。"
    ],
    "mistakeTags": [
      "偶数阶反对称矩阵误以为行列式也为0"
    ],
    "relatedFormulaIds": [
      "f-lin-041"
    ]
  },
  {
    "id": "d-lin-029",
    "subject": "linear",
    "chapter": "向量空间",
    "type": "choice",
    "difficulty": 2,
    "examFreq": "A",
    "math1Exclusive": true,
    "szuTier": "target",
    "stem": "设从基 $(\\alpha)$ 到基 $(\\beta)$ 的过渡矩阵为 $P$，若向量 $v$ 在基 $(\\alpha)$ 下的坐标为 $x$，则在基 $(\\beta)$ 下的坐标为（）",
    "options": [
      {
        "key": "A",
        "text": "$Px$"
      },
      {
        "key": "B",
        "text": "$P^{-1}x$"
      },
      {
        "key": "C",
        "text": "$P^Tx$"
      },
      {
        "key": "D",
        "text": "$(P^T)^{-1}x$"
      }
    ],
    "answer": "B",
    "answerLatex": "P^{-1}x",
    "hint": "利用 $\\alpha x = \\beta y = \\alpha P y$ 一秒导出。",
    "solutionSteps": [
      "因 $\\alpha$ 线性无关，得 $x = Py\\implies y = P^{-1}x$。"
    ],
    "mistakeTags": [
      "方向记反错选A"
    ],
    "relatedFormulaIds": [
      "f-lin-023"
    ]
  },
  {
    "id": "d-lin-030",
    "subject": "linear",
    "chapter": "向量",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "must",
    "stem": "将线性无关组 $\\alpha_1=(1,0,1)^T,\\ \\alpha_2=(1,1,0)^T$ 施密特正交化得 $\\beta_1=\\alpha_1,\\ \\beta_2=$",
    "answer": "(1/2,1,-1/2)^T",
    "answerLatex": "\\left(\\frac{1}{2},\\,1,\\,-\\frac{1}{2}\\right)^T",
    "hint": "套公式 $\\beta_2=\\alpha_2-\\frac{[\\alpha_2,\\beta_1]}{[\\beta_1,\\beta_1]}\\beta_1$。",
    "solutionSteps": [
      "$[\\alpha_2,\\beta_1]=1\\cdot 1+1\\cdot 0+0\\cdot 1=1$；$[\\beta_1,\\beta_1]=1+0+1=2$。",
      "$\\beta_2=(1,1,0)^T - \\frac{1}{2}(1,0,1)^T = (\\frac{1}{2},1,-\\frac{1}{2})^T$。",
      "自检内积：$[\\beta_1,\\beta_2]=\\frac{1}{2}+0-\\frac{1}{2}=0$。"
    ],
    "mistakeTags": [
      "分母误用范数sqrt(2)而非平方2"
    ],
    "relatedFormulaIds": [
      "f-lin-022"
    ]
  },
  {
    "id": "d-lin-031",
    "subject": "linear",
    "chapter": "矩阵",
    "type": "choice",
    "difficulty": 2,
    "examFreq": "A",
    "szuTier": "target",
    "stem": "设 $A$ 为 $n$ 阶幂等矩阵（$A^2=A$），则下列结论中错误的是（）",
    "options": [
      {
        "key": "A",
        "text": "$A$ 的特征值只能是 $0$ 或 $1$"
      },
      {
        "key": "B",
        "text": "$r(A)+r(E-A)=n$"
      },
      {
        "key": "C",
        "text": "$A$ 必可相似对角化"
      },
      {
        "key": "D",
        "text": "$A$ 必可逆"
      }
    ],
    "answer": "D",
    "answerLatex": "A\\text{ 必可逆}",
    "hint": "若 $A$ 可逆且 $A^2=A$，则 $A$ 只能是单位矩阵 $E$。",
    "solutionSteps": [
      "除 $E$ 以外的非单位幂等矩阵必含特征值 $0$，故不可逆。"
    ],
    "mistakeTags": [
      "忽略零特征值"
    ],
    "relatedFormulaIds": [
      "f-lin-042"
    ]
  },
  {
    "id": "d-lin-032",
    "subject": "linear",
    "chapter": "矩阵",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "A",
    "szuTier": "target",
    "stem": "设 $A, B$ 为 $3$ 阶正交矩阵且 $|A|=1,\\ |B|=-1$，则 $|A+B| =$",
    "answer": "0",
    "answerLatex": "0",
    "hint": "经典正交矩阵行列式技巧：$|A+B|=|A||B^T+A^T||B|$。",
    "solutionSteps": [
      "$|A+B|=|A(E+A^TB)|=|A||B^T+A^T||B|=|A||B||A+B|=-|A+B|$。",
      "故 $|A+B|=0$。"
    ],
    "mistakeTags": [
      "展开技巧不熟"
    ],
    "relatedFormulaIds": [
      "f-lin-026"
    ]
  },
  {
    "id": "d-lin-033",
    "subject": "linear",
    "chapter": "线性方程组",
    "type": "blank",
    "difficulty": 2,
    "examFreq": "S",
    "szuTier": "target",
    "stem": "设 $A$ 为 $3$ 阶矩阵，$|A|=0$ 且 $r(A)=2$，若 $A^*$ 的第一列为 $(1,2,-1)^T$，则 $Ax=0$ 的通解为",
    "answer": "k(1,2,-1)^T",
    "answerLatex": "k(1,2,-1)^T\\ (k\\in\\mathbb{R})",
    "hint": "由 $AA^*=|A|E=O$ 知 $A^*$ 的非零列即为 $Ax=0$ 的解向量。",
    "solutionSteps": [
      "解空间维数为 $3-2=1$，而 $(1,2,-1)^T$ 非零且满足 $A\\xi=0$，故构成基础解系。"
    ],
    "mistakeTags": [
      "忘记写任意常数k"
    ],
    "relatedFormulaIds": [
      "f-lin-046"
    ]
  },
  {
    "id": "d-lin-034",
    "subject": "linear",
    "chapter": "特征值与特征向量",
    "type": "blank",
    "difficulty": 3,
    "examFreq": "A",
    "szuTier": "sprint",
    "stem": "已知 $A$ 是 $2$ 阶方阵，特征值为 $1, 3$，对应特征向量为 $(1,0)^T, (1,1)^T$，则 $A =$",
    "answer": "[[1,2],[0,3]]",
    "answerLatex": "\\begin{pmatrix}1&2\\\\0&3\\end{pmatrix}",
    "hint": "$A = P\\Lambda P^{-1}$。",
    "solutionSteps": [
      "$P=\\begin{pmatrix}1&1\\\\0&1\\end{pmatrix},\\ P^{-1}=\\begin{pmatrix}1&-1\\\\0&1\\end{pmatrix},\\ \\Lambda=\\begin{pmatrix}1&0\\\\0&3\\end{pmatrix}$。",
      "$A=\\begin{pmatrix}1&1\\\\0&1\\end{pmatrix}\\begin{pmatrix}1&0\\\\0&3\\end{pmatrix}\\begin{pmatrix}1&-1\\\\0&1\\end{pmatrix}=\\begin{pmatrix}1&3\\\\0&3\\end{pmatrix}\\begin{pmatrix}1&-1\\\\0&1\\end{pmatrix}=\\begin{pmatrix}1&2\\\\0&3\\end{pmatrix}$。"
    ],
    "mistakeTags": [
      "误写成P^{-1}ΛP"
    ],
    "relatedFormulaIds": [
      "f-lin-030"
    ]
  },
  {
    "id": "d-lin-035",
    "subject": "linear",
    "chapter": "二次型",
    "type": "choice",
    "difficulty": 2,
    "examFreq": "B",
    "math1Exclusive": true,
    "szuTier": "target",
    "stem": "在三维空间中，方程 $x^2 + y^2 - z^2 = 1$ 表示的二次曲面是（）",
    "options": [
      {
        "key": "A",
        "text": "椭球面"
      },
      {
        "key": "B",
        "text": "单叶双曲面"
      },
      {
        "key": "C",
        "text": "双叶双曲面"
      },
      {
        "key": "D",
        "text": "圆锥面"
      }
    ],
    "answer": "B",
    "answerLatex": "\\text{单叶双曲面}",
    "hint": "看正负惯性指数为 $(2,1)$ 且右端为 $+1$。",
    "solutionSteps": [
      "符号 $(+,+,-)$ 且常数项为 $1$，对应单叶双曲面。"
    ],
    "mistakeTags": [
      "单叶与双叶双曲面记混"
    ],
    "relatedFormulaIds": [
      "f-lin-040"
    ]
  }
];
