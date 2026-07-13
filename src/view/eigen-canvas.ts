import type { EigenAnalysis2, Eigenpair2 } from "../math/eigen2";
import type { Matrix2 } from "../math/matrix2";
import { formatNumber, vector, type Vector2 } from "../math/vector2";

export interface EigenScene {
  readonly matrix: Matrix2;
  readonly analysis: EigenAnalysis2;
  readonly input: Vector2;
  readonly current: Vector2;
  readonly transformed: Vector2;
  readonly iterations: readonly Vector2[];
}

interface Point { x: number; y: number }

const COLORS = {
  paper: "#f0ecdf",
  ink: "#193a32",
  grid: "#d6d6ca",
  axis: "#7f867e",
  first: "#315ca8",
  second: "#d76b37",
  transformed: "#b44f32",
  trail: "#829188",
};

export class EigenCanvas {
  private readonly context: CanvasRenderingContext2D;
  private scene: EigenScene | null = null;
  private readonly resizeObserver: ResizeObserver;
  private origin: Point = { x: 0, y: 0 };
  private unit = 1;
  private dragging = false;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly onInputChange: (value: Vector2) => void,
  ) {
    const context = canvas.getContext("2d");
    if (!context) throw new Error("当前浏览器不支持 Canvas 2D。");
    this.context = context;
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas.parentElement ?? canvas);
    this.bindPointerEvents();
  }

  render(scene: EigenScene): void {
    this.scene = scene;
    this.draw();
  }

  private bindPointerEvents(): void {
    this.canvas.addEventListener("pointerdown", (event) => {
      this.dragging = true;
      this.canvas.setPointerCapture(event.pointerId);
      this.updateFromPointer(event);
    });
    this.canvas.addEventListener("pointermove", (event) => {
      if (this.dragging) this.updateFromPointer(event);
    });
    this.canvas.addEventListener("pointerup", (event) => {
      this.dragging = false;
      this.canvas.releasePointerCapture(event.pointerId);
    });
    this.canvas.addEventListener("pointercancel", () => { this.dragging = false; });
  }

  private updateFromPointer(event: PointerEvent): void {
    const rect = this.canvas.getBoundingClientRect();
    const clamp = (value: number): number => Math.max(-4, Math.min(4, value));
    const round = (value: number): number => Math.round(value * 20) / 20;
    this.onInputChange(vector(
      round(clamp((event.clientX - rect.left - this.origin.x) / this.unit)),
      round(clamp((this.origin.y - (event.clientY - rect.top)) / this.unit)),
    ));
  }

  private resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(rect.width * ratio));
    const height = Math.max(1, Math.round(rect.height * ratio));
    if (this.canvas.width === width && this.canvas.height === height) return;
    this.canvas.width = width;
    this.canvas.height = height;
    this.context.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.draw();
  }

  private draw(): void {
    if (!this.scene) return;
    const { scene } = this;
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    const extent = this.extentFor(scene);
    const padding = Math.max(30, Math.min(width, height) * 0.075);
    this.unit = Math.min(width - padding * 2, height - padding * 2) / (extent * 2);
    this.origin = { x: width / 2, y: height / 2 };
    const toScreen = (value: Vector2): Point => ({
      x: this.origin.x + value.x * this.unit,
      y: this.origin.y - value.y * this.unit,
    });

    this.context.clearRect(0, 0, width, height);
    this.context.fillStyle = COLORS.paper;
    this.context.fillRect(0, 0, width, height);
    this.drawCompass(extent, width, height);
    this.drawEigenstructure(scene.analysis, extent, toScreen);
    this.drawIterationTrail(scene.iterations, toScreen);
    if (scene.iterations.length > 1) {
      this.drawArrow(this.origin, toScreen(scene.input), COLORS.trail, "v₀", true, 2);
    }
    this.drawArrow(this.origin, toScreen(scene.current), COLORS.ink, `v${this.subscript(scene.iterations.length - 1)}`, false, 3.4);
    this.drawArrow(this.origin, toScreen(scene.transformed), COLORS.transformed, "Av", false, 2.5);
    this.drawOrigin();
  }

  private extentFor(scene: EigenScene): number {
    const vectors = [scene.input, scene.current, scene.transformed, ...scene.iterations];
    const max = vectors.reduce(
      (current, value) => Math.max(current, Math.abs(value.x), Math.abs(value.y)),
      4,
    );
    return Math.max(4.5, Math.ceil(max + 0.5));
  }

  private drawCompass(extent: number, width: number, height: number): void {
    const ctx = this.context;
    ctx.save();
    for (let value = Math.floor(-extent); value <= Math.ceil(extent); value += 1) {
      const x = this.origin.x + value * this.unit;
      const y = this.origin.y - value * this.unit;
      ctx.strokeStyle = value === 0 ? COLORS.axis : COLORS.grid;
      ctx.lineWidth = value === 0 ? 1.2 : 0.65;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
    }
    ctx.strokeStyle = "rgba(25, 58, 50, 0.12)";
    ctx.lineWidth = 0.8;
    for (let radius = 1; radius <= Math.min(4, extent); radius += 1) {
      ctx.beginPath(); ctx.arc(this.origin.x, this.origin.y, radius * this.unit, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  private drawEigenstructure(
    analysis: EigenAnalysis2,
    extent: number,
    toScreen: (value: Vector2) => Point,
  ): void {
    if (analysis.kind === "complex") {
      this.drawCanvasLabel("没有实特征方向", COLORS.transformed);
      return;
    }
    if (analysis.kind === "repeated" && analysis.allDirections) {
      this.context.fillStyle = "rgba(49, 92, 168, 0.055)";
      this.context.fillRect(0, 0, this.canvas.clientWidth, this.canvas.clientHeight);
      this.drawCanvasLabel("每个方向都是特征方向", COLORS.first);
      return;
    }
    analysis.pairs.forEach((pair, index) => {
      this.drawEigenline(pair, extent, toScreen, index === 0 ? COLORS.first : COLORS.second, index + 1);
    });
  }

  private drawEigenline(
    pair: Eigenpair2,
    extent: number,
    toScreen: (value: Vector2) => Point,
    color: string,
    index: number,
  ): void {
    const scale = extent * 1.55;
    const start = toScreen(vector(-pair.vector.x * scale, -pair.vector.y * scale));
    const end = toScreen(vector(pair.vector.x * scale, pair.vector.y * scale));
    const ctx = this.context;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 10; ctx.globalAlpha = 0.08;
    ctx.beginPath(); ctx.moveTo(start.x, start.y); ctx.lineTo(end.x, end.y); ctx.stroke();
    ctx.globalAlpha = 0.78; ctx.lineWidth = 1.7; ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.moveTo(start.x, start.y); ctx.lineTo(end.x, end.y); ctx.stroke();
    const labelPoint = toScreen(vector(pair.vector.x * extent * 0.78, pair.vector.y * extent * 0.78));
    ctx.setLineDash([]); ctx.fillStyle = color; ctx.font = "600 10px 'IBM Plex Mono', monospace";
    ctx.fillText(`λ${this.subscript(index)}=${formatNumber(pair.value, 2)}`, labelPoint.x + 7, labelPoint.y - 7);
    ctx.restore();
  }

  private drawIterationTrail(points: readonly Vector2[], toScreen: (value: Vector2) => Point): void {
    if (points.length < 2) return;
    const ctx = this.context;
    ctx.save();
    ctx.strokeStyle = "rgba(25, 58, 50, 0.25)";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    points.forEach((point, index) => {
      const screen = toScreen(point);
      index === 0 ? ctx.moveTo(screen.x, screen.y) : ctx.lineTo(screen.x, screen.y);
    });
    ctx.stroke();
    points.forEach((point, index) => {
      const screen = toScreen(point);
      ctx.beginPath(); ctx.arc(screen.x, screen.y, index === points.length - 1 ? 4 : 2.5, 0, Math.PI * 2);
      ctx.fillStyle = index === points.length - 1 ? COLORS.ink : COLORS.trail; ctx.fill();
    });
    ctx.restore();
  }

  private drawArrow(
    from: Point,
    to: Point,
    color: string,
    label: string,
    dashed: boolean,
    lineWidth: number,
  ): void {
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    if (length < 1) return;
    const angle = Math.atan2(to.y - from.y, to.x - from.x);
    const head = Math.min(11, Math.max(7, length * 0.14));
    const ctx = this.context;
    ctx.save();
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = lineWidth; ctx.lineCap = "round";
    if (dashed) ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(to.x, to.y);
    ctx.lineTo(to.x - head * Math.cos(angle - Math.PI / 7), to.y - head * Math.sin(angle - Math.PI / 7));
    ctx.lineTo(to.x - head * Math.cos(angle + Math.PI / 7), to.y - head * Math.sin(angle + Math.PI / 7));
    ctx.closePath(); ctx.fill();
    ctx.font = "600 12px 'IBM Plex Mono', monospace";
    ctx.fillText(label, to.x + 8, to.y - 9);
    ctx.restore();
  }

  private drawCanvasLabel(label: string, color: string): void {
    const ctx = this.context;
    ctx.save();
    ctx.fillStyle = color;
    ctx.font = "600 10px 'IBM Plex Mono', monospace";
    ctx.fillText(label, 16, 23);
    ctx.restore();
  }

  private drawOrigin(): void {
    this.context.beginPath();
    this.context.arc(this.origin.x, this.origin.y, 3.4, 0, Math.PI * 2);
    this.context.fillStyle = COLORS.ink;
    this.context.fill();
  }

  private subscript(value: number): string {
    const digits: Record<string, string> = { "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉" };
    return String(value).split("").map((digit) => digits[digit] ?? digit).join("");
  }
}
