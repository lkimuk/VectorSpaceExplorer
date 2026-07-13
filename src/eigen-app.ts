import {
  analyzeEigenstructure,
  directionAngleDegrees,
  powerIteration,
  type EigenAnalysis2,
  type Eigenpair2,
} from "./math/eigen2";
import { applyMatrix, matrix, type Matrix2 } from "./math/matrix2";
import {
  formatNumber,
  formatVector,
  magnitude,
  scale,
  vector,
  type Vector2,
} from "./math/vector2";
import { EigenCanvas } from "./view/eigen-canvas";

interface EigenState {
  matrix: Matrix2;
  input: Vector2;
  iteration: number;
}

const DEFAULT_MATRIX = matrix(1.4, 0.8, 0.8, 0.6);
const html = String.raw;

export class EigenExplorer {
  private state: EigenState = {
    matrix: DEFAULT_MATRIX,
    input: vector(1.2, 1.8),
    iteration: 0,
  };
  private canvasView: EigenCanvas | null = null;

  constructor(private readonly root: HTMLElement) {}

  mount(): void {
    this.root.innerHTML = html`
      <main class="app-shell eigen-page">
        <header class="masthead">
          <a class="brand" href="./index.html" aria-label="Vector Space Explorer 首页">
            <span class="brand-mark" aria-hidden="true"><i></i><i></i></span>
            <span>Vector Space <strong>Explorer</strong></span>
          </a>
          <nav class="stage-nav" aria-label="学习阶段">
            <a href="./spaces.html"><i>←</i> <b>04</b> 基本子空间</a>
            <span aria-current="page"><b>05</b> 特征方向</span>
            <a href="./svd.html"><b>06</b> SVD <i>→</i></a>
          </nav>
        </header>

        <section class="eigen-intro" aria-labelledby="eigen-title">
          <div>
            <p class="eyebrow">寻找变换中的固定航向</p>
            <h1 id="eigen-title">长度可以改变，<br />方向却保持不动。</h1>
          </div>
          <div class="eigen-law"><span>A</span><i>v</i><b>=</b><strong>λ</strong><i>v</i></div>
          <p>特征向量经过矩阵后仍在原来的直线上。拖动向量，比较 <em>v</em> 与 <em>Av</em>；再反复应用矩阵，观察方向如何被主特征方向吸引。</p>
        </section>

        <section class="eigen-workspace">
          <div class="eigen-field-panel">
            <div class="eigen-field-bar">
              <span>SPECTRAL COMPASS</span>
              <div><i class="legend-v"></i>vₖ <i class="legend-av"></i>Avₖ <i class="legend-eigen"></i>特征直线</div>
            </div>
            <div class="eigen-canvas-frame">
              <canvas id="eigen-canvas" aria-label="特征向量、当前向量及其矩阵变换"></canvas>
              <div class="iteration-badge"><span>POWER STEP</span><strong id="iteration-badge">0</strong></div>
            </div>
            <div class="iteration-control">
              <label for="iteration-input"><span>v₀</span><input id="iteration-input" type="range" min="0" max="10" step="1" value="0" /><span>v₁₀</span></label>
              <output id="iteration-label">应用 A：0 次</output>
              <button id="reset-vector" type="button">恢复初始向量</button>
            </div>
          </div>

          <aside class="eigen-controls">
            <section class="spectrum-console" id="spectrum-console" aria-live="polite"></section>

            <section class="eigen-matrix-section">
              <div class="section-heading"><span>01</span><div><h2>定义矩阵 A</h2><p>不同矩阵拥有不同的稳定方向。</p></div></div>
              <div class="eigen-matrix-editor">
                <span>[</span><div>
                  <input data-entry="m11" aria-label="矩阵第一行第一列" type="number" step="0.1" value="1.4" />
                  <input data-entry="m12" aria-label="矩阵第一行第二列" type="number" step="0.1" value="0.8" />
                  <input data-entry="m21" aria-label="矩阵第二行第一列" type="number" step="0.1" value="0.8" />
                  <input data-entry="m22" aria-label="矩阵第二行第二列" type="number" step="0.1" value="0.6" />
                </div><span>]</span>
              </div>
              <div class="eigen-presets">
                <button type="button" data-preset="symmetric">对称</button>
                <button type="button" data-preset="diagonal">轴向拉伸</button>
                <button type="button" data-preset="shear">缺陷剪切</button>
                <button type="button" data-preset="rotation">纯旋转</button>
                <button type="button" data-preset="reflection">镜像</button>
                <button type="button" data-preset="scalar">全方向</button>
              </div>
            </section>

            <section class="eigen-vector-section">
              <div class="section-heading"><span>02</span><div><h2>初始向量 v₀</h2><p>使用滑块，或直接拖动画布。</p></div></div>
              <label for="eigen-input-x"><span>x</span><input id="eigen-input-x" type="range" min="-4" max="4" step="0.05" value="1.2" /><output id="eigen-input-x-value">1.2</output></label>
              <label for="eigen-input-y"><span>y</span><input id="eigen-input-y" type="range" min="-4" max="4" step="0.05" value="1.8" /><output id="eigen-input-y-value">1.8</output></label>
              <div class="snap-directions" id="snap-directions"></div>
            </section>

            <section class="direction-report" id="direction-report" aria-live="polite">
              <div><span>方向偏差</span><strong id="angle-value">—</strong><small>忽略正反方向</small></div>
              <div><span>长度倍率</span><strong id="scale-value">—</strong><small>|Avₖ| / |vₖ|</small></div>
              <p id="mapping-value"></p>
            </section>
          </aside>
        </section>

        <section class="power-reading" id="power-reading"></section>

        <footer><span>阶段 5 / 6</span><p>基本子空间 → <strong>特征向量</strong> → SVD</p></footer>
      </main>
    `;

    this.canvasView = new EigenCanvas(
      this.requireElement<HTMLCanvasElement>("#eigen-canvas"),
      (value) => {
        this.state.input = value;
        this.state.iteration = 0;
        this.syncInputControls();
        this.syncIterationControl();
        this.update();
      },
    );
    this.bindEvents();
    this.update();
  }

