import { applyMatrix, type Matrix2 } from "../math/matrix2";
import type { Svd2 } from "../math/svd2";
import { vector, type Vector2 } from "../math/vector2";

export interface SvdScene {
  readonly current: Matrix2;
  readonly decomposition: Svd2;
  readonly progress: number;
}

interface Point { x: number; y: number }

const COLORS = {
  paper: "#f1eddf",
  ink: "#1b352e",
  grid: "#d5d6ca",
  axis: "#858b83",
  original: "rgba(27, 53, 46, 0.18)",
  v: "#315ca8",
  sigma: "#b4832c",
  u: "#d76b37",
  second: "#78907f",
};

const GRID_LIMIT = 1.5;

export class SvdCanvas {
  private readonly context: CanvasRenderingContext2D;
  private scene: SvdScene | null = null;
  private readonly resizeObserver: ResizeObserver;

  constructor(private readonly canvas: HTMLCanvasElement) {
    const context = canvas.getContext("2d");
    if (!context) throw new Error("当前浏览器不支持 Canvas 2D。");
    this.context = context;
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas.parentElement ?? canvas);
  }

  render(scene: SvdScene): void {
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
    const { current, decomposition, progress } = this.scene;
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    const sigma1 = decomposition.singularValues[0];
    const extent = Math.max(3.2, Math.ceil(Math.max(1, sigma1) * 2.2 + 0.5));
    const padding = Math.max(30, Math.min(width, height) * 0.075);
    const unit = Math.min(width - padding * 2, height - padding * 2) / (extent * 2);
    const origin = { x: width / 2, y: height / 2 };
    const toScreen = (value: Vector2): Point => ({
      x: origin.x + value.x * unit,
      y: origin.y - value.y * unit,
    });
    const stageColor = progress <= 1 ? COLORS.v : progress <= 2 ? COLORS.sigma : COLORS.u;

    this.context.clearRect(0, 0, width, height);
    this.context.fillStyle = COLORS.paper;
    this.context.fillRect(0, 0, width, height);
    this.drawAxes(origin, unit, extent, width, height);
    this.drawOriginalGrid(origin, unit);
    this.drawOriginalCircle(origin, unit);
    this.drawTransformedGrid(current, toScreen, stageColor);
    this.drawTransformedCircle(current, toScreen, stageColor);
    this.drawSpecialDirections(current, decomposition, origin, toScreen);
    this.drawReferencePoints(current, toScreen, stageColor);
    this.drawOrigin(origin);
  }

  private drawAxes(origin: Point, unit: number, extent: number, width: number, height: number): void {
    const ctx = this.context;
    ctx.save();
    for (let value = Math.floor(-extent); value <= Math.ceil(extent); value += 1) {
      const x = origin.x + value * unit;
      const y = origin.y - value * unit;
      ctx.strokeStyle = value === 0 ? COLORS.axis : COLORS.grid;
      ctx.lineWidth = value === 0 ? 1.2 : 0.65;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
    }
    ctx.restore();
  }

  private drawOriginalGrid(origin: Point, unit: number): void {
    const ctx = this.context;
    ctx.save();
    ctx.strokeStyle = COLORS.original;
    ctx.lineWidth = 0.8;
    ctx.setLineDash([3, 5]);
    for (let value = -GRID_LIMIT; value <= GRID_LIMIT + 0.001; value += 0.5) {
      ctx.beginPath();
      ctx.moveTo(origin.x + value * unit, origin.y + GRID_LIMIT * unit);
      ctx.lineTo(origin.x + value * unit, origin.y - GRID_LIMIT * unit);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(origin.x - GRID_LIMIT * unit, origin.y - value * unit);
      ctx.lineTo(origin.x + GRID_LIMIT * unit, origin.y - value * unit);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawOriginalCircle(origin: Point, unit: number): void {
    const ctx = this.context;
    ctx.save();
    ctx.beginPath(); ctx.arc(origin.x, origin.y, unit, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(27, 53, 46, 0.3)";
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 5]);
    ctx.stroke();
    ctx.restore();
  }

  private drawTransformedGrid(
    matrix: Matrix2,
    toScreen: (value: Vector2) => Point,
    color: string,
  ): void {
    const ctx = this.context;
    ctx.save();
    for (let value = -GRID_LIMIT; value <= GRID_LIMIT + 0.001; value += 0.5) {
      const major = Math.abs(value - Math.round(value)) < 0.01;
      const verticalStart = toScreen(applyMatrix(matrix, vector(value, -GRID_LIMIT)));
      const verticalEnd = toScreen(applyMatrix(matrix, vector(value, GRID_LIMIT)));
      ctx.beginPath(); ctx.moveTo(verticalStart.x, verticalStart.y); ctx.lineTo(verticalEnd.x, verticalEnd.y);
      ctx.strokeStyle = this.alpha(color, major ? 0.62 : 0.24); ctx.lineWidth = major ? 1.1 : 0.65; ctx.stroke();
      const horizontalStart = toScreen(applyMatrix(matrix, vector(-GRID_LIMIT, value)));
      const horizontalEnd = toScreen(applyMatrix(matrix, vector(GRID_LIMIT, value)));
      ctx.beginPath(); ctx.moveTo(horizontalStart.x, horizontalStart.y); ctx.lineTo(horizontalEnd.x, horizontalEnd.y);
      ctx.strokeStyle = this.alpha(color, major ? 0.62 : 0.24); ctx.lineWidth = major ? 1.1 : 0.65; ctx.stroke();
    }
    ctx.restore();
  }

  private drawTransformedCircle(
    matrix: Matrix2,
    toScreen: (value: Vector2) => Point,
    color: string,
  ): void {
    const ctx = this.context;
    ctx.save();
    ctx.beginPath();
    for (let index = 0; index <= 160; index += 1) {
      const angle = index / 160 * Math.PI * 2;
      const point = toScreen(applyMatrix(matrix, vector(Math.cos(angle), Math.sin(angle))));
      index === 0 ? ctx.moveTo(point.x, point.y) : ctx.lineTo(point.x, point.y);
    }
    ctx.closePath();
    ctx.fillStyle = this.alpha(color, 0.075);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  private drawSpecialDirections(
    matrix: Matrix2,
    decomposition: Svd2,
    origin: Point,
    toScreen: (value: Vector2) => Point,
  ): void {
    decomposition.rightVectors.forEach((direction, index) => {
      const endpoint = applyMatrix(matrix, direction);
      const color = index === 0 ? COLORS.v : COLORS.second;
      this.drawArrow(origin, toScreen(endpoint), color, `M v${index === 0 ? "₁" : "₂"}`, 2.4, index === 1);
    });
  }

  private drawReferencePoints(matrix: Matrix2, toScreen: (value: Vector2) => Point, color: string): void {
    const points = [
      { value: applyMatrix(matrix, vector(1, 0)), label: "e₁" },
      { value: applyMatrix(matrix, vector(0, 1)), label: "e₂" },
    ];
    const ctx = this.context;
    ctx.save();
    points.forEach(({ value, label }) => {
      const point = toScreen(value);
      ctx.beginPath(); ctx.arc(point.x, point.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = color; ctx.fill();
      ctx.font = "600 10px 'IBM Plex Mono', monospace";
      ctx.fillText(label, point.x + 7, point.y - 7);
    });
    ctx.restore();
  }

  private drawArrow(
    from: Point,
    to: Point,
    color: string,
    label: string,
    lineWidth: number,
    dashed: boolean,
  ): void {
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    if (length < 1) return;
    const angle = Math.atan2(to.y - from.y, to.x - from.x);
    const head = Math.min(10, Math.max(7, length * 0.14));
    const ctx = this.context;
    ctx.save();
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = lineWidth; ctx.lineCap = "round";
    if (dashed) ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(to.x, to.y);
    ctx.lineTo(to.x - head * Math.cos(angle - Math.PI / 7), to.y - head * Math.sin(angle - Math.PI / 7));
    ctx.lineTo(to.x - head * Math.cos(angle + Math.PI / 7), to.y - head * Math.sin(angle + Math.PI / 7));
    ctx.closePath(); ctx.fill();
    ctx.font = "600 10px 'IBM Plex Mono', monospace";
    ctx.fillText(label, to.x + 7, to.y - 7);
    ctx.restore();
  }

  private drawOrigin(origin: Point): void {
    this.context.beginPath();
    this.context.arc(origin.x, origin.y, 3.4, 0, Math.PI * 2);
    this.context.fillStyle = COLORS.ink;
    this.context.fill();
  }

  private alpha(hex: string, opacity: number): string {
    const red = Number.parseInt(hex.slice(1, 3), 16);
    const green = Number.parseInt(hex.slice(3, 5), 16);
    const blue = Number.parseInt(hex.slice(5, 7), 16);
    return `rgba(${red}, ${green}, ${blue}, ${opacity})`;
  }
}
