import {
  applyMatrix,
  matrixColumns,
  matrixDeterminant,
  type Matrix2,
} from "../math/matrix2";
import { formatNumber, vector, type Vector2 } from "../math/vector2";

export interface TransformationScene {
  readonly current: Matrix2;
  readonly target: Matrix2;
  readonly progress: number;
}

interface Point { x: number; y: number }

const COLORS = {
  background: "#172d27",
  original: "rgba(221, 222, 204, 0.18)",
  axis: "rgba(238, 234, 217, 0.55)",
  u: "#7f9dd4",
  v: "#e78a55",
  paper: "#eee9da",
  area: "rgba(235, 181, 103, 0.22)",
};

const GRID_MIN = -3;
const GRID_MAX = 3;

export class TransformationCanvas {
  private readonly context: CanvasRenderingContext2D;
  private scene: TransformationScene | null = null;
  private readonly resizeObserver: ResizeObserver;

  constructor(private readonly canvas: HTMLCanvasElement) {
    const context = canvas.getContext("2d");
    if (!context) throw new Error("当前浏览器不支持 Canvas 2D。");
    this.context = context;
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas.parentElement ?? canvas);
  }

  render(scene: TransformationScene): void {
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
    const { current, target } = this.scene;
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    const padding = Math.max(32, Math.min(width, height) * 0.075);
    const extent = this.extentFor(target);
    const unit = Math.min(width - padding * 2, height - padding * 2) / (extent * 2);
    const origin = { x: width / 2, y: height / 2 };
    const toScreen = (value: Vector2): Point => ({
      x: origin.x + value.x * unit,
      y: origin.y - value.y * unit,
    });

    this.context.clearRect(0, 0, width, height);
    this.context.fillStyle = COLORS.background;
    this.context.fillRect(0, 0, width, height);
    this.drawOriginalGrid(origin, unit, width, height);
    this.drawTransformedBoundary(current, toScreen);
    this.drawTransformedGrid(current, toScreen);
    this.drawUnitSquare(current, toScreen);

    const [columnOne, columnTwo] = matrixColumns(current);
    this.drawArrow(origin, toScreen(columnOne), COLORS.u, "A e₁");
    this.drawArrow(origin, toScreen(columnTwo), COLORS.v, "A e₂");
    this.drawOrigin(origin);
  }

  private extentFor(target: Matrix2): number {
    const corners = [
      vector(GRID_MIN, GRID_MIN),
      vector(GRID_MIN, GRID_MAX),
      vector(GRID_MAX, GRID_MIN),
      vector(GRID_MAX, GRID_MAX),
    ];
    const max = corners.reduce((value, corner) => {
      const transformed = applyMatrix(target, corner);
      return Math.max(value, Math.abs(transformed.x), Math.abs(transformed.y));
    }, GRID_MAX);
    return Math.max(4, Math.ceil(max + 0.8));
  }

  private drawOriginalGrid(origin: Point, unit: number, width: number, height: number): void {
    const ctx = this.context;
    ctx.save();
    ctx.strokeStyle = COLORS.original;
    ctx.lineWidth = 0.75;
    ctx.setLineDash([3, 5]);
    for (let value = GRID_MIN; value <= GRID_MAX; value += 0.5) {
      const x = origin.x + value * unit;
      const y = origin.y - value * unit;
      ctx.beginPath(); ctx.moveTo(x, origin.y - GRID_MAX * unit); ctx.lineTo(x, origin.y - GRID_MIN * unit); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(origin.x + GRID_MIN * unit, y); ctx.lineTo(origin.x + GRID_MAX * unit, y); ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = COLORS.axis;
    ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(0, origin.y); ctx.lineTo(width, origin.y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(origin.x, 0); ctx.lineTo(origin.x, height); ctx.stroke();
    ctx.restore();
  }

  private drawTransformedGrid(matrix: Matrix2, toScreen: (value: Vector2) => Point): void {
    const ctx = this.context;
    ctx.save();
    for (let value = GRID_MIN; value <= GRID_MAX + 0.001; value += 0.5) {
      const major = Math.abs(value - Math.round(value)) < 0.01;
      const verticalStart = toScreen(applyMatrix(matrix, vector(value, GRID_MIN)));
      const verticalEnd = toScreen(applyMatrix(matrix, vector(value, GRID_MAX)));
      ctx.beginPath(); ctx.moveTo(verticalStart.x, verticalStart.y); ctx.lineTo(verticalEnd.x, verticalEnd.y);
      ctx.strokeStyle = major ? "rgba(231, 138, 85, 0.76)" : "rgba(231, 138, 85, 0.31)";
      ctx.lineWidth = major ? 1.15 : 0.7; ctx.stroke();

      const horizontalStart = toScreen(applyMatrix(matrix, vector(GRID_MIN, value)));
      const horizontalEnd = toScreen(applyMatrix(matrix, vector(GRID_MAX, value)));
      ctx.beginPath(); ctx.moveTo(horizontalStart.x, horizontalStart.y); ctx.lineTo(horizontalEnd.x, horizontalEnd.y);
      ctx.strokeStyle = major ? "rgba(127, 157, 212, 0.76)" : "rgba(127, 157, 212, 0.31)";
      ctx.lineWidth = major ? 1.15 : 0.7; ctx.stroke();
    }
    ctx.restore();
  }

  private drawTransformedBoundary(matrix: Matrix2, toScreen: (value: Vector2) => Point): void {
    const corners = [
      vector(GRID_MIN, GRID_MIN), vector(GRID_MAX, GRID_MIN),
      vector(GRID_MAX, GRID_MAX), vector(GRID_MIN, GRID_MAX),
    ].map((point) => toScreen(applyMatrix(matrix, point)));
    const ctx = this.context;
    ctx.save();
    ctx.beginPath();
    corners.forEach((point, index) => index === 0 ? ctx.moveTo(point.x, point.y) : ctx.lineTo(point.x, point.y));
    ctx.closePath();
    ctx.fillStyle = "rgba(238, 233, 218, 0.025)";
    ctx.strokeStyle = "rgba(238, 233, 218, 0.28)";
    ctx.lineWidth = 1.2;
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  private drawUnitSquare(matrix: Matrix2, toScreen: (value: Vector2) => Point): void {
    const corners = [vector(0, 0), vector(1, 0), vector(1, 1), vector(0, 1)]
      .map((point) => toScreen(applyMatrix(matrix, point)));
    const ctx = this.context;
    ctx.save();
    ctx.beginPath();
    corners.forEach((point, index) => index === 0 ? ctx.moveTo(point.x, point.y) : ctx.lineTo(point.x, point.y));
    ctx.closePath();
    ctx.fillStyle = COLORS.area;
    ctx.strokeStyle = "rgba(235, 181, 103, 0.9)";
    ctx.lineWidth = 1.5;
    ctx.fill(); ctx.stroke();
    const center = corners.reduce((sum, point) => ({ x: sum.x + point.x / 4, y: sum.y + point.y / 4 }), { x: 0, y: 0 });
    ctx.fillStyle = COLORS.paper;
    ctx.font = "600 10px 'IBM Plex Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillText(`area ${formatNumber(Math.abs(matrixDeterminant(matrix)), 2)}`, center.x, center.y + 3);
    ctx.restore();
  }

  private drawArrow(from: Point, to: Point, color: string, label: string): void {
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    if (length < 1) return;
    const angle = Math.atan2(to.y - from.y, to.x - from.x);
    const head = Math.min(11, Math.max(7, length * 0.16));
    const ctx = this.context;
    ctx.save();
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 3; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(to.x, to.y);
    ctx.lineTo(to.x - head * Math.cos(angle - Math.PI / 7), to.y - head * Math.sin(angle - Math.PI / 7));
    ctx.lineTo(to.x - head * Math.cos(angle + Math.PI / 7), to.y - head * Math.sin(angle + Math.PI / 7));
    ctx.closePath(); ctx.fill();
    ctx.font = "600 12px 'IBM Plex Mono', monospace";
    ctx.fillText(label, to.x + 9, to.y - 10);
    ctx.restore();
  }

  private drawOrigin(origin: Point): void {
    this.context.beginPath();
    this.context.arc(origin.x, origin.y, 3.5, 0, Math.PI * 2);
    this.context.fillStyle = COLORS.paper;
    this.context.fill();
  }
}
