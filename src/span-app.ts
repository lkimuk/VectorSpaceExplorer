import { sampleLinearCombinations, spanDimension } from "./math/span2";
import {
  determinant,
  formatNumber,
  magnitude,
  type Vector2,
  vector,
} from "./math/vector2";
import { SpanCanvas } from "./view/span-canvas";

interface SpanState {
  u: Vector2;
  v: Vector2;
  range: number;
  steps: number;
  showMesh: boolean;
}

const DEFAULT_STATE: SpanState = {
  u: vector(1, 0),
  v: vector(0.5, 1),
  range: 3,
  steps: 31,
  showMesh: true,
};

const html = String.raw;

export class SpanExplorer {
  private state: SpanState = { ...DEFAULT_STATE };
  private canvasView: SpanCanvas | null = null;

  constructor(private readonly root: HTMLElement) {}

  mount(): void {
    this.root.innerHTML = html`
      <main class="app-shell span-page">
        <header class="masthead">
          <a class="brand" href="./index.html" aria-label="返回 Vector Space Explorer 第一阶段">
            <span class="brand-mark" aria-hidden="true"><i></i><i></i></span>
            <span>Vector Space <strong>Explorer</strong></span>
          </a>
          <nav class="stage-nav" aria-label="学习阶段">
            <a href="./index.html"><i>←</i> <b>01</b> 线性组合</a>
            <span aria-current="page"><b>02</b> 张成空间</span>
            <a href="./transform.html"><b>03</b> 矩阵变换 <i>→</i></a>
            <a href="./spaces.html"><b>04</b> 基本子空间 <i>→</i></a>
            <a href="./eigen.html"><b>05</b> 特征方向 <i>→</i></a>
            <a href="./svd.html"><b>06</b> SVD <i>→</i></a>
          </nav>
        </header>

        <section class="span-intro" aria-labelledby="span-title">
          <div class="span-index">FIELD STUDY <span>02</span></div>
          <div>
            <p class="eyebrow">不再只看一个结果</p>
            <h1 id="span-title">把所有可能，<br />铺在坐标纸上。</h1>
          </div>
          <p class="span-lede">
            计算机不能画出无限多个点。这里从有限的系数区间中密集取样，观察
            <strong>{ c·u + d·v }</strong> 最终形成区域、窄带，还是一条直线。
          </p>
        </section>

        <section class="span-workspace">
          <div class="field-panel">
            <div class="field-toolbar">
              <span><i></i> ${this.state.steps * this.state.steps} 个线性组合</span>
              <label><input id="mesh-toggle" type="checkbox" checked /> 显示系数网格</label>
            </div>
            <div class="span-canvas-frame">
              <canvas id="span-canvas" aria-label="大量线性组合形成的张成空间"></canvas>
              <div class="field-stamp" aria-hidden="true">SPAN<br />ATLAS</div>
            </div>
            <p class="field-note">蓝线：固定 d，改变 c　/　橙线：固定 c，改变 d　/　交点：采样结果</p>
          </div>

          <aside class="span-controls" aria-label="采样和向量设置">
            <div class="span-verdict" id="span-verdict" aria-live="polite"></div>

            <section class="span-control-section">
              <div class="section-heading"><span>01</span><div><h2>采样窗口</h2><p>有限窗口，用来观察无限空间。</p></div></div>
              <label class="span-range" for="range-input">
                <span>系数范围 <code id="range-label">[−3, 3]</code></span>
                <input id="range-input" type="range" min="1" max="6" step="0.5" value="3" />
              </label>
              <label class="span-range" for="density-input">
                <span>每个轴的采样数 <code id="density-label">31</code></span>
                <input id="density-input" type="range" min="9" max="51" step="2" value="31" />
              </label>
              <div class="sample-total"><span>总样本</span><strong id="sample-count">961</strong><small>steps²</small></div>
            </section>

            <section class="span-control-section">
              <div class="section-heading"><span>02</span><div><h2>两个生成方向</h2><p>改变方向，观察整个点集如何变形。</p></div></div>
              <div class="vector-row">
                <span class="vector-name text-u">u</span><span class="bracket">(</span>
                <label><span class="sr-only">u 的 x 分量</span><input data-vector="u" data-axis="x" type="number" step="0.1" value="1" /></label><span>,</span>
                <label><span class="sr-only">u 的 y 分量</span><input data-vector="u" data-axis="y" type="number" step="0.1" value="0" /></label><span class="bracket">)</span>
              </div>
              <div class="vector-row">
                <span class="vector-name text-v">v</span><span class="bracket">(</span>
                <label><span class="sr-only">v 的 x 分量</span><input data-vector="v" data-axis="x" type="number" step="0.1" value="0.5" /></label><span>,</span>
                <label><span class="sr-only">v 的 y 分量</span><input data-vector="v" data-axis="y" type="number" step="0.1" value="1" /></label><span class="bracket">)</span>
              </div>
              <div class="span-presets">
                <button type="button" data-preset="plane">铺满平面</button>
                <button type="button" data-preset="line">压成直线</button>
                <button type="button" data-preset="near">近乎共线</button>
              </div>
            </section>

            <section class="reading-guide">
              <p>如何阅读这张图</p>
              <ol>
                <li><span>扩大范围</span> 区域持续向外扩张。</li>
                <li><span>增加密度</span> 空隙变小，但张成维数不变。</li>
                <li><span>让 u、v 共线</span> 二维系数网格坍缩成一条线。</li>
              </ol>
            </section>
          </aside>
        </section>

        <footer><span>阶段 2 / 6</span><p>线性组合 → <strong>张成空间</strong> → 线性相关</p></footer>
      </main>
    `;

    this.canvasView = new SpanCanvas(this.requireElement<HTMLCanvasElement>("#span-canvas"));
    this.bindEvents();
    this.update();
  }

