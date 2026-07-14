## 第一阶段

### 向量加法和标题乘法分别有什么用？会得到什么效果？组合使用又有什么效果

你说的“标题乘法”应该是“标量乘法”。这两种运算共同构成了线性代数最核心的操作。

### 1. 向量加法：合并两个位移

设：

\[
u=(1,0.5),\qquad v=(0.5,1.5)
\]

那么：

\[
u+v=(1+0.5,\ 0.5+1.5)=(1.5,2)
\]

几何效果是“首尾相接”：

1. 先沿 \(u\) 移动；
2. 再沿 \(v\) 移动；
3. 从原点直接指向终点的箭头就是 \(u+v\)。

它可以表示合力、总位移、速度叠加等。

---

### 2. 标量乘法：改变长度或方向

用一个数字乘向量：

\[
c u=(c u_x,\ c u_y)
\]

例如：

\[
2u=(2,1)
\]

效果是 \(u\) 的长度变成两倍，方向不变。

\[
-1u=(-1,-0.5)
\]

效果是长度不变，但方向完全反转。

一般规律：

- \(c>1\)：同方向拉长；
- \(0<c<1\)：同方向缩短；
- \(c=0\)：变成零向量；
- \(c<0\)：方向反转，并按 \(|c|\) 缩放。

---

### 3. 组合使用：线性组合

先分别缩放，再进行加法：

\[
w=cu+dv
\]

例如当前程序中的：

\[
c=2,\qquad d=-1
\]

得到：

\[
w=2u-v
\]

分别计算：

\[
2u=(2,1)
\]

\[
-v=(-0.5,-1.5)
\]

最后相加：

\[
w=(2,1)+(-0.5,-1.5)=(1.5,-0.5)
\]

在程序画布中，虚线展示的就是：

```text
原点 ──2u──> 中间点 ──(-v)──> 最终点
```

深色箭头 \(w\) 则直接从原点指向最终点。

### 组合使用的关键效果

如果 \(u\) 和 \(v\) 不共线，不断改变 \(c,d\)，\(w\) 可以到达整个二维平面：

\[
\operatorname{span}(u,v)=\mathbb R^2
\]

如果 \(u\) 和 \(v\) 共线，例如：

\[
u=(1,1),\qquad v=(2,2)
\]

那么无论如何改变 \(c,d\)，结果都只能落在同一条直线上。

因此可以这样理解：

- 向量加法：组合不同方向；
- 标量乘法：控制每个方向走多少；
- 线性组合：使用已有方向构造新的向量；
- 所有线性组合：形成这些向量的张成空间。

### 讲解一下第一阶段的代码

第一阶段的核心目标是：让用户调整 \(u,v,c,d\)，实时计算并绘制

\[
w=cu+dv
\]

代码被分成四层：

```text
main.ts
  ↓ 创建应用
app.ts
  ↓ 管理状态、响应操作
vector2.ts
  ↓ 执行数学计算
vector-canvas.ts
  ↓ 把结果绘制到 Canvas
```

## 1. 浏览器入口 `main.ts`

[main.ts](D:/MilesLi/VectorSpaceExplorer/src/main.ts)

```ts
import "./styles.css";
import { VectorSpaceExplorer } from "./app";

const root = document.querySelector<HTMLElement>("#app");
if (!root) throw new Error("Missing application root.");

new VectorSpaceExplorer(root).mount();
```

它只负责三件事：

1. 加载样式；
2. 找到 HTML 中的 `<div id="app">`；
3. 创建应用并调用 `mount()`。

入口保持简单，具体业务全部交给 `VectorSpaceExplorer`。

---

## 2. 数学层 `vector2.ts`

[vector2.ts](D:/MilesLi/VectorSpaceExplorer/src/math/vector2.ts)

### 向量类型

```ts
export interface Vector2 {
  readonly x: number;
  readonly y: number;
}
```

二维向量用两个分量表示：

```ts
{ x: 1, y: 0.5 }
```

`readonly` 表示代码不能直接修改已有向量：

```ts
u.x = 10; // TypeScript 报错
```

程序通过创建新对象更新向量，减少意外状态修改。

### 创建向量

```ts
export const vector = (x: number, y: number): Vector2 => ({ x, y });
```

于是可以写：

```ts
const u = vector(1, 0.5);
```

而不用反复写对象类型。

### 向量加法

```ts
export const add = (a: Vector2, b: Vector2): Vector2 =>
  vector(a.x + b.x, a.y + b.y);
```

对应：

\[
(a_x,a_y)+(b_x,b_y)
=
(a_x+b_x,a_y+b_y)
\]

### 标量乘法

```ts
export const scale = (scalar: number, value: Vector2): Vector2 =>
  vector(scalar * value.x, scalar * value.y);
```

例如：

```ts
scale(2, vector(1, 0.5))
```

得到：

```ts
(2, 1)
```

### 线性组合

```ts
export const linearCombination = (
  u: Vector2,
  v: Vector2,
  c: number,
  d: number,
): Vector2 => add(scale(c, u), scale(d, v));
```

它没有重复写坐标公式，而是组合前面的 API：

```text
scale(c, u)  → cu
scale(d, v)  → dv
add(cu, dv)  → cu + dv
```

这就是第一阶段最核心的函数。

初始数据为：

```ts
u = (1, 0.5)
v = (0.5, 1.5)
c = 2
d = -1
```

所以：

\[
cu=(2,1)
\]

\[
dv=(-0.5,-1.5)
\]

\[
w=(2,1)+(-0.5,-1.5)=(1.5,-0.5)
\]

### 行列式

```ts
export const determinant = (u: Vector2, v: Vector2): number =>
  u.x * v.y - u.y * v.x;
```

对应：

\[
\det(u,v)=u_xv_y-u_yv_x
\]

它用来判断两个向量是否提供了两个不同方向：

- \(\det(u,v)\neq0\)：不共线，可以张成平面；
- \(\det(u,v)=0\)：共线，只能张成直线。

### 判断线性无关

```ts
export const areLinearlyIndependent = (
  u: Vector2,
  v: Vector2,
  epsilon = 1e-9,
): boolean => Math.abs(determinant(u, v)) > epsilon;
```

这里没有直接写：

```ts
determinant(u, v) !== 0
```

因为浮点计算可能得到类似：

```text
0.000000000000001
```

`epsilon` 用来把足够接近零的数视为零。

---

## 3. 应用状态 `app.ts`

[app.ts](D:/MilesLi/VectorSpaceExplorer/src/app.ts)

应用的所有可变数据集中在：

```ts
interface ExplorerState {
  u: Vector2;
  v: Vector2;
  c: number;
  d: number;
  trail: Vector2[];
}
```

初始状态：

```ts
const DEFAULT_STATE: ExplorerState = {
  u: vector(1, 0.5),
  v: vector(0.5, 1.5),
  c: 2,
  d: -1,
  trail: [],
};
```

其中：

- `u`、`v`：两个基础向量；
- `c`、`d`：两个系数；
- `trail`：结果向量端点经过的位置。

`state` 是页面数据的唯一来源：

```ts
private state: ExplorerState = { ...DEFAULT_STATE, trail: [] };
```

页面显示内容都从它计算出来。

### `mount()` 初始化页面

```ts
mount(): void {
  this.root.innerHTML = html`...`;

  const canvas = this.requireElement<HTMLCanvasElement>("#vector-canvas");
  this.canvasView = new VectorCanvas(canvas);
  this.bindEvents();
  this.update(false);
}
```

初始化顺序是：

1. 创建页面 HTML；
2. 创建 Canvas 渲染器；
3.绑定滑块和按钮事件；
4. 执行第一次计算与绘制。

### 滑块事件

```ts
cInput.addEventListener("input", () => {
  this.state.c = Number(cInput.value);
  this.update(true);
});
```

拖动 `c` 时：

1. 从滑块读取字符串；
2. 转换为数字；
3. 写入 `state.c`；
4. 调用 `update(true)`。

`true` 表示把新结果加入轨迹。

`d` 的处理方式相同。

### 修改向量分量

输入框使用两个自定义属性：

```html
<input data-vector="u" data-axis="x" />
```

代码读取它们：

```ts
const name = input.dataset.vector as "u" | "v";
const axis = input.dataset.axis as "x" | "y";
```

然后更新指定分量：

```ts
this.state[name] = {
  ...this.state[name],
  [axis]: value,
};
```

例如修改 `u.x`，原来的 `u.y` 会被保留。

修改基础向量后，旧轨迹已经没有参考意义，所以会清空：

```ts
this.state.trail = [];
```

### 统一更新入口

最重要的是：

```ts
private update(addToTrail: boolean): void {
  const result = linearCombination(
    this.state.u,
    this.state.v,
    this.state.c,
    this.state.d,
  );

  if (addToTrail) {
    this.state.trail.push(result);
    if (this.state.trail.length > 140) this.state.trail.shift();
  }

  this.canvasView?.render({ ...this.state, result });
  this.renderEquation(result);
  this.renderInsight();
}
```

它构成完整更新流程：

```text
用户操作
  ↓
修改 state
  ↓
计算 w = cu + dv
  ↓
更新轨迹
  ↓
重绘 Canvas
  ↓
更新公式和线性相关提示
```

轨迹最多保留 140 个点：

```ts
if (this.state.trail.length > 140) {
  this.state.trail.shift();
}
```

防止用户长时间拖动后数组无限增长。

### 判断张成情况

```ts
const det = determinant(this.state.u, this.state.v);
const independent = areLinearlyIndependent(this.state.u, this.state.v);
```

根据结果显示：

- “两个独立方向”；
- “线性相关：只有一个方向”。

这就是“公式结果”与“几何解释”的连接点。

---

## 4. Canvas 渲染层

[vector-canvas.ts](D:/MilesLi/VectorSpaceExplorer/src/view/vector-canvas.ts)

渲染器接收一个完整场景：

```ts
export interface VectorScene {
  readonly u: Vector2;
  readonly v: Vector2;
  readonly c: number;
  readonly d: number;
  readonly result: Vector2;
  readonly trail: readonly Vector2[];
}
```

它不管理滑块，也不决定数学状态，只负责把场景画出来。

### 数学坐标转换为屏幕坐标

数学坐标系：

- 原点在中心；
- \(x\) 向右；
- \(y\) 向上。

Canvas 坐标系：

- 原点默认在左上角；
- \(x\) 向右；
- \(y\) 向下。

因此转换函数是：

```ts
const toScreen = (value: Vector2): Point => ({
  x: origin.x + value.x * unit,
  y: origin.y - value.y * unit,
});
```

注意 `y` 使用减法：

