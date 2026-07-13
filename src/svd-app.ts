import { matrix, type Matrix2 } from "./math/matrix2";
import { decomposeSvd2, svdStageMatrix, type Svd2 } from "./math/svd2";
import { formatNumber, formatVector } from "./math/vector2";
import { SvdCanvas } from "./view/svd-canvas";

interface SvdState {
  matrix: Matrix2;
  progress: number;
}

const DEFAULT_MATRIX = matrix(1.4, 0.8, -0.2, 0.9);
const html = String.raw;

export class SvdExplorer {
  private state: SvdState = { matrix: DEFAULT_MATRIX, progress: 3 };
  private canvasView: SvdCanvas | null = null;
  private animationFrame: number | null = null;

  constructor(private readonly root: HTMLElement) {}

  mount(): void {
    this.root.innerHTML = html`
      <main class="app-shell svd-page">
        <header class="masthead">
          <a class="brand" href="./index.html" aria-label="Vector Space Explorer 首页">
            <span class="brand-mark" aria-hidden="true"><i></i><i></i></span>
            <span>Vector Space <strong>Explorer</strong></span>
          </a>
          <nav class="stage-nav" aria-label="学习阶段">
            <a href="./eigen.html"><i>←</i> <b>05</b> 特征方向</a>
            <span aria-current="page"><b>06</b> SVD</span>
          </nav>
        </header>

        <section class="svd-intro" aria-labelledby="svd-title">
          <div>
            <p class="eyebrow">把任意矩阵拆成三次简单动作</p>
            <h1 id="svd-title">旋转，对齐，缩放，<br />再回到输出世界。</h1>
          </div>
          <div class="svd-formula"><span>A</span><b>=</b><i>U</i><strong>Σ</strong><em>Vᵀ</em></div>
          <p>观察单位圆和坐标网格依次经过三个阶段。奇异值给出椭圆半轴长度，奇异向量给出输入和输出中的特殊方向。</p>
        </section>

        <section class="svd-workspace">
          <div class="svd-field-panel">
            <div class="svd-field-bar">
              <span>DECOMPOSITION PRESS / 2D</span>
              <div><i></i>原始圆 <b></b>当前结果</div>
            </div>
            <div class="svd-canvas-frame">
              <canvas id="svd-canvas" aria-label="SVD 三阶段对单位圆和坐标网格的变换"></canvas>
              <div class="svd-stage-stamp"><span>CURRENT PASS</span><strong id="stage-number">03</strong></div>
            </div>

            <div class="svd-transport">
              <button id="play-svd" type="button"><span>▶</span> 重播三阶段</button>
              <label for="svd-progress"><span>I</span><input id="svd-progress" type="range" min="0" max="3" step="0.01" value="3" /><span>A</span></label>
              <output id="svd-progress-label">3.00 / 3</output>
            </div>

            <div class="svd-timeline" aria-label="SVD 分解阶段">
              <button type="button" data-stage="0"><span>00</span><strong>原始空间</strong><small>x</small></button>
              <button type="button" data-stage="1"><span>01</span><strong>右侧对齐</strong><small>Vᵀx</small></button>
              <button type="button" data-stage="2"><span>02</span><strong>轴向缩放</strong><small>ΣVᵀx</small></button>
              <button type="button" data-stage="3"><span>03</span><strong>输出定向</strong><small>UΣVᵀx</small></button>
            </div>
          </div>

          <aside class="svd-controls">
            <section class="svd-console" aria-live="polite">
              <p>SINGULAR SPECTRUM</p>
              <div class="singular-values">
                <div><span>σ₁</span><strong id="sigma-one">—</strong></div>
                <div><span>σ₂</span><strong id="sigma-two">—</strong></div>
              </div>
              <div class="svd-metrics">
                <span>rank <b id="svd-rank">—</b></span>
                <span>κ(A) <b id="condition-number">—</b></span>
                <span>误差 <b id="reconstruction-error">—</b></span>
              </div>
            </section>

            <section class="svd-matrix-section">
              <div class="section-heading"><span>01</span><div><h2>目标矩阵 A</h2><p>修改后直接显示完整分解结果。</p></div></div>
              <div class="svd-matrix-editor">
                <span>[</span><div>
                  <input data-entry="m11" aria-label="矩阵第一行第一列" type="number" step="0.1" value="1.4" />
                  <input data-entry="m12" aria-label="矩阵第一行第二列" type="number" step="0.1" value="0.8" />
                  <input data-entry="m21" aria-label="矩阵第二行第一列" type="number" step="0.1" value="-0.2" />
                  <input data-entry="m22" aria-label="矩阵第二行第二列" type="number" step="0.1" value="0.9" />
                </div><span>]</span>
              </div>
              <div class="svd-presets">
                <button type="button" data-preset="stretch">非等比缩放</button>
                <button type="button" data-preset="shear">剪切</button>
                <button type="button" data-preset="projection">秩一投影</button>
                <button type="button" data-preset="rotation">纯旋转</button>
                <button type="button" data-preset="reflection">反射</button>
                <button type="button" data-preset="zero">零矩阵</button>
              </div>
            </section>

            <section class="svd-stage-report" id="svd-stage-report" aria-live="polite"></section>

            <section class="singular-directions">
              <p>特殊方向</p>
              <div><span>输入 v₁</span><output id="right-one">—</output></div>
              <div><span>输入 v₂</span><output id="right-two">—</output></div>
              <div><span>输出 u₁</span><output id="left-one">—</output></div>
              <div><span>输出 u₂</span><output id="left-two">—</output></div>
            </section>
          </aside>
        </section>

        <section class="decomposition-chain" aria-label="SVD 分解出的三个矩阵">
          <div class="chain-symbol"><span>A</span><small>原矩阵</small></div><b>=</b>
          <div class="chain-matrix chain-u"><span>U</span><output id="matrix-u">—</output><small>输出旋转 / 反射</small></div><b>×</b>
          <div class="chain-matrix chain-sigma"><span>Σ</span><output id="matrix-sigma">—</output><small>沿轴缩放</small></div><b>×</b>
          <div class="chain-matrix chain-v"><span>Vᵀ</span><output id="matrix-vt">—</output><small>输入旋转 / 反射</small></div>
        </section>

        <section class="svd-closing">
          <span>THE WHOLE PICTURE</span>
          <strong>圆变成椭圆，已经包含了矩阵最重要的几何信息。</strong>
          <p>半轴方向是左右奇异向量，半轴长度是奇异值；当 σ₂=0，椭圆坍缩成直线，也就是矩阵丢失一个维度。</p>
        </section>

        <footer><span>阶段 6 / 6</span><p>特征向量 → <strong>奇异值分解</strong> → 完整几何图景</p></footer>
      </main>
    `;

    this.canvasView = new SvdCanvas(this.requireElement<HTMLCanvasElement>("#svd-canvas"));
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
    this.root.querySelectorAll<HTMLButtonElement>("[data-stage]").forEach((button) => {
      button.addEventListener("click", () => {
        this.cancelAnimation();
        this.state.progress = Number(button.dataset.stage);
        this.syncProgressInput();
        this.update();
      });
    });

    const progress = this.requireElement<HTMLInputElement>("#svd-progress");
    progress.addEventListener("input", () => {
      this.cancelAnimation();
      this.state.progress = Number(progress.value);
      this.update();
    });
    this.requireElement<HTMLButtonElement>("#play-svd").addEventListener("click", () => this.play());
  }

