import { describe, expect, it } from "vitest";
import {
  adx,
  atr,
  bollingerBands,
  cci,
  donchianChannel,
  ema,
  macd,
  mfi,
  momentum,
  obv,
  rma,
  roc,
  rsi,
  sma,
  stochastic,
  toColumns,
  trueRange,
  vwap,
  vwma,
  williamsR,
  wma,
} from "../src/index.js";

/** Compares arrays element by element, treating NaN as equal to NaN. */
function expectSeries(actual: number[], expected: number[], digits = 6): void {
  expect(actual).toHaveLength(expected.length);
  expected.forEach((e, i) => {
    if (Number.isNaN(e)) expect(actual[i], `index ${i}`).toBeNaN();
    else expect(actual[i], `index ${i}`).toBeCloseTo(e, digits);
  });
}

// Closing prices from the widely published 14-period RSI worked example.
const RSI_CLOSES = [
  44.34, 44.09, 44.15, 43.61, 44.33, 44.83, 45.1, 45.42, 45.84, 46.08, 45.89, 46.03, 45.61,
  46.28, 46.28, 46.0, 46.03, 46.41, 46.22, 45.64,
];

function trendingBars(n: number, step: number) {
  const high: number[] = [];
  const low: number[] = [];
  const close: number[] = [];
  for (let i = 0; i < n; i++) {
    const base = 100 + i * step + Math.sin(i) * 0.5;
    high.push(base + 1);
    low.push(base - 1);
    close.push(base + 0.3);
  }
  return { high, low, close };
}

describe("moving averages", () => {
  it("sma", () => {
    expectSeries(sma([1, 2, 3, 4, 5], 3), [NaN, NaN, 2, 3, 4]);
    expectSeries(sma([1, 2], 3), [NaN, NaN]);
  });

  it("ema is seeded with the SMA and uses 2 / (period + 1)", () => {
    expectSeries(ema([10, 11, 12, 13, 20], 2), [NaN, 10.5, 11.5, 12.5, 17.5]);
  });

  it("rma uses Wilder smoothing", () => {
    expectSeries(rma([1, 2, 3, 4, 5], 3), [NaN, NaN, 2, 8 / 3, 31 / 9]);
  });

  it("wma weights the newest value most", () => {
    expectSeries(wma([1, 2, 3, 4], 3), [NaN, NaN, 14 / 6, 20 / 6]);
  });

  it("vwma", () => {
    expectSeries(vwma([10, 20, 30], [1, 3, 1], 2), [NaN, 17.5, 22.5]);
  });

  it("skip leading NaN values so indicators can be chained", () => {
    expectSeries(sma([NaN, NaN, 1, 2, 3], 2), [NaN, NaN, NaN, 1.5, 2.5]);
    expectSeries(ema([NaN, 10, 11, 12], 2), [NaN, NaN, 10.5, 11.5]);
  });

  it("reject invalid periods", () => {
    expect(() => sma([1, 2, 3], 0)).toThrow(RangeError);
    expect(() => ema([1, 2, 3], 1.5)).toThrow(RangeError);
  });
});

describe("rsi", () => {
  it("matches the published worked example", () => {
    const out = rsi(RSI_CLOSES, 14);
    expect(out.slice(0, 14).every(Number.isNaN)).toBe(true);
    // gains 3.34, losses 1.40 over the first 14 changes -> RS 2.3857
    expect(out[14]).toBeCloseTo(100 - 100 / (1 + 3.34 / 1.4), 6);
    expect(out[14]).toBeCloseTo(70.46, 2);
    expect(out[15]).toBeCloseTo(66.25, 2);
  });

  it("handles one-sided and flat markets", () => {
    expect(rsi([1, 2, 3, 4, 5, 6], 3)[5]).toBe(100);
    expect(rsi([6, 5, 4, 3, 2, 1], 3)[5]).toBe(0);
    expect(rsi([5, 5, 5, 5, 5], 3)[4]).toBe(50);
  });
});

describe("macd", () => {
  const values = Array.from({ length: 60 }, (_, i) => 100 + Math.sin(i / 5) * 10 + i * 0.2);
  const result = macd(values);

  it("starts each line at the right bar", () => {
    expect(result.macd[24]).toBeNaN();
    expect(result.macd[25]).not.toBeNaN();
    expect(result.signal[32]).toBeNaN();
    expect(result.signal[33]).not.toBeNaN();
  });

  it("is consistent with its parts", () => {
    const fast = ema(values, 12);
    const slow = ema(values, 26);
    expect(result.macd[40]).toBeCloseTo(fast[40] - slow[40], 10);
    expect(result.histogram[40]).toBeCloseTo(result.macd[40] - result.signal[40], 10);
  });

  it("rejects fast >= slow", () => {
    expect(() => macd(values, 26, 12)).toThrow(RangeError);
  });
});