```ts
origin.y - value.y * unit
```

这一步把 Canvas 向下的正方向翻转成数学坐标系向上的正方向。

### 自动调整显示范围

```ts
private getExtent(scene: VectorScene): number {
  const cu = scale(scene.c, scene.u);
  const values = [scene.u, scene.v, cu, scene.result];
  const max = Math.max(
    ...values.flatMap(({ x, y }) => [Math.abs(x), Math.abs(y)]),
  );

  return Math.max(4, Math.ceil(max + 0.75));
}
```

如果结果向量变长，坐标范围会自动扩大，避免箭头跑出画布。

### 绘制线性组合过程

```ts
const cu = scale(scene.c, scene.u);
const dv = scale(scene.d, scene.v);
```

第一段虚线：

```ts
this.drawGuide(origin, toScreen(cu), COLORS.u);
```

表示从原点走到 \(cu\)。

第二段虚线：

```ts
this.drawGuide(
  toScreen(cu),
  toScreen(add(cu, dv)),
  COLORS.v,
);
```

表示从 \(cu\) 再移动 \(dv\)。

最终点就是：

\[
cu+dv=w
\]

所以画面表达的是：

```text
原点 ──cu──> cu ──dv──> w
```

### 绘制三个主要向量

```ts
this.drawArrow(origin, toScreen(scene.u), COLORS.u, "u", 2.25);
this.drawArrow(origin, toScreen(scene.v), COLORS.v, "v", 2.25);
this.drawArrow(origin, toScreen(scene.result), COLORS.result, "w", 3.4);
```

其中结果向量 `w` 线宽更大，因此视觉层级更高。

### 箭头如何生成

```ts
const angle = Math.atan2(to.y - from.y, to.x - from.x);
```

先计算箭头方向角度。

箭头主体是一条线：

```ts
ctx.moveTo(from.x, from.y);
ctx.lineTo(to.x, to.y);
ctx.stroke();
```

箭头尖端则根据方向角计算两个侧点：

```ts
ctx.lineTo(
  to.x - head * Math.cos(angle - Math.PI / 7),
  to.y - head * Math.sin(angle - Math.PI / 7),
);
```

最后组成三角形并填充。

### 高清屏适配

```ts
const ratio = Math.min(window.devicePixelRatio || 1, 2);
```

Canvas 的实际像素尺寸会乘以设备像素比，同时通过：

```ts
this.context.setTransform(ratio, 0, 0, ratio, 0, 0);
```

保持绘制代码仍使用 CSS 像素。

这样在高分屏上网格和箭头不会模糊。

`ResizeObserver` 会在容器尺寸变化时重新调整 Canvas：

```ts
this.resizeObserver = new ResizeObserver(() => this.resize());
```

因此移动端或窗口缩放时无需手动刷新。

---

## 一次完整交互如何执行

假设把 `c` 从 `2` 调到 `1.5`：

```text
滑块触发 input 事件
        ↓
state.c = 1.5
        ↓
update(true)
        ↓
linearCombination(u, v, 1.5, -1)
        ↓
计算得到新的 w
        ↓
把 w 加入 trail
        ↓
VectorCanvas.render(...)
        ↓
重画网格、虚线、u、v、w 和轨迹
        ↓
更新页面公式与行列式提示
```

这种结构的关键优点是：

- `vector2.ts` 不接触 DOM，可以独立测试；
- `vector-canvas.ts` 不管理应用状态；
- `app.ts` 不关心箭头尖端怎么画；
- `main.ts` 只负责启动程序。

因此后续修改数学算法、界面控制或 Canvas 样式时，彼此影响较小。

### 沿u走，沿v走，指什么？沿u,v的方向？

对，“沿 \(u\) 走”和“沿 \(v\) 走”，就是沿着向量 \(u\)、\(v\) 所指的方向移动。

但还要加一个关键点：系数 \(c,d\) 决定移动的长度和正反方向。

假设：

\[
u=(1,0.5),\qquad v=(0.5,1.5)
\]

### 沿 \(u\) 走

“沿 \(u\) 走 \(c\) 倍”就是：

\[
cu
\]

例如：

\[
2u=2(1,0.5)=(2,1)
\]

表示从原点出发，沿 \(u\) 指向的方向，走到 \((2,1)\)。

如果：

\[
-2u=(-2,-1)
\]

则沿 \(u\) 的相反方向移动两倍。

因此：

- \(c>0\)：沿 \(u\) 的正方向；
- \(c<0\)：沿 \(u\) 的反方向；
- \(|c|\)：控制移动长度；
- \(c=0\)：完全不沿 \(u\) 移动。

### 沿 \(v\) 走

同理，“沿 \(v\) 走 \(d\) 倍”就是：

\[
dv
\]

例如：

\[
-v=-1(0.5,1.5)=(-0.5,-1.5)
\]

表示沿 \(v\) 的相反方向移动。

### 为什么程序中要先沿 \(u\)，再沿 \(v\)？

线性组合是：

\[
w=cu+dv
\]

可以把它理解成两次位移：

```text
原点
  └──沿 u 移动 c 倍──> cu
                         └──沿 v 移动 d 倍──> cu + dv
```

当前默认值是：

\[
c=2,\qquad d=-1
\]

所以先移动：

\[
2u=(2,1)
\]

再从 \((2,1)\) 沿 \(v\) 的反方向移动：

\[
-v=(-0.5,-1.5)
\]

最终到达：

\[
(2,1)+(-0.5,-1.5)=(1.5,-0.5)
\]

程序中的两段虚线表示这两次移动，深色箭头 \(w\) 则直接从原点指向最终位置。

还有一点很重要：先沿 \(u\) 再沿 \(v\)，与先沿 \(v\) 再沿 \(u\) 的结果相同，因为向量加法满足：

\[
cu+dv=dv+cu
\]

所以“先后顺序”只是为了方便画出来，最终结果不会改变。

### 只学第一阶段的内容，有什么可以在现实生活中运用的场景了？我想每学一阶段，就尝试和现实问题结合起来，让知识用起来

只学完第一阶段，你已经能处理一类非常常见的问题：

> 两种基础作用分别乘以不同强度，然后叠加成一个总结果。

也就是：

\[
w=cu+dv
\]

这里的“向量”不一定代表空间方向，也可以代表资源、营养、成本、力、速度等多个同时变化的量。

## 1. 游戏角色或机器人移动

这是与当前页面最直接的应用。

假设：

\[
u=(1,0)
\]

代表向右移动，

\[
v=(0,1)
\]

代表向上移动。

键盘或者摇杆输入为：

\[
c=0.8,\qquad d=-0.5
\]

那么实际移动方向是：

\[
w=0.8u-0.5v=(0.8,-0.5)
\]

意思是：

- 向右移动 0.8；
- 向下移动 0.5；
- 合成后得到斜向右下方的移动。

代码中经常直接这样写：

```ts
const movement = linearCombination(
  rightDirection,
  forwardDirection,
  horizontalInput,
  verticalInput,
);
```

现实对应：

| 程序变量 | 游戏或机器人含义 |
|---|---|
| \(u\) | 第一个基础移动方向 |
| \(v\) | 第二个基础移动方向 |
| \(c\) | 第一个方向的输入强度 |
| \(d\) | 第二个方向的输入强度 |
| \(w\) | 最终移动方向和速度 |

如果 \(u,v\) 不共线，机器人可以在平面上自由移动；如果共线，它就只能前后移动。

---

## 2. 船、飞机或无人机的速度合成

假设船自身产生的速度是：

\[
u=(3,0)
\]

表示每小时向东 3 千米。

水流速度是：

\[
v=(0.5,1)
\]

表示每小时向东 0.5 千米、向北 1 千米。

如果发动机强度为 \(c=0.8\)，水流强度为 \(d=1\)，实际速度就是：

\[
w=0.8u+v
\]

计算：

\[
0.8u=(2.4,0)
\]

\[
w=(2.4,0)+(0.5,1)=(2.9,1)
\]

船头虽然朝东，实际航迹却会向东北偏移。

如果航行 2 小时，则位移为：

\[
2w=(5.8,2)
\]

这里同时使用了：

- 标量乘法：调整发动机强度和航行时间；
- 向量加法：合成发动机速度与水流速度；
- 线性组合：得到最终速度。

---

## 3. 两个力的合成

假设一个物体被两根绳子拉动。

第一根绳子的单位方向：

\[
u=(1,0)
\]

第二根绳子的单位方向：

\[
v=(0.5,0.866)
\]

其中第二根绳子大约与水平方向成 \(60^\circ\)。

如果两根绳子的拉力分别为：

\[
c=10,\qquad d=6
\]

合力就是：

\[
w=10u+6v
\]

计算：

\[
10u=(10,0)
\]

\[
6v=(3,5.196)
\]

所以：

\[
w=(13,5.196)
\]

这表示物体最终受到一个向右上方的合力。

在当前程序中可以把：

- `u`、`v` 设置成两个单位方向；
- `c`、`d` 看作拉力大小；
- `w` 看作合力。

需要注意：绳子的拉力通常不能是负数，因为绳子只能拉，不能推。

---

## 4. 配餐和营养组合

向量也可以表示两项营养数据。

假设一份食物 A 包含：

\[
u=(20,10)
\]

即 20 克蛋白质、10 克碳水。

一份食物 B 包含：

\[
v=(5,30)
\]

即 5 克蛋白质、30 克碳水。

吃两份 A 和一份 B：

\[
c=2,\qquad d=1
\]

总营养为：

\[
w=2u+v
\]

\[
w=2(20,10)+(5,30)=(45,50)
\]

即：

- 蛋白质 45 克；
- 碳水 50 克。

这里：

| 数学变量 | 配餐含义 |
|---|---|
| \(u\) | 每份食物 A 的营养 |
| \(v\) | 每份食物 B 的营养 |
| \(c\) | 食物 A 的份数 |
| \(d\) | 食物 B 的份数 |
| \(w\) | 总营养 |

这类问题通常要求：

\[
c\ge0,\qquad d\ge0
\]

因为现实中不能吃“负一份食物”。

---

## 5. 生产和资源预算

假设生产一个产品 A 需要：

\[
u=(2,1)
\]

即 2 单位材料、1 小时人工。

生产一个产品 B 需要：

\[
v=(1,3)
\]

即 1 单位材料、3 小时人工。

如果生产 4 个 A 和 2 个 B：

\[
w=4u+2v
\]

得到：

\[
w=4(2,1)+2(1,3)
\]

\[
w=(8,4)+(2,6)=(10,10)
\]

所以总共需要：

- 10 单位材料；
- 10 小时人工。

