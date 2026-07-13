import {
  IDENTITY_MATRIX,
  interpolateMatrix,
  matrix,
  matrixColumns,
  matrixDeterminant,
  matrixRank,
  type Matrix2,
} from "./math/matrix2";
import { formatNumber, formatVector } from "./math/vector2";
import { TransformationCanvas } from "./view/transformation-canvas";

interface TransformationState {
  target: Matrix2;
  progress: number;
}

const DEFAULT_MATRIX = matrix(1.2, 0.8, -0.2, 1.3);
const html = String.raw;

export class TransformationExplorer {
  private state: TransformationState = { target: DEFAULT_MATRIX, progress: 1 };
  private canvasView: TransformationCanvas | null = null;
  private animationFrame: number | null = null;

  constructor(private readonly root: HTMLElement) {}

  mount(): void {
    this.root.innerHTML = html`
      <main class="app-shell transform-page">
        <header class="masthead">
          <a class="brand" href="./index.html" aria-label="Vector Space Explorer 首页">
            <span class="brand-mark" aria-hidden="true"><i></i><i></i></span>
            <span>Vector Space <strong>Explorer</strong></span>
          </a>
          <nav class="stage-nav" aria-label="学习阶段">
            <a href="./span.html"><i>←</i> <b>02</b> 张成空间</a>
            <span aria-current="page"><b>03</b> 矩阵变换</span>
            <a href="./spaces.html"><b>04</b> 基本子空间 <i>→</i></a>
            <a href="./eigen.html"><b>05</b> 特征方向 <i>→</i></a>
            <a href="./svd.html"><b>06</b> SVD <i>→</i></a>
          </nav>
        </header>

        <section class="transform-intro" aria-labelledby="transform-title">
          <div>
            <p class="eyebrow">A 不是一组静止的数字</p>
            <h1 id="transform-title">推动整个空间，<br />看网格如何回应。</h1>
          </div>
          <div class="transform-formula" aria-label="矩阵乘向量等于列向量的线性组合">
            <span>A</span><span>x</span><b>=</b><span>x₁a₁</span><b>+</b><span>x₂a₂</span>
          </div>
          <p class="transform-lede">编辑矩阵并重播变换。虚线是原坐标网格，彩色网格是每个点同时经过 <strong>x ↦ Ax</strong> 后的位置。</p>
        </section>

        <section class="transform-workspace">
          <div class="machine-panel">
            <div class="machine-bar">
              <span>TRANSFORMATION FIELD</span>
              <div><i class="line-original"></i> 原网格 <i class="line-current"></i> 变换后</div>
            </div>
            <div class="transform-canvas-frame">
              <canvas id="transformation-canvas" aria-label="矩阵对二维坐标网格的线性变换"></canvas>
              <div class="canvas-readout">
                <span>t</span><strong id="canvas-progress">1.00</strong>
              </div>
            </div>
            <div class="transport">
              <button id="play-transform" type="button"><span>▶</span> 重播变换</button>
              <label for="progress-input"><span>I</span><input id="progress-input" type="range" min="0" max="1" step="0.01" value="1" /><span>A</span></label>
              <output id="progress-label">100%</output>
            </div>
          </div>

          <aside class="transform-controls" aria-label="矩阵控制面板">
            <section class="matrix-console">
              <p>目标矩阵</p>
              <div class="matrix-editor" aria-label="二乘二矩阵">
                <span class="matrix-bracket">[</span>
                <div>
                  <input data-entry="m11" aria-label="矩阵第一行第一列" type="number" step="0.1" value="1.2" />
                  <input data-entry="m12" aria-label="矩阵第一行第二列" type="number" step="0.1" value="0.8" />
                  <input data-entry="m21" aria-label="矩阵第二行第一列" type="number" step="0.1" value="-0.2" />
                  <input data-entry="m22" aria-label="矩阵第二行第二列" type="number" step="0.1" value="1.3" />
                </div>
                <span class="matrix-bracket right">]</span>
              </div>
              <div class="current-matrix">A<sub>t</sub> = <output id="current-matrix">[1.2  0.8; −0.2  1.3]</output></div>
            </section>

            <section class="transform-stats">
              <div><span>det(Aₜ)</span><strong id="determinant-value">1.72</strong><small>有向面积倍率</small></div>
              <div><span>rank(Aₜ)</span><strong id="rank-value">2</strong><small>输出空间维数</small></div>
            </section>

            <section class="column-readout">
              <p>列向量就是基向量的去向</p>
              <div><span class="column-u">A e₁</span><output id="column-one">(1.2, −0.2)</output></div>
              <div><span class="column-v">A e₂</span><output id="column-two">(0.8, 1.3)</output></div>
            </section>

            <section class="preset-section">
              <div class="section-heading"><span>01</span><div><h2>典型变换</h2><p>每个预设都会从单位矩阵重新播放。</p></div></div>
              <div class="transform-presets">
                <button type="button" data-preset="rotate"><span>↻</span>旋转</button>
                <button type="button" data-preset="stretch"><span>↔</span>拉伸</button>
                <button type="button" data-preset="shear"><span>⌁</span>剪切</button>
                <button type="button" data-preset="reflect"><span>⇆</span>翻转</button>
                <button type="button" data-preset="project"><span>—</span>投影</button>
                <button type="button" data-preset="identity"><span>□</span>单位矩阵</button>
              </div>
            </section>

            <section class="transform-verdict" id="transform-verdict" aria-live="polite"></section>
          </aside>
        </section>

        <section class="transform-explainer">
          <div><span>01</span><strong>看列</strong><p>蓝、橙箭头分别是矩阵两列，它们决定新坐标网格的两个方向。</p></div>
          <div><span>02</span><strong>看面积</strong><p>金色单位方块的面积变为 |det(A)|，负号表示方向发生翻转。</p></div>
          <div><span>03</span><strong>看退化</strong><p>当 det(A)=0 时，平面会被压成直线或原点，矩阵不再可逆。</p></div>
        </section>

        <footer><span>阶段 3 / 6</span><p>张成空间 → <strong>矩阵变换</strong> → 秩与零空间</p></footer>
      </main>
    `;

    this.canvasView = new TransformationCanvas(this.requireElement<HTMLCanvasElement>("#transformation-canvas"));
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

    const progressInput = this.requireElement<HTMLInputElement>("#progress-input");
    progressInput.addEventListener("input", () => {
      this.cancelAnimation();
      this.state.progress = Number(progressInput.value);
      this.update();
    });
    this.requireElement<HTMLButtonElement>("#play-transform").addEventListener("click", () => this.play());
  }

