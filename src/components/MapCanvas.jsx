import React from 'react';

// Convert lon/lat [-180..180, -60..82] to clean SVG coordinates [0..800, 0..450]
export function projectGeo([lon, lat]) {
  const x = ((lon + 180) / 360) * 800;
  const y = ((82 - lat) / 142) * 450;
  return [x, y];
}

// Higher-detail stylized continental silhouettes for crisp offline documentary maps
export const LAND_POLYGONS = [
  // North America
  'M62,78 L112,68 L175,62 L238,76 L248,108 L225,134 L214,162 L195,186 L186,214 L168,236 L152,248 L138,230 L122,202 L98,176 L80,142 L68,112 Z',
  // Greenland
  'M260,36 L312,32 L322,64 L288,82 L262,64 Z',
  // South America
  'M178,248 L216,256 L248,284 L262,318 L244,358 L220,398 L202,422 L188,402 L184,364 L172,324 L166,282 Z',
  // Europe
  'M358,128 L374,108 L398,94 L434,88 L458,102 L462,130 L446,154 L424,166 L402,168 L382,174 L366,162 L354,146 Z',
  // UK & Ireland
  'M346,118 L358,114 L362,130 L348,134 Z',
  // Africa
  'M364,186 L404,178 L442,182 L468,204 L486,238 L472,276 L458,318 L438,358 L414,364 L396,330 L386,286 L362,258 L350,224 Z',
  // Madagascar
  'M480,318 L490,314 L492,340 L482,344 Z',
  // Asia
  'M454,84 L528,68 L616,66 L694,80 L728,112 L714,148 L684,180 L666,216 L632,238 L596,248 L568,236 L546,248 L522,236 L496,218 L472,202 L456,174 L448,140 Z',
  // Japan
  'M704,144 L718,136 L724,154 L712,166 Z',
  // SE Asia islands
  'M612,262 L646,260 L662,274 L630,278 Z',
  // Australia
  'M612,318 L660,308 L702,322 L712,356 L686,382 L642,380 L614,358 Z',
  // New Zealand
  'M734,376 L744,370 L748,390 L736,396 Z',
];

export default function MapCanvas({ shot, preset }) {
  const target = shot.coords || [2.35, 48.86];
  const [tx, ty] = projectGeo(target);
  const from = shot.routeFrom ? projectGeo(shot.routeFrom) : null;

  // Frame camera zoom nicely around the target region (or midpoint when showing a route)
  const viewW = from ? 320 : 260;
  const viewH = viewW * (9 / 16);
  const centerX = from ? (tx + from[0]) / 2 : tx;
  const centerY = from ? (ty + from[1]) / 2 : ty;
  const minX = Math.max(0, Math.min(800 - viewW, centerX - viewW / 2));
  const minY = Math.max(0, Math.min(450 - viewH, centerY - viewH / 2));

  const labelText = (shot.location || '').toUpperCase();
  const labelW = Math.max(52, labelText.length * 5.2 + 14);
  const labelOffsetX = tx + 10 + labelW > minX + viewW ? -(labelW + 10) : 10;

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
        <defs>
          <pattern id="aether-grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path
              d="M 20 0 L 0 0 0 20"
              fill="none"
              stroke={preset.mapBorder}
              strokeWidth="0.35"
              opacity="0.32"
            />
          </pattern>
          <filter id="aether-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="2.5" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <rect x="0" y="0" width="800" height="450" fill="url(#aether-grid)" />

        {/* Subtle landmass shadow + continent polygons */}
        {LAND_POLYGONS.map((d, idx) => (
          <path
            key={idx}
            d={d}
            fill={preset.mapLand}
            stroke={preset.mapBorder}
            strokeWidth="1.05"
            strokeLinejoin="round"
          />
        ))}

        {/* Route arc if transitioning from a previous location */}
        {from && (
          <g>
            <path
              d={`M ${from[0]} ${from[1]} Q ${(from[0] + tx) / 2} ${Math.min(from[1], ty) - 26} ${tx} ${ty}`}
              fill="none"
              stroke={preset.mapPin}
              strokeWidth="1.8"
              strokeDasharray="4 3"
              opacity="0.92"
              filter="url(#aether-glow)"
            />
            <circle cx={from[0]} cy={from[1]} r="2.6" fill={preset.mapPin} opacity="0.7" />
          </g>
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
        <circle cx={tx} cy={ty} r="4.2" fill={preset.mapPin} filter="url(#aether-glow)" />
        <circle cx={tx} cy={ty} r="1.6" fill="#ffffff" />

        {/* Location label */}
        {labelText && (
          <g transform={`translate(${tx + labelOffsetX}, ${ty - 7})`}>
            <rect
              x="0"
              y="-10"
              width={labelW}
              height="15"
              rx="3"
              fill="rgba(10,10,12,0.86)"
              stroke={preset.mapPin}
              strokeWidth="0.65"
            />
            <text
              x="7"
              y="0.5"
              fill="#eceae4"
              fontSize="7.2"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="600"
              letterSpacing="0.06em"
            >
              {labelText}
            </text>
          </g>
        )}
      </svg>

      {/* Coordinate stamp */}
      <div className="absolute top-3 left-3 px-2 py-1 rounded bg-black/65 border border-white/10 font-mono-tech text-[10px] tracking-widest text-white/80">
        {Math.abs(target[1]).toFixed(2)}°{target[1] >= 0 ? 'N' : 'S'} · {Math.abs(target[0]).toFixed(2)}°{target[0] >= 0 ? 'E' : 'W'}
      </div>

      {/* Minimal North Indicator */}
      <div className="absolute bottom-3 right-3 w-7 h-7 rounded-full bg-black/55 border border-white/15 flex items-center justify-center font-mono-tech text-[9px] text-white/70">
        N↑
      </div>
    </div>
  );
}