这已经是线性规划和运筹优化最基础的模型。

---

## “线性相关”在现实中表示什么

假设两种生产方案分别消耗：

\[
u=(1,2)
\]

\[
v=(2,4)
\]

因为：

\[
v=2u
\]

两种方案的资源比例完全相同。

虽然看起来有两种方案，但第二种没有提供新的资源组合方式。无论如何调整数量，总资源只能保持：

\[
\text{人工}=2\times\text{材料}
\]

这就是现实中的“第二个方案没有提供新的自由度”。

相反，如果：

\[
u=(1,2),\qquad v=(2,1)
\]

它们不共线，就可以通过调整数量改变材料与人工的比例。

## 第一阶段的通用应用模板

遇到现实问题时，可以按照下面的方式建模：

1. 确定两个坐标分别表示什么；
2. 找到两种基础作用 \(u,v\)；
3. 确定作用强度或数量 \(c,d\)；
4. 计算总结果：

\[
w=cu+dv
\]

5. 判断系数能否为负；
6. 判断 \(u,v\) 是否提供了两个独立方向。

它适合满足两个条件的问题：

- 效果可以直接相加；
- 效果与数量成正比。

如果数量翻倍但效果不翻倍，例如存在摩擦、饱和、折扣、碰撞或化学反应，这个简单线性模型就不够了。

最适合你现在动手做的现实小项目是“二维机器人控制器”：把 \(u,v\) 作为两个移动或推进方向，把 \(c,d\) 作为键盘/摇杆输入，实时计算机器人的最终速度。它与当前第一阶段代码几乎完全对应。

### 这些是假设的应用，还是现实业务中实际会使用的？

是现实业务中真正会使用的。准确地说：

> 场景是真实的，前面举的数字是为了教学而假设的；第一阶段展示的是实际系统中的核心计算，但省略了约束、误差和非线性因素。

## 哪些是实际直接使用的

| 场景 | 是否真实使用 | 第一阶段对应计算 |
|---|---|---|
| 游戏角色、机器人移动 | 直接使用 | 多个方向向量按输入强度叠加 |
| 船舶、飞机导航 | 直接使用 | 自身速度、风速、水流速度相加 |
| 力学和结构工程 | 直接使用 | 多个力按照方向和大小合成 |
| 生产资源计算 | 直接使用 | 单件资源消耗乘产量后求和 |
| 配方与营养统计 | 直接使用 | 单位成分乘数量后求和 |

### 游戏与机器人

游戏代码中经常真的会出现：

```ts
movement =
  scale(horizontalInput, rightDirection)
  + scale(verticalInput, forwardDirection);
```

用当前 API 就是：

```ts
const movement = linearCombination(
  rightDirection,
  forwardDirection,
  horizontalInput,
  verticalInput,
);
```

实际系统还会追加：

- 最大速度限制；
- 碰撞检测；
- 加速度和平滑；
- 坐标系转换；
- 地面坡度。

但最底层的方向合成就是第一阶段的线性组合。

### 航空和航海

飞机的地面速度确实可以表示为：

\[
v_{\text{ground}}
=
v_{\text{aircraft relative to air}}
+
v_{\text{wind}}
\]

船舶同样有：

\[
v_{\text{ground}}
=
v_{\text{ship relative to water}}
+
v_{\text{current}}
\]

这是实际导航计算，不只是类比。

真实业务还会考虑风速随时间变化、球面坐标、海流模型和测量误差。

### 工程中的力

经典力学中，多个力的合力确实是：

\[
F_{\text{total}}
=
F_1+F_2+\cdots+F_n
\]

如果提前把方向写成单位向量：

\[
F=c_1u_1+c_2u_2+\cdots+c_nu_n
\]

这里的系数就是力的大小。

桥梁、机械结构、机器人机械臂和静力平衡分析都会使用这种计算。大型工程软件只是把二维扩展到了三维，并把成千上万个向量和矩阵组织起来。

## 生产资源计算是典型的真实业务

假设工厂有两种产品：

\[
u=(2,1)
\]

表示产品 A 每件需要：

- 2 千克材料；
- 1 小时人工。

\[
v=(1,3)
\]

表示产品 B 每件需要：

- 1 千克材料；
- 3 小时人工。

订单要求生产：

\[
c=400,\qquad d=200
\]

资源需求就是：

\[
w=400u+200v
\]

得到：

\[
w=(1000,1000)
\]

即需要：

- 1000 千克材料；
- 1000 小时人工。

真实企业中的 MRP（物料需求计划）、BOM（物料清单）、产能规划都包含这种计算。

区别只是现实系统不会只有两个资源，可能是：

```text
钢材
塑料
芯片
电池
装配工时
测试工时
运输空间
```

二维向量会变成几十维或几千维向量，但计算仍然是线性组合。

## 哪些部分属于简化

第一阶段假设系统满足：

\[
\text{两倍输入}\Rightarrow\text{两倍效果}
\]

并且：

\[
\text{总效果}=\text{各部分效果直接相加}
\]

现实中经常还存在：

- 固定启动成本；
- 数量折扣；
- 最大产能；
- 摩擦和阻力；
- 电机饱和；
- 食物吸收率差异；
- 原材料损耗；
- 测量误差；
- 系数不能为负；
- 数量必须是整数。

例如生产 100 件产品的成本不一定正好是生产 1 件的 100 倍，因为可能有开机成本和批量折扣。

因此现实业务通常采用：

```text
线性组合
+ 约束条件
+ 非线性修正
+ 优化算法
```

但线性组合依然经常是整个系统的基础层。

## 为什么现实中通常写成矩阵

第一阶段是：

\[
w=cu+dv
\]

把 \(u,v\) 放进矩阵：

\[
A=
\begin{bmatrix}
|&|\\
u&v\\
|&|
\end{bmatrix}
\]

把数量放进向量：

\[
x=
\begin{bmatrix}
c\\
d
\end{bmatrix}
\]

那么：

\[
w=Ax
\]

现实业务中一般会扩展为：

\[
\text{总资源}
=
\text{单位资源消耗矩阵}
\times
\text{产品数量向量}
\]

所以第一阶段并不是“假的应用”，而是现实系统的最小版本：

- 你的页面：两个方向、两个系数、二维结果；
- 现实系统：上千个方向、上千个系数、高维结果；
- 底层运算：仍然是标量乘法和向量加法。

如果希望马上做一个真正有业务味道的练习，最合适的是“生产资源需求计算器”：输入两种产品的材料和工时消耗，再输入订单数量，实时计算总材料、总工时以及是否超出库存和产能。它可以直接使用第一阶段的数学，不需要等学完后面的内容。

## 第二阶段

### 再为我讲解下第二阶段的代码

第二阶段的核心变化是：

> 第一阶段只计算一组 \(c,d\)，第二阶段同时计算大量 \(c,d\)，观察所有结果形成什么空间。

第一阶段：

\[
w=cu+dv
\]

第二阶段：

\[
\{cu+dv\mid c,d\in\mathbb R\}
\]

代码调用关系是：

```text
span-main.ts
   ↓
span-app.ts
   ↓
span2.ts：批量生成线性组合
   ↓
span-canvas.ts：绘制点、网格和边界
```

## 1. 页面入口

[span-main.ts](D:/MilesLi/VectorSpaceExplorer/src/span-main.ts)

```ts
import "./styles.css";
import "./span-styles.css";
import { SpanExplorer } from "./span-app";

const root = document.querySelector<HTMLElement>("#app");
if (!root) throw new Error("Missing application root.");

new SpanExplorer(root).mount();
```

它与第一阶段入口基本相同：

- `styles.css`：所有阶段共享的基础样式；
- `span-styles.css`：第二阶段专用样式；
- `SpanExplorer`：第二阶段应用；
- `mount()`：创建页面并启动交互。

---

# 2. 批量采样数学层

[span2.ts](D:/MilesLi/VectorSpaceExplorer/src/math/span2.ts)

## 一个采样点包含什么

```ts
export interface LinearCombinationSample {
  readonly c: number;
  readonly d: number;
  readonly value: Vector2;
}
```

每个样本不仅保存最终向量，还保存产生它的系数。

例如：

```ts
{
  c: 2,
  d: -1,
  value: vector(1.5, -0.5)
}
```

表示：

\[
2u-v=(1.5,-0.5)
\]

保存 `c,d` 的好处是后续可以：

- 绘制系数网格；
- 查询某个点由什么系数产生；
- 对点进行颜色编码；
- 显示系数与结果之间的对应关系。

## 采样配置

```ts
export interface SamplingOptions {
  readonly range: number;
  readonly steps: number;
}
```

其中：

- `range`：系数范围；
- `steps`：每个系数轴上取多少个值。

默认值为：

```ts
range: 3,
steps: 31,
```

所以：

\[
c,d\in[-3,3]
\]

每个方向采样 31 个数，总样本数是：

\[
31\times31=961
\]

## 计算采样间隔

```ts
const range = Math.abs(options.range);
const steps = Math.max(2, Math.floor(options.steps));
const interval = (range * 2) / (steps - 1);
```

当：

```ts
range = 3
steps = 31
```

间隔就是：

\[
\frac{3-(-3)}{31-1}
=
\frac{6}{30}
=
0.2
\]

因此系数序列是：

```text
-3.0, -2.8, -2.6, ..., 0, ..., 2.8, 3.0
```

UI 只允许奇数个采样点：

```html
min="9" max="51" step="2"
```

这样对称区间中一定包含零。

## 双重循环生成样本

```ts
for (let cIndex = 0; cIndex < steps; cIndex += 1) {
  const c = -range + cIndex * interval;

  for (let dIndex = 0; dIndex < steps; dIndex += 1) {
    const d = -range + dIndex * interval;

    samples.push({
      c,
      d,
      value: linearCombination(u, v, c, d),
    });
  }
}
```

外层遍历 \(c\)，内层遍历 \(d\)。

可以理解成：

```text
c = -3
  d = -3
  d = -2.8
  d = -2.6
  ...

c = -2.8
  d = -3
  d = -2.8
  ...
```

每组系数都调用第一阶段已有的：

```ts
linearCombination(u, v, c, d)
```

所以第二阶段没有重新实现向量运算，而是在第一阶段的数学 API 上进行批量计算。

## 为什么不能真的画“所有”线性组合

因为实数 \(c,d\) 有无限多个取值，计算机无法枚举：

\[
c,d\in\mathbb R
\]

因此只能在有限范围中取有限样本：

\[
c,d\in[-3,3]
\]

这些点不是完整张成空间，而是完整张成空间的有限观察窗口。