  private updateMatrixEntry(input: HTMLInputElement): void {
    if (input.value === "") return;
    const value = Number(input.value);
    if (!Number.isFinite(value)) return;
    const entry = input.dataset.entry as keyof Matrix2;
    this.cancelAnimation();
    this.state.target = { ...this.state.target, [entry]: value };
    this.state.progress = 1;
    this.syncProgressInput();
    this.update();
  }

  private applyPreset(name: string): void {
    const angle = Math.PI / 5;
    const presets: Record<string, Matrix2> = {
      rotate: matrix(Math.cos(angle), -Math.sin(angle), Math.sin(angle), Math.cos(angle)),
      stretch: matrix(1.9, 0, 0, 0.6),
      shear: matrix(1, 1.15, 0, 1),
      reflect: matrix(-1, 0, 0, 1),
      project: matrix(1, 0.55, 0, 0),
      identity: IDENTITY_MATRIX,
    };
    this.state.target = presets[name] ?? DEFAULT_MATRIX;
    this.state.progress = 0;
    this.syncMatrixInputs();
    this.syncProgressInput();
    this.update();
    this.play();
  }

  private play(): void {
    this.cancelAnimation();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      this.state.progress = 1;
      this.syncProgressInput();
      this.update();
      return;
    }

    if (this.state.progress >= 0.999) this.state.progress = 0;
    const initialProgress = this.state.progress;
    const duration = Math.max(260, 1050 * (1 - initialProgress));
    const startedAt = performance.now();

