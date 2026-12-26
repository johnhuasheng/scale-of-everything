# 权威科学数据来源与资源授权声明
# Data Sources, Scientific Conventions & Asset Licenses

本项目 **《尺度之旅 — Scale of Everything》** 严格遵循科学严谨性与知识产权合规原则。所有展品关键物理尺寸均可追溯至国际权威科学机构标准或同行评审学术文献，所有三维模型、着色器与环境音频均为项目原生原创或符合开源许可协议。

---

## 一、科学数据权威参考来源 (Authoritative Scientific Sources)

完整结构化数据库位于 [`public/data/science-database.json`](./public/data/science-database.json) 及 `src/data/` 模块，主要参考基准如下：

### 1. 基础物理常数、亚原子与原子核物理 (`10⁻³⁵ m – 10⁻¹⁰ m`)
- **CODATA 2022 / NIST Fundamental Physical Constants**：
  - 普朗克长度 $\ell_P = 1.616255(18) \times 10^{-35}\text{ m}$
  - 质子均方根电荷半径 $r_p = 0.84075(64)\text{ fm}$（直径 $1.6815 \times 10^{-15}\text{ m}$）
  - 玻尔半径 $a_0 = 5.29177210544(82) \times 10^{-11}\text{ m}$（氢原子基态最概然直径 $2a_0 = 1.05835 \times 10^{-10}\text{ m}$）
- **Particle Data Group (PDG 2024) *Review of Particle Physics* & DESY ZEUS Collaboration (Phys. Lett. B 757, 2016)**：
  - 夸克有效散射尺寸实验上限 $< 4.3 \times 10^{-19}\text{ m}$
  - 单电子彭宁离子阱磁矩实验结构上限 $< 10^{-22}\text{ m}$（Dehmelt 1988; Gabrielse et al.）
  - 中微子弱相互作用截面能量依赖等效尺度说明
- **Angeli & Marinova (2013), *Atomic Data and Nuclear Data Tables* 99, 69**：
  - 碳-12（$R = 2.4702\text{ fm}$）与铀-238（$R = 5.8571\text{ fm}$）电子散射核电荷半径
- **Slater (1964) / Cordero et al. (2008) / Bondi (1964)**：
  - 氢、碳、氧、铁、铀的经验原子半径、共价半径与范德华半径区分对比

### 2. 分子结构、细胞生物学与微生物学 (`10⁻¹⁰ m – 10⁻³ m`)
- **NIST Computational Chemistry Comparison and Benchmark DataBase (CCCBDB)**：
  - 水分子（$\text{O–H} = 95.84\text{ pm}, 104.45^\circ$）、氧气分子（$120.75\text{ pm}$）、二氧化碳分子（$116.3\text{ pm}$）精确几何参数
- **RCSB Protein Data Bank (PDB)**：
  - B-DNA 双螺旋直径 $2.0\text{ nm}$（PDB `1BNA`, Wing et al. 1980）
  - 人类成人血红蛋白四聚体 $5.5\text{ nm}$（PDB `1A3N`, Perutz / Tame & Vallone）
  - 人类真核 80S 核糖体 $28\text{ nm}$（PDB `4UG0`, Khatter et al. 2015）
- **Cryo-ET / BioNumbers Database (Harvard Medical School) / Alberts *Molecular Biology of the Cell* (7th Ed.)**：
  - SARS-CoV-2 冷冻电子断层扫描粒径 $80\text{–}125\text{ nm}$（Yao et al. 2020, *Cell*）
  - T4 噬菌体、大肠杆菌、线粒体、真核细胞核、酿酒酵母、人类红细胞/白细胞、神经元、草履虫、花粉颗粒及水熊虫典型统计区间

### 3. 人类日常参照物、生物巨兽与地球科学 (`10⁻³ m – 10⁷ m`)
- **WHO / NCD-RisC Global Human Height Collaboration**：成年人站立身高典型区间 $1.55\text{–}1.85\text{ m}$（基准值 $1.72\text{ m}$）
- **古生物学与动物学**：
  - 霸王龙标本 FMNH PR 2081 ("Sue") 体长 $12.3\text{ m}$（Hutchinson et al. 2011, *PLOS ONE*）
  - 蓝鲸体长 $24\text{–}29.9\text{ m}$（NOAA Fisheries / Encyclopedia of Marine Mammals）
- **工程与建筑标准**：
  - 国际足联 FIFA 标准赛事球场 $105\text{ m} \times 68\text{ m}$
  - 波音 747-8 机身长 $76.25\text{ m}$、翼展 $68.40\text{ m}$
  - NASA 土星五号运载火箭全高 $110.6\text{ m}$；国际空间站主桁架宽 $109.0\text{ m}$
  - 世界高层建筑与都市人居学会 (CTBUH)：哈利法塔结构尖顶高 $828.0\text{ m}$
  - CERN 大型强子对撞机周长 $26.659\text{ km}$（环径 $8.486\text{ km}$）
- **大地测量与地球物理**：
  - 2020年中国自然资源部与尼泊尔联合测量公报：珠穆朗玛峰雪面高程 $8,848.86\text{ m}$
  - NOAA Ocean Exploration：马里亚纳海沟挑战者深渊垂直海深 $10,928 \pm 6\text{ m}$
  - WGS84 / NASA Planetary Fact Sheet：地球体积平均直径 $12,742.02\text{ km}$

