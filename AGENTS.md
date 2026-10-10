# Agent guide for ta-toolkit

Read this before changing anything. `README.md` is the user-facing reference
for the public API; this file covers what a contributor needs that the README
does not say.

## What this is

A zero-dependency TypeScript library of market-analysis calculations:
technical indicators, performance statistics and trade calculators. It is
intended to be published as an open-source project on GitHub (MIT) and later
on npm as `market-ta-toolkit` (the name `ta-toolkit` was rejected by npm as too
similar to `es-toolkit`). The GitHub repository keeps the name `ta-toolkit`.

The owner asked for "tools for market analysis and calculation like RSI and
other popular tools" and chose to build a general indicator library even
though several already exist (see Prior art). No narrower niche has been
chosen; do not assume one.

## Current state (2026-12-08)

- Version 0.1.0. Typecheck, 40 tests and the build all pass.
- The code is public at `github.com/just-Luka/ta-toolkit`, branch `main`.
- Version 0.1.0 is published on npm as `market-ta-toolkit`. Publishing uses a
  token in `~/Development/Web4/.npmrc` passed with `--userconfig`; never
  print or commit that file.
- Pushing and publishing to npm are outward-facing: ask the owner before
  doing either.

## Commands

```sh
npm install
npm test            # vitest run
npm run typecheck   # tsc --noEmit, covers src and test
npm run build       # tsc -p tsconfig.build.json, emits dist/
```

Node 18+. Run all three checks before saying a change is done.

## Layout

```
src/
  index.ts            re-exports everything public
  util.ts             validation, nanArray, firstValidIndex, highest, lowest
  candles.ts          Candle type, toColumns()
  moving-averages.ts  sma, ema, rma, wma, vwma
  momentum.ts         rsi, macd, stochastic, williamsR, roc, momentum, cci
  volatility.ts       rollingStdDev, bollingerBands, trueRange, atr,
                      donchianChannel, keltnerChannels
  volume.ts           obv, vwap, mfi
  trend.ts            adx (with plusDI, minusDI)
  stats.ts            returns, mean, standardDeviation, correlation, sharpe,
                      sortino, annualizedVolatility, maxDrawdown, cagr
  trading.ts          positionSize, riskRewardRatio, profitLoss, pipValue,
                      requiredMargin, breakEvenWinRate, expectancy,
                      kellyFraction, pivotPoints, fibonacciRetracement
test/
  indicators.test.ts
  stats-trading.test.ts
```

## Rules the code follows

Keep these when adding or changing functions. Breaking one changes the public
contract.

1. **No runtime dependencies.** Only `typescript` and `vitest` as dev
   dependencies. Do not add others without asking the owner.
2. **Pure functions over arrays.** Inputs are `ArrayLike<number>`, oldest bar
   at index 0. Never mutate inputs.
3. **Series indicators return an array the same length as the input**, with
   `NaN` where the value is not yet defined. Multi-line indicators return an
   object of such arrays (`{ macd, signal, histogram }`).
4. **Moving averages skip leading `NaN`s** (via `firstValidIndex`) so that
   indicators can be chained. `macd` and `adx` depend on this. Interior `NaN`s
   are not handled; inputs are otherwise assumed finite.
5. **Functions in `stats.ts` are the exception to rule 3**: they return a
   single number, and the returns helpers produce `length - 1` elements.
6. **Validation throws `RangeError`**: use `assertPeriod` and
   `assertSameLength` from `util.ts`.
7. **Degenerate cases return a defined value rather than `NaN` or `Infinity`**
   where a convention exists: RSI and MFI are 100 with no losses and 50 when
   nothing moved; stochastic is 50 and Williams %R is -50 on a flat window;
   CCI is 0 when the mean deviation is 0.
8. **ESM with NodeNext resolution**: relative imports must end in `.js`
   (`import { sma } from "./moving-averages.js"`), even from `.ts` files.
9. Default parameters use the conventional values (RSI 14, MACD 12/26/9,
   Bollinger 20/2, and so on).

## Calculation conventions

Definitions differ between platforms. These were chosen deliberately:

- `ema` and `rma` are seeded with the SMA of the first `period` values; first
  output is at index `period - 1`.
