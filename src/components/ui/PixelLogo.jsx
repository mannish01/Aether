import React from 'react';

/**
 * Bold pixelated 3D "A" logo mark for Aether.
 */
export default function PixelLogo({ size = 22, className = '' }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 16 16"
      width={size}
      height={size}
      shapeRendering="crispEdges"
      className={className}
      aria-label="Aether logo"
    >
      {/* Hard 3D bottom extrusion */}
      <g fill="#0c2c7a">
        <rect x="4" y="2" width="8" height="2" />
        <rect x="2" y="4" width="12" height="2" />
        <rect x="2" y="6" width="4" height="4" />
        <rect x="10" y="6" width="4" height="4" />
        <rect x="2" y="8" width="12" height="4" />
        <rect x="2" y="12" width="4" height="4" />
        <rect x="10" y="12" width="4" height="4" />
      </g>
      {/* Primary bold cobalt pixel A */}
      <g fill="#3b7bff">
        <rect x="4" y="0" width="8" height="2" />
        <rect x="2" y="2" width="12" height="2" />
        <rect x="2" y="4" width="4" height="10" />
        <rect x="10" y="4" width="4" height="10" />
        <rect x="2" y="8" width="12" height="3" />
      </g>
      {/* Top white/ice specular pixels */}
      <g fill="#dbe8ff">
        <rect x="4" y="0" width="8" height="1" />
        <rect x="2" y="2" width="2" height="1" />
        <rect x="12" y="2" width="2" height="1" />
        <rect x="6" y="8" width="4" height="1" />
      </g>
    </svg>
  );
}