### 4. 太阳系、恒星极端天体与现代宇宙学 (`10⁴ m – 10²⁷ m`)
- **IAU 2012 Resolution B2 & IAU 2015 Resolution B3**：
  - 天文单位精确定义常数 $1\text{ AU} = 149,597,870,700\text{ m}$
  - 标称太阳光球直径 $2R_\odot = 1.3927 \times 10^9\text{ m}$
- **NASA Planetary Fact Sheets / JPL DE440 Ephemeris / Cassini / Juno / New Horizons / Dawn / Rosetta**：
  - 月球、八大行星、冥王星、谷神星及 67P 彗星核精确测绘尺寸与轨道半长轴
- **致密天体、超巨星与黑洞**：
  - 脉冲中子星 PSR J0030+0451：NASA NICER X射线实测直径 $\sim 25.4\text{ km}$（Riley et al. 2019; Miller et al. 2019）
  - 天狼星 B 白矮星：哈勃望远镜测算直径 $11,690\text{ km}$（Bond et al. 2017, *ApJ*）
  - 天鹅座 X-1 恒星级黑洞：$21.2 \pm 2.2\ M_\odot$（Miller-Jones et al. 2021, *Science*）
  - 人马座 A* 超大质量黑洞：$4.297 \times 10^6\ M_\odot$ 事件视界直径 $2.54 \times 10^{10}\text{ m}$（Event Horizon Telescope Collaboration 2022; GRAVITY Collaboration）
  - 参宿四红超巨星：$\sim 764^{+116}_{-62}\ R_\odot$（Joyce et al. 2020, *ApJ*）
  - 史蒂文森 2-18 候选红特超巨星与 TON 618 类星体黑洞：已在知识库中显式标注天体距离、星际消光与维里质量反演的测量不确定性范围
- **银河系与大尺度宇宙学**：
  - 太阳邻近恒星距离与银河系结构：ESA Gaia DR3（比邻星距离 $4.2465\text{ ly}$）与 Bland-Hawthorn & Gerhard (2016, *ARA&A*)
  - 拉尼亚凯亚超星系团：$5.2\text{ 亿光年}$（Tully et al. 2014, *Nature* 513, 71）
  - 史隆长城：$13.7\text{ 亿光年}$（Gott et al. 2005, *ApJ* 624, 463）
  - 可观测宇宙共动粒子视界直径：$\sim 930\text{ 亿光年} \approx 8.8 \times 10^{26}\text{ m}$，基于 **Planck Collaboration VI (2020, *A&A* 641, A6)** $\Lambda\text{CDM}$ 宇宙学参数计算

---

## 二、科学表达严谨性准则 (Scientific Rigor Commitments)

1. **亚原子点粒子准则**：电子、夸克、中微子在标准模型中无经典实心球体半径，项目中以量子波包场与实验探测上限标尺呈现，绝不描绘为硬质实心球。
2. **普朗克长度声明**：明确说明普朗克长度为量子引力特征尺度，而非已被实验证实的离散空间最小像素。
3. **量子原子轨道**：氢、碳、氧、铁、铀原子均采用基于波函数 $|\psi(r,\theta,\phi)|^2$ 蒙特卡洛拒绝采样的三维电子概率云渲染；参考圆环明确标注为 $2a_0$ 标尺线而非真实运行轨迹。
4. **黑洞与宇宙网区分**：黑洞引力透镜与多普勒吸积盘明确标注为解析着色器示意（非 GRMHD 数值相对论求解）；宇宙网明确标注为参考 $\Lambda\text{CDM}$ 统计拓扑生成的程序化三维场景。
5. **可观测宇宙视界声明**：明确区分“可观测宇宙粒子视界”与“整个宇宙”，不把视界边缘描绘成实体墙壁。

---

## 三、三维资产、音频与开源软件授权声明 (Asset & Software Licenses)

1. **本地 GLTF / GLB 三维模型 (`public/models/human_figure.glb`, `public/models/iss_station.glb`)**：
   - 由项目内置程序化几何生成脚本 (`scripts/generateAssets.mjs`) 100% 原创生成，采用 **CC0 1.0 Public Domain / MIT** 授权，无任何外部第三方版权争议。
2. **自定义 GLSL 着色器与程序化点云数据 (`src/shaders/`, `src/workers/`)**：
   - 地球大气与大陆噪声着色器、气态巨行星大红斑与土星光环着色器、恒星光球对流着色器、黑洞吸积盘着色器以及量子轨道/银河系/宇宙网点云算法均为本项目 100% 原创代码（MIT License）。
3. **背景环境音乐与语音系统 (`src/audio/ambientSynth.ts`)**：
   - 背景音乐采用浏览器原生 **Web Audio API** 实时程序化合成器（Lydian 泛音和弦随对数尺度连续变频），**100% 原创实时生成**，不引用任何受版权保护的外部音频文件。
   - 可选语音讲解调用操作系统/浏览器内置标准 **Web Speech Synthesis API**。
4. **第三方开源依赖库**：
   - `react`, `react-dom` — MIT License
   - `three`, `@react-three/fiber`, `@react-three/drei` — MIT License
   - `zustand` — MIT License
   - `framer-motion` — MIT License
   - `lucide-react` — ISC License
   - `tailwindcss`, `vite`, `typescript` — MIT / Apache-2.0 License
