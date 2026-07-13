import {
  applyMatrix,
  columnSpaceBasis,
  matrix,
  matrixNullity,
  matrixRank,
  nullSpaceBasis,
  type Matrix2,
} from "./math/matrix2";
import {
  add,
  formatNumber,
  formatVector,
  scale,
  vector,
  type Vector2,
} from "./math/vector2";
import { SpaceCanvas, type SpaceScene } from "./view/space-canvas";

interface FundamentalSpacesState {
  matrix: Matrix2;
  input: Vector2;
}

const DEFAULT_MATRIX = matrix(1, 0.5, 0, 0);
const html = String.raw;

export class FundamentalSpacesExplorer {
  private state: FundamentalSpacesState = {
    matrix: DEFAULT_MATRIX,
    input: vector(2, 1),
  };
  private domainCanvas: SpaceCanvas | null = null;
  private codomainCanvas: SpaceCanvas | null = null;

  constructor(private readonly root: HTMLElement) {}

  mount(): void {
    this.root.innerHTML = html`
      <main class="app-shell spaces-page">
        <header class="masthead">
          <a class="brand" href="./index.html" aria-label="Vector Space Explorer 首页">
            <span class="brand-mark" aria-hidden="true"><i></i><i></i></span>
            <span>Vector Space <strong>Explorer</strong></span>
          </a>
          <nav class="stage-nav" aria-label="学习阶段">
            <a href="./transform.html"><i>←</i> <b>03</b> 矩阵变换</a>
            <span aria-current="page"><b>04</b> 基本子空间</span>
            <a href="./eigen.html"><b>05</b> 特征方向 <i>→</i></a>
            <a href="./svd.html"><b>06</b> SVD <i>→</i></a>
          </nav>
        </header>

        <section class="spaces-intro" aria-labelledby="spaces-title">
          <div>
            <p class="eyebrow">一个映射，两侧空间</p>
            <h1 id="spaces-title">什么被保留下来，<br />什么消失在零里？</h1>
          </div>
          <div class="rank-theorem" aria-label="秩加零度等于二">
            <div><span>rank</span><strong id="theorem-rank">1</strong></div>
            <b>+</b>
            <div><span>nullity</span><strong id="theorem-nullity">1</strong></div>
            <b>=</b>
            <div><span>输入维数</span><strong>2</strong></div>
          </div>
        </section>

        <section class="spaces-stage">
          <article class="space-pane domain-pane">
            <header><div><span>DOMAIN / 输入空间</span><h2>零空间 Null(A)</h2></div><p>拖动画布中的 x</p></header>
            <div class="space-canvas-frame"><canvas id="domain-canvas" aria-label="输入空间与矩阵零空间"></canvas></div>
            <footer><span>被映射到零的所有输入</span><output id="null-description">一条直线</output></footer>
          </article>

          <div class="mapping-gate" aria-hidden="true">
            <span>A</span><i>→</i><small>x ↦ Ax</small>
          </div>

          <article class="space-pane codomain-pane">
            <header><div><span>CODOMAIN / 输出空间</span><h2>列空间 Col(A)</h2></div><p>所有可能的 Ax</p></header>
            <div class="space-canvas-frame"><canvas id="codomain-canvas" aria-label="输出空间与矩阵列空间"></canvas></div>
            <footer><span>矩阵能够到达的所有输出</span><output id="column-description">一条直线</output></footer>
          </article>
        </section>

        <section class="mapping-readout" aria-live="polite">
          <div><span>当前映射</span><strong id="mapping-equation">A(2, 1) = (2.5, 0)</strong></div>
          <div id="equivalence-readout"><span>零空间等价性</span><strong id="equivalence-equation">A(x + n) = Ax</strong><small>沿蓝色零空间移动，不会改变右侧输出。</small></div>
        </section>

        <section class="spaces-dashboard">
          <section class="spaces-matrix-panel">
            <div class="section-heading"><span>01</span><div><h2>选择映射</h2><p>改变矩阵，两个空间会一起更新。</p></div></div>
            <div class="spaces-matrix-editor">
              <span>[</span>
              <div>
                <input data-entry="m11" aria-label="矩阵第一行第一列" type="number" step="0.1" value="1" />
                <input data-entry="m12" aria-label="矩阵第一行第二列" type="number" step="0.1" value="0.5" />
                <input data-entry="m21" aria-label="矩阵第二行第一列" type="number" step="0.1" value="0" />
                <input data-entry="m22" aria-label="矩阵第二行第二列" type="number" step="0.1" value="0" />
              </div>
              <span>]</span>
            </div>
            <div class="spaces-presets">
              <button type="button" data-preset="invertible">可逆</button>
              <button type="button" data-preset="projection">投影</button>
              <button type="button" data-preset="collapse">共线列</button>
              <button type="button" data-preset="zero">零矩阵</button>
            </div>
          </section>

          <section class="input-panel">
            <div class="section-heading"><span>02</span><div><h2>移动输入 x</h2><p>使用滑块，或直接拖动左侧画布。</p></div></div>
            <label for="input-x"><span>x₁</span><input id="input-x" type="range" min="-4" max="4" step="0.05" value="2" /><output id="input-x-value">2</output></label>
            <label for="input-y"><span>x₂</span><input id="input-y" type="range" min="-4" max="4" step="0.05" value="1" /><output id="input-y-value">1</output></label>
            <button id="snap-null" type="button">把 x 放入零空间</button>
          </section>

          <section class="basis-panel">
            <div class="section-heading"><span>03</span><div><h2>空间报告</h2><p>一组基足以描述整个子空间。</p></div></div>
            <div><span>列空间的一组基</span><output id="column-basis">{ (1, 0) }</output></div>
            <div><span>零空间的一组基</span><output id="null-basis">{ (−0.45, 0.89) }</output></div>
            <div class="dimension-row"><span>维数</span><output id="dimension-summary">dim Col(A)=1　dim Null(A)=1</output></div>
          </section>
        </section>

        <section class="spaces-verdict" id="spaces-verdict" aria-live="polite"></section>

        <footer><span>阶段 4 / 6</span><p>矩阵变换 → <strong>秩、列空间与零空间</strong> → 特征向量</p></footer>
      </main>
    `;

    this.domainCanvas = new SpaceCanvas(
      this.requireElement<HTMLCanvasElement>("#domain-canvas"),
      (value) => {
        this.state.input = value;
        this.syncInputControls();
        this.update();
      },
    );
    this.codomainCanvas = new SpaceCanvas(this.requireElement<HTMLCanvasElement>("#codomain-canvas"));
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

    const inputX = this.requireElement<HTMLInputElement>("#input-x");
    const inputY = this.requireElement<HTMLInputElement>("#input-y");
    inputX.addEventListener("input", () => {
      this.state.input = vector(Number(inputX.value), this.state.input.y);
      this.update();
    });
    inputY.addEventListener("input", () => {
      this.state.input = vector(this.state.input.x, Number(inputY.value));
      this.update();
    });
    this.requireElement<HTMLButtonElement>("#snap-null").addEventListener("click", () => this.snapToNullSpace());
  }

