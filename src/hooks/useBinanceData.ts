import { useState, useEffect, useMemo } from 'react';
import type { CandlestickData, Time } from 'lightweight-charts';
import { calculateRsi, calculateMacd } from '../services/riskEngine';

export function useBinanceData(symbol: string) {
  const [historicalData, setHistoricalData] = useState<CandlestickData[]>([]);
  const [lastCandle, setLastCandle] = useState<CandlestickData | null>(null);

  const indicators = useMemo(() => {
    if (historicalData.length < 30) return { rsi: 50, macd: { macd: 0, signal: 0, histogram: 0 } };
    const prices = historicalData.map(d => d.close);
    // If we have a live candle, add it to the end for real-time indicator updates
    if (lastCandle) {
        prices.push(lastCandle.close);
    }
    return {
      rsi: calculateRsi(prices),
      macd: calculateMacd(prices)
    };
  }, [historicalData, lastCandle]);

  useEffect(() => {
    let isMounted = true;
    
    // Fetch recent history via REST API
    const fetchHistorical = async () => {
      try {
        const response = await fetch(`https://api.binance.com/api/v3/klines?symbol=${symbol.toUpperCase()}&interval=1m&limit=100`);
        const result = await response.json();
        const formattedData: CandlestickData[] = result.map((d: any[]) => ({
          time: (d[0] / 1000) as Time,
          open: parseFloat(d[1]),
          high: parseFloat(d[2]),
          low: parseFloat(d[3]),
          close: parseFloat(d[4]),
        }));
        if (isMounted) {
          setHistoricalData(formattedData);
        }
      } catch (error) {
        console.error("Error fetching historical data:", error);
      }
    };

    fetchHistorical();

    // Connect to WebSocket for live updates
    const ws = new WebSocket(`wss://stream.binance.com:9443/ws/${symbol.toLowerCase()}@kline_1m`);

    ws.onmessage = (event) => {
      const message = JSON.parse(event.data);
      const kline = message.k;
      if (kline && isMounted) {
        setLastCandle({
          time: (kline.t / 1000) as Time,
          open: parseFloat(kline.o),
          high: parseFloat(kline.h),
          low: parseFloat(kline.l),
          close: parseFloat(kline.c),
        });
      }
    };

    return () => {
      isMounted = false;
      ws.close();
    };
  }, [symbol]);

  return { historicalData, lastCandle, indicators };
}
