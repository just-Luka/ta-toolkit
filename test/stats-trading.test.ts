import { describe, expect, it } from "vitest";
import {
  annualizedVolatility,
  breakEvenWinRate,
  cagr,
  correlation,
  expectancy,
  fibonacciRetracement,
  kellyFraction,
  logReturns,
  maxDrawdown,
  mean,
  pipValue,
  pivotPoints,
  positionSize,
  profitLoss,
  requiredMargin,
  riskRewardRatio,
  sharpeRatio,
  simpleReturns,
  sortinoRatio,
  standardDeviation,
} from "../src/index.js";

describe("stats", () => {
  it("returns", () => {
    const simple = simpleReturns([100, 110, 99]);
    expect(simple[0]).toBeCloseTo(0.1, 12);
    expect(simple[1]).toBeCloseTo(-0.1, 12);
    expect(logReturns([100, 110])[0]).toBeCloseTo(Math.log(1.1), 12);
  });

  it("mean and standardDeviation", () => {
    expect(mean([1, 2, 3, 4])).toBe(2.5);
    expect(standardDeviation([2, 4, 4, 4, 5, 5, 7, 9], false)).toBeCloseTo(2, 12);
    expect(standardDeviation([1, 2, 3])).toBeCloseTo(1, 12);
    expect(standardDeviation([1])).toBeNaN();
  });

  it("correlation", () => {
    const a = [1, 2, 3, 4, 5];
    expect(correlation(a, a.map((x) => 2 * x + 1))).toBeCloseTo(1, 12);
    expect(correlation(a, a.map((x) => -x))).toBeCloseTo(-1, 12);
  });

  it("sharpe, sortino and volatility", () => {
    const returns = [0.01, 0.02, 0.03];
    expect(annualizedVolatility(returns, 252)).toBeCloseTo(0.01 * Math.sqrt(252), 12);
    expect(sharpeRatio(returns)).toBeCloseTo(2 * Math.sqrt(252), 10);
    // downside deviation of [0.02, -0.01]: sqrt(0.0001 / 2)
    expect(sortinoRatio([0.02, -0.01], { periodsPerYear: 1 })).toBeCloseTo(
      0.005 / Math.sqrt(0.00005),
      10,
    );
  });

  it("maxDrawdown", () => {
    const result = maxDrawdown([100, 120, 90, 110, 80, 130]);
    expect(result.maxDrawdown).toBeCloseTo(1 / 3, 12);
    expect(result.peakIndex).toBe(1);
    expect(result.troughIndex).toBe(4);
    expect(maxDrawdown([1, 2, 3]).maxDrawdown).toBe(0);
  });

  it("cagr", () => {
    expect(cagr(100, 200, 1)).toBeCloseTo(1, 12);
    expect(cagr(100, 121, 2)).toBeCloseTo(0.1, 12);
  });
});

describe("trading", () => {
  it("positionSize", () => {
    const result = positionSize({
      accountBalance: 10_000,
      riskPercent: 1,
      entryPrice: 100,
      stopLossPrice: 95,
    });
    expect(result).toEqual({ riskAmount: 100, riskPerUnit: 5, units: 20 });
    expect(() =>
      positionSize({ accountBalance: 1000, riskPercent: 1, entryPrice: 5, stopLossPrice: 5 }),
    ).toThrow(RangeError);
  });

  it("riskRewardRatio works for both sides", () => {
    expect(riskRewardRatio(100, 95, 115)).toBe(3);
    expect(riskRewardRatio(100, 105, 90)).toBe(2);
    expect(() => riskRewardRatio(100, 95, 90)).toThrow(RangeError);
  });

  it("profitLoss", () => {
    expect(profitLoss("long", 100, 110, 5)).toBe(50);
    expect(profitLoss("short", 100, 110, 5)).toBe(-50);
  });

  it("pipValue and requiredMargin", () => {
    expect(pipValue(100_000)).toBeCloseTo(10, 10);
    expect(pipValue(100_000, 0.01, 1 / 150)).toBeCloseTo(6.6667, 4);
    expect(requiredMargin(100_000, 1.1, 30)).toBeCloseTo(3666.6667, 4);
  });

  it("edge maths", () => {
    expect(breakEvenWinRate(2)).toBeCloseTo(1 / 3, 12);
    expect(expectancy(0.5, 2)).toBeCloseTo(0.5, 12);
    expect(kellyFraction(0.5, 2)).toBeCloseTo(0.25, 12);
  });

  it("pivotPoints", () => {
    expect(pivotPoints(110, 90, 100)).toEqual({
      pivot: 100,
      r1: 110,
      r2: 120,
      r3: 130,
      s1: 90,
      s2: 80,
      s3: 70,
    });
  });

  it("fibonacciRetracement", () => {
    const up = fibonacciRetracement(200, 100, "up");
    expect(up[0]).toEqual({ ratio: 0, price: 200 });
    expect(up.find((l) => l.ratio === 0.618)?.price).toBeCloseTo(138.2, 10);
    expect(fibonacciRetracement(200, 100, "down")[6]).toEqual({ ratio: 1, price: 200 });
  });
});