扩大 `range` 会看到更大的区域；增加 `steps` 只会让点更密集。

---

# 3. 判断张成维数

```ts
export const spanDimension = (
  u: Vector2,
  v: Vector2,
  epsilon = 1e-9,
): 0 | 1 | 2 => {
  if (Math.abs(determinant(u, v)) > epsilon) return 2;
  if (magnitude(u) > epsilon || magnitude(v) > epsilon) return 1;
  return 0;
};
```

结果只可能是 0、1、2。

## 维数为 2

```ts
determinant(u, v) !== 0
```

表示 \(u,v\) 不共线：

\[
\operatorname{span}(u,v)=\mathbb R^2
\]

采样点形成二维区域。

## 维数为 1

行列式为零，但至少有一个非零向量：

```ts
det(u, v) = 0
u !== 0 或 v !== 0
```

表示向量共线，所有结果只能落在一条直线上。

例如：

\[
u=(1,1),\qquad v=(2,2)
\]

则：

\[
cu+dv
=
(c+2d)(1,1)
\]

虽然有两个系数，最终仍然只剩一个方向。

## 维数为 0

如果：

\[
u=(0,0),\qquad v=(0,0)
\]

那么：

\[
cu+dv=(0,0)
\]

无论系数如何变化，结果永远只有原点。

---

# 4. 应用状态

[span-app.ts](D:/MilesLi/VectorSpaceExplorer/src/span-app.ts)

```ts
interface SpanState {
  u: Vector2;
  v: Vector2;
  range: number;
  steps: number;
  showMesh: boolean;
}
```

与第一阶段相比，不再保存某一个 `c,d`，而是保存采样规则：

- `u,v`：生成方向；
- `range`：系数范围；
- `steps`：每个系数轴的采样数量；
- `showMesh`：是否连接采样点。

默认状态：

```ts
const DEFAULT_STATE: SpanState = {
  u: vector(1, 0),
  v: vector(0.5, 1),
  range: 3,
  steps: 31,
  showMesh: true,
};
```

这两个向量不共线，因此默认看到一个二维平行四边形区域。

---

# 5. 控件事件

## 修改系数范围

```ts
range.addEventListener("input", () => {
  this.state.range = Number(range.value);
  this.update();
});
```

扩大范围意味着：

\[
[-3,3]\rightarrow[-6,6]
\]

结果点集向外扩张。

它改变的是“观察多大范围”。

## 修改采样密度

```ts
density.addEventListener("input", () => {
  this.state.steps = Number(density.value);
  this.update();
});
```

例如：

\[
31^2=961
\]

提升到：

\[
51^2=2601
\]

区域大小不变，但点之间的空隙变小。

这是很重要的区别：

- `range` 决定采样区域有多大；
- `steps` 决定采样点有多密。

## 显示或隐藏网格

```ts
mesh.addEventListener("change", () => {
  this.state.showMesh = mesh.checked;
  this.update();
});
```

关闭后只画样本点，打开后会连接相邻系数产生的结果。

---

# 6. 预设实验

## 铺满平面

```ts
u = vector(1, 0);
v = vector(0.5, 1);
```

行列式：

\[
\det(u,v)
=
1\times1-0\times0.5
=
1
\]

因此张成维数为 2。

## 压成直线

```ts
u = vector(1, 1);
v = vector(2, 2);
```

因为：

\[
v=2u
\]

行列式为零，张成维数为 1。

## 近乎共线

```ts
u = vector(1, 1);
v = vector(1.08, 1);
```

它们并不完全共线，因此数学上的张成维数仍然是 2。

但两个方向非常接近，采样区域会形成一个很窄的平行四边形。

这说明：

> 维数只区分“是否完全共线”，而形状宽窄还能反映两个方向有多接近。

---

# 7. 统一更新流程

```ts
private update(): void {
  const det = determinant(this.state.u, this.state.v);
  const dimension = spanDimension(this.state.u, this.state.v);

  const samples = sampleLinearCombinations(
    this.state.u,
    this.state.v,
    this.state,
  );

  this.canvasView?.render({
    ...this.state,
    samples,
    dimension,
  });

  // 更新文字和统计
  ...
}
```

一次更新过程是：

```text
用户修改向量、范围或密度
        ↓
计算 det(u,v)
        ↓
判断张成维数
        ↓
生成 steps² 个线性组合
        ↓
把样本交给 Canvas
        ↓
更新样本数量和空间说明
```

`this.state` 包含的字段多于 `SamplingOptions`，但 TypeScript 使用结构化类型，只要它包含：

```ts
range
steps
```

就可以作为采样配置传入。

---

# 8. “近乎共线”如何判断

```ts
const denominator = magnitude(this.state.u) * magnitude(this.state.v);

const normalizedArea =
  denominator > 1e-9
    ? Math.abs(det) / denominator
    : 0;
```

数学上：

\[
\frac{|\det(u,v)|}{\|u\|\|v\|}
=
|\sin\theta|
\]

其中 \(\theta\) 是两个向量的夹角。

所以：

- 接近 1：两个方向接近垂直；
- 接近 0：两个方向接近共线。

代码使用：

```ts
const isNear =
  dimension === 2 &&
  normalizedArea < 0.1;
```

这表示：

- 它们确实线性无关；
- 但夹角已经非常小。

因此页面显示“2 · 很窄的平面”。

---

# 9. Canvas 场景

[span-canvas.ts](D:/MilesLi/VectorSpaceExplorer/src/view/span-canvas.ts)

```ts
export interface SpanScene {
  readonly u: Vector2;
  readonly v: Vector2;
  readonly samples: readonly LinearCombinationSample[];
  readonly steps: number;
  readonly showMesh: boolean;
  readonly dimension: 0 | 1 | 2;
}
```

渲染器不负责生成样本，只接收已经计算好的数据。

这继续保持了分层：

- `span2.ts`：负责数学；
- `span-app.ts`：负责状态；
- `span-canvas.ts`：负责绘图。

---

# 10. 为什么采样区域是平行四边形

系数范围是一个正方形：

\[
(c,d)\in[-r,r]\times[-r,r]
\]

映射关系是：

\[
(c,d)\mapsto cu+dv
\]

正方形的四个角分别是：

\[
-r u-r v
\]

\[
-r u+r v
\]

\[
r u+r v
\]

\[
r u-r v
\]

当 \(u,v\) 不共线时，这四个点构成平行四边形。

代码从样本数组中找到四个角：

```ts
const corners = [
  scene.samples[0],
  scene.samples[scene.steps - 1],
  scene.samples[last],
  scene.samples[last - (scene.steps - 1)],
];
```

由于样本顺序是外层 `c`、内层 `d`：

```text
samples[0]
    c=-r, d=-r

samples[steps-1]
    c=-r, d=+r

samples[last]
    c=+r, d=+r

samples[last-(steps-1)]
    c=+r, d=-r
```

然后连接并填充：

```ts
ctx.closePath();
ctx.fill();
ctx.stroke();
```

如果张成维数不是 2，就不绘制这个区域：

```ts
if (scene.dimension !== 2) return;
```

因为共线时所谓的“平行四边形”已经坍缩成线段。

---

# 11. 系数网格如何绘制

样本保存在一维数组中，但逻辑上是一个二维网格。

样本索引公式是：

```ts
cIndex * steps + dIndex
```

## 固定 \(c\)，改变 \(d\)

```ts
for (let cIndex = 0; cIndex < steps; cIndex += 1) {
  for (let dIndex = 0; dIndex < steps; dIndex += 1) {
    const point =
      samples[cIndex * steps + dIndex].value;
  }
}
```

这里 \(c\) 不变、\(d\) 变化：

\[
cu+dv
\]

只沿着 \(v\) 的方向移动，所以画出橙色线。

## 固定 \(d\)，改变 \(c\)

第二组循环交换遍历顺序：

```ts
for (let dIndex = 0; dIndex < steps; dIndex += 1) {
  for (let cIndex = 0; cIndex < steps; cIndex += 1) {
    const point =
      samples[cIndex * steps + dIndex].value;
  }
}
```

这里 \(d\) 不变、\(c\) 变化，只沿着 \(u\) 的方向移动，所以画出蓝色线。

因此网格本身也在表达：

- 蓝线族代表 \(u\) 方向；
- 橙线族代表 \(v\) 方向。

当 \(u,v\) 共线时，这两组网格线全部叠到同一条直线上。

---

# 12. 绘制所有样本点

```ts
private drawSamples(
  samples: readonly LinearCombinationSample[],
  toScreen: (value: Vector2) => Point,
): void {
  const radius =
    samples.length > 1600
      ? 1.05
      : samples.length > 700
        ? 1.45
        : 2;
```

样本越多，点越小，避免高密度时挤成一团。

然后一次构造整个绘图路径：

```ts
ctx.beginPath();

for (const sample of samples) {
  const point = toScreen(sample.value);
  ctx.moveTo(point.x + radius, point.y);
  ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
}

ctx.fill();
```

它没有对每个点分别调用 `fill()`，而是把所有圆加入同一个路径后统一填充，性能更好。

---

## 第二阶段最核心的认识

第一阶段回答：

> 给定一组 \(c,d\)，结果在哪里？

第二阶段回答：

> 让 \(c,d\) 取很多不同值，所有结果会形成什么形状？

对应代码就是：

```ts
// 第一阶段
const result = linearCombination(u, v, c, d);
```

变成：

```ts
// 第二阶段
for (const c of cValues) {
  for (const d of dValues) {
    samples.push(linearCombination(u, v, c, d));
  }
}
```

最终观察到：

```text
u = 0 且 v = 0       → 一个点
u、v 共线            → 一条直线
u、v 不共线          → 二维平面
u、v 接近共线        → 很窄但仍是二维的区域
```

这就是从“一个线性组合”过渡到“张成空间”的完整代码逻辑。

### 第二阶段知识的现实应用

第二阶段的现实价值比第一阶段更进一步：

- 第一阶段计算“这一次输入会得到什么结果”；
- 第二阶段分析“所有可能的输入，一共能产生哪些结果”。

现实中通常称为：

- 可达空间；
- 能力空间；
- 可行输出集合；
- 控制权限；
- 特征或资源覆盖范围。

核心仍然是：

\[
w=cu+dv
\]

但关注点变成：

\[
\{cu+dv\}
\]

## 1. 机器人和车辆的“可控性”

这是第二阶段最直接的实际应用。

以两轮差速机器人为例，把输出向量定义为：

\[
w=(\text{前进速度},\text{旋转速度})
\]

左轮产生的单位效果：

\[
u=(1,-1)
\]

右轮产生的单位效果：

