import { applyMatrix, matrixDeterminant, type Matrix2 } from "./matrix2";
import { magnitude, vector, type Vector2 } from "./vector2";

export interface Eigenpair2 {
  readonly value: number;
  readonly vector: Vector2;
}

export type EigenAnalysis2 =
  | {
      readonly kind: "two-real";
      readonly pairs: readonly [Eigenpair2, Eigenpair2];
    }
  | {
      readonly kind: "repeated";
      readonly value: number;
      readonly pairs: readonly [Eigenpair2];
      readonly allDirections: boolean;
    }
  | {
      readonly kind: "complex";
      readonly real: number;
      readonly imaginary: number;
      readonly pairs: readonly [];
    };

export const analyzeEigenstructure = (
  value: Matrix2,
  epsilon = 1e-9,
): EigenAnalysis2 => {
  const trace = value.m11 + value.m22;
  const determinant = matrixDeterminant(value);
  const discriminant = trace * trace - 4 * determinant;
  const tolerance = epsilon * Math.max(1, trace * trace, Math.abs(determinant) * 4);

  if (discriminant < -tolerance) {
    return {
      kind: "complex",
      real: trace / 2,
      imaginary: Math.sqrt(-discriminant) / 2,
      pairs: [],
    };
  }

  if (Math.abs(discriminant) <= tolerance) {
    const eigenvalue = trace / 2;
    const allDirections =
      Math.abs(value.m11 - eigenvalue) <= epsilon &&
      Math.abs(value.m22 - eigenvalue) <= epsilon &&
      Math.abs(value.m12) <= epsilon &&
      Math.abs(value.m21) <= epsilon;
    return {
      kind: "repeated",
      value: eigenvalue,
      pairs: [{ value: eigenvalue, vector: allDirections ? vector(1, 0) : eigenvectorFor(value, eigenvalue, epsilon) }],
      allDirections,
    };
  }

  const root = Math.sqrt(Math.max(0, discriminant));
  const first = (trace + root) / 2;
  const second = (trace - root) / 2;
  return {
    kind: "two-real",
    pairs: [
      { value: first, vector: eigenvectorFor(value, first, epsilon) },
      { value: second, vector: eigenvectorFor(value, second, epsilon) },
    ],
  };
};

export const powerIteration = (
  matrix: Matrix2,
  input: Vector2,
  steps: number,
  epsilon = 1e-9,
): readonly Vector2[] => {
  const count = Math.max(0, Math.floor(steps));
  const displayLength = Math.max(1.2, Math.min(3.2, magnitude(input)));
  const sequence: Vector2[] = [input];
  let current = input;

  for (let index = 0; index < count; index += 1) {
    const transformed = applyMatrix(matrix, current);
    const length = magnitude(transformed);
    if (length <= epsilon) {
      sequence.push(vector(0, 0));
      break;
    }
    current = vector(
      transformed.x * displayLength / length,
      transformed.y * displayLength / length,
    );
    sequence.push(current);
  }
  return sequence;
};

export const directionAngleDegrees = (
  first: Vector2,
  second: Vector2,
  epsilon = 1e-9,
): number | null => {
  const denominator = magnitude(first) * magnitude(second);
  if (denominator <= epsilon) return null;
  const cosine = Math.min(1, Math.max(0, Math.abs(first.x * second.x + first.y * second.y) / denominator));
  return Math.acos(cosine) * 180 / Math.PI;
};

const eigenvectorFor = (matrix: Matrix2, eigenvalue: number, epsilon: number): Vector2 => {
  const firstRow = vector(matrix.m11 - eigenvalue, matrix.m12);
  const secondRow = vector(matrix.m21, matrix.m22 - eigenvalue);
  const row = magnitude(firstRow) >= magnitude(secondRow) ? firstRow : secondRow;
  const perpendicular = magnitude(row) <= epsilon ? vector(1, 0) : vector(-row.y, row.x);
  const length = magnitude(perpendicular);
  let normalized = vector(perpendicular.x / length, perpendicular.y / length);
  if (normalized.x < -epsilon || (Math.abs(normalized.x) <= epsilon && normalized.y < 0)) {
    normalized = vector(-normalized.x, -normalized.y);
  }
  return normalized;
};
