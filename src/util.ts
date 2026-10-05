/** Throws unless `period` is a positive integer. */
export function assertPeriod(period: number, name = "period"): void {
  if (!Number.isInteger(period) || period < 1) {
    throw new RangeError(`${name} must be a positive integer, got ${period}`);
  }
}

/** Throws unless every array has the same length. */
export function assertSameLength(...arrays: ArrayLike<number>[]): void {
  const first = arrays[0]?.length ?? 0;
  for (const a of arrays) {
    if (a.length !== first) {
      throw new RangeError(
        `input arrays must have the same length, got ${arrays.map((x) => x.length).join(", ")}`,
      );
    }
  }
}

/** New array of `length` filled with NaN. */
export function nanArray(length: number): number[] {
  return new Array<number>(length).fill(NaN);
}

/** Index of the first non-NaN value, or `values.length` if there is none. */
export function firstValidIndex(values: ArrayLike<number>): number {
  let i = 0;
  while (i < values.length && Number.isNaN(values[i])) i++;
  return i;
}

/** Rolling maximum over the last `period` values. */
export function highest(values: ArrayLike<number>, period: number): number[] {
  assertPeriod(period);
  const out = nanArray(values.length);
  for (let i = firstValidIndex(values) + period - 1; i < values.length; i++) {
    let max = -Infinity;
    for (let j = i - period + 1; j <= i; j++) if (values[j] > max) max = values[j];
    out[i] = max;
  }
  return out;
}

/** Rolling minimum over the last `period` values. */
export function lowest(values: ArrayLike<number>, period: number): number[] {
  assertPeriod(period);
  const out = nanArray(values.length);
  for (let i = firstValidIndex(values) + period - 1; i < values.length; i++) {
    let min = Infinity;
    for (let j = i - period + 1; j <= i; j++) if (values[j] < min) min = values[j];
    out[i] = min;
  }
  return out;
}
