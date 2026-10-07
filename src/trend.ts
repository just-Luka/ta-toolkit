import { rma } from "./moving-averages.js";
import { assertPeriod, assertSameLength, nanArray } from "./util.js";

export interface AdxResult {
  adx: number[];
  plusDI: number[];
  minusDI: number[];
}

/**
 * Average Directional Index with +DI and -DI (Wilder).
 * +DI and -DI start at index `period`, ADX at index `2 * period - 1`.
 */
export function adx(
  high: ArrayLike<number>,
  low: ArrayLike<number>,
  close: ArrayLike<number>,
  period = 14,
): AdxResult {
  assertSameLength(high, low, close);
  assertPeriod(period);
  const n = close.length;
  const tr = nanArray(n);
  const plusDM = nanArray(n);
  const minusDM = nanArray(n);

  for (let i = 1; i < n; i++) {
    const up = high[i] - high[i - 1];
    const down = low[i - 1] - low[i];
    plusDM[i] = up > down && up > 0 ? up : 0;
    minusDM[i] = down > up && down > 0 ? down : 0;
    const prev = close[i - 1];
    tr[i] = Math.max(high[i] - low[i], Math.abs(high[i] - prev), Math.abs(low[i] - prev));
  }

  const smoothTR = rma(tr, period);
  const smoothPlus = rma(plusDM, period);
  const smoothMinus = rma(minusDM, period);

  const plusDI = nanArray(n);
  const minusDI = nanArray(n);
  const dx = nanArray(n);
  for (let i = 0; i < n; i++) {
    if (Number.isNaN(smoothTR[i])) continue;
    plusDI[i] = smoothTR[i] === 0 ? 0 : (100 * smoothPlus[i]) / smoothTR[i];
    minusDI[i] = smoothTR[i] === 0 ? 0 : (100 * smoothMinus[i]) / smoothTR[i];
    const sum = plusDI[i] + minusDI[i];
    dx[i] = sum === 0 ? 0 : (100 * Math.abs(plusDI[i] - minusDI[i])) / sum;
  }

  return { adx: rma(dx, period), plusDI, minusDI };
}