\[
v=(1,1)
\]

其中：

- 第一个分量表示前进；
- 第二个分量表示旋转；
- \(c,d\) 是左右轮速度。

机器人的运动状态是：

\[
w=cu+dv
\]

### 两个轮子同速

\[
c=1,\qquad d=1
\]

则：

\[
w=(1,-1)+(1,1)=(2,0)
\]

表示只前进，不旋转。

### 两个轮子反向

\[
c=1,\qquad d=-1
\]

则：

\[
w=(1,-1)-(1,1)=(0,-2)
\]

表示原地旋转。

### 两个轮子速度不同

\[
c=1,\qquad d=0.5
\]

得到：

\[
w=(1,-1)+0.5(1,1)=(1.5,-0.5)
\]

表示一边前进，一边转弯。

因为 \(u,v\) 不共线，两个轮子共同提供了两个独立控制能力：

- 控制前进速度；
- 控制旋转速度。

第二阶段绘制的所有点，就是所有轮速组合能够产生的运动状态。

如果两个轮子产生的效果共线，机器人就会失去一种运动能力。

---

## 2. 无人机、火箭和水下机器人的推进器布局

每个推进器都有一个“单位输出向量”：

\[
u=(\text{x方向推力},\text{y方向推力})
\]

推进器功率是系数：

\[
c,d
\]

总推力是：

\[
F=cu+dv
\]

工程师需要回答：

- 推进器能否让设备向任意二维方向移动？
- 如果一个推进器损坏，还剩多少控制能力？
- 两个推进器是否几乎指向相同方向？
- 哪些目标推力无法产生？

如果两个推进器共线：

```text
←──── 推进器 1
←──── 推进器 2
```

无论怎样调整功率，都只能沿同一条直线产生推力。

如果推进器方向独立：

```text
↑ 推进器 2
|
●────→ 推进器 1
```

就能组合出二维方向。

这正对应第二阶段的：

```ts
spanDimension(u, v)
```

---

## 3. 工厂产能和产品组合

假设产品 A 每件贡献：

\[
u=(2,1)
\]

表示：

- 收入 2 单位；
- 占用产能 1 单位。

产品 B 每件贡献：

\[
v=(1,3)
\]

表示：

- 收入 1 单位；
- 占用产能 3 单位。

生产数量为 \(c,d\)，总结果：

\[
w=cu+dv
\]

第二阶段的采样相当于枚举很多生产方案：

```ts
for (const c of productACounts) {
  for (const d of productBCounts) {
    outcomes.push(c * u + d * v);
  }
}
```

现实中可以用来生成：

- 生产组合图；
- 收入与资源消耗图；
- 成本与产能图；
- 场景分析报告。

不过生产数量不能为负，因此真实范围通常是：

\[
c\ge0,\qquad d\ge0
\]

当前页面使用对称范围：

\[
c,d\in[-r,r]
\]

更适合数学上的“张成空间”。生产业务需要改成：

\[
c,d\in[0,r]
\]

此时得到的不是整个张成空间，而是一个可行锥或有限可行区域。

---

## 4. 金融风险覆盖和对冲

假设每种金融工具都有两类风险暴露：

\[
u=(\text{利率风险},\text{股票风险})
\]

\[
v=(\text{利率风险},\text{股票风险})
\]

持仓数量为 \(c,d\)，组合风险是：

\[
r=cu+dv
\]

由于金融持仓允许做多和做空，\(c,d\) 可以是正数或负数，这与当前第二阶段的对称系数范围非常接近。

如果两种工具风险方向独立，就可以组合出不同风险暴露，甚至构造：

\[
cu+dv=(0,0)
\]

即风险对冲。

如果两个风险向量近乎共线，例如：

\[
u=(1,0.2)
\]

\[
v=(0.9,0.19)
\]

它们虽然不完全相关，但方向非常接近。为了抵消某个风险，可能需要非常大的正负持仓。

这对应页面中的“近乎共线”：

- 数学上仍然是二维；
- 实际控制或对冲能力非常脆弱；
- 参数稍有误差，结果就会出现较大变化。

---

## 5. 数据分析中的冗余特征

假设数据模型有两个特征向量 \(u,v\)。

如果：

\[
v=2u
\]

那么第二个特征没有增加新信息。

例如：

- 一个特征是“价格，单位元”；
- 另一个特征是“价格，单位角”。

它们数值不同，但表达的是同一件事。

这就是线性相关。

如果两个特征近乎共线，例如：

- 用户总消费金额；
- 用户订单数乘平均客单价。

它们可能高度相关，在线性回归中会导致“多重共线性”：

- 系数变得不稳定；
- 数据稍微变化，模型参数就剧烈变化；
- 很难判断到底哪个特征真正重要。

第二阶段的窄平行四边形就是这种“信息方向几乎重复”的二维表现。

---

## 6. 传感器布局

假设两个传感器只能感知各自方向上的运动：

\[
u=(1,0)
\]

\[
v=(0,1)
\]

它们分别提供水平和垂直信息，可以恢复二维运动。

如果：

\[
u=(1,0)
\]

\[
v=(2,0)
\]

两个传感器都只测水平方向。即使安装两个，也无法获取垂直运动。

这在现实中用于判断：

- 传感器轴是否独立；
- 传感器布局是否覆盖所有方向；
- 是否存在冗余；
- 某个传感器失效后是否丢失维度。

三轴加速度计本质上就是要求三个感知方向张成三维空间。

---

## 第二阶段中的参数在现实里代表什么

| 页面参数 | 现实含义 |
|---|---|
| \(u,v\) | 两个执行器、产品、资产或传感器的单位作用 |
| \(c,d\) | 功率、数量、持仓、控制输入 |
| `range` | 允许输入的最大范围 |
| `steps` | 模拟或测试的精细程度 |
| 样本点 | 一种可能的业务或控制结果 |
| 点集区域 | 所有可能结果组成的能力范围 |
| 行列式 | 两种能力是否真正独立 |
| 张成维数 | 系统拥有多少个独立能力方向 |

## 为什么现实系统也会采样

第二阶段代码使用双重循环：

```ts
for (const c of cValues) {
  for (const d of dValues) {
    samples.push(c * u + d * v);
  }
}
```

现实业务中这称为：

- 参数扫描；
- 网格搜索；
- 场景分析；
- 灵敏度分析；
- 可达域计算。

例如测试机器人时，可以枚举左右轮速度：

```text
左轮：-100% 到 100%
右轮：-100% 到 100%
```

然后记录每组控制输入产生的运动状态。

当变量只有两个或三个时，网格采样非常实用；变量很多时，通常会改用优化算法、随机采样或解析计算，因为样本数量会快速增长。

## 第二阶段最适合做的现实练习

最推荐做“两轮机器人运动空间”：

\[
u=(1,-1),\qquad v=(1,1)
\]

将坐标含义改为：

```text
横轴：前进速度
纵轴：旋转速度
```

将：

```text
c：左轮速度
d：右轮速度
```

然后观察：

- \(c=d\)：直行；
- \(c=-d\)：原地旋转；
- \(c\neq d\)：转弯；
- 禁用一个轮子：可达能力如何减少；
- 让两个轮子的作用向量共线：为什么机器人失去转向能力。

这不是假设性的数学游戏，而是移动机器人控制中真实使用的线性模型。第二阶段页面绘制的点集，就是控制输入能够产生的“可达运动空间”。

## 第三阶段
第三阶段研究的是：

> 一个矩阵如何同时改变平面中的所有向量。

前两阶段关注：

\[
w=cu+dv
\]

第三阶段把它写成矩阵形式：

\[
A=
\begin{bmatrix}
|&|\\
a_1&a_2\\
|&|
\end{bmatrix},
\qquad
x=
\begin{bmatrix}
x_1\\
x_2
\end{bmatrix}
\]

于是：

\[
Ax=x_1a_1+x_2a_2
\]

矩阵乘向量，本质上仍然是前两阶段学过的线性组合。

## 代码调用关系

```text
transformation-main.ts
        ↓
transformation-app.ts
        ↓
math/matrix2.ts
        ↓
view/transformation-canvas.ts
```

- `transformation-main.ts`：启动页面；
- `transformation-app.ts`：管理矩阵、动画和控件；
- `matrix2.ts`：执行矩阵计算；
- `transformation-canvas.ts`：绘制原网格和变换后网格。

---

# 1. 页面入口

[transformation-main.ts](D:/MilesLi/VectorSpaceExplorer/src/transformation-main.ts)

```ts
import "./styles.css";
import "./transformation-styles.css";
import { TransformationExplorer } from "./transformation-app";

const root = document.querySelector<HTMLElement>("#app");
if (!root) throw new Error("Missing application root.");

new TransformationExplorer(root).mount();
```

它负责：

1. 加载共享样式；
2. 加载第三阶段专用样式；
3. 找到 `#app`；
4. 创建 `TransformationExplorer`；
5. 调用 `mount()` 初始化页面。

---

# 2. 二维矩阵类型

[matrix2.ts](D:/MilesLi/VectorSpaceExplorer/src/math/matrix2.ts)

```ts
export interface Matrix2 {
  readonly m11: number;
  readonly m12: number;
  readonly m21: number;
  readonly m22: number;
}
```

它表示：

\[
A=
\begin{bmatrix}
m_{11}&m_{12}\\
m_{21}&m_{22}
\end{bmatrix}
\]

其中：

```text
m11：第一行第一列
m12：第一行第二列
m21：第二行第一列
m22：第二行第二列
```

创建矩阵：

```ts
export const matrix = (
  m11: number,
  m12: number,
  m21: number,
  m22: number,
): Matrix2 => ({
  m11,
  m12,
  m21,
  m22,
});
```

例如：

```ts
const A = matrix(1.2, 0.8, -0.2, 1.3);
```

表示：

\[
A=
\begin{bmatrix}
1.2&0.8\\
-0.2&1.3
\end{bmatrix}
\]

---

# 3. 单位矩阵

```ts
export const IDENTITY_MATRIX: Matrix2 =
  matrix(1, 0, 0, 1);
```

即：

\[
I=
\begin{bmatrix}
1&0\\
0&1
\end{bmatrix}
\]

它不会改变向量：

\[
Ix=x
\]

例如：

\[
I
\begin{bmatrix}
2\\
3
\end{bmatrix}
=
\begin{bmatrix}
2\\
3
\end{bmatrix}
\]

动画从单位矩阵开始，是因为：

```text
t = 0：空间保持原样
t = 1：空间完成目标变换
```

---

# 4. 矩阵乘向量

