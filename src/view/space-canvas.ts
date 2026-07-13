import type { Matrix2 } from "../math/matrix2";
import { applyMatrix } from "../math/matrix2";
import type { Vector2 } from "../math/vector2";
import { vector } from "../math/vector2";

export type SpaceMode = "domain" | "codomain";

export interface SpaceScene {
  readonly mode: SpaceMode;
  readonly matrix: Matrix2;
  readonly input: Vector2;
  readonly output: Vector2;
  readonly rank: 0 | 1 | 2;
  readonly nullBasis: readonly Vector2[];
  readonly columnBasis: readonly Vector2[];
  readonly equivalentInput: Vector2 | null;
}

interface Point { x: number; y: number }

const COLORS = {
  ink: "#1c2925",
  grid: "#d3d7cd",
  axis: "#7d867f",
  domainPaper: "#edf0e7",
  codomainPaper: "#f2e9dc",
  null: "#315ca8",
  column: "#d76b37",
  input: "#193d34",
  equivalent: "#70877d",
};

export class SpaceCanvas {
  private readonly context: CanvasRenderingContext2D;
  private scene: SpaceScene | null = null;
  private readonly resizeObserver: ResizeObserver;
  private origin: Point = { x: 0, y: 0 };
  private unit = 1;
  private dragging = false;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly onInputChange?: (value: Vector2) => void,
  ) {
    const context = canvas.getContext("2d");
    if (!context) throw new Error("当前浏览器不支持 Canvas 2D。");
    this.context = context;
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas.parentElement ?? canvas);
    if (onInputChange) this.bindPointerEvents();
  }

  render(scene: SpaceScene): void {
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
    if (!this.onInputChange) return;
    const rect = this.canvas.getBoundingClientRect();
    const point = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
    const clamp = (value: number): number => Math.max(-4, Math.min(4, value));
    const round = (value: number): number => Math.round(value * 20) / 20;
    this.onInputChange(vector(
      round(clamp((point.x - this.origin.x) / this.unit)),
      round(clamp((this.origin.y - point.y) / this.unit)),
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
    const extent = scene.mode === "domain" ? 4.5 : this.outputExtent(scene.matrix);
    const padding = Math.max(26, Math.min(width, height) * 0.07);
    this.unit = Math.min(width - padding * 2, height - padding * 2) / (extent * 2);
    this.origin = { x: width / 2, y: height / 2 };
    const toScreen = (value: Vector2): Point => ({
      x: this.origin.x + value.x * this.unit,
      y: this.origin.y - value.y * this.unit,
    });

    this.context.clearRect(0, 0, width, height);
    this.context.fillStyle = scene.mode === "domain" ? COLORS.domainPaper : COLORS.codomainPaper;
    this.context.fillRect(0, 0, width, height);
    this.drawGrid(extent, width, height);

    if (scene.mode === "domain") {
      this.drawNullSpace(scene, extent, toScreen);
      if (scene.equivalentInput) {
        this.drawArrow(this.origin, toScreen(scene.equivalentInput), COLORS.equivalent, "x + n", true);
      }
      this.drawArrow(this.origin, toScreen(scene.input), COLORS.input, "x", false);
    } else {
      this.drawColumnSpace(scene, extent, toScreen);
      this.drawArrow(this.origin, toScreen(scene.output), COLORS.input, "Ax", false);
    }
    this.drawOrigin();
  }

  private outputExtent(matrix: Matrix2): number {
    const corners = [vector(-4, -4), vector(-4, 4), vector(4, -4), vector(4, 4)];
    const max = corners.reduce((current, corner) => {
      const output = applyMatrix(matrix, corner);
      return Math.max(current, Math.abs(output.x), Math.abs(output.y));
    }, 4);
    return Math.max(4.5, Math.ceil(max + 0.5));
  }

  private drawGrid(extent: number, width: number, height: number): void {
    const ctx = this.context;
    ctx.save();
    ctx.font = "9px 'IBM Plex Mono', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    for (let value = Math.floor(-extent); value <= Math.ceil(extent); value += 1) {
      const x = this.origin.x + value * this.unit;
      const y = this.origin.y - value * this.unit;
      ctx.strokeStyle = value === 0 ? COLORS.axis : COLORS.grid;
      ctx.lineWidth = value === 0 ? 1.2 : 0.7;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
      if (value !== 0 && Math.abs(value) < extent) {
        ctx.fillStyle = COLORS.axis;
        ctx.fillText(String(value), x, this.origin.y + 6);
      }
    }
    ctx.restore();
  }

  private drawNullSpace(scene: SpaceScene, extent: number, toScreen: (value: Vector2) => Point): void {
    if (scene.rank === 0) {
      this.context.fillStyle = "rgba(49, 92, 168, 0.08)";
      this.context.fillRect(0, 0, this.canvas.clientWidth, this.canvas.clientHeight);
      this.drawFieldLabel("Null(A) = ℝ²", COLORS.null);
    } else if (scene.rank === 1) {
      this.drawSubspaceLine(scene.nullBasis[0], extent, toScreen, COLORS.null, "Null(A)");
    } else {
      this.drawOriginSubspace("Null(A) = {0}", COLORS.null);
    }
  }

  private drawColumnSpace(scene: SpaceScene, extent: number, toScreen: (value: Vector2) => Point): void {
    if (scene.rank === 2) {
      this.context.fillStyle = "rgba(215, 107, 55, 0.065)";
      this.context.fillRect(0, 0, this.canvas.clientWidth, this.canvas.clientHeight);
      this.drawFieldLabel("Col(A) = ℝ²", COLORS.column);
    } else if (scene.rank === 1) {
      this.drawSubspaceLine(scene.columnBasis[0], extent, toScreen, COLORS.column, "Col(A)");
    } else {
      this.drawOriginSubspace("Col(A) = {0}", COLORS.column);
    }
  }

  private drawSubspaceLine(
    direction: Vector2,
    extent: number,
    toScreen: (value: Vector2) => Point,
    color: string,
    label: string,
  ): void {
    const length = Math.hypot(direction.x, direction.y);
    if (length < 1e-9) return;
    const scale = extent * 1.7 / length;
    const start = toScreen(vector(-direction.x * scale, -direction.y * scale));
    const end = toScreen(vector(direction.x * scale, direction.y * scale));
    const ctx = this.context;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 9;
    ctx.globalAlpha = 0.12;
    ctx.beginPath(); ctx.moveTo(start.x, start.y); ctx.lineTo(end.x, end.y); ctx.stroke();
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 5]);
    ctx.beginPath(); ctx.moveTo(start.x, start.y); ctx.lineTo(end.x, end.y); ctx.stroke();
    ctx.restore();
    this.drawFieldLabel(label, color);
  }

  private drawOriginSubspace(label: string, color: string): void {
    const ctx = this.context;
    ctx.save();
    ctx.beginPath(); ctx.arc(this.origin.x, this.origin.y, 12, 0, Math.PI * 2);
    ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.setLineDash([3, 3]); ctx.stroke();
    ctx.restore();
    this.drawFieldLabel(label, color);
  }

  private drawFieldLabel(label: string, color: string): void {
    const ctx = this.context;
    ctx.save();
    ctx.fillStyle = color;
    ctx.font = "600 10px 'IBM Plex Mono', monospace";
    ctx.textAlign = "left";
    ctx.fillText(label, 14, 21);
    ctx.restore();
  }

  private drawArrow(from: Point, to: Point, color: string, label: string, dashed: boolean): void {
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    if (length < 1) return;
    const angle = Math.atan2(to.y - from.y, to.x - from.x);
    const head = Math.min(11, Math.max(7, length * 0.16));
    const ctx = this.context;
    ctx.save();
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = dashed ? 2 : 3; ctx.lineCap = "round";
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

  private drawOrigin(): void {
    this.context.beginPath();
    this.context.arc(this.origin.x, this.origin.y, 3.3, 0, Math.PI * 2);
    this.context.fillStyle = COLORS.ink;
    this.context.fill();
  }
}
