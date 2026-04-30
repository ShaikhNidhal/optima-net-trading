import { useState } from 'react';
import { ComposableMap, Geographies, Geography, Marker, ZoomableGroup } from 'react-simple-maps';
import type { MarketEvent } from '../hooks/useNewsStream';

// Free TopoJSON world map from Natural Earth
const GEO_URL = 'https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json';

// Known regions with rough coordinates for news hot-zone markers
const REGION_COORDS: Record<string, [number, number]> = {
  'us': [-98, 39],
  'usa': [-98, 39],
  'china': [104, 35],
  'russia': [90, 61],
  'europe': [15, 51],
  'ukraine': [31, 49],
  'middle east': [45, 30],
  'israel': [35, 31],
  'iran': [53, 32],
  'india': [78, 22],
  'asia': [100, 30],
  'africa': [20, 5],
  'uk': [-2, 54],
  'germany': [10, 51],
  'france': [2, 46],
  'japan': [138, 36],
  'korea': [128, 36],
  'taiwan': [121, 24],
  'crypto': [0, 0],
  'bitcoin': [0, 0],
  'fed': [-98, 39],
  'sec': [-98, 39],
};

function detectRegion(headline: string): { name: string; coords: [number, number] } | null {
  const lower = headline.toLowerCase();
  for (const [key, coords] of Object.entries(REGION_COORDS)) {
    if (lower.includes(key) && coords[0] !== 0) return { name: key, coords };
  }
  return null;
}

interface HotZone {
  name: string;
  coords: [number, number];
  sentiment: number;
  headline: string;
}

interface GeoMapProps {
  events: MarketEvent[];
  onRegionClick: (region: string) => void;
}

export const GeoMap: React.FC<GeoMapProps> = ({ events, onRegionClick }) => {
  const [tooltip, setTooltip] = useState<string | null>(null);

  // Build hot zones from events
  const hotZones: HotZone[] = events
    .map((e) => {
      const region = detectRegion(e.headline);
      return region ? { name: region.name, coords: region.coords, sentiment: e.sentiment_score, headline: e.headline } : null;
    })
    .filter((z): z is HotZone => z !== null)
    .slice(0, 12);

  return (
    <div className="relative w-full h-full flex flex-col">
      {tooltip && (
        <div className="absolute top-2 left-1/2 -translate-x-1/2 z-20 max-w-xs bg-[rgba(10,10,15,0.95)] border border-glass-border rounded-lg p-2 text-xs text-gray-300 text-center shadow-xl pointer-events-none">
          {tooltip}
        </div>
      )}

      <ComposableMap
        projectionConfig={{ scale: 147, center: [0, 10] }}
        style={{ width: '100%', height: '100%' }}
      >
        <ZoomableGroup>
          <Geographies geography={GEO_URL}>
            {({ geographies }: { geographies: any[] }) =>
              geographies.map((geo: any) => (
                <Geography
                  key={geo.rsmKey}
                  geography={geo}
                  fill="rgba(255,255,255,0.04)"
                  stroke="rgba(255,255,255,0.12)"
                  strokeWidth={0.5}
                  style={{
                    default: { outline: 'none' },
                    hover: { fill: 'rgba(0,243,255,0.1)', outline: 'none' },
                    pressed: { outline: 'none' },
                  }}
                />
              ))
            }
          </Geographies>

          {/* Hot zone markers from live news */}
          {hotZones.map((zone, i) => {
            const isNeg = zone.sentiment < 0;
            const intensity = Math.abs(zone.sentiment);
            const r = 4 + intensity * 8;
            const color = isNeg ? '#ff003c' : '#00ff66';
            return (
              <Marker
                key={i}
                coordinates={zone.coords}
                onMouseEnter={() => setTooltip(`${zone.name.toUpperCase()}: ${zone.headline}`)}
                onMouseLeave={() => setTooltip(null)}
                onClick={() => onRegionClick(zone.name)}
                style={{ default: { cursor: 'pointer' } }}
              >
                {/* Pulsing ring */}
                <circle
                  r={r * 1.8}
                  fill={`${color}15`}
                  stroke={color}
                  strokeWidth={0.5}
                  className="animate-ping"
                />
                {/* Core dot */}
                <circle
                  r={r * 0.7}
                  fill={color}
                  style={{ filter: `drop-shadow(0 0 ${6 * intensity}px ${color})` }}
                />
              </Marker>
            );
          })}
        </ZoomableGroup>
      </ComposableMap>

      <div className="absolute bottom-2 left-3 flex items-center space-x-4 text-[10px] text-gray-500">
        <div className="flex items-center space-x-1">
          <div className="w-2 h-2 rounded-full bg-neon-green shadow-[0_0_6px_rgba(0,255,102,0.8)]" />
          <span>Bullish Zone</span>
        </div>
        <div className="flex items-center space-x-1">
          <div className="w-2 h-2 rounded-full bg-neon-red shadow-[0_0_6px_rgba(255,0,60,0.8)]" />
          <span>Bearish Zone</span>
        </div>
        <span className="text-gray-600">Hover markers for headline</span>
      </div>
    </div>
  );
};
