/** Trade and risk calculators. All of these are plain arithmetic on your inputs. */

export type Side = "long" | "short";

function assertPositive(value: number, name: string): void {
  if (!(value > 0) || !Number.isFinite(value)) {
    throw new RangeError(`${name} must be a positive number, got ${value}`);
  }
}

export interface PositionSizeInput {
  accountBalance: number;
  /** Percent of the balance to risk, e.g. 1 for 1%. */
  riskPercent: number;
  entryPrice: number;
  stopLossPrice: number;
  /** Value of a one-point move per unit, in account currency. Default 1. */
  pointValue?: number;
}

export interface PositionSizeResult {
  /** Money lost if the stop is hit. */
  riskAmount: number;
  /** Loss per unit if the stop is hit. */
  riskPerUnit: number;
  /** Units to trade (not rounded). */
  units: number;
}

/** Position size so that hitting the stop loses `riskPercent` of the balance. */
export function positionSize(input: PositionSizeInput): PositionSizeResult {
  const { accountBalance, riskPercent, entryPrice, stopLossPrice, pointValue = 1 } = input;
  assertPositive(accountBalance, "accountBalance");
  assertPositive(riskPercent, "riskPercent");
  assertPositive(pointValue, "pointValue");
  const distance = Math.abs(entryPrice - stopLossPrice);
  if (distance === 0) throw new RangeError("entryPrice and stopLossPrice must differ");
  const riskAmount = (accountBalance * riskPercent) / 100;
  const riskPerUnit = distance * pointValue;
  return { riskAmount, riskPerUnit, units: riskAmount / riskPerUnit };
}

/**
 * Reward-to-risk ratio of a trade. Stop and target must be on opposite sides
 * of the entry.
 */
export function riskRewardRatio(entry: number, stopLoss: number, takeProfit: number): number {
  const risk = entry - stopLoss;
  const reward = takeProfit - entry;
  if (risk === 0) throw new RangeError("entry and stopLoss must differ");
  if (risk * reward <= 0) {
    throw new RangeError("stopLoss and takeProfit must be on opposite sides of entry");
  }
  return reward / risk;
}

/** Profit or loss of a closed trade, before costs. */
export function profitLoss(
  side: Side,
  entryPrice: number,
  exitPrice: number,
  units: number,
  pointValue = 1,
): number {
  const direction = side === "long" ? 1 : -1;
  return (exitPrice - entryPrice) * direction * units * pointValue;
}

/**
 * Value of one pip for a position.
 * @param units position size in base-currency units (100000 for a standard FX lot)
 * @param pipSize 0.0001 for most FX pairs, 0.01 for JPY pairs
 * @param quoteToAccountRate price of one unit of quote currency in account currency
 */
export function pipValue(units: number, pipSize = 0.0001, quoteToAccountRate = 1): number {
  return units * pipSize * quoteToAccountRate;
}

/** Margin needed to open a position at the given leverage (30 means 30:1). */
export function requiredMargin(units: number, price: number, leverage: number): number {
  assertPositive(leverage, "leverage");
  return (Math.abs(units) * price) / leverage;
}

/** Win rate (0 to 1) needed to break even at a given reward-to-risk ratio. */
export function breakEvenWinRate(rewardRiskRatio: number): number {
  assertPositive(rewardRiskRatio, "rewardRiskRatio");
  return 1 / (1 + rewardRiskRatio);
}

/** Average result per trade, in multiples of the amount risked. */
export function expectancy(winRate: number, rewardRiskRatio: number): number {
  return winRate * rewardRiskRatio - (1 - winRate);
}

/** Kelly criterion: fraction of capital to risk. Negative means no edge. */
export function kellyFraction(winRate: number, rewardRiskRatio: number): number {
  assertPositive(rewardRiskRatio, "rewardRiskRatio");
  return winRate - (1 - winRate) / rewardRiskRatio;
}

export interface PivotPoints {
  pivot: number;
  r1: number;
  r2: number;
  r3: number;
  s1: number;
  s2: number;
  s3: number;
}

/** Classic floor-trader pivot points from the previous period's high, low and close. */
export function pivotPoints(high: number, low: number, close: number): PivotPoints {
  const pivot = (high + low + close) / 3;
  return {
    pivot,
    r1: 2 * pivot - low,
    r2: pivot + (high - low),
    r3: high + 2 * (pivot - low),
    s1: 2 * pivot - high,
    s2: pivot - (high - low),
    s3: low - 2 * (high - pivot),
  };
}

export const FIBONACCI_RATIOS = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1] as const;

export interface FibonacciLevel {
  ratio: number;
  price: number;
}

/**
 * Fibonacci retracement levels between a swing high and a swing low.
 * For an `"up"` move, ratio 0 is the high and 1 is the low; for a `"down"`
 * move it is the other way round.
 */
export function fibonacciRetracement(
  high: number,
  low: number,
  trend: "up" | "down" = "up",
): FibonacciLevel[] {
  const range = high - low;
  return FIBONACCI_RATIOS.map((ratio) => ({
    ratio,
    price: trend === "up" ? high - range * ratio : low + range * ratio,
  }));
}