  private updateMatrixEntry(input: HTMLInputElement): void {
    if (input.value === "") return;
    const value = Number(input.value);
    if (!Number.isFinite(value)) return;
    const entry = input.dataset.entry as keyof Matrix2;
    this.state.matrix = { ...this.state.matrix, [entry]: value };
    this.update();
  }

  private applyPreset(name: string): void {
    const presets: Record<string, Matrix2> = {
      invertible: matrix(1.2, 0.6, -0.3, 1),
      projection: matrix(1, 0.5, 0, 0),
      collapse: matrix(1, 2, 0.5, 1),
      zero: matrix(0, 0, 0, 0),
    };
    this.state.matrix = presets[name] ?? DEFAULT_MATRIX;
    this.syncMatrixInputs();
    this.update();
  }

  private snapToNullSpace(): void {
    const rank = matrixRank(this.state.matrix);
    const basis = nullSpaceBasis(this.state.matrix);
    if (rank === 2) this.state.input = vector(0, 0);
    else if (rank === 1) this.state.input = scale(2.4, basis[0]);
    else this.state.input = vector(2, 1);
    this.syncInputControls();
    this.update();
  }

  private update(): void {
    const rank = matrixRank(this.state.matrix);
    const nullity = matrixNullity(this.state.matrix);
    const nullBasis = nullSpaceBasis(this.state.matrix);
    const columnBasis = columnSpaceBasis(this.state.matrix);
    const output = applyMatrix(this.state.matrix, this.state.input);
    const equivalentInput = rank === 1 ? add(this.state.input, scale(1.5, nullBasis[0])) : null;
    const shared: Omit<SpaceScene, "mode"> = {
      matrix: this.state.matrix,
      input: this.state.input,
      output,
      rank,
      nullBasis,
      columnBasis,
      equivalentInput,
    };
    this.domainCanvas?.render({ ...shared, mode: "domain" });
    this.codomainCanvas?.render({ ...shared, mode: "codomain" });

    this.setText("#theorem-rank", String(rank));
    this.setText("#theorem-nullity", String(nullity));
    this.setText("#null-description", this.dimensionLabel(nullity));
    this.setText("#column-description", this.dimensionLabel(rank));
    this.setText("#mapping-equation", `A${this.prettyVector(this.state.input)} = ${this.prettyVector(output)}`);
    this.setText("#input-x-value", formatNumber(this.state.input.x));
    this.setText("#input-y-value", formatNumber(this.state.input.y));
    this.setText("#column-basis", this.formatBasis(columnBasis));
    this.setText("#null-basis", this.formatBasis(nullBasis));
    this.setText("#dimension-summary", `dim Col(A)=${rank}　dim Null(A)=${nullity}`);

    const equivalence = this.requireElement<HTMLElement>("#equivalence-readout");
    equivalence.hidden = rank !== 1;
    if (equivalentInput) {
      this.setText("#equivalence-equation", `A${this.prettyVector(equivalentInput)} = A${this.prettyVector(this.state.input)} = ${this.prettyVector(output)}`);
    }

    const snapButton = this.requireElement<HTMLButtonElement>("#snap-null");
    snapButton.textContent = rank === 2 ? "把 x 设为零向量" : "把 x 放入零空间";
    this.renderVerdict(rank, nullity);
  }

