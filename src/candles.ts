export interface Candle {
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
  time?: number;
}

export interface CandleColumns {
  open: number[];
  high: number[];
  low: number[];
  close: number[];
  volume: number[];
}

/** Splits an array of candles into one array per field, ready for the indicators. */
export function toColumns(candles: readonly Candle[]): CandleColumns {
  const columns: CandleColumns = { open: [], high: [], low: [], close: [], volume: [] };
  for (const c of candles) {
    columns.open.push(c.open);
    columns.high.push(c.high);
    columns.low.push(c.low);
    columns.close.push(c.close);
    columns.volume.push(c.volume ?? 0);
  }
  return columns;
}
