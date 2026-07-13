import { analyzeEigenstructure } from "./eigen2";
import {
  IDENTITY_MATRIX,
  applyMatrix,
  matrix,
  matrixFromColumns,
  multiplyMatrices,
  transposeMatrix,
  type Matrix2,
} from "./matrix2";
import { magnitude, vector, type Vector2 } from "./vector2";

export interface Svd2 {
  readonly u: Matrix2;
  readonly sigma: Matrix2;
  readonly vt: Matrix2;
  readonly singularValues: readonly [number, number];
  readonly rightVectors: readonly [Vector2, Vector2];
  readonly leftVectors: readonly [Vector2, Vector2];
  readonly rank: 0 | 1 | 2;
  readonly conditionNumber: number;
  readonly reconstructionError: number;
}

export const decomposeSvd2 = (value: Matrix2, epsilon = 1e-9): Svd2 => {
  const transposed = transposeMatrix(value);
  const ata = multiplyMatrices(transposed, value);
  const eigen = analyzeEigenstructure(ata, epsilon);

  let firstRight = vector(1, 0);
  let firstEigenvalue = 0;
  let secondEigenvalue = 0;
  if (eigen.kind === "two-real") {
    const sorted = [...eigen.pairs].sort((first, second) => second.value - first.value);
    firstRight = sorted[0].vector;
    firstEigenvalue = Math.max(0, sorted[0].value);
    secondEigenvalue = Math.max(0, sorted[1].value);
  } else if (eigen.kind === "repeated") {
    firstEigenvalue = Math.max(0, eigen.value);
    secondEigenvalue = firstEigenvalue;
  }

  const firstLength = magnitude(firstRight);
  firstRight = vector(firstRight.x / firstLength, firstRight.y / firstLength);
  const secondRight = vector(-firstRight.y, firstRight.x);
  const sigma1 = Math.sqrt(firstEigenvalue);
  const sigma2 = Math.sqrt(secondEigenvalue);
  const v = matrixFromColumns(firstRight, secondRight);
  const vt = transposeMatrix(v);

  let firstLeft = vector(1, 0);
  let secondLeft = vector(0, 1);
  if (sigma1 > epsilon) {
    firstLeft = normalized(applyMatrix(value, firstRight));
    if (sigma2 > epsilon) {
      secondLeft = normalized(applyMatrix(value, secondRight));
    } else {
      secondLeft = vector(-firstLeft.y, firstLeft.x);
    }
  }

  const u = matrixFromColumns(firstLeft, secondLeft);
  const sigma = matrix(sigma1, 0, 0, sigma2);
  const reconstructed = multiplyMatrices(multiplyMatrices(u, sigma), vt);
  const rank: 0 | 1 | 2 = sigma1 <= epsilon ? 0 : sigma2 <= epsilon ? 1 : 2;
  const conditionNumber = sigma2 <= epsilon ? Number.POSITIVE_INFINITY : sigma1 / sigma2;

  return {
    u,
    sigma,
    vt,
    singularValues: [sigma1, sigma2],
    rightVectors: [firstRight, secondRight],
    leftVectors: [firstLeft, secondLeft],
    rank,
    conditionNumber,
    reconstructionError: frobeniusDistance(value, reconstructed),
  };
};

export const reconstructFromSvd = (decomposition: Svd2): Matrix2 =>
  multiplyMatrices(multiplyMatrices(decomposition.u, decomposition.sigma), decomposition.vt);

export const svdStageMatrix = (decomposition: Svd2, progress: number): Matrix2 => {
  const stage = Math.min(3, Math.max(0, progress));
  if (stage <= 1) {
    return interpolateEntries(IDENTITY_MATRIX, decomposition.vt, stage);
  }
  if (stage <= 2) {
    const scaling = interpolateEntries(IDENTITY_MATRIX, decomposition.sigma, stage - 1);
    return multiplyMatrices(scaling, decomposition.vt);
  }
  const left = interpolateEntries(IDENTITY_MATRIX, decomposition.u, stage - 2);
  return multiplyMatrices(multiplyMatrices(left, decomposition.sigma), decomposition.vt);
};

const normalized = (value: Vector2): Vector2 => {
  const length = magnitude(value);
  return length <= 1e-12 ? vector(0, 0) : vector(value.x / length, value.y / length);
};

const interpolateEntries = (from: Matrix2, to: Matrix2, progress: number): Matrix2 => {
  const t = Math.min(1, Math.max(0, progress));
  const mix = (start: number, end: number): number => start + (end - start) * t;
  return matrix(
    mix(from.m11, to.m11), mix(from.m12, to.m12),
    mix(from.m21, to.m21), mix(from.m22, to.m22),
  );
};

const frobeniusDistance = (first: Matrix2, second: Matrix2): number =>
  Math.hypot(
    first.m11 - second.m11,
    first.m12 - second.m12,
    first.m21 - second.m21,
    first.m22 - second.m22,
  );