describe("oscillators", () => {
  it("stochastic", () => {
    const { k, d } = stochastic([5, 6, 7], [1, 2, 3], [4, 5, 6], 3, 1);
    expectSeries(k, [NaN, NaN, (5 / 6) * 100]);
    expectSeries(d, [NaN, NaN, (5 / 6) * 100]);
  });

  it("williamsR", () => {
    expectSeries(williamsR([5, 6, 7], [1, 2, 3], [4, 5, 6], 3), [NaN, NaN, (-1 / 6) * 100]);
  });

  it("roc and momentum", () => {
    expectSeries(roc([100, 110, 121], 1), [NaN, 10, 10]);
    expectSeries(momentum([100, 110, 125], 2), [NaN, NaN, 25]);
  });

  it("cci", () => {
    // typical prices 1, 2, 3 -> mean 2, mean deviation 2/3
    const out = cci([1, 2, 3], [1, 2, 3], [1, 2, 3], 3);
    expectSeries(out, [NaN, NaN, 1 / (0.015 * (2 / 3))]);
  });
});

describe("volatility", () => {
  it("bollingerBands uses the population standard deviation", () => {
    const { upper, middle, lower } = bollingerBands([1, 2, 3, 4, 5], 5, 2);
    expect(middle[4]).toBe(3);
    expect(upper[4]).toBeCloseTo(3 + 2 * Math.SQRT2, 10);
    expect(lower[4]).toBeCloseTo(3 - 2 * Math.SQRT2, 10);
    expect(upper[3]).toBeNaN();
  });

  it("trueRange accounts for gaps", () => {
    expectSeries(trueRange([10, 12, 20], [8, 9, 18], [9, 11, 19]), [2, 3, 9]);
  });

  it("atr", () => {
    expectSeries(atr([10, 12, 20], [8, 9, 18], [9, 11, 19], 2), [NaN, 2.5, 5.75]);
  });

  it("donchianChannel", () => {
    const { upper, middle, lower } = donchianChannel([3, 5, 4], [1, 2, 0], 2);
    expectSeries(upper, [NaN, 5, 5]);
    expectSeries(lower, [NaN, 1, 0]);
    expectSeries(middle, [NaN, 3, 2.5]);
  });
});

describe("volume", () => {
  it("obv", () => {
    expectSeries(obv([10, 11, 10, 10], [100, 200, 300, 400]), [0, 200, -100, -100]);
  });

  it("vwap", () => {
    expectSeries(vwap([10, 20], [10, 20], [10, 20], [1, 3]), [10, 17.5]);
  });

  it("mfi", () => {
    // typical prices 10, 11, 10 -> positive flow 11 * 2, negative flow 10 * 1
    const out = mfi([10, 11, 10], [10, 11, 10], [10, 11, 10], [1, 2, 1], 2);
    expectSeries(out, [NaN, NaN, 100 - 100 / (1 + 22 / 10)]);
  });
});

describe("adx", () => {
  it("reports a strong uptrend", () => {
    const { high, low, close } = trendingBars(60, 1.5);
    const { adx: line, plusDI, minusDI } = adx(high, low, close, 14);
    expect(plusDI[13]).toBeNaN();
    expect(plusDI[14]).not.toBeNaN();
    expect(line[26]).toBeNaN();
    expect(line[27]).not.toBeNaN();
    expect(plusDI[59]).toBeGreaterThan(minusDI[59]);
    expect(line[59]).toBeGreaterThan(25);
    expect(line[59]).toBeLessThanOrEqual(100);
  });

  it("mirrors for a downtrend", () => {
    const { high, low, close } = trendingBars(60, -1.5);
    const { plusDI, minusDI } = adx(high, low, close, 14);
    expect(minusDI[59]).toBeGreaterThan(plusDI[59]);
  });
});

describe("input handling", () => {
  it("rejects mismatched lengths", () => {
    expect(() => atr([1, 2], [1], [1, 2], 2)).toThrow(RangeError);
  });

  it("toColumns splits candles", () => {
    const columns = toColumns([
      { open: 1, high: 3, low: 0, close: 2, volume: 10 },
      { open: 2, high: 4, low: 1, close: 3 },
    ]);
    expect(columns.close).toEqual([2, 3]);
    expect(columns.volume).toEqual([10, 0]);
  });
});