  private updateMatrixEntry(input: HTMLInputElement): void {
    if (input.value === "") return;
    const value = Number(input.value);
    if (!Number.isFinite(value)) return;
    const entry = input.dataset.entry as keyof Matrix2;
    this.cancelAnimation();
    this.state.matrix = { ...this.state.matrix, [entry]: value };
    this.state.progress = 3;
    this.syncProgressInput();
    this.update();
  }

  private applyPreset(name: string): void {
    const angle = Math.PI / 4;
    const presets: Record<string, Matrix2> = {
      stretch: matrix(2, 0, 0, 0.55),
      shear: matrix(1, 1.1, 0, 1),
      projection: matrix(1, 0.6, 0, 0),
      rotation: matrix(Math.cos(angle), -Math.sin(angle), Math.sin(angle), Math.cos(angle)),
      reflection: matrix(-1, 0, 0, 1),
      zero: matrix(0, 0, 0, 0),
    };
    this.state.matrix = presets[name] ?? DEFAULT_MATRIX;
    this.state.progress = 0;
    this.syncMatrixInputs();
    this.syncProgressInput();
    this.update();
    this.play();
  }

  private play(): void {
    this.cancelAnimation();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      this.state.progress = 3;
      this.syncProgressInput();
      this.update();
      return;
    }
    if (this.state.progress >= 2.999) this.state.progress = 0;
    const start = this.state.progress;
    const duration = Math.max(350, (3 - start) * 720);
    const startedAt = performance.now();

