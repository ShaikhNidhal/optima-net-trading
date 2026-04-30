
import { useState } from 'react';
import { Globe, Activity, TrendingUp, Loader2 } from 'lucide-react';
import { TradingChart } from './components/TradingChart';
import { StockChart } from './components/StockChart';
import { MetalChart } from './components/MetalChart';
import { GeoMap } from './components/GeoMap';
import { TradeGuard } from './components/TradeGuard';
import { useNewsStream } from './hooks/useNewsStream';

type ChartTab = 'crypto' | 'stocks' | 'metals';
const CRYPTO_SYMBOLS = ['btcusdt', 'ethusdt', 'solusdt', 'xrpusdt'];
const STOCK_SYMBOLS = ['AAPL', 'TSLA', 'MSFT', 'NVDA'];
const METAL_SYMBOLS = [
  { symbol: 'TVC:GOLD',       label: 'Gold',      unit: '$/oz' },
  { symbol: 'TVC:SILVER',     label: 'Silver',    unit: '$/oz' },
  { symbol: 'TVC:COPPER',     label: 'Copper',    unit: '$/lb' },
  { symbol: 'TVC:PLATINUM',   label: 'Platinum',  unit: '$/oz' },
  { symbol: 'TVC:PALLADIUM',  label: 'Palladium', unit: '$/oz' },
  { symbol: 'TVC:USOIL',      label: 'WTI Oil',   unit: '$/bbl' },
];

