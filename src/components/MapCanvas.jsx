import React from 'react';

// Convert lon/lat [-180..180, -60..80] to clean SVG coordinates [0..800, 0..450]
function project([lon, lat]) {
  const x = ((lon + 180) / 360) * 800;
  const y = ((82 - lat) / 142) * 450;
  return [x, y];
}

// Stylized minimal continental silhouettes for crisp offline documentary maps
const LAND_POLYGONS = [
  // North America
  'M80,105 L165,85 L220,120 L215,170 L175,205 L155,250 L130,225 L95,180 Z',
  // South America
  'M175,255 L225,270 L255,330 L215,415 L185,395 L170,315 Z',
  // Europe
  'M365,105 L445,95 L465,135 L435,165 L395,175 L368,155 Z',
  // Africa
  'M372,185 L445,185 L478,245 L445,355 L408,362 L385,285 L360,235 Z',
  // Asia
  'M455,90 L645,82 L710,145 L665,220 L590,255 L525,245 L475,210 L460,150 Z',
  // Australia
  'M610,315 L695,310 L710,365 L645,380 L615,355 Z',
];

export default function MapCanvas({ shot, preset }) {
  const target = shot.coords || [2.35, 48.86];
  const [tx, ty] = project(target);
  const from = shot.routeFrom ? project(shot.routeFrom) : null;

  // Frame camera zoom nicely around the target region
  const viewW = 280;
  const viewH = 157.5;
  const minX = Math.max(0, Math.min(800 - viewW, tx - viewW / 2));
  const minY = Math.max(0, Math.min(450 - viewH, ty - viewH / 2));

  return (
    <div
      className="relative w-full h-full overflow-hidden"
      style={{ backgroundColor: preset.mapWater }}
    >
      <svg
        viewBox={`${minX} ${minY} ${viewW} ${viewH}`}
        className="w-full h-full block transition-all duration-700"
        preserveAspectRatio="xMidYMid slice"
      >
        {/* Subtle graticule grid */}
        <defs>
          <pattern id="aether-grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path
              d="M 20 0 L 0 0 0 20"
              fill="none"
              stroke={preset.mapBorder}
              strokeWidth="0.35"
              opacity="0.35"
            />
          </pattern>
        </defs>
        <rect x="0" y="0" width="800" height="450" fill="url(#aether-grid)" />

        {/* Continents */}
        {LAND_POLYGONS.map((d, idx) => (
          <path
            key={idx}
            d={d}
            fill={preset.mapLand}
            stroke={preset.mapBorder}
            strokeWidth="1.2"
          />
        ))}

        {/* Route arc if transitioning from a previous location */}
        {from && (
          <path
            d={`M ${from[0]} ${from[1]} Q ${(from[0] + tx) / 2} ${Math.min(from[1], ty) - 24} ${tx} ${ty}`}
            fill="none"
            stroke={preset.mapPin}
            strokeWidth="1.6"
            strokeDasharray="4 3"
            opacity="0.88"
          />
        )}

        {/* Pulsing pin ring */}
        <circle
          cx={tx}
          cy={ty}
          r="9"
          fill="none"
          stroke={preset.mapPin}
          strokeWidth="1.4"
          className="animate-map-pulse"
        />
        <circle cx={tx} cy={ty} r="4.2" fill={preset.mapPin} />
        <circle cx={tx} cy={ty} r="1.6" fill="#ffffff" />

        {/* Location label */}
        {shot.location && (
          <g transform={`translate(${tx + 8}, ${ty - 6})`}>
            <rect
              x="0"
              y="-10"
              width={Math.max(46, shot.location.length * 5.2 + 12)}
              height="15"
              rx="3"
              fill="rgba(10,10,12,0.82)"
              stroke={preset.mapPin}
              strokeWidth="0.6"
            />
            <text
              x="6"
              y="0.5"
              fill="#eceae4"
              fontSize="7.5"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="600"
            >
              {shot.location.toUpperCase()}
            </text>
          </g>
        )}
      </svg>

      {/* Coordinate stamp */}
      <div className="absolute top-3 left-3 px-2 py-1 rounded bg-black/60 border border-white/10 font-mono-tech text-[10px] tracking-widest text-white/75">
        {Math.abs(target[1]).toFixed(2)}°{target[1] >= 0 ? 'N' : 'S'} · {Math.abs(target[0]).toFixed(2)}°{target[0] >= 0 ? 'E' : 'W'}
      </div>
    </div>
  );
}