```ts
export const applyMatrix = (
  value: Matrix2,
  input: Vector2,
): Vector2 =>
  vector(
    value.m11 * input.x + value.m12 * input.y,
    value.m21 * input.x + value.m22 * input.y,
  );
```

对应：

\[
A
\begin{bmatrix}
x\\
y
\end{bmatrix}
=
\begin{bmatrix}
m_{11}x+m_{12}y\\
m_{21}x+m_{22}y
\end{bmatrix}
\]

假设：

\[
A=
\begin{bmatrix}
1.2&0.8\\
-0.2&1.3
\end{bmatrix},
\qquad
x=
\begin{bmatrix}
2\\
-1
\end{bmatrix}
\]

那么：

\[
Ax=
\begin{bmatrix}
1.2\times2+0.8\times(-1)\\
-0.2\times2+1.3\times(-1)
\end{bmatrix}
\]

得到：

\[
Ax=
\begin{bmatrix}
1.6\\
-1.7
\end{bmatrix}
\]

## 从列向量理解

矩阵两列是：

\[
a_1=
\begin{bmatrix}
1.2\\
-0.2
\end{bmatrix},
\qquad
a_2=
\begin{bmatrix}
0.8\\
1.3
\end{bmatrix}
\]

所以：

\[
Ax=2a_1-a_2
\]

这与第一阶段完全一样：

\[
w=cu+dv
\]

对应关系是：

| 第一阶段 | 第三阶段 |
|---|---|
| \(u\) | 矩阵第一列 \(a_1\) |
| \(v\) | 矩阵第二列 \(a_2\) |
| \(c\) | 输入坐标 \(x_1\) |
| \(d\) | 输入坐标 \(x_2\) |
| \(w\) | 输出 \(Ax\) |

---

# 5. 为什么矩阵的列很重要

```ts
export const matrixColumns = (
  value: Matrix2,
): readonly [Vector2, Vector2] => [
  vector(value.m11, value.m21),
  vector(value.m12, value.m22),
];
```

返回矩阵的两列。

第一列：

\[
a_1=
\begin{bmatrix}
m_{11}\\
m_{21}
\end{bmatrix}
\]

第二列：

\[
a_2=
\begin{bmatrix}
m_{12}\\
m_{22}
\end{bmatrix}
\]

它们分别是两个标准基向量的去向。

第一个标准基向量：

\[
e_1=
\begin{bmatrix}
1\\
0
\end{bmatrix}
\]

经过矩阵后：

\[
Ae_1=
\begin{bmatrix}
m_{11}\\
m_{21}
\end{bmatrix}
=a_1
\]

第二个标准基向量：

\[
e_2=
\begin{bmatrix}
0\\
1
\end{bmatrix}
\]

经过矩阵后：

\[
Ae_2=
\begin{bmatrix}
m_{12}\\
m_{22}
\end{bmatrix}
=a_2
\]

因此只要知道矩阵如何移动 \(e_1,e_2\)，就知道它如何移动任意向量：

\[
x=x_1e_1+x_2e_2
\]

利用线性性质：

\[
Ax=x_1Ae_1+x_2Ae_2
\]

页面中的蓝色和橙色箭头就是：

```text
蓝色：Ae₁，矩阵第一列
橙色：Ae₂，矩阵第二列
```

---

# 6. 行列式

```ts
export const matrixDeterminant = (
  value: Matrix2,
): number =>
  value.m11 * value.m22
  - value.m12 * value.m21;
```

对应：

\[
\det(A)=m_{11}m_{22}-m_{12}m_{21}
\]

默认矩阵：

\[
A=
\begin{bmatrix}
1.2&0.8\\
-0.2&1.3
\end{bmatrix}
\]

行列式：

\[
\det(A)
=
1.2\times1.3-0.8\times(-0.2)
\]

\[
=1.56+0.16=1.72
\]

它表示有向面积倍率。

如果原单位正方形面积为 1，那么变换后的平行四边形面积为：

\[
|\det(A)|=1.72
\]

## 不同行列式的意义

### `det(A) > 0`

保留空间方向。

例如原来：

```text
e₁ → e₂ 是逆时针关系
```

变换后仍保持相同方向关系。

### `det(A) < 0`

空间发生翻转，例如镜像变换。

### `det(A) = 0`

二维面积被压成零。

这表示平面被压成：

- 一条直线；
- 或一个原点。

此时矩阵不可逆。

---

# 7. 秩

```ts
export const matrixRank = (
  value: Matrix2,
  epsilon = 1e-9,
): 0 | 1 | 2 => {
  const entries = [
    value.m11,
    value.m12,
    value.m21,
    value.m22,
  ];

  if (
    entries.every(
      (entry) => Math.abs(entry) <= epsilon,
    )
  ) {
    return 0;
  }

  return Math.abs(matrixDeterminant(value)) > epsilon
    ? 2
    : 1;
};
```

这是专门针对二维矩阵的秩判断。

## 秩为 2

\[
\det(A)\neq0
\]

两列独立，输出仍然是二维平面。

## 秩为 1

\[
\det(A)=0
\]

但矩阵并非全零。

两列共线，整个平面被压成一条直线。

## 秩为 0

矩阵所有元素都是零：

\[
A=
\begin{bmatrix}
0&0\\
0&0
\end{bmatrix}
\]

所有输入都被映射到：

\[
Ax=(0,0)
\]

---

# 8. 矩阵插值与动画

```ts
export const interpolateMatrix = (
  from: Matrix2,
  to: Matrix2,
  progress: number,
): Matrix2 => {
  const t = Math.min(1, Math.max(0, progress));

  const mix = (
    start: number,
    end: number,
  ): number =>
    start + (end - start) * t;

  return matrix(
    mix(from.m11, to.m11),
    mix(from.m12, to.m12),
    mix(from.m21, to.m21),
    mix(from.m22, to.m22),
  );
};
```

第三阶段调用：

```ts
const current = interpolateMatrix(
  IDENTITY_MATRIX,
  this.state.target,
  this.state.progress,
);
```

数学上就是：

\[
A_t=(1-t)I+tA
\]

其中：

- \(t=0\)：\(A_t=I\)；
- \(t=1\)：\(A_t=A\)；
- \(0<t<1\)：处于单位矩阵和目标矩阵之间。

例如目标矩阵：

\[
A=
\begin{bmatrix}
2&1\\
0&1
\end{bmatrix}
\]

当 \(t=0.5\) 时：

\[
A_{0.5}
=
0.5I+0.5A
\]

\[
=
\begin{bmatrix}
1.5&0.5\\
0&1
\end{bmatrix}
\]

需要注意：

> 这是一条人为选择的矩阵插值路径，不是唯一可能的动画路径。

即使目标矩阵可逆，中间矩阵也可能暂时经过不可逆状态。反射动画就是典型例子。

---

# 9. 应用状态

[transformation-app.ts](D:/MilesLi/VectorSpaceExplorer/src/transformation-app.ts)

```ts
interface TransformationState {
  target: Matrix2;
  progress: number;
}
```

这里只保存两个核心状态。

## `target`

用户最终希望得到的目标矩阵。

默认值：

```ts
const DEFAULT_MATRIX =
  matrix(1.2, 0.8, -0.2, 1.3);
```

## `progress`

动画进度：

```text
0 → 单位矩阵 I
1 → 目标矩阵 A
```

初始状态：

```ts
private state: TransformationState = {
  target: DEFAULT_MATRIX,
  progress: 1,
};
```

页面初次打开时直接显示完整目标变换。

此外还有：

```ts
private canvasView: TransformationCanvas | null = null;
private animationFrame: number | null = null;
```

- `canvasView`：Canvas 渲染器；
- `animationFrame`：当前动画帧编号，用于取消动画。

---

# 10. `mount()` 初始化页面

```ts
this.canvasView =
  new TransformationCanvas(
    this.requireElement<HTMLCanvasElement>(
      "#transformation-canvas",
    ),
  );

this.bindEvents();
this.update();
```

初始化顺序：

1. 创建 DOM；
2. 创建 Canvas；
3. 绑定矩阵输入、预设、进度滑块和播放按钮；
4. 执行第一次更新。

---

# 11. 修改矩阵元素

矩阵输入框使用：

```html
<input data-entry="m11" />
<input data-entry="m12" />
<input data-entry="m21" />
<input data-entry="m22" />
```

事件处理：

```ts
private updateMatrixEntry(
  input: HTMLInputElement,
): void {
  if (input.value === "") return;

  const value = Number(input.value);
  if (!Number.isFinite(value)) return;

  const entry =
    input.dataset.entry as keyof Matrix2;

  this.cancelAnimation();

  this.state.target = {
    ...this.state.target,
    [entry]: value,
  };

  this.state.progress = 1;
  this.syncProgressInput();
  this.update();
}
```

过程是：

```text
读取被修改的矩阵位置
        ↓
取消当前动画
        ↓
创建新的目标矩阵
        ↓
把进度设为 1
        ↓
直接显示新矩阵的完整效果
```

使用：

```ts
{
  ...this.state.target,
  [entry]: value,
}
```

可以只修改其中一个矩阵元素，其余元素保持不变。

---

# 12. 典型变换预设

```ts
const presets: Record<string, Matrix2> = {
  rotate: matrix(
    Math.cos(angle),
    -Math.sin(angle),
    Math.sin(angle),
    Math.cos(angle),
  ),

  stretch: matrix(1.9, 0, 0, 0.6),

  shear: matrix(1, 1.15, 0, 1),

  reflect: matrix(-1, 0, 0, 1),

  project: matrix(1, 0.55, 0, 0),

  identity: IDENTITY_MATRIX,
};
```

## 旋转

角度：

```ts
const angle = Math.PI / 5;
```

即：

\[
36^\circ
\]

旋转矩阵：

\[
R=
\begin{bmatrix}
\cos\theta&-\sin\theta\\
\sin\theta&\cos\theta
\end{bmatrix}
\]

它保持长度和面积：

\[
\det(R)=1
\]

## 拉伸

\[
A=
\begin{bmatrix}
1.9&0\\
0&0.6
\end{bmatrix}
\]

表示：

- 水平方向放大 1.9 倍；
- 垂直方向缩小为 0.6 倍。

## 剪切

\[
A=
\begin{bmatrix}
1&1.15\\
0&1
\end{bmatrix}
\]

输出：

\[
(x,y)\mapsto(x+1.15y,y)
\]

不同高度的点产生不同水平偏移。

## 翻转

\[
A=
\begin{bmatrix}
-1&0\\
0&1
\end{bmatrix}
\]

即关于 \(y\) 轴镜像。

行列式：

\[
\det(A)=-1
\]

面积不变，但方向翻转。

