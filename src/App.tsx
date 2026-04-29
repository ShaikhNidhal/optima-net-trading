
import { Globe, Activity, Crosshair, TrendingUp, Loader2 } from 'lucide-react';
import { TradingChart } from './components/TradingChart';
import { TradeGuard } from './components/TradeGuard';
import { useNewsStream } from './hooks/useNewsStream';

function App() {
  const events = useNewsStream();

  // Rolling average sentiment across all loaded events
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
      {/* Top Header / Navigation */}
      <header className="glass-panel rounded-none border-t-0 border-l-0 border-r-0 border-b border-glass-border h-16 flex items-center justify-between px-6 z-10 shrink-0">
        <div className="flex items-center space-x-3">
          <Globe className="text-neon-blue w-6 h-6 animate-pulse" />
          <h1 className="text-xl font-bold tracking-wider">
            WORLD<span className="text-neon-blue font-light">MONITOR</span>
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

      {/* Main Dashboard Layout */}
      <div className="flex flex-1 overflow-hidden p-4 gap-4">
        
        {/* Left Sidebar: Live Event Stream */}
        <aside className="w-80 flex flex-col gap-4">
          <div className="glass-panel flex-1 flex flex-col overflow-hidden">
            <div className="p-4 border-b border-glass-border flex items-center justify-between shrink-0">
              <h2 className="font-semibold flex items-center space-x-2">
                <Activity className="w-4 h-4 text-neon-blue" />
                <span>Live Event Stream</span>
              </h2>
              <span className="text-[10px] uppercase tracking-wider text-neon-blue bg-[rgba(0,243,255,0.1)] px-2 py-0.5 rounded">Live</span>
            </div>
            
            {/* Scrollable feed area */}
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
                      <div className="mt-3 flex items-center space-x-2 text-xs">
                        <span className={`font-mono ${isPositive ? 'text-neon-green' : 'text-neon-red'}`}>
                          {scoreDisplay} Sentiment
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </aside>

        {/* Center: Interactive Geopolitical Map & Charts */}
        <main className="flex-1 flex flex-col gap-4 min-w-0">
          
          {/* Map Area Placeholder */}
          <div className="glass-panel flex-1 relative overflow-hidden flex items-center justify-center group">
            <div className="absolute inset-0 bg-[url('https://upload.wikimedia.org/wikipedia/commons/8/80/World_map_-_low_resolution.svg')] bg-center bg-no-repeat bg-cover opacity-10 group-hover:opacity-20 transition-opacity duration-1000 blur-[1px]"></div>
            
            <div className="relative z-10 flex flex-col items-center">
              <Crosshair className="w-12 h-12 text-gray-600 mb-4 animate-[spin_10s_linear_infinite]" />
              <p className="text-gray-400 font-mono uppercase tracking-widest text-sm">Initializing Map Interface...</p>
            </div>

            {/* Mock Hot Zone */}
            <div className="absolute top-[40%] right-[30%] w-3 h-3 rounded-full bg-neon-red shadow-[0_0_15px_rgba(255,0,60,0.8)] animate-ping"></div>
          </div>

          {/* Bottom Chart Area */}
          <div className="h-64 glass-panel flex flex-col shrink-0">
             <div className="p-3 border-b border-glass-border flex items-center space-x-2">
                <TrendingUp className="w-4 h-4 text-neon-green" />
                <h3 className="font-semibold text-sm">Live Market Action (Binance)</h3>
             </div>
             <div className="flex-1 flex gap-4 p-4 overflow-hidden">
               <div className="flex-1 h-full min-w-0">
                 <TradingChart symbol="btcusdt" />
               </div>
               <div className="flex-1 h-full min-w-0">
                 <TradingChart symbol="ethusdt" />
               </div>
             </div>
          </div>
        </main>
        
        {/* Right Sidebar: Trade Guard (Risk Management) */}
        <TradeGuard globalSentiment={avgSentiment} />

      </div>
    </div>
  );
}

export default App;
