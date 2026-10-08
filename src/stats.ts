/**
 * Statistics over a whole series. Unlike the indicators, these return a single
 * number (or, for returns, an array one element shorter than the input).
 */

/** Period-over-period simple returns. Output length is `values.length - 1`. */
export function simpleReturns(values: ArrayLike<number>): number[] {
  const out: number[] = [];
  for (let i = 1; i < values.length; i++) out.push(values[i] / values[i - 1] - 1);
  return out;
}

/** Period-over-period log returns. Output length is `values.length - 1`. */
export function logReturns(values: ArrayLike<number>): number[] {
  const out: number[] = [];
  for (let i = 1; i < values.length; i++) out.push(Math.log(values[i] / values[i - 1]));
  return out;
}

/** Arithmetic mean. NaN for an empty input. */
export function mean(values: ArrayLike<number>): number {
  if (values.length === 0) return NaN;
  let sum = 0;
  for (let i = 0; i < values.length; i++) sum += values[i];
  return sum / values.length;
}

/** Standard deviation. Sample (n - 1) by default; pass `sample = false` for population. */
export function standardDeviation(values: ArrayLike<number>, sample = true): number {
  const n = values.length;
  const divisor = sample ? n - 1 : n;
  if (divisor <= 0) return NaN;
  const m = mean(values);
  let sumSq = 0;
  for (let i = 0; i < n; i++) sumSq += (values[i] - m) ** 2;
  return Math.sqrt(sumSq / divisor);
}

/** Pearson correlation coefficient of two equally long series. */
export function correlation(a: ArrayLike<number>, b: ArrayLike<number>): number {
  if (a.length !== b.length) throw new RangeError("series must have the same length");
  const ma = mean(a);
  const mb = mean(b);
  let cov = 0;
  let va = 0;
  let vb = 0;
  for (let i = 0; i < a.length; i++) {
    cov += (a[i] - ma) * (b[i] - mb);
    va += (a[i] - ma) ** 2;
    vb += (b[i] - mb) ** 2;
  }
  return cov / Math.sqrt(va * vb);
}

/** Volatility of per-period returns scaled to a year. */
export function annualizedVolatility(returns: ArrayLike<number>, periodsPerYear = 252): number {
  return standardDeviation(returns) * Math.sqrt(periodsPerYear);
}

export interface RatioOptions {
  /** Risk-free rate per period (not per year). Default 0. */
  riskFreeRate?: number;
  /** Periods in a year, used to annualize. Default 252 (daily bars). */
  periodsPerYear?: number;
}

/** Annualized Sharpe ratio of per-period returns. */
export function sharpeRatio(returns: ArrayLike<number>, options: RatioOptions = {}): number {
  const { riskFreeRate = 0, periodsPerYear = 252 } = options;
  const sd = standardDeviation(returns);
  return ((mean(returns) - riskFreeRate) / sd) * Math.sqrt(periodsPerYear);
}

/**
 * Annualized Sortino ratio. Downside deviation is measured against the
 * risk-free rate and averaged over all periods.
 */
export function sortinoRatio(returns: ArrayLike<number>, options: RatioOptions = {}): number {
  const { riskFreeRate = 0, periodsPerYear = 252 } = options;
  if (returns.length === 0) return NaN;
  let sumSq = 0;
  for (let i = 0; i < returns.length; i++) {
    const d = Math.min(0, returns[i] - riskFreeRate);
    sumSq += d * d;
  }
  const downside = Math.sqrt(sumSq / returns.length);
  return ((mean(returns) - riskFreeRate) / downside) * Math.sqrt(periodsPerYear);
}

export interface DrawdownResult {
  /** Largest peak-to-trough decline as a positive fraction (0.25 means -25%). */
  maxDrawdown: number;
  peakIndex: number;
  troughIndex: number;
}

/** Maximum drawdown of an equity curve or price series. */
export function maxDrawdown(equity: ArrayLike<number>): DrawdownResult {
  let peak = -Infinity;
  let peakAt = -1;
  const result: DrawdownResult = { maxDrawdown: 0, peakIndex: -1, troughIndex: -1 };
  for (let i = 0; i < equity.length; i++) {
    if (equity[i] > peak) {
      peak = equity[i];
      peakAt = i;
    }
    const drawdown = (peak - equity[i]) / peak;
    if (drawdown > result.maxDrawdown) {
      result.maxDrawdown = drawdown;
      result.peakIndex = peakAt;
      result.troughIndex = i;
    }
  }
  return result;
}

/** Compound annual growth rate as a fraction. */
export function cagr(startValue: number, endValue: number, years: number): number {
  if (startValue <= 0 || years <= 0) {
    throw new RangeError("startValue and years must be positive");
  }
  return (endValue / startValue) ** (1 / years) - 1;
}