  private renderVerdict(rank: 0 | 1 | 2, nullity: 0 | 1 | 2): void {
    const verdict = this.requireElement<HTMLElement>("#spaces-verdict");
    verdict.dataset.rank = String(rank);
    if (rank === 2) {
      verdict.innerHTML = html`<span>RANK ${rank}</span><strong>没有非零输入会消失。</strong><p>列空间是整个 ℝ²，零空间只有原点。矩阵是一一对应的，因此可逆。</p>`;
    } else if (rank === 1) {
      verdict.innerHTML = html`<span>RANK ${rank}</span><strong>一个维度被保留，一个维度被丢失。</strong><p>蓝色零空间中的所有向量都映射到零；所有输出只能落在橙色列空间直线上。</p>`;
    } else {
      verdict.innerHTML = html`<span>RANK ${rank}</span><strong>整个输入空间都消失了。</strong><p>零空间维数为 ${nullity}，列空间只有原点。无论输入什么，结果始终是零向量。</p>`;
    }
  }

  private syncMatrixInputs(): void {
    this.root.querySelectorAll<HTMLInputElement>("[data-entry]").forEach((input) => {
      const entry = input.dataset.entry as keyof Matrix2;
      input.value = formatNumber(this.state.matrix[entry]);
    });
  }

  private syncInputControls(): void {
    this.requireElement<HTMLInputElement>("#input-x").value = String(this.state.input.x);
    this.requireElement<HTMLInputElement>("#input-y").value = String(this.state.input.y);
  }

  private formatBasis(basis: readonly Vector2[]): string {
    if (basis.length === 0) return "∅";
    return `{ ${basis.map((value) => this.prettyVector(value)).join(", ")} }`;
  }

  private prettyVector(value: Vector2): string {
    return formatVector(value).replaceAll("-", "−");
  }

  private dimensionLabel(dimension: number): string {
    if (dimension === 2) return "整个平面";
    if (dimension === 1) return "一条直线";
    return "只有原点";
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