function App() {
  const events = useNewsStream();
  const [chartTab, setChartTab] = useState<ChartTab>('crypto');

  const avgSentiment = events.length > 0
    ? events.reduce((sum, e) => sum + e.sentiment_score, 0) / events.length
    : 0;

  const getImpactLabel = (score: number) => {
    const abs = Math.abs(score);
    if (abs >= 0.6) return { text: score > 0 ? 'BULLISH' : 'BEARISH', color: score > 0 ? 'neon-green' : 'neon-red' };
    if (abs >= 0.2) return { text: 'MODERATE', color: 'yellow-400' };
    return { text: 'NEUTRAL', color: 'gray-400' };
  };

  return (
    <div className="flex flex-col h-screen overflow-hidden text-gray-200">
      {/* Top Header */}
      <header className="glass-panel rounded-none border-t-0 border-l-0 border-r-0 border-b border-glass-border h-16 flex items-center justify-between px-6 z-10 shrink-0">
        <div className="flex items-center space-x-3">
          <Globe className="text-neon-blue w-6 h-6 animate-pulse" />
          <h1 className="text-xl font-bold tracking-wider">
            OPTIMA<span className="text-neon-blue font-light">NET</span>
            <span className="text-xs text-gray-500 ml-2 uppercase tracking-widest font-mono">Trading Edition</span>
          </h1>
        </div>
        <div className="flex items-center space-x-6">
          <div className="flex items-center space-x-2 text-sm">
            <span className="text-gray-400">Risk Profile:</span>
            <span className="text-neon-green font-mono bg-[rgba(0,255,102,0.1)] px-2 py-1 rounded">1%</span>
          </div>
          <div className="flex items-center space-x-2 text-sm">
            <span className="text-gray-400">System Status:</span>
            <div className="flex items-center space-x-1">
              <div className="w-2 h-2 rounded-full bg-neon-green shadow-[0_0_8px_rgba(0,255,102,0.8)]"></div>
              <span className="text-gray-300">ONLINE</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Dashboard */}
      <div className="flex flex-1 overflow-hidden p-4 gap-4">

        {/* Left Sidebar: News Stream */}
        <aside className="w-80 flex flex-col gap-4">
          <div className="glass-panel flex-1 flex flex-col overflow-hidden">
            <div className="p-4 border-b border-glass-border flex items-center justify-between shrink-0">
              <h2 className="font-semibold flex items-center space-x-2">
                <Activity className="w-4 h-4 text-neon-blue" />
                <span>News Stream</span>
              </h2>
              <span className="text-[10px] uppercase tracking-wider text-neon-blue bg-[rgba(0,243,255,0.1)] px-2 py-0.5 rounded">Live</span>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {events.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-gray-500 space-y-2 py-10">
                  <Loader2 className="w-6 h-6 animate-spin text-neon-blue" />
                  <p className="text-xs font-mono uppercase tracking-wider">Scanning feeds...</p>
                </div>
              ) : (
                events.map((event) => {
                  const impact = getImpactLabel(event.sentiment_score);
                  const isPositive = event.sentiment_score >= 0;
                  const scoreDisplay = `${isPositive ? '+' : ''}${event.sentiment_score.toFixed(2)}`;
                  return (
                    <div key={event.id} className="glass-panel-hover p-3 rounded-lg border border-transparent hover:border-glass-border cursor-pointer group transition-all duration-300">
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-xs text-gray-400 font-mono">{event.timestamp}</span>
                        <span className={`text-[10px] text-${impact.color} bg-[rgba(255,255,255,0.05)] px-1.5 py-0.5 rounded`}>
                          {impact.text}
                        </span>
                      </div>
                      <p className="text-sm text-gray-200 leading-snug group-hover:text-white transition-colors line-clamp-3">
                        {event.headline}
                      </p>
                      <div className="mt-3 flex items-center justify-between text-[10px]">
                        <span className={`font-mono ${isPositive ? 'text-neon-green' : 'text-neon-red'}`}>
                          {scoreDisplay} Sentiment
                        </span>
                        <span className="text-gray-500 uppercase tracking-wider">{event.source}</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </aside>

        {/* Center: Map + Charts */}
        <main className="flex-1 flex flex-col gap-4 min-w-0">

          {/* Interactive Geopolitical Map */}
          <div className="glass-panel flex-1 relative overflow-hidden">
            <div className="absolute top-3 left-4 z-10">
              <p className="text-[10px] text-gray-500 uppercase tracking-widest font-mono">Geopolitical Hot Zones</p>
            </div>
            <GeoMap events={events} />
          </div>

          {/* Tabbed Chart Area */}
          <div className="h-72 glass-panel flex flex-col shrink-0">
            <div className="p-3 border-b border-glass-border flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <TrendingUp className="w-4 h-4 text-neon-green" />
                <h3 className="font-semibold text-sm">Live Market Action</h3>
              </div>
              {/* Tab switcher */}
              <div className="flex rounded-lg overflow-hidden border border-glass-border text-[11px] font-mono">
                <button
                  onClick={() => setChartTab('crypto')}
                  className={`px-3 py-1 transition-colors ${chartTab === 'crypto' ? 'bg-[rgba(0,243,255,0.15)] text-neon-blue' : 'text-gray-500 hover:text-gray-300'}`}
                >
                  ₿ Crypto
                </button>
                <button
                  onClick={() => setChartTab('stocks')}
                  className={`px-3 py-1 transition-colors ${chartTab === 'stocks' ? 'bg-[rgba(0,243,255,0.15)] text-neon-blue' : 'text-gray-500 hover:text-gray-300'}`}
                >
                  📈 US Stocks
                </button>
                <button
                  onClick={() => setChartTab('metals')}
                  className={`px-3 py-1 transition-colors ${chartTab === 'metals' ? 'bg-[rgba(251,191,36,0.15)] text-amber-300' : 'text-gray-500 hover:text-gray-300'}`}
                >
                  🪨 Metals & Materials
                </button>
              </div>
            </div>

            <div className="flex-1 flex gap-3 p-3 overflow-x-auto overflow-y-hidden">
              {chartTab === 'crypto' ? (
                CRYPTO_SYMBOLS.map((sym) => (
                  <div key={sym} className="flex-1 h-full min-w-[200px]">
                    <TradingChart symbol={sym} />
                  </div>
                ))
              ) : chartTab === 'stocks' ? (
                STOCK_SYMBOLS.map((sym) => (
                  <div key={sym} className="flex-1 h-full min-w-[200px]">
                    <StockChart symbol={sym} />
                  </div>
                ))
              ) : (
                METAL_SYMBOLS.map((m) => (
                  <div key={m.symbol} className="flex-1 h-full min-w-[180px]">
                    <MetalChart symbol={m.symbol} label={m.label} unit={m.unit} />
                  </div>
                ))
              )}
            </div>
          </div>
        </main>

        {/* Right Sidebar: Trade Guard */}
        <TradeGuard globalSentiment={avgSentiment} />

      </div>
    </div>
  );
}

export default App;
