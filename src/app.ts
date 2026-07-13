import {
  areLinearlyIndependent,
  determinant,
  formatNumber,
  formatVector,
  linearCombination,
  type Vector2,
  vector,
} from "./math/vector2";
import { VectorCanvas } from "./view/vector-canvas";

interface ExplorerState {
  u: Vector2;
  v: Vector2;
  c: number;
  d: number;
  trail: Vector2[];
}

const DEFAULT_STATE: ExplorerState = {
  u: vector(1, 0.5),
  v: vector(0.5, 1.5),
  c: 2,
  d: -1,
  trail: [],
};

const html = String.raw;

export class VectorSpaceExplorer {
  private state: ExplorerState = { ...DEFAULT_STATE, trail: [] };
  private canvasView: VectorCanvas | null = null;

  constructor(private readonly root: HTMLElement) {}

  mount(): void {
    this.root.innerHTML = html`
      <main class="app-shell">
        <header class="masthead">
          <a class="brand" href="./index.html" aria-label="Vector Space Explorer 首页">
            <span class="brand-mark" aria-hidden="true"><i></i><i></i></span>
            <span>Vector Space <strong>Explorer</strong></span>
          </a>
          <nav class="stage-nav" aria-label="学习阶段">
            <span aria-current="page"><b>01</b> 线性组合</span>
            <a href="./span.html"><b>02</b> 张成空间 <i>→</i></a>
            <a href="./transform.html"><b>03</b> 矩阵变换 <i>→</i></a>
            <a href="./spaces.html"><b>04</b> 基本子空间 <i>→</i></a>
            <a href="./eigen.html"><b>05</b> 特征方向 <i>→</i></a>
            <a href="./svd.html"><b>06</b> SVD <i>→</i></a>
          </nav>
        </header>

        <section class="intro" aria-labelledby="page-title">
          <div>
            <p class="eyebrow">从一个可移动的点开始</p>
            <h1 id="page-title">两个方向，<br />如何张成一个平面？</h1>
          </div>
          <p class="lede">
            每组系数都给出一个新向量。拖动 <em>c</em> 与 <em>d</em>，观察
            <strong>w = c·u + d·v</strong> 的端点如何在两个方向之间移动。
          </p>
        </section>

        <section class="workspace">
          <div class="canvas-column">
            <div class="canvas-frame">
              <canvas id="vector-canvas" aria-label="二维向量坐标系"></canvas>
              <div class="canvas-key" aria-hidden="true">
                <span><i class="key-u"></i>u</span>
                <span><i class="key-v"></i>v</span>
                <span><i class="key-w"></i>w</span>
              </div>
              <button class="clear-trail" id="clear-trail" type="button">清除轨迹</button>
            </div>
            <p class="canvas-caption">
              虚线表示先走 <span class="text-u">c·u</span>，再走
              <span class="text-v">d·v</span>；深色箭头是最终结果。
            </p>
          </div>

          <aside class="control-panel" aria-label="向量与系数控制">
            <div class="equation-block">
              <p>当前线性组合</p>
              <div class="equation" aria-live="polite">
                <span id="coefficient-c">2</span><i>u</i>
                <b id="operator-d">−</b>
                <span id="coefficient-d">1</span><i>v</i>
                <b>=</b>
                <output id="result-vector">(1.5, −0.5)</output>
              </div>
            </div>

            <div class="control-section coefficients">
              <div class="section-heading">
                <span>01</span>
                <div><h2>改变系数</h2><p>滑块会实时重算结果。</p></div>
              </div>
              <label class="range-control range-u" for="coefficient-c-input">
                <span><i>c</i> 沿 u 走多少</span>
                <output id="c-value">2.0</output>
                <input id="coefficient-c-input" type="range" min="-3" max="3" step="0.1" value="2" />
              </label>
              <label class="range-control range-v" for="coefficient-d-input">
                <span><i>d</i> 沿 v 走多少</span>
                <output id="d-value">−1.0</output>
                <input id="coefficient-d-input" type="range" min="-3" max="3" step="0.1" value="-1" />
              </label>
            </div>

            <div class="control-section vector-editor">
              <div class="section-heading">
                <span>02</span>
                <div><h2>定义方向</h2><p>每个向量由 x、y 两个分量组成。</p></div>
              </div>
              <div class="vector-row">
                <span class="vector-name text-u">u</span>
                <span class="bracket">(</span>
                <label><span class="sr-only">u 的 x 分量</span><input data-vector="u" data-axis="x" type="number" step="0.1" value="1" /></label>
                <span>,</span>
                <label><span class="sr-only">u 的 y 分量</span><input data-vector="u" data-axis="y" type="number" step="0.1" value="0.5" /></label>
                <span class="bracket">)</span>
              </div>
              <div class="vector-row">
                <span class="vector-name text-v">v</span>
                <span class="bracket">(</span>
                <label><span class="sr-only">v 的 x 分量</span><input data-vector="v" data-axis="x" type="number" step="0.1" value="0.5" /></label>
                <span>,</span>
                <label><span class="sr-only">v 的 y 分量</span><input data-vector="v" data-axis="y" type="number" step="0.1" value="1.5" /></label>
                <span class="bracket">)</span>
              </div>
              <div class="presets" aria-label="向量预设">
                <button type="button" data-preset="independent">独立方向</button>
                <button type="button" data-preset="dependent">共线实验</button>
                <button type="button" data-preset="reset">重置</button>
              </div>
            </div>

            <div class="insight" id="insight" aria-live="polite"></div>
          </aside>
        </section>

        <footer>
          <span>阶段 1 / 6</span>
          <p>向量 → 标量倍数 → <strong>线性组合</strong></p>
        </footer>
      </main>
    `;

    const canvas = this.requireElement<HTMLCanvasElement>("#vector-canvas");
    this.canvasView = new VectorCanvas(canvas);
    this.bindEvents();
    this.update(false);
  }