- `rsi`: Wilder smoothing, first output at index `period`.
- `atr`: Wilder smoothing of true range, where the first bar's true range is
  `high - low`. First output at index `period - 1`.
- `adx`: +DI and -DI first appear at index `period`, ADX at `2 * period - 1`.
- `bollingerBands` and `rollingStdDev`: population standard deviation.
- `standardDeviation` in `stats.ts`: sample (n - 1) by default.
- `sortinoRatio`: downside deviation measured against the risk-free rate and
  averaged over all periods, not only the losing ones.
- `sharpeRatio` and `sortinoRatio` take the risk-free rate per period, not
  per year.
- `vwap` is cumulative from the first bar passed in; there is no session reset.

If you change any of these, update the "Calculation notes" section of
`README.md` and the affected tests.

## How correctness was checked

- Unit tests use small inputs with expected values worked out by hand, plus
  property checks for MACD and ADX.
- One-off comparison against the `technicalindicators` npm package (v3.1.0) on
  300 pseudo-random bars. This script is **not in the repo**; it lived in a
  temporary directory.
  - Agreed to floating-point precision: SMA, EMA, WMA, RMA, MACD (all three
    lines), Bollinger Bands, ADX, +DI, -DI, Stochastic, Williams %R, CCI, ROC,
    OBV, VWAP.
  - RSI and MFI differed by under 0.005 because that package rounds to two
    decimals.
  - ATR differed by up to 0.047 because that package skips the first bar's
    true range. This is the convention difference noted above, not a bug.
- **Not cross-checked against any other library**: `vwma`, `keltnerChannels`,
  `donchianChannel`, `momentum`, everything in `stats.ts`, everything in
  `trading.ts`. These have hand-computed tests only.

## Adding an indicator

1. Put it in the matching file under `src/` (or a new file re-exported from
   `src/index.ts`).
2. Follow the rules above; reuse `sma`, `ema`, `rma`, `highest`, `lowest`.
3. Add a test with a hand-checkable expected value, covering the warm-up
   `NaN`s and any degenerate case.
4. Add a row to the right table in `README.md`.

## Known gaps and ideas

None of these were requested by the owner; confirm before starting large ones.

- No CommonJS build (ESM only).
- No streaming or incremental API; every call recomputes the whole series.
- No handling of `NaN` gaps inside a series.
- Not yet covered: Ichimoku, Parabolic SAR, Supertrend, Hull and other
  moving averages, candlestick patterns, Value at Risk, beta, Calmar ratio,
  swap and commission calculators.
- No CONTRIBUTING.md, changelog, lint or formatter configuration.
- The cross-check script could be turned into a permanent test, which would
  require adding a dev dependency.

## Prior art

Found by a GitHub search on 2026-12-08; star counts and dates are from that
search and the repositories' code was not reviewed.

| Repository | Stars | Last push | Note |
| --- | --- | --- | --- |
| anandanand84/technicalindicators | 2,450 | 2022-11 | Most starred, unmaintained |
| bennycode/trading-signals | 1,015 | 2026-12 | Active, streaming updates |
| cinar/indicatorts | 484 | 2026-12 | Indicators, strategies, backtesting |
| debut-js/Indicators | 447 | 2026-05 | Tick-by-tick oriented |
| ixjb94/indicators | 97 | 2026-06 | Speed focused |

## Git and publishing

- Do not add `Co-Authored-By` or "Generated with ..." lines to commits or pull
  requests; the owner does not want AI attribution in this project.
- Commit, push, create a repository or publish only when the owner asks.
- `LICENSE` names the copyright holder as `just-luka`, the owner's personal
  GitHub handle. The repository belongs at `github.com/just-luka/ta-toolkit`.
- Git identity and SSH key for this project come from `~/.gitconfig-personal`,
  loaded automatically for every repo under `~/Development/Web4/`. Use an SSH
  remote (`git@github.com:just-luka/...`). Do not use the `gh` CLI here: it is
  logged in to a different account.
- `dist/` and `node_modules/` are git-ignored; `package-lock.json` should be
  committed because CI runs `npm ci`.
