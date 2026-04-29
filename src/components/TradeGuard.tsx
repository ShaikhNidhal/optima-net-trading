import { useState, useEffect, useCallback } from 'react';
import { ShieldAlert, RefreshCw, TrendingUp, TrendingDown, DollarSign, Target, AlertTriangle } from 'lucide-react';
import { calculateAtr, calculatePositionSize } from '../services/riskEngine';
import { useBinanceData } from '../hooks/useBinanceData';

interface TradeGuardProps {
  globalSentiment: number; // avg sentiment from news stream
}

export const TradeGuard: React.FC<TradeGuardProps> = ({ globalSentiment }) => {
  // Inputs
  const [balance, setBalance] = useState<number>(10000);
  const [riskPct, setRiskPct] = useState<number>(1);
  const [selectedSymbol, setSelectedSymbol] = useState<'btcusdt' | 'ethusdt'>('btcusdt');

  // Live price from Binance
  const { lastCandle } = useBinanceData(selectedSymbol);
  const livePrice = lastCandle?.close ?? 0;

  // Calculated state
  const [atr, setAtr] = useState<number>(0);
  const [suggestedSL, setSuggestedSL] = useState<number>(0);
  const [suggestedTP, setSuggestedTP] = useState<number>(0);
  const [isLoadingAtr, setIsLoadingAtr] = useState(false);

  const fetchAtr = useCallback(async () => {
    if (!livePrice) return;
    setIsLoadingAtr(true);
    const result = await calculateAtr(selectedSymbol, livePrice);
    setAtr(result.atr);
    setSuggestedSL(result.suggestedSL);
    setSuggestedTP(result.suggestedTP);
    setIsLoadingAtr(false);
  }, [selectedSymbol, livePrice]);

  // Auto-refresh ATR when symbol or price materially changes
  useEffect(() => {
    if (livePrice > 0 && atr === 0) {
      fetchAtr();
    }
  }, [livePrice, atr, fetchAtr]);

  const { riskAmount, units, positionValue, stopDistance } = calculatePositionSize(
    balance, riskPct, livePrice, suggestedSL
  );

  // Derive signal from sentiment + simple price check
  const signal: 'BUY' | 'AVOID' | 'NEUTRAL' =
    globalSentiment > 0.2 ? 'BUY' :
    globalSentiment < -0.2 ? 'AVOID' : 'NEUTRAL';

  const signalConfig = {
    BUY: { color: 'neon-green', bg: 'rgba(0,255,102,0.08)', icon: TrendingUp, label: '▲ BUY SIGNAL' },
    AVOID: { color: 'neon-red', bg: 'rgba(255,0,60,0.08)', icon: TrendingDown, label: '▼ AVOID SIGNAL' },
    NEUTRAL: { color: 'yellow-400', bg: 'rgba(255,200,0,0.08)', icon: AlertTriangle, label: '◆ NEUTRAL' },
  }[signal];

  const SignalIcon = signalConfig.icon;

  const fmt = (n: number, digits = 2) => n.toLocaleString(undefined, { minimumFractionDigits: digits, maximumFractionDigits: digits });

  return (
    <aside className="w-72 glass-panel flex flex-col shrink-0">
      {/* Header */}
      <div className="p-4 border-b border-glass-border flex items-center justify-between">
        <h2 className="font-semibold flex items-center space-x-2">
          <ShieldAlert className="w-4 h-4 text-orange-400" />
          <span>Trade Guard</span>
        </h2>
        <button
          onClick={fetchAtr}
          disabled={isLoadingAtr || !livePrice}
          title="Refresh ATR"
          className="text-gray-500 hover:text-neon-blue transition-colors disabled:opacity-30"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoadingAtr ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <div className="p-4 flex-1 flex flex-col space-y-4 overflow-y-auto">

        {/* Signal Banner */}
        <div
          className="rounded-lg p-3 flex items-center space-x-3 border border-glass-border"
          style={{ background: signalConfig.bg }}
        >
          <SignalIcon className={`w-5 h-5 text-${signalConfig.color} shrink-0`} />
          <div>
            <p className={`text-sm font-bold tracking-wider text-${signalConfig.color}`}>{signalConfig.label}</p>
            <p className="text-[10px] text-gray-400 mt-0.5">Sentiment: {globalSentiment >= 0 ? '+' : ''}{globalSentiment.toFixed(2)}</p>
          </div>
        </div>

        {/* Asset Selector */}
        <div className="flex rounded-lg overflow-hidden border border-glass-border text-xs font-mono">
          {(['btcusdt', 'ethusdt'] as const).map((sym) => (
            <button
              key={sym}
              onClick={() => { setSelectedSymbol(sym); setAtr(0); }}
              className={`flex-1 py-1.5 transition-colors ${selectedSymbol === sym ? 'bg-[rgba(0,243,255,0.15)] text-neon-blue' : 'text-gray-500 hover:text-gray-300'}`}
            >
              {sym === 'btcusdt' ? 'BTC/USDT' : 'ETH/USDT'}
            </button>
          ))}
        </div>

        {/* Live Price */}
        <div className="flex justify-between items-center">
          <span className="text-xs text-gray-400">Live Price</span>
          <span className="font-mono text-sm text-gray-100">${fmt(livePrice)}</span>
        </div>

        {/* Account Balance Input */}
        <div>
          <label className="text-xs text-gray-400 flex items-center space-x-1 mb-1">
            <DollarSign className="w-3 h-3" />
            <span>Account Balance</span>
          </label>
          <input
            type="number"
            value={balance}
            onChange={(e) => setBalance(Number(e.target.value))}
            className="w-full bg-[rgba(255,255,255,0.05)] border border-glass-border rounded px-3 py-1.5 text-sm font-mono text-gray-100 focus:outline-none focus:border-neon-blue transition-colors"
          />
        </div>

        {/* Risk % Slider */}
        <div>
          <label className="text-xs text-gray-400 flex justify-between mb-1">
            <span>Risk Per Trade</span>
            <span className="text-neon-green font-mono">{riskPct}%</span>
          </label>
          <input
            type="range" min={0.1} max={5} step={0.1} value={riskPct}
            onChange={(e) => setRiskPct(Number(e.target.value))}
            className="w-full accent-neon-green"
          />
          <div className="flex justify-between text-[10px] text-gray-600 mt-1">
            <span>0.1%</span><span>5%</span>
          </div>
        </div>

        {/* ATR-based Levels */}
        <div className="space-y-2 border-t border-glass-border pt-3">
          <p className="text-[10px] text-gray-500 uppercase tracking-wider">ATR Volatility Levels</p>
          {isLoadingAtr ? (
            <p className="text-xs text-gray-500 font-mono text-center py-2">Calculating...</p>
          ) : atr > 0 ? (
            <>
              <div className="flex justify-between text-xs">
                <span className="text-gray-400">ATR (14 × 1H)</span>
                <span className="font-mono text-gray-200">${fmt(atr)}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-gray-400">Stop-Loss</span>
                <span className="font-mono text-neon-red">${fmt(suggestedSL)}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-gray-400 flex items-center space-x-1"><Target className="w-3 h-3" /><span>Take-Profit</span></span>
                <span className="font-mono text-neon-green">${fmt(suggestedTP)}</span>
              </div>
            </>
          ) : (
            <p className="text-xs text-gray-600 font-mono text-center py-1">Waiting for price...</p>
          )}
        </div>

        {/* Position Sizing Results */}
        {atr > 0 && livePrice > 0 && (
          <div className="space-y-2 border-t border-glass-border pt-3">
            <p className="text-[10px] text-gray-500 uppercase tracking-wider">Position Sizing</p>
            <div className="flex justify-between text-xs">
              <span className="text-gray-400">Risk Amount</span>
              <span className="font-mono text-orange-400">${fmt(riskAmount)}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-gray-400">Stop Distance</span>
              <span className="font-mono text-gray-300">${fmt(stopDistance)}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-gray-400">Units to Buy</span>
              <span className="font-mono text-neon-blue">{fmt(units, 6)}</span>
            </div>
            <div className="flex justify-between text-xs border-t border-glass-border pt-2">
              <span className="text-gray-400 font-semibold">Position Value</span>
              <span className="font-mono text-gray-100 font-semibold">${fmt(positionValue)}</span>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
