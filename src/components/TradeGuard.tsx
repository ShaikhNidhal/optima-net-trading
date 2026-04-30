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
  const [selectedSymbol, setSelectedSymbol] = useState<string>('btcusdt');

  // Live price and indicators from Binance
  const { lastCandle, indicators } = useBinanceData(selectedSymbol);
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
      void fetchAtr();
    }
  }, [livePrice, atr, fetchAtr]);

  const { riskAmount, units, positionValue, stopDistance } = calculatePositionSize(
    balance, riskPct, livePrice, suggestedSL
  );

  // Derive signal from sentiment + technical indicators
  const getSignal = () => {
    let score = 0;

    // Sentiment impact (weight 0.4)
    score += globalSentiment * 0.4;

    // RSI impact (weight 0.3)
    // RSI < 30 is bullish (oversold), RSI > 70 is bearish (overbought)
    if (indicators.rsi < 30) score += 0.3;
    else if (indicators.rsi > 70) score -= 0.3;
    else if (indicators.rsi < 45) score += 0.1;
    else if (indicators.rsi > 55) score -= 0.1;

    // MACD impact (weight 0.3)
    if (indicators.macd.histogram > 0) score += 0.3;
    else if (indicators.macd.histogram < 0) score -= 0.3;

    if (score > 0.2) return 'BUY';
    if (score < -0.2) return 'AVOID';
    return 'NEUTRAL';
  };

  const signal = getSignal();

  const signalConfig = {
    BUY: { color: 'neon-green', bg: 'rgba(0,255,102,0.08)', icon: TrendingUp, label: '▲ BUY SIGNAL' },
    AVOID: { color: 'neon-red', bg: 'rgba(255,0,60,0.08)', icon: TrendingDown, label: '▼ AVOID SIGNAL' },
    NEUTRAL: { color: 'yellow-400', bg: 'rgba(255,200,0,0.08)', icon: AlertTriangle, label: '◆ NEUTRAL' },
  }[signal];

  const SignalIcon = signalConfig.icon;

  const fmt = (n: number, digits = 2) => n.toLocaleString(undefined, { minimumFractionDigits: digits, maximumFractionDigits: digits });

  const executeTrade = useCallback(() => {
    if (!livePrice || signal === 'NEUTRAL') return;

    const tradeId = Date.now().toString();
    const newTrade = {
      id: tradeId,
      symbol: selectedSymbol,
      type: signal,
      entryPrice: livePrice,
      stopLoss: suggestedSL,
      takeProfit: suggestedTP,
      units: units,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status: 'OPEN'
    } as const;

    const existing = JSON.parse(localStorage.getItem('optima_trades') || '[]');
    localStorage.setItem('optima_trades', JSON.stringify([...existing, newTrade]));
    window.dispatchEvent(new Event('trades_updated'));

    // Visual feedback could be added here
  }, [livePrice, signal, selectedSymbol, suggestedSL, suggestedTP, units]);

  return (
    <aside className="w-full h-full glass-panel flex flex-col shadow-[0_0_20px_rgba(255,165,0,0.1)]">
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
          className={`rounded-lg p-3 flex items-center space-x-3 border border-glass-border transition-all duration-500 ${signal !== 'NEUTRAL' ? 'animate-pulse-fast' : ''}`}
          style={{
            background: signalConfig.bg,
            boxShadow: signal === 'BUY' ? '0 0 15px rgba(0,255,102,0.1)' : signal === 'AVOID' ? '0 0 15px rgba(255,0,60,0.1)' : 'none'
          }}
        >
          <SignalIcon className={`w-5 h-5 text-${signalConfig.color} shrink-0`} />
          <div>
            <p className={`text-sm font-bold tracking-wider text-${signalConfig.color}`}>{signalConfig.label}</p>
            <p className="text-[10px] text-gray-400 mt-0.5">Sentiment: {globalSentiment >= 0 ? '+' : ''}{globalSentiment.toFixed(2)}</p>
          </div>
        </div>

        {/* Asset Selector */}
        <div className="flex flex-col space-y-2">
          <label className="text-[10px] text-gray-500 uppercase tracking-widest font-mono">Active Trading Asset</label>
          <div className="grid grid-cols-2 gap-1 rounded-lg overflow-hidden border border-glass-border text-[10px] font-mono">
            {(['btcusdt', 'ethusdt', 'solusdt', 'bnbusdt'] as const).map((sym) => (
              <button
                key={sym}
                onClick={() => { setSelectedSymbol(sym); setAtr(0); }}
                className={`py-1.5 transition-colors border-r border-b border-glass-border last:border-r-0 ${selectedSymbol === sym ? 'bg-[rgba(0,243,255,0.15)] text-neon-blue' : 'text-gray-500 hover:text-gray-300'}`}
              >
                {sym.toUpperCase().replace('USDT', '')}/USDT
              </button>
            ))}
          </div>
        </div>

        {/* Live Price */}
        <div className="flex justify-between items-center">
          <span className="text-xs text-gray-400">Live Price</span>
          <span className="font-mono text-sm text-gray-100">${fmt(livePrice)}</span>
        </div>

        {/* Technical Indicators */}
        <div className="grid grid-cols-2 gap-2 py-2 border-y border-glass-border">
          <div className="flex flex-col">
            <span className="text-[10px] text-gray-500 uppercase tracking-wider">RSI (14)</span>
            <span className={`text-xs font-mono ${indicators.rsi < 30 ? 'text-neon-green' : indicators.rsi > 70 ? 'text-neon-red' : 'text-gray-300'}`}>
              {indicators.rsi.toFixed(2)}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] text-gray-500 uppercase tracking-wider">MACD Hist</span>
            <span className={`text-xs font-mono ${indicators.macd.histogram > 0 ? 'text-neon-green' : 'text-neon-red'}`}>
              {indicators.macd.histogram.toFixed(4)}
            </span>
          </div>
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

            <button
              onClick={executeTrade}
              disabled={signal === 'NEUTRAL'}
              className={`w-full mt-4 py-2 rounded font-bold tracking-widest transition-all ${
                signal === 'BUY'
                  ? 'bg-neon-green text-black hover:shadow-[0_0_15px_rgba(0,255,102,0.6)]'
                  : signal === 'AVOID'
                    ? 'bg-neon-red text-white hover:shadow-[0_0_15px_rgba(255,0,60,0.6)]'
                    : 'bg-gray-800 text-gray-500 cursor-not-allowed'
              }`}
            >
              EXECUTE {signal}
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};
