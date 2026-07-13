import { magnitude, vector, type Vector2 } from "./vector2";

export interface Matrix2 {
  readonly m11: number;
  readonly m12: number;
  readonly m21: number;
  readonly m22: number;
}

export const matrix = (m11: number, m12: number, m21: number, m22: number): Matrix2 => ({
  m11,
  m12,
  m21,
  m22,
});

export const IDENTITY_MATRIX: Matrix2 = matrix(1, 0, 0, 1);

export const applyMatrix = (value: Matrix2, input: Vector2): Vector2 =>
  vector(
    value.m11 * input.x + value.m12 * input.y,
    value.m21 * input.x + value.m22 * input.y,
  );

export const matrixDeterminant = (value: Matrix2): number =>
  value.m11 * value.m22 - value.m12 * value.m21;

export const matrixRank = (value: Matrix2, epsilon = 1e-9): 0 | 1 | 2 => {
  const entries = [value.m11, value.m12, value.m21, value.m22];
  if (entries.every((entry) => Math.abs(entry) <= epsilon)) return 0;
  return Math.abs(matrixDeterminant(value)) > epsilon ? 2 : 1;
};

export const matrixColumns = (value: Matrix2): readonly [Vector2, Vector2] => [
  vector(value.m11, value.m21),
  vector(value.m12, value.m22),
];

export const matrixFromColumns = (first: Vector2, second: Vector2): Matrix2 =>
  matrix(first.x, second.x, first.y, second.y);

export const transposeMatrix = (value: Matrix2): Matrix2 =>
  matrix(value.m11, value.m21, value.m12, value.m22);

export const multiplyMatrices = (left: Matrix2, right: Matrix2): Matrix2 =>
  matrix(
    left.m11 * right.m11 + left.m12 * right.m21,
    left.m11 * right.m12 + left.m12 * right.m22,
    left.m21 * right.m11 + left.m22 * right.m21,
    left.m21 * right.m12 + left.m22 * right.m22,
  );

export const columnSpaceBasis = (value: Matrix2, epsilon = 1e-9): readonly Vector2[] => {
  const rank = matrixRank(value, epsilon);
  if (rank === 0) return [];
  const [first, second] = matrixColumns(value);
  if (rank === 2) return [first, second];
  return [magnitude(first) > epsilon ? first : second];
};

export const nullSpaceBasis = (value: Matrix2, epsilon = 1e-9): readonly Vector2[] => {
  const rank = matrixRank(value, epsilon);
  if (rank === 2) return [];
  if (rank === 0) return [vector(1, 0), vector(0, 1)];

  const firstRow = vector(value.m11, value.m12);
  const secondRow = vector(value.m21, value.m22);
  const row = magnitude(firstRow) > epsilon ? firstRow : secondRow;
  const direction = vector(-row.y, row.x);
  const length = magnitude(direction);
  return [vector(direction.x / length, direction.y / length)];
};

export const matrixNullity = (value: Matrix2, epsilon = 1e-9): 0 | 1 | 2 =>
  (2 - matrixRank(value, epsilon)) as 0 | 1 | 2;

export const interpolateMatrix = (
  from: Matrix2,
  to: Matrix2,
  progress: number,
): Matrix2 => {
  const t = Math.min(1, Math.max(0, progress));
  const mix = (start: number, end: number): number => start + (end - start) * t;
  return matrix(
    mix(from.m11, to.m11),
    mix(from.m12, to.m12),
    mix(from.m21, to.m21),
    mix(from.m22, to.m22),
  );
};