    const frame = (now: number): void => {
      const elapsed = Math.min(1, (now - startedAt) / duration);
      const eased = 1 - Math.pow(1 - elapsed, 4);
      this.state.progress = initialProgress + (1 - initialProgress) * eased;
      this.syncProgressInput();
      if (elapsed < 1) {
        this.update();
        this.animationFrame = requestAnimationFrame(frame);
      } else {
        this.animationFrame = null;
        this.update();
      }
    };
    this.animationFrame = requestAnimationFrame(frame);
  }

  private cancelAnimation(): void {
    if (this.animationFrame === null) return;
    cancelAnimationFrame(this.animationFrame);
    this.animationFrame = null;
  }

  private update(): void {
    const current = interpolateMatrix(IDENTITY_MATRIX, this.state.target, this.state.progress);
    const det = matrixDeterminant(current);
    const rank = matrixRank(current);
    const [columnOne, columnTwo] = matrixColumns(current);
    this.canvasView?.render({ current, target: this.state.target, progress: this.state.progress });

    this.setText("#canvas-progress", formatNumber(this.state.progress, 2));
    this.setText("#progress-label", `${Math.round(this.state.progress * 100)}%`);
    this.setText("#determinant-value", formatNumber(det, 2).replace("-", "−"));
    this.setText("#rank-value", String(rank));
    this.setText("#column-one", formatVector(columnOne).replaceAll("-", "−"));
    this.setText("#column-two", formatVector(columnTwo).replaceAll("-", "−"));
    this.setText("#current-matrix", this.formatMatrix(current));
    this.renderVerdict(det, rank);

    const playButton = this.requireElement<HTMLButtonElement>("#play-transform");
    playButton.innerHTML = this.animationFrame === null && this.state.progress >= 0.999
      ? "<span>▶</span> 重播变换"
      : "<span>▶</span> 播放到 A";
  }

  private renderVerdict(det: number, rank: 0 | 1 | 2): void {
    const verdict = this.requireElement<HTMLElement>("#transform-verdict");
    if (rank === 0) {
      verdict.dataset.kind = "singular";
      verdict.innerHTML = html`<span>输出：原点</span><strong>所有向量都被压到零。</strong><p>矩阵丢失了两个维度，无法逆转。</p>`;
    } else if (rank === 1) {
      verdict.dataset.kind = "singular";
      verdict.innerHTML = html`<span>输出：一条直线</span><strong>平面发生维度坍缩。</strong><p>det(Aₜ)=0，某一整条输入方向会进入零空间。</p>`;
    } else if (det < 0) {
      verdict.dataset.kind = "flipped";
      verdict.innerHTML = html`<span>输出：二维平面</span><strong>空间方向已经翻转。</strong><p>负行列式表示顺时针方向与逆时针方向互换。</p>`;
    } else {
      verdict.dataset.kind = "regular";
      verdict.innerHTML = html`<span>输出：二维平面</span><strong>变换保持两个维度。</strong><p>矩阵当前可逆，每个输出点都对应唯一输入点。</p>`;
    }
  }

  private syncMatrixInputs(): void {
    this.root.querySelectorAll<HTMLInputElement>("[data-entry]").forEach((input) => {
      const entry = input.dataset.entry as keyof Matrix2;
      input.value = formatNumber(this.state.target[entry], 3);
    });
  }

  private syncProgressInput(): void {
    this.requireElement<HTMLInputElement>("#progress-input").value = String(this.state.progress);
  }

  private formatMatrix(value: Matrix2): string {
    return `[${formatNumber(value.m11)}  ${formatNumber(value.m12)}; ${formatNumber(value.m21)}  ${formatNumber(value.m22)}]`.replaceAll("-", "−");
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
