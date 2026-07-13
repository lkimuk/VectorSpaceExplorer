export interface Vector2 {
  readonly x: number;
  readonly y: number;
}

export const vector = (x: number, y: number): Vector2 => ({ x, y });

export const add = (a: Vector2, b: Vector2): Vector2 =>
  vector(a.x + b.x, a.y + b.y);

export const scale = (scalar: number, value: Vector2): Vector2 =>
  vector(scalar * value.x, scalar * value.y);

export const linearCombination = (
  u: Vector2,
  v: Vector2,
  c: number,
  d: number,
): Vector2 => add(scale(c, u), scale(d, v));

export const determinant = (u: Vector2, v: Vector2): number =>
  u.x * v.y - u.y * v.x;

export const magnitude = (value: Vector2): number =>
  Math.hypot(value.x, value.y);

export const areLinearlyIndependent = (
  u: Vector2,
  v: Vector2,
  epsilon = 1e-9,
): boolean => Math.abs(determinant(u, v)) > epsilon;

export const formatNumber = (value: number, digits = 2): string => {
  const normalized = Math.abs(value) < 1e-10 ? 0 : value;
  return normalized.toFixed(digits).replace(/\.0+$|(?<=\.[0-9]*)0+$/g, "");
};

export const formatVector = (value: Vector2): string =>
  `(${formatNumber(value.x)}, ${formatNumber(value.y)})`;
