# Vector Space Explorer

一个专注于线性代数直觉的交互式可视化工具。

目前包含两个互相独立的页面：

- `index.html`：第一阶段，观察单个线性组合；
- `span.html`：第二阶段，采样大量线性组合并观察张成空间。
- `transform.html`：第三阶段，动画观察矩阵对整个二维空间的变换。
- `spaces.html`：第四阶段，对照观察秩、列空间、零空间与秩-零度定理。
- `eigen.html`：第五阶段，观察特征方向、实/复谱与幂迭代。
- `svd.html`：第六阶段，逐步观察奇异值分解与圆到椭圆的几何过程。

第一阶段展示两个二维向量 `u`、`v` 以及它们的线性组合：

```text
w = c·u + d·v
```

拖动系数 `c`、`d`，可以实时观察结果向量、分量分解、端点轨迹，以及两个向量是否线性相关。

## 运行

需要 Node.js 20 或更高版本。

```bash
npm install
npm run dev
```

然后打开终端中显示的本地地址。生产构建：

```bash
npm run build
npm run preview
```

## 项目结构

```text
src/
├── app.ts                 # 应用状态与交互编排
├── span-app.ts            # 第二阶段状态与采样交互
├── transformation-app.ts  # 第三阶段矩阵编辑与动画编排
├── fundamental-spaces-app.ts # 第四阶段基本子空间交互
├── eigen-app.ts            # 第五阶段特征方向与幂迭代交互
├── svd-app.ts              # 第六阶段 SVD 分解动画与分析
├── main.ts                # 浏览器入口
├── math/vector2.ts        # 纯向量运算 API
├── math/span2.ts          # 线性组合采样与张成维数 API
├── math/matrix2.ts        # 二维矩阵运算、插值、行列式与秩
├── math/eigen2.ts         # 二维特征值、特征向量与幂迭代
├── math/svd2.ts           # 二维奇异值分解与阶段矩阵
├── view/vector-canvas.ts  # Canvas 坐标系与向量渲染
├── view/span-canvas.ts    # 张成空间点集与网格渲染
├── view/transformation-canvas.ts # 坐标网格变换渲染
├── view/space-canvas.ts    # 输入、输出子空间的交互渲染
├── view/eigen-canvas.ts    # 特征直线、向量与迭代轨迹渲染
├── view/svd-canvas.ts      # 单位圆、网格与 SVD 阶段渲染
└── styles.css             # 视觉与响应式布局
```

数学逻辑与渲染完全分离。后续加入“张成空间”“矩阵变换”等阶段时，可以复用 `Vector2` API 和画布坐标系统，而不需要改写现有交互。

## 学习文档

- [第一、第二阶段原始问答记录](docs/stages-01-02-guide.md)