  private bindEvents(): void {
    const cInput = this.requireElement<HTMLInputElement>("#coefficient-c-input");
    const dInput = this.requireElement<HTMLInputElement>("#coefficient-d-input");

    cInput.addEventListener("input", () => {
      this.state.c = Number(cInput.value);
      this.update(true);
    });
    dInput.addEventListener("input", () => {
      this.state.d = Number(dInput.value);
      this.update(true);
    });

    this.root.querySelectorAll<HTMLInputElement>("[data-vector][data-axis]").forEach((input) => {
      input.addEventListener("input", () => this.updateVector(input));
    });

    this.root.querySelectorAll<HTMLButtonElement>("[data-preset]").forEach((button) => {
      button.addEventListener("click", () => this.applyPreset(button.dataset.preset ?? ""));
    });

    this.requireElement<HTMLButtonElement>("#clear-trail").addEventListener("click", () => {
      this.state.trail = [];
      this.update(false);
    });
  }

  private updateVector(input: HTMLInputElement): void {
    if (input.value === "") return;
    const value = Number(input.value);
    if (!Number.isFinite(value)) return;
    const name = input.dataset.vector as "u" | "v";
    const axis = input.dataset.axis as "x" | "y";
    this.state[name] = { ...this.state[name], [axis]: value };
    this.state.trail = [];
    this.update(false);
  }

  private applyPreset(preset: string): void {
    if (preset === "dependent") {
      this.state.u = vector(1, 1);
      this.state.v = vector(2, 2);
      this.state.c = 1;
      this.state.d = 1;
    } else if (preset === "independent") {
      this.state.u = vector(1, 0);
      this.state.v = vector(0, 1);
      this.state.c = 1.5;
      this.state.d = 1;
    } else {
      this.state = { ...DEFAULT_STATE, trail: [] };
    }
    this.state.trail = [];
    this.syncInputs();
    this.update(false);
  }

  private syncInputs(): void {
    this.requireElement<HTMLInputElement>("#coefficient-c-input").value = String(this.state.c);
    this.requireElement<HTMLInputElement>("#coefficient-d-input").value = String(this.state.d);
    this.root.querySelectorAll<HTMLInputElement>("[data-vector][data-axis]").forEach((input) => {
      const name = input.dataset.vector as "u" | "v";
      const axis = input.dataset.axis as "x" | "y";
      input.value = String(this.state[name][axis]);
    });
  }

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

  private renderEquation(result: Vector2): void {
    const dIsNegative = this.state.d < 0;
    this.setText("#coefficient-c", formatNumber(this.state.c, 1));
    this.setText("#coefficient-d", formatNumber(Math.abs(this.state.d), 1));
    this.setText("#operator-d", dIsNegative ? "−" : "+");
    this.setText("#result-vector", formatVector(result).replaceAll("-", "−"));
    this.setText("#c-value", formatNumber(this.state.c, 1).replace("-", "−"));
    this.setText("#d-value", formatNumber(this.state.d, 1).replace("-", "−"));
  }

  private renderInsight(): void {
    const det = determinant(this.state.u, this.state.v);
    const independent = areLinearlyIndependent(this.state.u, this.state.v);
    const insight = this.requireElement<HTMLElement>("#insight");
    insight.dataset.status = independent ? "independent" : "dependent";
    insight.innerHTML = independent
      ? html`<span class="status-dot"></span><div><strong>两个独立方向</strong><p>det(u, v) = ${formatNumber(det)} ≠ 0。改变 c、d 可以到达平面上的任意点。</p></div>`
      : html`<span class="status-dot"></span><div><strong>线性相关：只有一个方向</strong><p>det(u, v) = 0。无论怎样改变 c、d，结果都只能落在同一条直线上。</p></div>`;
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
