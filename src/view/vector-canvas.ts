import type { Vector2 } from "../math/vector2";
import { add, formatNumber, magnitude, scale } from "../math/vector2";

export interface VectorScene {
  readonly u: Vector2;
  readonly v: Vector2;
  readonly c: number;
  readonly d: number;
  readonly result: Vector2;
  readonly trail: readonly Vector2[];
}

interface Point {
  x: number;
  y: number;
}

const COLORS = {
  ink: "#1c2925",
  grid: "#dce0d5",
  axis: "#7a8178",
  u: "#315ca8",
  v: "#d76b37",
  result: "#183c33",
  component: "#87978e",
  paper: "#f5f2e9",
};

export class VectorCanvas {
  private readonly context: CanvasRenderingContext2D;
  private scene: VectorScene | null = null;
  private resizeObserver: ResizeObserver;

  constructor(private readonly canvas: HTMLCanvasElement) {
    const context = canvas.getContext("2d");
    if (!context) throw new Error("当前浏览器不支持 Canvas 2D。");
    this.context = context;
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas.parentElement ?? canvas);
  }

  render(scene: VectorScene): void {
    this.scene = scene;
    this.draw();
  }

  destroy(): void {
    this.resizeObserver.disconnect();
  }

  private resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(rect.width * ratio));
    const height = Math.max(1, Math.round(rect.height * ratio));

    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
      this.context.setTransform(ratio, 0, 0, ratio, 0, 0);
      this.draw();
    }
  }

  private draw(): void {
    if (!this.scene) return;

    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    const scene = this.scene;
    const extent = this.getExtent(scene);
    const padding = Math.max(28, Math.min(width, height) * 0.065);
    const plotSize = Math.min(width - padding * 2, height - padding * 2);
    const unit = plotSize / (extent * 2);
    const origin: Point = { x: width / 2, y: height / 2 };
    const toScreen = (value: Vector2): Point => ({
      x: origin.x + value.x * unit,
      y: origin.y - value.y * unit,
    });

    this.context.clearRect(0, 0, width, height);
    this.context.fillStyle = COLORS.paper;
    this.context.fillRect(0, 0, width, height);
    this.drawGrid(origin, unit, extent, width, height);
    this.drawTrail(scene.trail, toScreen);

    const cu = scale(scene.c, scene.u);
    const dv = scale(scene.d, scene.v);
    this.drawGuide(origin, toScreen(cu), COLORS.u);
    this.drawGuide(toScreen(cu), toScreen(add(cu, dv)), COLORS.v);

    this.drawArrow(origin, toScreen(scene.u), COLORS.u, "u", 2.25);
    this.drawArrow(origin, toScreen(scene.v), COLORS.v, "v", 2.25);
    this.drawArrow(origin, toScreen(scene.result), COLORS.result, "w", 3.4);

    if (magnitude(cu) > 0.08) {
      this.drawPointLabel(toScreen(cu), `${formatNumber(scene.c)}u`, COLORS.u, -1);
    }
    this.drawOrigin(origin);
  }

  private getExtent(scene: VectorScene): number {
    const cu = scale(scene.c, scene.u);
    const values = [scene.u, scene.v, cu, scene.result];
    const max = Math.max(...values.flatMap(({ x, y }) => [Math.abs(x), Math.abs(y)]));
    return Math.max(4, Math.ceil(max + 0.75));
  }

  private drawGrid(
    origin: Point,
    unit: number,
    extent: number,
    width: number,
    height: number,
  ): void {
    const ctx = this.context;
    ctx.save();
    ctx.lineWidth = 1;
    ctx.font = "11px 'IBM Plex Mono', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";

    for (let value = -extent; value <= extent; value += 1) {
      const x = origin.x + value * unit;
      const y = origin.y - value * unit;
      ctx.strokeStyle = value === 0 ? COLORS.axis : COLORS.grid;
      ctx.lineWidth = value === 0 ? 1.35 : 0.8;

      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();

      if (value !== 0 && Math.abs(value) < extent) {
        ctx.fillStyle = COLORS.axis;
        ctx.fillText(String(value), x, origin.y + 7);
      }
    }
    ctx.restore();
  }

  private drawTrail(points: readonly Vector2[], toScreen: (v: Vector2) => Point): void {
    if (points.length < 2) return;
    const ctx = this.context;
    ctx.save();
    ctx.beginPath();
    points.forEach((point, index) => {
      const screen = toScreen(point);
      if (index === 0) ctx.moveTo(screen.x, screen.y);
      else ctx.lineTo(screen.x, screen.y);
    });
    ctx.strokeStyle = "rgba(24, 60, 51, 0.18)";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
    ctx.restore();
  }

  private drawGuide(from: Point, to: Point, color: string): void {
    const ctx = this.context;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.42;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 6]);
    ctx.stroke();
    ctx.restore();
  }

  private drawArrow(
    from: Point,
    to: Point,
    color: string,
    label: string,
    lineWidth: number,
  ): void {
    const ctx = this.context;
    const angle = Math.atan2(to.y - from.y, to.x - from.x);
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    if (length < 1) return;
    const head = Math.min(12, Math.max(8, length * 0.18));

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(to.x, to.y);
    ctx.lineTo(to.x - head * Math.cos(angle - Math.PI / 7), to.y - head * Math.sin(angle - Math.PI / 7));
    ctx.lineTo(to.x - head * Math.cos(angle + Math.PI / 7), to.y - head * Math.sin(angle + Math.PI / 7));
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    this.drawPointLabel(to, label, color, 1);
  }

  private drawPointLabel(point: Point, text: string, color: string, direction: number): void {
    const ctx = this.context;
    const offset = direction > 0 ? 13 : -13;
    ctx.save();
    ctx.font = "600 14px 'IBM Plex Mono', monospace";
    ctx.textAlign = point.x > this.canvas.clientWidth - 72 ? "right" : "left";
    ctx.textBaseline = direction > 0 ? "bottom" : "top";
    ctx.fillStyle = color;
    ctx.fillText(text, point.x + (ctx.textAlign === "right" ? -8 : 8), point.y - offset);
    ctx.restore();
  }

  private drawOrigin(origin: Point): void {
    const ctx = this.context;
    ctx.save();
    ctx.beginPath();
    ctx.arc(origin.x, origin.y, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.ink;
    ctx.fill();
    ctx.restore();
  }
}