## 投影

\[
A=
\begin{bmatrix}
1&0.55\\
0&0
\end{bmatrix}
\]

所有输出的第二个分量都是零：

\[
Ax=(x+0.55y,0)
\]

所以整个平面被压到 \(x\) 轴上。

它的秩是 1，行列式为 0。

## 单位矩阵

\[
I=
\begin{bmatrix}
1&0\\
0&1
\end{bmatrix}
\]

空间不发生变化。

---

# 13. 为什么选择预设后从头播放

```ts
this.state.target = presets[name] ?? DEFAULT_MATRIX;
this.state.progress = 0;
this.syncMatrixInputs();
this.syncProgressInput();
this.update();
this.play();
```

过程：

```text
设置目标矩阵
  ↓
progress = 0
  ↓
当前矩阵变回 I
  ↓
启动动画
  ↓
从 I 逐渐过渡到 A
```

这让用户观察“整个空间如何发生变化”，而不是只看到最终静态结果。

---

# 14. 动画实现

```ts
private play(): void {
  this.cancelAnimation();

  if (
    window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches
  ) {
    this.state.progress = 1;
    this.syncProgressInput();
    this.update();
    return;
  }

  if (this.state.progress >= 0.999) {
    this.state.progress = 0;
  }

  const initialProgress = this.state.progress;
  const duration =
    Math.max(260, 1050 * (1 - initialProgress));

  const startedAt = performance.now();
```

## 无障碍处理

如果系统设置了“减少动画”：

```ts
prefers-reduced-motion: reduce
```

程序不会播放连续动画，而是直接跳到最终状态。

## 动画时间

如果从中间继续播放：

```ts
duration = 1050 * (1 - initialProgress)
```

剩余距离越短，动画时间也越短。

## 每帧更新

```ts
const frame = (now: number): void => {
  const elapsed = Math.min(
    1,
    (now - startedAt) / duration,
  );

  const eased =
    1 - Math.pow(1 - elapsed, 4);

  this.state.progress =
    initialProgress
    + (1 - initialProgress) * eased;

  this.syncProgressInput();
  this.update();

  this.animationFrame =
    requestAnimationFrame(frame);
};
```

`elapsed` 是线性时间进度。

缓动函数：

\[
1-(1-t)^4
\]

让动画开始较快，接近目标时逐渐减速。

`requestAnimationFrame` 会在浏览器准备绘制下一帧时执行，通常接近屏幕刷新频率。

---

# 15. 取消动画

```ts
private cancelAnimation(): void {
  if (this.animationFrame === null) return;

  cancelAnimationFrame(this.animationFrame);
  this.animationFrame = null;
}
```

当用户：

- 手动拖动进度；
- 修改矩阵；
- 选择另一个预设；

程序会取消旧动画，避免多个动画同时修改 `progress`。

---

# 16. 统一更新流程

```ts
private update(): void {
  const current = interpolateMatrix(
    IDENTITY_MATRIX,
    this.state.target,
    this.state.progress,
  );

  const det = matrixDeterminant(current);
  const rank = matrixRank(current);

  const [columnOne, columnTwo] =
    matrixColumns(current);

  this.canvasView?.render({
    current,
    target: this.state.target,
    progress: this.state.progress,
  });

  // 更新文字、统计与状态说明
}
```

第三阶段每次更新都会：

```text
根据 progress 计算当前矩阵 Aₜ
        ↓
计算 det(Aₜ)
        ↓
计算 rank(Aₜ)
        ↓
取得 Aₜ 的两个列向量
        ↓
重绘网格和单位方块
        ↓
更新进度、矩阵、行列式、秩和说明
```

这里统计的是当前动画矩阵 \(A_t\)，而不只是最终目标矩阵。

所以播放反射时，你会看到：

```text
rank 2
  ↓
中间经过 rank 1
  ↓
再次成为 rank 2，但 det < 0
```

---

# 17. 状态说明

```ts
private renderVerdict(
  det: number,
  rank: 0 | 1 | 2,
): void
```

## 秩为 0

```text
所有向量被压到原点
```

## 秩为 1

```text
二维平面坍缩成一条直线
```

## 秩为 2 且行列式为负

```text
仍然是二维，但空间方向发生翻转
```

## 秩为 2 且行列式为正

```text
保持两个维度，矩阵可逆
```

---

# 18. Canvas 场景

[transformation-canvas.ts](D:/MilesLi/VectorSpaceExplorer/src/view/transformation-canvas.ts)

```ts
export interface TransformationScene {
  readonly current: Matrix2;
  readonly target: Matrix2;
  readonly progress: number;
}
```

其中：

- `current`：当前动画矩阵 \(A_t\)；
- `target`：最终矩阵 \(A\)；
- `progress`：动画进度。

绘制主要使用 `current`，但显示范围使用 `target`。

---

# 19. 为什么显示范围使用目标矩阵

```ts
const extent = this.extentFor(target);
```

`extentFor()` 将原网格四个角经过目标矩阵：

```ts
const corners = [
  vector(-3, -3),
  vector(-3, 3),
  vector(3, -3),
  vector(3, 3),
];
```

然后找到最大的输出坐标。

这样动画播放期间显示比例不会不断变化。

如果每一帧都根据当前矩阵重新计算范围，画面会一边变形一边缩放，用户难以判断到底是矩阵在变，还是摄像机在变。

---

# 20. 原始网格

```ts
private drawOriginalGrid(
  origin: Point,
  unit: number,
  width: number,
  height: number,
): void
```

原网格使用虚线：

```ts
ctx.setLineDash([3, 5]);
```

它始终保持不动，作为参考坐标系。

网格范围是：

```ts
const GRID_MIN = -3;
const GRID_MAX = 3;
```

间隔为：

```ts
0.5
```

所以会绘制：

```text
-3, -2.5, -2, ..., 2.5, 3
```

---

# 21. 变换后的网格

```ts
private drawTransformedGrid(
  matrix: Matrix2,
  toScreen: (value: Vector2) => Point,
): void
```

## 变换竖线

一条原始竖线可以写成：

\[
x=k,\qquad y\in[-3,3]
\]

只需要取两个端点：

\[
(k,-3),\qquad(k,3)
\]

经过矩阵：

```ts
const verticalStart =
  applyMatrix(matrix, vector(value, GRID_MIN));

const verticalEnd =
  applyMatrix(matrix, vector(value, GRID_MAX));
```

然后连接变换后的端点。

之所以只需要端点，是因为线性变换会把直线变成：

- 直线；
- 或退化成一个点。

不会变成曲线。

## 变换横线

原始横线：

\[
y=k,\qquad x\in[-3,3]
\]

端点：

\[
(-3,k),\qquad(3,k)
\]

经过矩阵后连接起来。

## 网格颜色的含义

竖线固定 \(x\)，改变 \(y\)。

方向由 \(e_2\) 决定，变换后方向是：

\[
Ae_2
\]

所以使用橙色。

横线固定 \(y\)，改变 \(x\)。

方向由 \(e_1\) 决定，变换后方向是：

\[
Ae_1
\]

所以使用蓝色。

---

# 22. 变换边界

```ts
private drawTransformedBoundary(...)
```

原始网格区域四个角：

\[
(-3,-3),\quad(3,-3),\quad(3,3),\quad(-3,3)
\]

代码分别执行：

```ts
applyMatrix(matrix, point)
```

然后连接变换后的四个角。

因此：

- 正方形通常变成平行四边形；
- 秩为 1 时坍缩成线段；
- 秩为 0 时坍缩成原点。

---

# 23. 单位正方形与行列式

```ts
private drawUnitSquare(
  matrix: Matrix2,
  toScreen: (value: Vector2) => Point,
): void
```

原单位正方形四个角：

```ts
vector(0, 0)
vector(1, 0)
vector(1, 1)
vector(0, 1)
```

分别变换后：

```ts
.map((point) =>
  toScreen(applyMatrix(matrix, point))
);
```

变换后的四个点是：

\[
0,\quad Ae_1,\quad Ae_1+Ae_2,\quad Ae_2
\]

它们形成由矩阵两列张成的平行四边形。

面积显示为：

```ts
Math.abs(matrixDeterminant(matrix))
```

即：

\[
|\det(A)|
\]

代码使用绝对值，是因为普通面积不能为负。

行列式的负号单独表示方向翻转。

---

# 24. 绘制矩阵的列

```ts
const [columnOne, columnTwo] =
  matrixColumns(current);

this.drawArrow(
  origin,
  toScreen(columnOne),
  COLORS.u,
  "A e₁",
);

this.drawArrow(
  origin,
  toScreen(columnTwo),
  COLORS.v,
  "A e₂",
);
```

这两个箭头决定了整个变换网格：

- 所有原横线沿 \(Ae_1\) 的方向展开；
- 所有原竖线沿 \(Ae_2\) 的方向展开；
- 任意输出都是这两个列向量的线性组合。

这正是第三阶段连接前两个阶段的关键。

---

# 25. 第三阶段完整数据流

修改矩阵元素或者播放动画时：

```text
用户修改目标矩阵 A
        ↓
保存到 state.target
        ↓
动画更新 progress
        ↓
计算 Aₜ = (1-t)I + tA
        ↓
计算 det(Aₜ)、rank(Aₜ)、两列
        ↓
将原网格每条线的端点乘以 Aₜ
        ↓
绘制变换网格
        ↓
绘制 Ae₁、Ae₂
        ↓
绘制单位正方形的变换结果
        ↓
显示面积倍率和维数状态
```

## 第三阶段最重要的认识

矩阵并不是四个孤立数字，而是一套空间变换规则：

\[
x\mapsto Ax
\]

矩阵两列告诉你标准坐标方向去了哪里：

\[
Ae_1=a_1,\qquad Ae_2=a_2
\]

任意向量：

\[
x=x_1e_1+x_2e_2
\]

经过矩阵后：

\[
Ax=x_1a_1+x_2a_2
\]

因此第三阶段实际上把前两个阶段统一起来了：

```text
第一阶段：计算一个线性组合
第二阶段：观察所有线性组合
第三阶段：把这些线性组合解释成整个空间的统一变换
```

## 第三阶段应用

第三阶段研究的是线性变换：

\[
y=Ax
\]

它在现实中的含义是：

> 使用同一套规则，把所有输入向量统一转换成新的输出向量。

这不是假设性的数学游戏。图形渲染、机器人、传感器、工程仿真和业务计算中都会直接使用矩阵变换。

## 页面概念与现实含义

