import { assertPeriod, assertSameLength, nanArray } from "./util.js";

/** On-Balance Volume. Starts at 0. */
export function obv(close: ArrayLike<number>, volume: ArrayLike<number>): number[] {
  assertSameLength(close, volume);
  const out = new Array<number>(close.length);
  let total = 0;
  for (let i = 0; i < close.length; i++) {
    if (i > 0) {
      if (close[i] > close[i - 1]) total += volume[i];
      else if (close[i] < close[i - 1]) total -= volume[i];
    }
    out[i] = total;
  }
  return out;
}

/**
 * Volume Weighted Average Price, cumulative from the first bar using the
 * typical price. For a session VWAP, pass only that session's bars.
 */
export function vwap(
  high: ArrayLike<number>,
  low: ArrayLike<number>,
  close: ArrayLike<number>,
  volume: ArrayLike<number>,
): number[] {
  assertSameLength(high, low, close, volume);
  const out = nanArray(close.length);
  let pv = 0;
  let v = 0;
  for (let i = 0; i < close.length; i++) {
    pv += ((high[i] + low[i] + close[i]) / 3) * volume[i];
    v += volume[i];
    if (v !== 0) out[i] = pv / v;
  }
  return out;
}

/** Money Flow Index. First value is at index `period`. */
export function mfi(
  high: ArrayLike<number>,
  low: ArrayLike<number>,
  close: ArrayLike<number>,
  volume: ArrayLike<number>,
  period = 14,
): number[] {
  assertSameLength(high, low, close, volume);
  assertPeriod(period);
  const n = close.length;
  const out = nanArray(n);
  const positive = new Array<number>(n).fill(0);
  const negative = new Array<number>(n).fill(0);
  let prevTp = NaN;
  for (let i = 0; i < n; i++) {
    const tp = (high[i] + low[i] + close[i]) / 3;
    if (i > 0) {
      if (tp > prevTp) positive[i] = tp * volume[i];
      else if (tp < prevTp) negative[i] = tp * volume[i];
    }
    prevTp = tp;
  }
  let pos = 0;
  let neg = 0;
  for (let i = 1; i < n; i++) {
    pos += positive[i];
    neg += negative[i];
    if (i > period) {
      pos -= positive[i - period];
      neg -= negative[i - period];
    }
    if (i >= period) {
      out[i] = neg <= 0 ? (pos <= 0 ? 50 : 100) : 100 - 100 / (1 + pos / neg);
    }
  }
  return out;
}
