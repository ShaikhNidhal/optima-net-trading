import React, { useEffect, useRef } from 'react';
import { createChart, ColorType, CandlestickSeries } from 'lightweight-charts';
import type { ISeriesApi } from 'lightweight-charts';
import { useBinanceData } from '../hooks/useBinanceData';

interface TradingChartProps {
  symbol: string;
}

export const TradingChart: React.FC<TradingChartProps> = ({ symbol }) => {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const seriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
  
  const { historicalData, lastCandle } = useBinanceData(symbol);

  // Initialize chart
  useEffect(() => {
    if (!chartContainerRef.current) return;

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: '#9ca3af',
      },
      grid: {
        vertLines: { color: 'rgba(255, 255, 255, 0.05)' },
        horzLines: { color: 'rgba(255, 255, 255, 0.05)' },
      },
      timeScale: {
        borderColor: 'rgba(255, 255, 255, 0.1)',
        timeVisible: true,
      },
      rightPriceScale: {
        borderColor: 'rgba(255, 255, 255, 0.1)',
      },
      autoSize: true,
    });

    const series = chart.addSeries(CandlestickSeries, {
      upColor: '#00ff66',
      downColor: '#ff003c',
      borderVisible: false,
      wickUpColor: '#00ff66',
      wickDownColor: '#ff003c',
    });

    seriesRef.current = series;

    return () => {
      chart.remove();
    };
  }, []);

  // Update historical data
  useEffect(() => {
    if (seriesRef.current && historicalData.length > 0) {
      seriesRef.current.setData(historicalData as any);
    }
  }, [historicalData]);

  // Update live candle
  useEffect(() => {
    if (seriesRef.current && lastCandle) {
      seriesRef.current.update(lastCandle as any);
    }
  }, [lastCandle]);

  return (
    <div className="flex flex-col h-full w-full bg-glass backdrop-blur-sm border border-glass-border rounded-lg overflow-hidden">
      <div className="flex items-center justify-between p-2 px-4 border-b border-glass-border bg-[rgba(255,255,255,0.02)]">
        <span className="font-semibold text-gray-200 tracking-wider">{symbol.toUpperCase()}</span>
        {lastCandle && (
           <span className={`font-mono font-bold ${lastCandle.close >= lastCandle.open ? 'text-neon-green' : 'text-neon-red'}`}>
             ${lastCandle.close.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
           </span>
        )}
      </div>
      <div ref={chartContainerRef} className="flex-1 w-full relative min-h-[150px]" />
    </div>
  );
};
