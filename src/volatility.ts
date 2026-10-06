import { ema, rma, sma } from "./moving-averages.js";
import { assertPeriod, assertSameLength, highest, lowest, nanArray } from "./util.js";

/** Rolling population standard deviation over `period` values. */
export function rollingStdDev(values: ArrayLike<number>, period: number): number[] {
  assertPeriod(period);
  const mean = sma(values, period);
  const out = nanArray(values.length);
  for (let i = 0; i < values.length; i++) {
    if (Number.isNaN(mean[i])) continue;
    let sumSq = 0;
    for (let j = i - period + 1; j <= i; j++) {
      const d = values[j] - mean[i];
      sumSq += d * d;
    }
    out[i] = Math.sqrt(sumSq / period);
  }
  return out;
}

export interface BandsResult {
  upper: number[];
  middle: number[];
  lower: number[];
}

/** Bollinger Bands: SMA plus and minus `multiplier` population standard deviations. */
export function bollingerBands(
  values: ArrayLike<number>,
  period = 20,
  multiplier = 2,
): BandsResult {
  const middle = sma(values, period);
  const sd = rollingStdDev(values, period);
  return {
    upper: middle.map((m, i) => m + multiplier * sd[i]),
    middle,
    lower: middle.map((m, i) => m - multiplier * sd[i]),
  };
}

/** True range. The first bar has no previous close, so it is `high - low`. */
export function trueRange(
  high: ArrayLike<number>,
  low: ArrayLike<number>,
  close: ArrayLike<number>,
): number[] {
  assertSameLength(high, low, close);
  const out = new Array<number>(close.length);
  for (let i = 0; i < close.length; i++) {
    if (i === 0) {
      out[i] = high[i] - low[i];
    } else {
      const prev = close[i - 1];
      out[i] = Math.max(high[i] - low[i], Math.abs(high[i] - prev), Math.abs(low[i] - prev));
    }
  }
  return out;
}

/** Average True Range (Wilder). First value is at index `period - 1`. */
export function atr(
  high: ArrayLike<number>,
  low: ArrayLike<number>,
  close: ArrayLike<number>,
  period = 14,
): number[] {
  return rma(trueRange(high, low, close), period);
}

/** Donchian channel: highest high and lowest low over `period` bars. */
export function donchianChannel(
  high: ArrayLike<number>,
  low: ArrayLike<number>,
  period = 20,
): BandsResult {
  assertSameLength(high, low);
  const upper = highest(high, period);
  const lower = lowest(low, period);
  return { upper, middle: upper.map((u, i) => (u + lower[i]) / 2), lower };
}

/** Keltner channels: EMA of the close plus and minus `multiplier` times ATR. */
export function keltnerChannels(
  high: ArrayLike<number>,
  low: ArrayLike<number>,
  close: ArrayLike<number>,
  period = 20,
  multiplier = 2,
  atrPeriod = 10,
): BandsResult {
  const middle = ema(close, period);
  const range = atr(high, low, close, atrPeriod);
  return {
    upper: middle.map((m, i) => m + multiplier * range[i]),
    middle,
    lower: middle.map((m, i) => m - multiplier * range[i]),
  };
}
