import React, { useEffect, useRef, memo } from 'react';

interface StockChartProps {
  symbol: string;
}

export const StockChart: React.FC<StockChartProps> = memo(({ symbol }) => {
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
      "symbol": `NASDAQ:${symbol}`,
      "interval": "5",
      "timezone": "Etc/UTC",
      "theme": "dark",
      "style": "1",
      "locale": "en",
      "enable_publishing": false,
      "backgroundColor": "rgba(10, 10, 20, 0.6)",
      "gridColor": "rgba(255, 255, 255, 0.05)",
      "hide_top_toolbar": true,
      "hide_legend": true,
      "save_image": false,
      "container_id": `tradingview_${symbol}`,
      "support_host": "https://www.tradingview.com"
    });
    
    containerRef.current.appendChild(script);
    
  }, [symbol]);

  return (
    <div className="flex flex-col h-full w-full bg-glass backdrop-blur-xl border border-glass-border rounded-lg overflow-hidden relative group">
      <div className="absolute inset-0 pointer-events-none rounded-lg border border-transparent group-hover:border-[rgba(0,243,255,0.1)] transition-all duration-300 z-10"></div>
      
      <div className="flex items-center justify-between p-2 px-4 border-b border-glass-border bg-[rgba(255,255,255,0.02)] shrink-0 h-10">
        <span className="font-semibold text-gray-200 tracking-wider text-sm z-20">{symbol}</span>
      </div>
      
      <div className="tradingview-widget-container flex-1 w-full relative min-h-[150px]" ref={containerRef}>
        <div id={`tradingview_${symbol}`} className="h-full w-full" />
      </div>
    </div>
  );
});