  private bindEvents(): void {
    this.root.querySelectorAll<HTMLInputElement>("[data-entry]").forEach((input) => {
      input.addEventListener("input", () => this.updateMatrixEntry(input));
    });
    this.root.querySelectorAll<HTMLButtonElement>("[data-preset]").forEach((button) => {
      button.addEventListener("click", () => this.applyPreset(button.dataset.preset ?? ""));
    });

    const inputX = this.requireElement<HTMLInputElement>("#eigen-input-x");
    const inputY = this.requireElement<HTMLInputElement>("#eigen-input-y");
    inputX.addEventListener("input", () => {
      this.state.input = vector(Number(inputX.value), this.state.input.y);
      this.state.iteration = 0;
      this.syncIterationControl();
      this.update();
    });
    inputY.addEventListener("input", () => {
      this.state.input = vector(this.state.input.x, Number(inputY.value));
      this.state.iteration = 0;
      this.syncIterationControl();
      this.update();
    });

    const iteration = this.requireElement<HTMLInputElement>("#iteration-input");
    iteration.addEventListener("input", () => {
      this.state.iteration = Number(iteration.value);
      this.update();
    });
    this.requireElement<HTMLButtonElement>("#reset-vector").addEventListener("click", () => {
      this.state.input = vector(1.2, 1.8);
      this.state.iteration = 0;
      this.syncInputControls();
      this.syncIterationControl();
      this.update();
    });
  }

  private updateMatrixEntry(input: HTMLInputElement): void {
    if (input.value === "") return;
    const value = Number(input.value);
    if (!Number.isFinite(value)) return;
    const entry = input.dataset.entry as keyof Matrix2;
    this.state.matrix = { ...this.state.matrix, [entry]: value };
    this.state.iteration = 0;
    this.syncIterationControl();
    this.update();
  }

