import { ema, sma } from "./moving-averages.js";
import { assertPeriod, assertSameLength, highest, lowest, nanArray } from "./util.js";

/**
 * Relative Strength Index (Wilder). First value is at index `period`.
 * When there are no losses in the window the result is 100; when the price
 * has not moved at all it is 50.
 */
export function rsi(closes: ArrayLike<number>, period = 14): number[] {
  assertPeriod(period);
  const out = nanArray(closes.length);
  if (closes.length <= period) return out;

  let avgGain = 0;
  let avgLoss = 0;
  for (let i = 1; i <= period; i++) {
    const change = closes[i] - closes[i - 1];
    if (change > 0) avgGain += change;
    else avgLoss -= change;
  }
  avgGain /= period;
  avgLoss /= period;
  out[period] = rsiValue(avgGain, avgLoss);

  for (let i = period + 1; i < closes.length; i++) {
    const change = closes[i] - closes[i - 1];
    const gain = change > 0 ? change : 0;
    const loss = change < 0 ? -change : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
    out[i] = rsiValue(avgGain, avgLoss);
  }
  return out;
}

function rsiValue(avgGain: number, avgLoss: number): number {
  if (avgLoss === 0) return avgGain === 0 ? 50 : 100;
  return 100 - 100 / (1 + avgGain / avgLoss);
}

export interface MacdResult {
  /** Fast EMA minus slow EMA. */
  macd: number[];
  /** EMA of the MACD line. */
  signal: number[];
  /** MACD line minus signal line. */
  histogram: number[];
}

/** Moving Average Convergence Divergence. */
export function macd(
  values: ArrayLike<number>,
  fastPeriod = 12,
  slowPeriod = 26,
  signalPeriod = 9,
): MacdResult {
  assertPeriod(fastPeriod, "fastPeriod");
  assertPeriod(slowPeriod, "slowPeriod");
  assertPeriod(signalPeriod, "signalPeriod");
  if (fastPeriod >= slowPeriod) {
    throw new RangeError("fastPeriod must be smaller than slowPeriod");
  }
  const fast = ema(values, fastPeriod);
  const slow = ema(values, slowPeriod);
  const line = fast.map((f, i) => f - slow[i]);
  const signal = ema(line, signalPeriod);
  const histogram = line.map((m, i) => m - signal[i]);
  return { macd: line, signal, histogram };
}

export interface StochasticResult {
  k: number[];
  d: number[];
}

/**
 * Stochastic oscillator. `smooth = 1` gives the fast stochastic, `smooth = 3`
 * the usual slow stochastic. A flat window (high equals low) yields 50.
 */
export function stochastic(
  high: ArrayLike<number>,
  low: ArrayLike<number>,
  close: ArrayLike<number>,
  kPeriod = 14,
  dPeriod = 3,
  smooth = 1,
): StochasticResult {
  assertSameLength(high, low, close);
  assertPeriod(kPeriod, "kPeriod");
  assertPeriod(dPeriod, "dPeriod");
  assertPeriod(smooth, "smooth");
  const hh = highest(high, kPeriod);
  const ll = lowest(low, kPeriod);
  const raw = hh.map((h, i) => {
    if (Number.isNaN(h)) return NaN;
    const range = h - ll[i];
    return range === 0 ? 50 : ((close[i] - ll[i]) / range) * 100;
  });
  const k = smooth === 1 ? raw : sma(raw, smooth);
  return { k, d: sma(k, dPeriod) };
}

/** Williams %R, ranging from -100 (close at the low) to 0 (close at the high). */
export function williamsR(
  high: ArrayLike<number>,
  low: ArrayLike<number>,
  close: ArrayLike<number>,
  period = 14,
): number[] {
  assertSameLength(high, low, close);
  const hh = highest(high, period);
  const ll = lowest(low, period);
  return hh.map((h, i) => {
    if (Number.isNaN(h)) return NaN;
    const range = h - ll[i];
    return range === 0 ? -50 : ((h - close[i]) / range) * -100;
  });
}

/** Rate of change in percent over `period` bars. */
export function roc(values: ArrayLike<number>, period = 12): number[] {
  assertPeriod(period);
  const out = nanArray(values.length);
  for (let i = period; i < values.length; i++) {
    out[i] = (values[i] / values[i - period] - 1) * 100;
  }
  return out;
}

/** Absolute price change over `period` bars. */
export function momentum(values: ArrayLike<number>, period = 10): number[] {
  assertPeriod(period);
  const out = nanArray(values.length);
  for (let i = period; i < values.length; i++) out[i] = values[i] - values[i - period];
  return out;
}

/** Commodity Channel Index, using the typical price and Lambert's 0.015 constant. */
export function cci(
  high: ArrayLike<number>,
  low: ArrayLike<number>,
  close: ArrayLike<number>,
  period = 20,
): number[] {
  assertSameLength(high, low, close);
  assertPeriod(period);
  const n = close.length;
  const tp = new Array<number>(n);
  for (let i = 0; i < n; i++) tp[i] = (high[i] + low[i] + close[i]) / 3;
  const mean = sma(tp, period);
  const out = nanArray(n);
  for (let i = period - 1; i < n; i++) {
    let deviation = 0;
    for (let j = i - period + 1; j <= i; j++) deviation += Math.abs(tp[j] - mean[i]);
    deviation /= period;
    out[i] = deviation === 0 ? 0 : (tp[i] - mean[i]) / (0.015 * deviation);
  }
  return out;
}