| 第三阶段概念 | 现实含义 |
|---|---|
| 输入向量 \(x\) | 点、速度、力、传感器读数或业务输入 |
| 矩阵 \(A\) | 一套统一转换规则 |
| 输出 \(Ax\) | 转换后的点、速度、读数或资源结果 |
| 矩阵第一列 | 第一种单位输入产生的输出 |
| 矩阵第二列 | 第二种单位输入产生的输出 |
| \(\det(A)\) | 面积倍率、方向是否翻转、是否丢失信息 |
| \(\operatorname{rank}(A)\) | 输出还剩多少个独立维度 |
| 变换网格 | 大量输入同时经过同一规则后的整体效果 |

# 1. 计算机图形与游戏开发

这是矩阵变换最直接、最普遍的现实应用。

假设一个物体由很多顶点组成：

```ts
const points = [
  vector(-1, -1),
  vector(1, -1),
  vector(1, 1),
  vector(-1, 1),
];
```

对每个顶点应用同一个矩阵：

```ts
const transformed = points.map((point) =>
  applyMatrix(transformMatrix, point),
);
```

就可以让整个物体：

- 旋转；
- 缩放；
- 剪切；
- 镜像；
- 压扁。

## 旋转

\[
A=
\begin{bmatrix}
\cos\theta&-\sin\theta\\
\sin\theta&\cos\theta
\end{bmatrix}
\]

实际用于：

- 旋转游戏角色；
- 旋转图片；
- 旋转地图；
- 改变粒子运动方向；
- 计算摄像机方向。

## 缩放

\[
A=
\begin{bmatrix}
s_x&0\\
0&s_y
\end{bmatrix}
\]

实际用于：

- UI 缩放；
- 图片缩放；
- 精灵动画；
- 地图缩放；
- 物体拉伸。

## 剪切

\[
A=
\begin{bmatrix}
1&k\\
0&1
\end{bmatrix}
\]

实际用于：

- 斜体文字效果；
- 图片倾斜；
- 2D 动画变形；
- 模拟透视感。

当前第三阶段页面绘制的“网格变形”，与图形软件对所有顶点应用矩阵是同一个运算。

## 现实系统还需要平移

当前页面只实现：

\[
y=Ax
\]

因此原点始终映射到原点。

现实图形系统通常需要：

\[
y=Ax+b
\]

其中 \(b\) 是平移向量。

实际程序通常使用三维齐次矩阵统一旋转、缩放和平移：

\[
\begin{bmatrix}
a&b&t_x\\
c&d&t_y\\
0&0&1
\end{bmatrix}
\]

但核心的旋转、缩放和剪切部分仍然是第三阶段中的 \(2\times2\) 矩阵。

# 2. 机器人速度控制

机器人中经常使用矩阵把“电机或关节速度”转换成“机器人运动速度”。

例如：

\[
\dot{x}=J\dot{q}
\]

其中：

- \(\dot{q}\)：电机或关节速度；
- \(J\)：雅可比矩阵；
- \(\dot{x}\)：机器人末端的移动速度。

二维简化形式：

\[
\begin{bmatrix}
v_x\\
v_y
\end{bmatrix}
=
\begin{bmatrix}
a&b\\
c&d
\end{bmatrix}
\begin{bmatrix}
\dot q_1\\
\dot q_2
\end{bmatrix}
\]

矩阵两列分别表示：

- 第一个关节单独运动时，末端怎样移动；
- 第二个关节单独运动时，末端怎样移动。

这正是页面中的：

\[
Ae_1,\qquad Ae_2
\]

## 秩的实际意义

如果：

\[
\operatorname{rank}(J)=2
\]

机器人末端可以产生两个独立方向的速度。

如果：

\[
\operatorname{rank}(J)=1
\]

机器人位于奇异位置，末端会失去一个运动方向。

页面中“网格压成直线”就是机器人自由度丢失的几何表现。

# 3. 传感器校准

现实传感器可能存在：

- 不同轴灵敏度不一致；
- 安装角度误差；
- 轴之间相互干扰；
- 测量坐标系与实际坐标系不一致。

假设二维传感器原始读数：

\[
x_{\text{raw}}=
\begin{bmatrix}
100\\
50
\end{bmatrix}
\]

校准矩阵：

\[
A=
\begin{bmatrix}
1.02&-0.03\\
0.01&0.98
\end{bmatrix}
\]

校准后的数据：

\[
x_{\text{corrected}}=Ax_{\text{raw}}
\]

代码就是：

```ts
const corrected = applyMatrix(
  calibrationMatrix,
  rawMeasurement,
);
```

矩阵对所有传感器读数应用同一套校正规则。

真实系统中常见于：

- 加速度计；
- 陀螺仪；
- 磁力计；
- 工业测量设备；
- 摄像机坐标校准。

通常还需要处理固定偏移：

\[
x_{\text{corrected}}
=
A(x_{\text{raw}}-b)
\]

其中 \(b\) 是零点偏差。

# 4. 材料和结构的形变

工程中可以用矩阵描述材料局部区域如何变形。

假设：

\[
A=
\begin{bmatrix}
1.2&0.3\\
0&0.8
\end{bmatrix}
\]

它表示：

- 水平方向拉伸；
- 垂直方向压缩；
- 同时发生剪切。

材料中的一个小向量 \(x\) 变形后成为：

\[
x'=Ax
\]

整个材料网格经过同一个矩阵后，就会像第三阶段页面中的坐标网格一样变形。

## 行列式表示面积变化

该矩阵的行列式：

\[
\det(A)=1.2\times0.8=0.96
\]

表示变形后的面积是原来的：

\[
96\%
\]

即局部面积缩小了约 4%。

如果：

\[
|\det(A)|>1
\]

面积增加。

如果：

\[
0<|\det(A)|<1
\]

面积减小。

如果：

\[
\det(A)=0
\]

二维材料被压成一条线，这通常表示模型发生了完全退化。

# 5. 图片和图像处理

图片本质上由大量像素坐标组成。

原像素位置：

\[
x=
\begin{bmatrix}
x_{\text{pixel}}\\
y_{\text{pixel}}
\end{bmatrix}
\]

变换后：

\[
x'=Ax
\]

可以实现：

- 图片旋转；
- 缩放；
- 镜像；
- 倾斜；
- 坐标纠正；
- 图像配准。

例如水平镜像：

\[
A=
\begin{bmatrix}
-1&0\\
0&1
\end{bmatrix}
\]

当前页面中的“翻转”预设就是这种变换的核心。

实际图像处理中还需要：

- 将旋转中心移到原点；
- 变换后再移回原位置；
- 对非整数像素位置进行插值；
- 处理图像边界。

但点坐标的核心计算仍然是矩阵乘法。

# 6. 坐标系转换

同一个向量在不同坐标系中会有不同坐标。

例如机器人传感器测得一个向量：

\[
x_{\text{sensor}}
\]

需要转换到机器人主体坐标系：

\[
x_{\text{body}}
=
R x_{\text{sensor}}
\]

再转换到世界坐标系：

\[
x_{\text{world}}
=
R_{\text{world}}
x_{\text{body}}
\]

这里的 \(R\) 通常是旋转矩阵。

真实应用包括：

- 机器人定位；
- 自动驾驶；
- 无人机姿态计算；
- 摄像机坐标转换；
- 地图与局部坐标转换。

多个变换连续应用时，会写成矩阵乘法：

\[
x_{\text{world}}
=
R_2R_1x_{\text{sensor}}
\]

# 7. 生产和业务系统

矩阵不一定表示几何变形，也可以表示从“业务输入”到“业务输出”的统一转换规则。

假设两种产品的生产数量：

\[
x=
\begin{bmatrix}
x_1\\
x_2
\end{bmatrix}
\]

矩阵：

\[
A=
\begin{bmatrix}
2&1\\
1&3
\end{bmatrix}
\]

其中：

- 第一行表示材料消耗；
- 第二行表示人工消耗；
- 第一列表示产品 A 的单位消耗；
- 第二列表示产品 B 的单位消耗。

那么：

\[
Ax=
\begin{bmatrix}
2x_1+x_2\\
x_1+3x_2
\end{bmatrix}
\]

就是总材料和总人工。

矩阵两列仍然表示：

```text
第一列：生产一个产品 A 会产生什么结果
第二列：生产一个产品 B 会产生什么结果
```

矩阵乘法就是把所有产品的贡献按生产数量组合起来。

# 8. 音频和信号混合

假设有左右两个声道：

\[
x=
\begin{bmatrix}
L\\
R
\end{bmatrix}
\]

使用矩阵：

\[
A=
\begin{bmatrix}
a&b\\
c&d
\end{bmatrix}
\]

得到新的左右声道：

\[
y=Ax
\]

可以用于：

- 左右声道混合；
- 音量调整；
- 声道交换；
- 立体声宽度调整；
- 音频设备校准。

交换左右声道：

\[
A=
\begin{bmatrix}
0&1\\
1&0
\end{bmatrix}
\]

左右声道都会被同一矩阵规则统一处理。

# 第三阶段中的概念在现实里代表什么

## 矩阵的列

矩阵列表示每个单位输入单独产生的结果。

现实含义可能是：

- 一个电机单独运行的效果；
- 一种产品的单位资源消耗；
- 一个传感器轴的单位响应；
- 一个声道对输出的贡献；
- 一个原坐标轴变换后的方向。

## 行列式

现实中常用来判断：

- 面积或体积变化了多少；
- 坐标方向是否发生翻转；
- 转换是否可逆；
- 信息是否被压缩丢失；
- 系统是否接近退化。

## 秩

现实中表示：

- 系统还剩多少独立输出能力；
- 机器人还剩多少运动自由度；
- 传感器能观察多少独立方向；
- 业务输出包含多少独立信息；
- 图形是否被压成直线或原点。

# 第三阶段最适合做的现实练习

最推荐做“二维图形变换器”。

定义一个正方形：

```ts
const square = [
  vector(-1, -1),
  vector(1, -1),
  vector(1, 1),
  vector(-1, 1),
];
```

对所有顶点执行：

```ts
const transformed = square.map((point) =>
  applyMatrix(A, point),
);
```

然后观察不同矩阵：

```ts
// 旋转
matrix(cos, -sin, sin, cos)

// 缩放
matrix(2, 0, 0, 0.5)

// 剪切
matrix(1, 1, 0, 1)

// 镜像
matrix(-1, 0, 0, 1)

// 投影
matrix(1, 0, 0, 0)
```

这个练习使用的不是类比，而是图形引擎中实际使用的顶点变换模式。

第三阶段真正建立的能力是：

> 不再逐个考虑某一个向量的结果，而是用矩阵定义一套规则，让整个输入空间中的所有向量统一发生变换。
