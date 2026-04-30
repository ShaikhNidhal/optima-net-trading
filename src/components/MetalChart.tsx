import React, { useEffect, useRef, memo } from 'react';

interface MetalChartProps {
  symbol: string;    // TradingView full symbol e.g. "COMEX:GC1!"
  label: string;     // Display label e.g. "Gold"
  unit?: string;     // e.g. "$/oz"
}

export const MetalChart: React.FC<MetalChartProps> = memo(({ symbol, label, unit = '$/oz' }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    containerRef.current.innerHTML = '';

    const script = document.createElement('script');
    script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';
    script.type = 'text/javascript';
    script.async = true;
    script.innerHTML = JSON.stringify({
      "autosize": true,
      "symbol": symbol,
      "interval": "60",
      "timezone": "Etc/UTC",
      "theme": "dark",
      "style": "1",
      "locale": "en",
      "enable_publishing": false,
      "backgroundColor": "rgba(5, 5, 10, 0.8)",
      "gridColor": "rgba(255, 255, 255, 0.04)",
      "hide_top_toolbar": true,
      "hide_legend": true,
      "save_image": false,
      "support_host": "https://www.tradingview.com"
    });

    containerRef.current.appendChild(script);
  }, [symbol]);

  return (
    <div className="flex flex-col h-full w-full bg-glass backdrop-blur-xl border border-glass-border rounded-lg overflow-hidden relative group">
      <div className="absolute inset-0 pointer-events-none rounded-lg border border-transparent group-hover:border-[rgba(255,200,50,0.15)] transition-all duration-300 z-10" />

      <div className="flex items-center justify-between p-2 px-4 border-b border-glass-border bg-[rgba(255,255,255,0.02)] shrink-0 h-10">
        <span className="font-semibold text-amber-300 tracking-wider text-sm">{label}</span>
        <span className="text-[10px] text-gray-500 font-mono uppercase tracking-widest">{unit}</span>
      </div>

      <div className="tradingview-widget-container flex-1 w-full relative min-h-[150px]" ref={containerRef} />
    </div>
  );
});
