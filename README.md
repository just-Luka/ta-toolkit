<p align="center">
  <img src="https://raw.githubusercontent.com/just-Luka/ta-toolkit/main/docs/banner.svg" alt="ta-toolkit: technical indicators, statistics and trade calculators in TypeScript" width="100%">
</p>

# ta-toolkit

Zero-dependency TypeScript toolkit for market analysis: technical indicators,
performance statistics and trade calculators. Pure functions over plain number
arrays, usable in Node and the browser.

```ts
import { rsi, macd, bollingerBands, positionSize } from "market-ta-toolkit";

const closes = [44.34, 44.09, 44.15, 43.61, 44.33, 44.83, 45.1, 45.42,
                45.84, 46.08, 45.89, 46.03, 45.61, 46.28, 46.28, 46.0];

rsi(closes, 14);          // [NaN, ... NaN, 70.46, 66.25]
macd(closes);             // { macd: [...], signal: [...], histogram: [...] }
bollingerBands(closes);   // { upper: [...], middle: [...], lower: [...] }

positionSize({ accountBalance: 10_000, riskPercent: 1, entryPrice: 100, stopLossPrice: 95 });
// { riskAmount: 100, riskPerUnit: 5, units: 20 }
```

## Install

```sh
npm install market-ta-toolkit
```

Requires Node 18 or newer. The package is ESM only.

## Conventions

- **Output lines up with input.** Every indicator returns an array the same
  length as its input, so `out[i]` belongs to bar `i`. Bars where the indicator
  is not yet defined (the warm-up) hold `NaN`.
- **Oldest first.** Index 0 is the oldest bar.
- **Indicators chain.** Moving averages skip leading `NaN`s, so you can feed
  one indicator's output into another: `ema(rsi(closes, 14), 9)`.
- **Inputs are trusted.** Apart from leading `NaN`s, values are assumed to be
  finite numbers. Invalid periods and mismatched array lengths throw a
  `RangeError`.
- Have candle objects instead of arrays? `toColumns(candles)` splits them into
  `{ open, high, low, close, volume }`.

## What's included

### Moving averages

| Function | Description |
| --- | --- |
| `sma(values, period)` | Simple moving average |
| `ema(values, period)` | Exponential moving average, seeded with the SMA |
| `rma(values, period)` | Wilder's smoothed average (RMA / SMMA) |
| `wma(values, period)` | Linearly weighted moving average |
| `vwma(values, volume, period)` | Volume weighted moving average |

### Momentum

| Function | Description |
| --- | --- |
| `rsi(closes, period = 14)` | Relative Strength Index (Wilder) |
| `macd(values, fast = 12, slow = 26, signal = 9)` | MACD line, signal and histogram |
| `stochastic(high, low, close, kPeriod = 14, dPeriod = 3, smooth = 1)` | Stochastic %K and %D |
| `williamsR(high, low, close, period = 14)` | Williams %R |
| `cci(high, low, close, period = 20)` | Commodity Channel Index |
| `roc(values, period = 12)` | Rate of change, percent |
| `momentum(values, period = 10)` | Absolute change over `period` bars |

### Volatility

| Function | Description |
| --- | --- |
| `bollingerBands(values, period = 20, multiplier = 2)` | Bollinger Bands (population standard deviation) |
| `atr(high, low, close, period = 14)` | Average True Range (Wilder) |
| `trueRange(high, low, close)` | True range per bar |
| `keltnerChannels(high, low, close, period = 20, multiplier = 2, atrPeriod = 10)` | Keltner channels |
| `donchianChannel(high, low, period = 20)` | Donchian channel |
| `rollingStdDev(values, period)` | Rolling population standard deviation |

### Trend and volume

| Function | Description |
| --- | --- |
| `adx(high, low, close, period = 14)` | ADX with +DI and -DI |
| `obv(close, volume)` | On-Balance Volume |
| `vwap(high, low, close, volume)` | Cumulative VWAP from the first bar |
| `mfi(high, low, close, volume, period = 14)` | Money Flow Index |
| `highest(values, period)` / `lowest(values, period)` | Rolling max / min |

### Performance statistics

These work on a whole series and return a single value.

| Function | Description |
| --- | --- |
| `simpleReturns(values)` / `logReturns(values)` | Per-period returns (one element shorter than the input) |
| `sharpeRatio(returns, options)` | Annualized Sharpe ratio |
| `sortinoRatio(returns, options)` | Annualized Sortino ratio |
| `annualizedVolatility(returns, periodsPerYear = 252)` | Annualized volatility |
| `maxDrawdown(equity)` | Largest peak-to-trough decline and where it happened |
| `cagr(startValue, endValue, years)` | Compound annual growth rate |
| `correlation(a, b)` | Pearson correlation |
| `mean(values)` / `standardDeviation(values, sample = true)` | Basics |

### Trade calculators

| Function | Description |
| --- | --- |
| `positionSize(input)` | Units to trade for a fixed percent risk |
| `riskRewardRatio(entry, stopLoss, takeProfit)` | Reward-to-risk ratio, long or short |
| `profitLoss(side, entryPrice, exitPrice, units)` | Profit or loss before costs |
| `pipValue(units, pipSize, quoteToAccountRate)` | Value of one pip |
| `requiredMargin(units, price, leverage)` | Margin to open a position |
| `breakEvenWinRate(rewardRiskRatio)` | Win rate needed to break even |
| `expectancy(winRate, rewardRiskRatio)` | Average result per trade in risk multiples |
| `kellyFraction(winRate, rewardRiskRatio)` | Kelly criterion |
| `pivotPoints(high, low, close)` | Classic pivot, R1-R3, S1-S3 |
| `fibonacciRetracement(high, low, trend)` | Fibonacci retracement levels |

## Calculation notes

Indicator definitions vary between platforms. The choices made here:

- `ema` and `rma` are seeded with the simple average of the first `period`
  values, so their first value appears at index `period - 1`.
- `rsi`, `atr` and `adx` use Wilder's smoothing.
- `atr` treats the first bar's true range as `high - low`, so its first value
  is at index `period - 1`. Libraries that skip the first bar start one bar
  later and give slightly different early values.
- `bollingerBands` uses the population standard deviation.
- `vwap` accumulates from the first bar you pass in; slice your data to the
  session if you want a session VWAP.

## Development

```sh
npm install
npm test            # vitest
npm run typecheck
npm run build       # emits dist/
```

Contributions are welcome. Please add a test with hand-checkable expected
values for any new indicator.

## Disclaimer

This library performs calculations. It is not financial advice, and it comes
with no warranty; verify results before relying on them for trading decisions.

## License

[MIT](./LICENSE)