  private bindEvents(): void {
    const range = this.requireElement<HTMLInputElement>("#range-input");
    const density = this.requireElement<HTMLInputElement>("#density-input");
    const mesh = this.requireElement<HTMLInputElement>("#mesh-toggle");
    range.addEventListener("input", () => { this.state.range = Number(range.value); this.update(); });
    density.addEventListener("input", () => { this.state.steps = Number(density.value); this.update(); });
    mesh.addEventListener("change", () => { this.state.showMesh = mesh.checked; this.update(); });

    this.root.querySelectorAll<HTMLInputElement>("[data-vector][data-axis]").forEach((input) => {
      input.addEventListener("input", () => this.updateVector(input));
    });
    this.root.querySelectorAll<HTMLButtonElement>("[data-preset]").forEach((button) => {
      button.addEventListener("click", () => this.applyPreset(button.dataset.preset ?? ""));
    });
  }

  private updateVector(input: HTMLInputElement): void {
    if (input.value === "") return;
    const value = Number(input.value);
    if (!Number.isFinite(value)) return;
    const name = input.dataset.vector as "u" | "v";
    const axis = input.dataset.axis as "x" | "y";
    this.state[name] = { ...this.state[name], [axis]: value };
    this.update();
  }

  private applyPreset(name: string): void {
    if (name === "line") {
      this.state.u = vector(1, 1);
      this.state.v = vector(2, 2);
    } else if (name === "near") {
      this.state.u = vector(1, 1);
      this.state.v = vector(1.08, 1);
    } else {
      this.state.u = vector(1, 0);
      this.state.v = vector(0.5, 1);
    }
    this.syncVectorInputs();
    this.update();
  }

  private syncVectorInputs(): void {
    this.root.querySelectorAll<HTMLInputElement>("[data-vector][data-axis]").forEach((input) => {
      const name = input.dataset.vector as "u" | "v";
      const axis = input.dataset.axis as "x" | "y";
      input.value = String(this.state[name][axis]);
    });
  }

  private update(): void {
    const det = determinant(this.state.u, this.state.v);
    const dimension = spanDimension(this.state.u, this.state.v);
    const samples = sampleLinearCombinations(this.state.u, this.state.v, this.state);
    this.canvasView?.render({ ...this.state, samples, dimension });

    this.setText("#range-label", `[−${formatNumber(this.state.range)}, ${formatNumber(this.state.range)}]`);
    this.setText("#density-label", String(this.state.steps));
    this.setText("#sample-count", samples.length.toLocaleString("zh-CN"));
    const toolbar = this.requireElement<HTMLElement>(".field-toolbar > span");
    toolbar.innerHTML = `<i></i> ${samples.length.toLocaleString("zh-CN")} 个线性组合`;
    this.renderVerdict(det, dimension);
  }

  private renderVerdict(det: number, dimension: 0 | 1 | 2): void {
    const verdict = this.requireElement<HTMLElement>("#span-verdict");
    const denominator = magnitude(this.state.u) * magnitude(this.state.v);
    const normalizedArea = denominator > 1e-9 ? Math.abs(det) / denominator : 0;
    const isNear = dimension === 2 && normalizedArea < 0.1;
    verdict.dataset.kind = dimension < 2 ? "line" : isNear ? "near" : "plane";

    if (dimension === 0) {
      verdict.innerHTML = html`<p>SPAN DIMENSION</p><strong>0 · 只有原点</strong><span>两个向量都是零向量。</span>`;
    } else if (dimension === 1) {
      verdict.innerHTML = html`<p>SPAN DIMENSION</p><strong>1 · 一条直线</strong><span>det(u, v) = 0，第二个方向没有增加新的维度。</span>`;
    } else if (isNear) {
      verdict.innerHTML = html`<p>SPAN DIMENSION</p><strong>2 · 很窄的平面</strong><span>det(u, v) = ${formatNumber(det)}。两方向非常接近，采样区域被挤成窄带。</span>`;
    } else {
      verdict.innerHTML = html`<p>SPAN DIMENSION</p><strong>2 · 整个平面</strong><span>det(u, v) = ${formatNumber(det)} ≠ 0。扩大系数范围，区域会不断向外覆盖。</span>`;
    }
  }

  private setText(selector: string, value: string): void {
    this.requireElement<HTMLElement>(selector).textContent = value;
  }

  private requireElement<T extends Element>(selector: string): T {
    const element = this.root.querySelector<T>(selector);
    if (!element) throw new Error(`Missing element: ${selector}`);
    return element;
  }
}
