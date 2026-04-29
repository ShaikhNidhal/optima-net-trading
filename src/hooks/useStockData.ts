import { useState, useEffect } from 'react';
import type { CandlestickData, Time } from 'lightweight-charts';

interface StockQuote {
  symbol: string;
  price: number;
  change: number;
  changePct: number;
}

// Yahoo Finance public chart API - no key required
async function fetchStockCandles(symbol: string): Promise<CandlestickData[]> {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?interval=5m&range=1d`;
  const res = await fetch(url);
  const json = await res.json();
  const result = json?.chart?.result?.[0];
  if (!result) return [];

  const timestamps: number[] = result.timestamp ?? [];
  const quotes = result.indicators?.quote?.[0];
  if (!quotes || timestamps.length === 0) return [];

  const candles: CandlestickData[] = [];
  for (let i = 0; i < timestamps.length; i++) {
    const o = quotes.open[i];
    const h = quotes.high[i];
    const l = quotes.low[i];
    const c = quotes.close[i];
    if (o == null || h == null || l == null || c == null) continue;
    candles.push({ time: timestamps[i] as Time, open: o, high: h, low: l, close: c });
  }
  return candles;
}

async function fetchStockQuote(symbol: string): Promise<StockQuote | null> {
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?interval=1d&range=2d`;
    const res = await fetch(url);
    const json = await res.json();
    const result = json?.chart?.result?.[0];
    if (!result) return null;

    const meta = result.meta;
    const price = meta.regularMarketPrice ?? 0;
    const prevClose = meta.previousClose ?? meta.chartPreviousClose ?? price;
    const change = price - prevClose;
    const changePct = prevClose > 0 ? (change / prevClose) * 100 : 0;
    return { symbol, price, change, changePct };
  } catch {
    return null;
  }
}

export function useStockData(symbol: string) {
  const [historicalData, setHistoricalData] = useState<CandlestickData[]>([]);
  const [quote, setQuote] = useState<StockQuote | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const load = async () => {
      setIsLoading(true);
      const [candles, q] = await Promise.all([fetchStockCandles(symbol), fetchStockQuote(symbol)]);
      if (isMounted) {
        setHistoricalData(candles);
        setQuote(q);
        setIsLoading(false);
      }
    };

    load();
    // Refresh every 5 minutes for stocks (rate-limit friendly)
    const interval = setInterval(load, 5 * 60 * 1000);
    return () => { isMounted = false; clearInterval(interval); };
  }, [symbol]);

  return { historicalData, quote, isLoading };
}