    const frame = (now: number): void => {
      const elapsed = Math.min(1, (now - startedAt) / duration);
      const raw = start + (3 - start) * elapsed;
      const whole = Math.floor(raw);
      const local = raw - whole;
      const easedLocal = 1 - Math.pow(1 - local, 3);
      this.state.progress = elapsed >= 1 ? 3 : whole + easedLocal;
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
    const decomposition = decomposeSvd2(this.state.matrix);
    const current = svdStageMatrix(decomposition, this.state.progress);
    this.canvasView?.render({ current, decomposition, progress: this.state.progress });

    const [sigma1, sigma2] = decomposition.singularValues;
    this.setText("#sigma-one", formatNumber(sigma1, 3));
    this.setText("#sigma-two", formatNumber(sigma2, 3));
    this.setText("#svd-rank", String(decomposition.rank));
    this.setText("#condition-number", Number.isFinite(decomposition.conditionNumber) ? formatNumber(decomposition.conditionNumber, 2) : "∞");
    this.setText("#reconstruction-error", decomposition.reconstructionError.toExponential(1));
    this.setText("#right-one", this.prettyVector(decomposition.rightVectors[0]));
    this.setText("#right-two", this.prettyVector(decomposition.rightVectors[1]));
    this.setText("#left-one", this.prettyVector(decomposition.leftVectors[0]));
    this.setText("#left-two", this.prettyVector(decomposition.leftVectors[1]));
    this.setText("#matrix-u", this.formatMatrix(decomposition.u));
    this.setText("#matrix-sigma", this.formatMatrix(decomposition.sigma));
    this.setText("#matrix-vt", this.formatMatrix(decomposition.vt));
    this.setText("#svd-progress-label", `${formatNumber(this.state.progress, 2)} / 3`);
    this.setText("#stage-number", String(Math.min(3, Math.ceil(this.state.progress))).padStart(2, "0"));
    this.renderStageReport(decomposition);
    this.updateTimeline();

    const playButton = this.requireElement<HTMLButtonElement>("#play-svd");
    playButton.innerHTML = this.animationFrame === null && this.state.progress >= 2.999
      ? "<span>▶</span> 重播三阶段"
      : "<span>▶</span> 播放到 A";
  }

  private renderStageReport(decomposition: Svd2): void {
    const report = this.requireElement<HTMLElement>("#svd-stage-report");
    const progress = this.state.progress;
    if (progress <= 0.001) {
      report.dataset.stage = "0";
      report.innerHTML = html`<span>00 · INPUT</span><strong>从单位圆与原坐标网格开始。</strong><p>蓝色箭头标出右奇异方向 v₁、v₂，它们是输入空间中最重要的两个正交方向。</p>`;
    } else if (progress <= 1) {
      report.dataset.stage = "1";
      report.innerHTML = html`<span>01 · Vᵀ</span><strong>把右奇异方向对齐坐标轴。</strong><p>Vᵀ 是正交变换，不改变长度。圆仍然是圆，但特殊方向现在落在横轴和纵轴上。</p>`;
    } else if (progress <= 2) {
      report.dataset.stage = "2";
      report.innerHTML = html`<span>02 · Σ</span><strong>分别乘以 σ₁=${formatNumber(decomposition.singularValues[0], 2)} 与 σ₂=${formatNumber(decomposition.singularValues[1], 2)}。</strong><p>圆变成轴对齐椭圆；如果 σ₂=0，它会直接压成一条线。</p>`;
    } else {
      report.dataset.stage = "3";
      report.innerHTML = html`<span>03 · U</span><strong>把椭圆放到最终输出方向。</strong><p>U 再做一次正交变换。现在的结果与直接应用 A 完全一致。</p>`;
    }
  }

  private updateTimeline(): void {
    this.root.querySelectorAll<HTMLButtonElement>("[data-stage]").forEach((button) => {
      const stage = Number(button.dataset.stage);
      button.dataset.state = Math.abs(this.state.progress - stage) < 0.02
        ? "current"
        : this.state.progress > stage ? "complete" : "pending";
    });
  }

  private syncMatrixInputs(): void {
    this.root.querySelectorAll<HTMLInputElement>("[data-entry]").forEach((input) => {
      const entry = input.dataset.entry as keyof Matrix2;
      input.value = formatNumber(this.state.matrix[entry], 3);
    });
  }

  private syncProgressInput(): void {
    this.requireElement<HTMLInputElement>("#svd-progress").value = String(this.state.progress);
  }

  private prettyVector(value: { x: number; y: number }): string {
    return formatVector(value).replaceAll("-", "−");
  }

  private formatMatrix(value: Matrix2): string {
    return `[${formatNumber(value.m11, 2)}  ${formatNumber(value.m12, 2)}; ${formatNumber(value.m21, 2)}  ${formatNumber(value.m22, 2)}]`.replaceAll("-", "−");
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
