import { useEffect, useRef } from 'react';
import { createChart, ColorType, CandlestickSeries } from 'lightweight-charts';
import type { ISeriesApi } from 'lightweight-charts';
import { useStockData } from '../hooks/useStockData';
import { Loader2 } from 'lucide-react';

interface StockChartProps {
  symbol: string;
}

export const StockChart: React.FC<StockChartProps> = ({ symbol }) => {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const seriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const { historicalData, quote, isLoading } = useStockData(symbol);

  // Initialize chart
  useEffect(() => {
    if (!chartContainerRef.current) return;

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: '#9ca3af',
      },
      grid: {
        vertLines: { color: 'rgba(255,255,255,0.05)' },
        horzLines: { color: 'rgba(255,255,255,0.05)' },
      },
      timeScale: { borderColor: 'rgba(255,255,255,0.1)', timeVisible: true },
      rightPriceScale: { borderColor: 'rgba(255,255,255,0.1)' },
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
    return () => { chart.remove(); };
  }, []);

  useEffect(() => {
    if (seriesRef.current && historicalData.length > 0) {
      seriesRef.current.setData(historicalData as any);
    }
  }, [historicalData]);

  const isUp = (quote?.change ?? 0) >= 0;

  return (
    <div className="flex flex-col h-full w-full bg-glass backdrop-blur-sm border border-glass-border rounded-lg overflow-hidden">
      <div className="flex items-center justify-between p-2 px-4 border-b border-glass-border bg-[rgba(255,255,255,0.02)]">
        <span className="font-semibold text-gray-200 tracking-wider text-sm">{symbol}</span>
        {isLoading ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin text-gray-500" />
        ) : quote ? (
          <div className="flex items-center space-x-2">
            <span className={`font-mono font-bold text-sm ${isUp ? 'text-neon-green' : 'text-neon-red'}`}>
              ${quote.price.toFixed(2)}
            </span>
            <span className={`text-[10px] font-mono ${isUp ? 'text-neon-green' : 'text-neon-red'}`}>
              {isUp ? '+' : ''}{quote.changePct.toFixed(2)}%
            </span>
          </div>
        ) : (
          <span className="text-[10px] text-gray-500 font-mono">Market closed</span>
        )}
      </div>
      <div ref={chartContainerRef} className="flex-1 w-full relative min-h-[100px]" />
    </div>
  );
};