  private applyPreset(name: string): void {
    const presets: Record<string, Matrix2> = {
      symmetric: DEFAULT_MATRIX,
      diagonal: matrix(2, 0, 0, 0.55),
      shear: matrix(1, 1, 0, 1),
      rotation: matrix(0, -1, 1, 0),
      reflection: matrix(1, 0, 0, -1),
      scalar: matrix(-1.2, 0, 0, -1.2),
    };
    this.state.matrix = presets[name] ?? DEFAULT_MATRIX;
    this.state.iteration = 0;
    this.syncMatrixInputs();
    this.syncIterationControl();
    this.update();
  }

  private update(): void {
    const analysis = analyzeEigenstructure(this.state.matrix);
    const iterations = powerIteration(this.state.matrix, this.state.input, this.state.iteration);
    const current = iterations[iterations.length - 1] ?? this.state.input;
    const transformed = applyMatrix(this.state.matrix, current);
    const angle = directionAngleDegrees(current, transformed);
    const currentLength = magnitude(current);
    const ratio = currentLength > 1e-9 ? magnitude(transformed) / currentLength : null;

    this.canvasView?.render({
      matrix: this.state.matrix,
      analysis,
      input: this.state.input,
      current,
      transformed,
      iterations,
    });

    this.setText("#iteration-badge", String(this.state.iteration));
    this.setText("#iteration-label", `应用 A：${this.state.iteration} 次`);
    this.setText("#eigen-input-x-value", formatNumber(this.state.input.x));
    this.setText("#eigen-input-y-value", formatNumber(this.state.input.y));
    this.setText("#angle-value", angle === null ? "—" : `${formatNumber(angle, 1)}°`);
    this.setText("#scale-value", ratio === null ? "—" : formatNumber(ratio, 2));
    this.setText("#mapping-value", `A${this.prettyVector(current)} = ${this.prettyVector(transformed)}`);

    const report = this.requireElement<HTMLElement>("#direction-report");
    report.dataset.aligned = angle !== null && angle < 0.2 ? "true" : "false";
    this.renderSpectrum(analysis);
    this.renderSnapButtons(analysis);
    this.renderPowerReading(analysis, angle, transformed);
  }

  private renderSpectrum(analysis: EigenAnalysis2): void {
    const console = this.requireElement<HTMLElement>("#spectrum-console");
    if (analysis.kind === "complex") {
      console.dataset.kind = "complex";
      console.innerHTML = html`
        <p>EIGEN SPECTRUM</p>
        <strong>没有实特征方向</strong>
        <div class="complex-value">λ = ${formatNumber(analysis.real, 2)} ± ${formatNumber(analysis.imaginary, 2)}i</div>
        <span>矩阵会持续改变实向量的方向；纯旋转就是典型例子。</span>
      `;
      return;
    }

    if (analysis.kind === "repeated") {
      console.dataset.kind = analysis.allDirections ? "all" : "defective";
      console.innerHTML = html`
        <p>EIGEN SPECTRUM</p>
        <strong>${analysis.allDirections ? "每个方向都保持不变" : "重根，只有一条特征直线"}</strong>
        <div class="eigenpair-row"><b>λ</b><output>${formatNumber(analysis.value, 3)}</output><small>${analysis.allDirections ? "任意非零 v" : this.prettyVector(analysis.pairs[0].vector)}</small></div>
        <span>${analysis.allDirections ? "A 是单位矩阵的标量倍数。" : "代数重数为 2，但只有一个独立特征向量。"}</span>
      `;
      return;
    }

    console.dataset.kind = "real";
    console.innerHTML = html`
      <p>EIGEN SPECTRUM</p>
      <strong>找到两条实特征直线</strong>
      ${analysis.pairs.map((pair, index) => html`<div class="eigenpair-row"><b>λ${index + 1}</b><output>${formatNumber(pair.value, 3)}</output><small>${this.prettyVector(pair.vector)}</small></div>`).join("")}
    `;
  }

