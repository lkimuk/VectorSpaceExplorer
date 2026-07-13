import type { LinearCombinationSample } from "../math/span2";
import type { Vector2 } from "../math/vector2";

export interface SpanScene {
  readonly u: Vector2;
  readonly v: Vector2;
  readonly samples: readonly LinearCombinationSample[];
  readonly steps: number;
  readonly showMesh: boolean;
  readonly dimension: 0 | 1 | 2;
}

interface Point { x: number; y: number }

const PALETTE = {
  paper: "#f1eddf",
  ink: "#172d27",
  grid: "#d8d7ca",
  axis: "#868b81",
  u: "#315ca8",
  v: "#d76b37",
  field: "#244f43",
};

export class SpanCanvas {
  private readonly context: CanvasRenderingContext2D;
  private scene: SpanScene | null = null;
  private readonly resizeObserver: ResizeObserver;

  constructor(private readonly canvas: HTMLCanvasElement) {
    const context = canvas.getContext("2d");
    if (!context) throw new Error("当前浏览器不支持 Canvas 2D。");
    this.context = context;
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas.parentElement ?? canvas);
  }

  render(scene: SpanScene): void {
    this.scene = scene;
    this.draw();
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
    const padding = Math.max(32, Math.min(width, height) * 0.07);
    const extent = this.extentFor(scene.samples);
    const unit = Math.min(width - padding * 2, height - padding * 2) / (extent * 2);
    const origin = { x: width / 2, y: height / 2 };
    const toScreen = (value: Vector2): Point => ({
      x: origin.x + value.x * unit,
      y: origin.y - value.y * unit,
    });

    this.context.clearRect(0, 0, width, height);
    this.context.fillStyle = PALETTE.paper;
    this.context.fillRect(0, 0, width, height);
    this.drawAxes(origin, unit, extent, width, height);
    this.drawSampleBoundary(scene, toScreen);
    if (scene.showMesh) this.drawMesh(scene, toScreen);
    this.drawSamples(scene.samples, toScreen);
    this.drawArrow(origin, toScreen(scene.u), PALETTE.u, "u");
    this.drawArrow(origin, toScreen(scene.v), PALETTE.v, "v");
    this.drawOrigin(origin);
  }

  private extentFor(samples: readonly LinearCombinationSample[]): number {
    const max = samples.reduce(
      (value, sample) => Math.max(value, Math.abs(sample.value.x), Math.abs(sample.value.y)),
      0,
    );
    return Math.max(3, Math.ceil(max + 0.7));
  }

  private drawAxes(origin: Point, unit: number, extent: number, width: number, height: number): void {
    const ctx = this.context;
    ctx.save();
    ctx.font = "10px 'IBM Plex Mono', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    for (let value = -extent; value <= extent; value += 1) {
      const x = origin.x + value * unit;
      const y = origin.y - value * unit;
      ctx.strokeStyle = value === 0 ? PALETTE.axis : PALETTE.grid;
      ctx.lineWidth = value === 0 ? 1.2 : 0.7;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
      if (value !== 0 && Math.abs(value) < extent) {
        ctx.fillStyle = PALETTE.axis;
        ctx.fillText(String(value), x, origin.y + 6);
      }
    }
    ctx.restore();
  }

  private drawSampleBoundary(scene: SpanScene, toScreen: (value: Vector2) => Point): void {
    if (scene.samples.length < 4 || scene.dimension !== 2) return;
    const last = scene.samples.length - 1;
    const corners = [
      scene.samples[0],
      scene.samples[(scene.steps - 1)],
      scene.samples[last],
      scene.samples[last - (scene.steps - 1)],
    ].map((sample) => toScreen(sample.value));
    const ctx = this.context;
    ctx.save();
    ctx.beginPath();
    corners.forEach((point, index) => index === 0 ? ctx.moveTo(point.x, point.y) : ctx.lineTo(point.x, point.y));
    ctx.closePath();
    ctx.fillStyle = "rgba(36, 79, 67, 0.045)";
    ctx.strokeStyle = "rgba(36, 79, 67, 0.32)";
    ctx.lineWidth = 1.2;
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private drawMesh(scene: SpanScene, toScreen: (value: Vector2) => Point): void {
    const ctx = this.context;
    const { samples, steps } = scene;
    ctx.save();
    ctx.lineWidth = 0.75;

    for (let cIndex = 0; cIndex < steps; cIndex += 1) {
      ctx.beginPath();
      for (let dIndex = 0; dIndex < steps; dIndex += 1) {
        const point = toScreen(samples[cIndex * steps + dIndex].value);
        dIndex === 0 ? ctx.moveTo(point.x, point.y) : ctx.lineTo(point.x, point.y);
      }
      ctx.strokeStyle = "rgba(215, 107, 55, 0.18)";
      ctx.stroke();
    }

    for (let dIndex = 0; dIndex < steps; dIndex += 1) {
      ctx.beginPath();
      for (let cIndex = 0; cIndex < steps; cIndex += 1) {
        const point = toScreen(samples[cIndex * steps + dIndex].value);
        cIndex === 0 ? ctx.moveTo(point.x, point.y) : ctx.lineTo(point.x, point.y);
      }
      ctx.strokeStyle = "rgba(49, 92, 168, 0.17)";
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawSamples(samples: readonly LinearCombinationSample[], toScreen: (value: Vector2) => Point): void {
    const ctx = this.context;
    const radius = samples.length > 1600 ? 1.05 : samples.length > 700 ? 1.45 : 2;
    ctx.save();
    ctx.fillStyle = PALETTE.field;
    ctx.globalAlpha = samples.length > 1600 ? 0.52 : 0.67;
    ctx.beginPath();
    for (const sample of samples) {
      const point = toScreen(sample.value);
      ctx.moveTo(point.x + radius, point.y);
      ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.restore();
  }

  private drawArrow(from: Point, to: Point, color: string, label: string): void {
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    if (length < 1) return;
    const ctx = this.context;
    const angle = Math.atan2(to.y - from.y, to.x - from.x);
    const head = Math.min(11, Math.max(7, length * 0.18));
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2.8;
    ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(to.x, to.y);
    ctx.lineTo(to.x - head * Math.cos(angle - Math.PI / 7), to.y - head * Math.sin(angle - Math.PI / 7));
    ctx.lineTo(to.x - head * Math.cos(angle + Math.PI / 7), to.y - head * Math.sin(angle + Math.PI / 7));
    ctx.closePath(); ctx.fill();
    ctx.font = "600 14px 'IBM Plex Mono', monospace";
    ctx.fillText(label, to.x + 9, to.y - 9);
    ctx.restore();
  }

  private drawOrigin(origin: Point): void {
    this.context.beginPath();
    this.context.arc(origin.x, origin.y, 3.2, 0, Math.PI * 2);
    this.context.fillStyle = PALETTE.ink;
    this.context.fill();
  }
}
