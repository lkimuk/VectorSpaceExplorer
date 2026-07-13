import { determinant, linearCombination, magnitude, type Vector2 } from "./vector2";

export interface LinearCombinationSample {
  readonly c: number;
  readonly d: number;
  readonly value: Vector2;
}

export interface SamplingOptions {
  readonly range: number;
  readonly steps: number;
}

export const sampleLinearCombinations = (
  u: Vector2,
  v: Vector2,
  options: SamplingOptions,
): LinearCombinationSample[] => {
  const range = Math.abs(options.range);
  const steps = Math.max(2, Math.floor(options.steps));
  const interval = (range * 2) / (steps - 1);
  const samples: LinearCombinationSample[] = [];

  for (let cIndex = 0; cIndex < steps; cIndex += 1) {
    const c = -range + cIndex * interval;
    for (let dIndex = 0; dIndex < steps; dIndex += 1) {
      const d = -range + dIndex * interval;
      samples.push({ c, d, value: linearCombination(u, v, c, d) });
    }
  }

  return samples;
};

export const spanDimension = (
  u: Vector2,
  v: Vector2,
  epsilon = 1e-9,
): 0 | 1 | 2 => {
  if (Math.abs(determinant(u, v)) > epsilon) return 2;
  if (magnitude(u) > epsilon || magnitude(v) > epsilon) return 1;
  return 0;
};