  private renderSnapButtons(analysis: EigenAnalysis2): void {
    const container = this.requireElement<HTMLElement>("#snap-directions");
    if (analysis.kind === "complex") {
      container.innerHTML = `<p>当前矩阵没有可以吸附的实特征方向。</p>`;
      return;
    }
    if (analysis.kind === "repeated" && analysis.allDirections) {
      container.innerHTML = `<p>当前任意非零方向都是特征方向。</p>`;
      return;
    }
    container.innerHTML = analysis.pairs
      .map((_, index) => `<button type="button" data-eigen-index="${index}">吸附到 λ${index + 1} 方向</button>`)
      .join("");
    container.querySelectorAll<HTMLButtonElement>("[data-eigen-index]").forEach((button) => {
      button.addEventListener("click", () => {
        const pair = analysis.pairs[Number(button.dataset.eigenIndex)];
        if (!pair) return;
        this.state.input = scale(2.4, pair.vector);
        this.state.iteration = 0;
        this.syncInputControls();
        this.syncIterationControl();
        this.update();
      });
    });
  }

  private renderPowerReading(
    analysis: EigenAnalysis2,
    angle: number | null,
    transformed: Vector2,
  ): void {
    const reading = this.requireElement<HTMLElement>("#power-reading");
    const pairs = analysis.pairs as readonly Eigenpair2[];
    const sorted = [...pairs].sort((first, second) => Math.abs(second.value) - Math.abs(first.value));
    const uniqueDominant = sorted.length > 1 && Math.abs(Math.abs(sorted[0].value) - Math.abs(sorted[1].value)) > 1e-7;

    let title = "方向仍在变化";
    let explanation = "拖动迭代次数，观察端点轨迹如何重新定向。";
    if (magnitude(transformed) < 1e-9 && magnitude(this.state.input) > 1e-9) {
      title = "向量落入零特征空间";
      explanation = "对应特征值 λ=0，一次变换后向量被压到原点。";
    } else if (angle !== null && angle < 0.2) {
      title = "方向已经保持不变";
      explanation = "vₖ 与 Avₖ 位于同一直线上；长度变化由对应特征值决定。";
    } else if (analysis.kind === "complex") {
      title = "没有实方向可以稳定下来";
      explanation = "共轭复特征值描述旋转与缩放，实平面中不存在方向不变的非零向量。";
    } else if (uniqueDominant) {
      title = `主特征值是 ${formatNumber(sorted[0].value, 3)}`;
      explanation = "只要初始向量含有主特征方向的分量，反复应用并归一化后通常会逐渐靠近该方向。";
    } else if (analysis.kind === "repeated" && !analysis.allDirections) {
      title = "只有一条可稳定的特征直线";
      explanation = "缺陷矩阵没有足够多的独立特征向量，迭代轨迹会逐渐贴近唯一方向。";
    }

    reading.innerHTML = html`<span>POWER ITERATION</span><strong>${title}</strong><p>${explanation}</p>`;
  }

  private syncMatrixInputs(): void {
    this.root.querySelectorAll<HTMLInputElement>("[data-entry]").forEach((input) => {
      const entry = input.dataset.entry as keyof Matrix2;
      input.value = formatNumber(this.state.matrix[entry], 3);
    });
  }

  private syncInputControls(): void {
    this.requireElement<HTMLInputElement>("#eigen-input-x").value = String(this.state.input.x);
    this.requireElement<HTMLInputElement>("#eigen-input-y").value = String(this.state.input.y);
  }

  private syncIterationControl(): void {
    this.requireElement<HTMLInputElement>("#iteration-input").value = String(this.state.iteration);
  }

  private prettyVector(value: Vector2): string {
    return formatVector(value).replaceAll("-", "−");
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
