import { assertPeriod, firstValidIndex, nanArray } from "./util.js";

/** Simple moving average. */
export function sma(values: ArrayLike<number>, period: number): number[] {
  assertPeriod(period);
  const out = nanArray(values.length);
  const start = firstValidIndex(values);
  let sum = 0;
  for (let i = start; i < values.length; i++) {
    sum += values[i];
    if (i >= start + period) sum -= values[i - period];
    if (i >= start + period - 1) out[i] = sum / period;
  }
  return out;
}

/**
 * Exponential moving average with smoothing factor `2 / (period + 1)`.
 * Seeded with the SMA of the first `period` values.
 */
export function ema(values: ArrayLike<number>, period: number): number[] {
  return smoothed(values, period, 2 / (period + 1));
}

/**
 * Wilder's smoothed moving average (also called RMA or SMMA), smoothing
 * factor `1 / period`. Seeded with the SMA of the first `period` values.
 * This is the average used inside RSI, ATR and ADX.
 */
export function rma(values: ArrayLike<number>, period: number): number[] {
  return smoothed(values, period, 1 / period);
}

function smoothed(values: ArrayLike<number>, period: number, alpha: number): number[] {
  assertPeriod(period);
  const out = nanArray(values.length);
  const start = firstValidIndex(values);
  const seedIndex = start + period - 1;
  if (seedIndex >= values.length) return out;

  let sum = 0;
  for (let i = start; i <= seedIndex; i++) sum += values[i];
  let prev = sum / period;
  out[seedIndex] = prev;

  for (let i = seedIndex + 1; i < values.length; i++) {
    prev = alpha * values[i] + (1 - alpha) * prev;
    out[i] = prev;
  }
  return out;
}

/** Linearly weighted moving average; the newest value has weight `period`. */
export function wma(values: ArrayLike<number>, period: number): number[] {
  assertPeriod(period);
  const out = nanArray(values.length);
  const start = firstValidIndex(values);
  const denominator = (period * (period + 1)) / 2;
  for (let i = start + period - 1; i < values.length; i++) {
    let sum = 0;
    for (let w = 1; w <= period; w++) sum += values[i - period + w] * w;
    out[i] = sum / denominator;
  }
  return out;
}

/** Volume weighted moving average. */
export function vwma(
  values: ArrayLike<number>,
  volume: ArrayLike<number>,
  period: number,
): number[] {
  assertPeriod(period);
  if (values.length !== volume.length) {
    throw new RangeError("values and volume must have the same length");
  }
  const out = nanArray(values.length);
  for (let i = period - 1; i < values.length; i++) {
    let pv = 0;
    let v = 0;
    for (let j = i - period + 1; j <= i; j++) {
      pv += values[j] * volume[j];
      v += volume[j];
    }
    out[i] = v === 0 ? NaN : pv / v;
  }
  return out;
}
