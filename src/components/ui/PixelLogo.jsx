import React from 'react';

/**
 * Stylized kinetic pixelated "A" emblem for Aether.
 * Diagonal pixel-staircase silhouette, aperture spark core, 3D stepped extrusion,
 * and floating dispersion pixels dissolving into "aether".
 */
export default function PixelLogo({ size = 26, className = '' }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      shapeRendering="crispEdges"
      className={className}
      aria-label="Aether logo"
    >
      {/* Hard 3D stepped extrusion */}
      <g fill="#091f61" transform="translate(0, 2)">
        <rect x="11" y="2" width="4" height="2" />
        <rect x="9" y="4" width="6" height="2" />
        <rect x="8" y="6" width="3" height="3" />
        <rect x="13" y="6" width="3" height="3" />
        <rect x="6" y="9" width="3" height="3" />
        <rect x="15" y="9" width="3" height="3" />
        <rect x="4" y="12" width="3" height="4" />
        <rect x="17" y="12" width="3" height="4" />
        <rect x="2" y="16" width="4" height="5" />
        <rect x="18" y="16" width="4" height="5" />
        <rect x="7" y="14" width="10" height="2" />
      </g>

      {/* Deep cobalt lower legs */}
      <g fill="#1c54e0">
        <rect x="4" y="12" width="3" height="4" />
        <rect x="17" y="12" width="3" height="4" />
        <rect x="2" y="16" width="4" height="5" />
        <rect x="18" y="16" width="4" height="5" />
      </g>

      {/* Primary electric blue stepped silhouette */}
      <g fill="#3578ff">
        <rect x="11" y="2" width="4" height="2" />
        <rect x="9" y="4" width="6" height="2" />
        <rect x="8" y="6" width="3" height="3" />
        <rect x="13" y="6" width="3" height="3" />
        <rect x="6" y="9" width="3" height="3" />
        <rect x="15" y="9" width="3" height="3" />
        <rect x="4" y="12" width="3" height="2" />
        <rect x="17" y="12" width="3" height="2" />
        <rect x="7" y="14" width="10" height="2" />
      </g>

      {/* Cyan/ice highlights */}
      <g fill="#73b8ff">
        <rect x="11" y="2" width="4" height="1" />
        <rect x="9" y="4" width="3" height="1" />
        <rect x="13" y="6" width="2" height="2" />
        <rect x="7" y="14" width="4" height="1" />
        <rect x="13" y="14" width="4" height="1" />
      </g>

      {/* Floating aether pixel-trail & center aperture spark */}
      <g fill="#ffffff">
        <rect x="16" y="1" width="2" height="2" />
        <rect x="19" y="3" width="1.5" height="1.5" />
        <rect x="17" y="5" width="1" height="1" />
        <rect x="11" y="10" width="2" height="2" />
        <rect x="10.5" y="13" width="3" height="1" />
      </g>
    </svg>
  );
}
