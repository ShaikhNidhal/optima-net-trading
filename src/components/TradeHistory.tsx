import React, { useState, useEffect } from 'react';
import { History, XCircle, TrendingUp, TrendingDown, Trash2 } from 'lucide-react';

export interface Trade {
  id: string;
  symbol: string;
  type: 'BUY' | 'AVOID';
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  units: number;
  timestamp: string;
  status: 'OPEN' | 'CLOSED';
  exitPrice?: number;
  pnl?: number;
}

export const TradeHistory: React.FC = () => {
  const [trades, setTrades] = useState<Trade[]>(() => {
    const saved = localStorage.getItem('optima_trades');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    const handleStorage = () => {
      const updated = localStorage.getItem('optima_trades');
      if (updated) setTrades(JSON.parse(updated));
    };

    window.addEventListener('storage', handleStorage);
    // Custom event for same-window updates
    window.addEventListener('trades_updated', handleStorage);

    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('trades_updated', handleStorage);
    };
  }, []);

  const clearHistory = () => {
    if (confirm('Clear all trade history?')) {
      localStorage.removeItem('optima_trades');
      setTrades([]);
    }
  };

  const deleteTrade = (id: string) => {
    const updated = trades.filter(t => t.id !== id);
    localStorage.setItem('optima_trades', JSON.stringify(updated));
    setTrades(updated);
  };

  const fmt = (n: number, digits = 2) => n.toLocaleString(undefined, { minimumFractionDigits: digits, maximumFractionDigits: digits });

  return (
    <div className="glass-panel flex flex-col h-full overflow-hidden">
      <div className="p-3 border-b border-glass-border flex items-center justify-between shrink-0">
        <h3 className="font-semibold text-sm flex items-center space-x-2">
          <History className="w-4 h-4 text-neon-blue" />
          <span>Paper Trade History</span>
        </h3>
        <button onClick={clearHistory} className="text-gray-500 hover:text-neon-red transition-colors">
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {trades.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-600 text-xs py-10">
            <p>No trades executed yet.</p>
          </div>
        ) : (
          trades.map((trade) => (
            <div key={trade.id} className="bg-[rgba(255,255,255,0.02)] border border-glass-border rounded-lg p-2 text-[11px] relative group">
              <button
                onClick={() => deleteTrade(trade.id)}
                className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 text-gray-600 hover:text-neon-red transition-all"
              >
                <XCircle className="w-3 h-3" />
              </button>

              <div className="flex justify-between items-start mb-1">
                <span className="font-bold text-neon-blue">{trade.symbol.toUpperCase()}</span>
                <span className="text-gray-500 font-mono">{trade.timestamp}</span>
              </div>

              <div className="grid grid-cols-2 gap-y-1">
                <div className="flex flex-col">
                  <span className="text-gray-500 uppercase tracking-tighter">Entry</span>
                  <span className="font-mono text-gray-200">${fmt(trade.entryPrice)}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-gray-500 uppercase tracking-tighter">Units</span>
                  <span className="font-mono text-gray-200">{fmt(trade.units, 4)}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-gray-500 uppercase tracking-tighter">Stop Loss</span>
                  <span className="font-mono text-neon-red">${fmt(trade.stopLoss)}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-gray-500 uppercase tracking-tighter">Take Profit</span>
                  <span className="font-mono text-neon-green">${fmt(trade.takeProfit)}</span>
                </div>
              </div>

              <div className="mt-2 pt-2 border-t border-[rgba(255,255,255,0.05)] flex justify-between items-center">
                <span className={`flex items-center space-x-1 ${trade.type === 'BUY' ? 'text-neon-green' : 'text-neon-red'}`}>
                  {trade.type === 'BUY' ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                  <span className="font-bold tracking-widest">{trade.type}</span>
                </span>
                <span className="text-gray-500 italic">Simulated Trade</span>
              </div>
            </div>
          )).reverse()
        )}
      </div>
    </div>
  );
};
