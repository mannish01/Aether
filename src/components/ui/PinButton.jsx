import React, { useRef, useState } from 'react';

/**
 * Interactive Pin / Spotlight / Magnetic button inspired by shadcn / 21st.dev motion primitives.
 */
export default function PinButton({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  onClick,
  ...rest
}) {
  const btnRef = useRef(null);
  const [spot, setSpot] = useState({ x: 50, y: 50, active: false });
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMove = (e) => {
    const el = btnRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * 100;
    const py = ((e.clientY - rect.top) / rect.height) * 100;
    const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.14;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.18;
    setSpot({ x: px, y: py, active: true });
    setOffset({ x: Math.max(-8, Math.min(8, dx)), y: Math.max(-6, Math.min(6, dy)) });
  };

  const handleLeave = () => {
    setSpot((s) => ({ ...s, active: false }));
    setOffset({ x: 0, y: 0 });
  };

  const sizeClass =
    size === 'lg'
      ? 'px-6 py-3.5 text-sm rounded-2xl'
      : size === 'sm'
      ? 'px-4 py-1.5 text-xs rounded-full'
      : 'px-5 py-2.5 text-sm rounded-xl';

  const variantClass =
    variant === 'primary'
      ? 'bg-[#2363f5] text-white border border-[#5f90ff]/50 shadow-[0_10px_35px_rgba(35,99,245,0.42)] hover:bg-[#2b6bff]'
      : variant === 'white'
      ? 'bg-white text-[#07090d] border border-white/80 shadow-[0_10px_30px_rgba(255,255,255,0.16)] hover:bg-[#eef3ff]'
      : 'bg-[#10151f]/80 text-white border border-white/15 hover:border-[#5f90ff]/60 backdrop-blur-md';

  return (
    <button
      ref={btnRef}
      onClick={onClick}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{
        transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
      }}
      className={`group relative overflow-hidden inline-flex items-center justify-center gap-2 font-semibold cursor-pointer transition-[transform,background-color,border-color,box-shadow] duration-200 ease-out active:scale-[0.97] ${sizeClass} ${variantClass} ${className}`}
      {...rest}
    >
      {/* Dynamic cursor spotlight */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: spot.active ? 1 : 0,
          background:
            variant === 'white'
              ? `radial-gradient(120px circle at ${spot.x}% ${spot.y}%, rgba(35,99,245,0.22), transparent 65%)`
              : `radial-gradient(120px circle at ${spot.x}% ${spot.y}%, rgba(255,255,255,0.28), transparent 65%)`,
        }}
      />

      {/* Animated shimmer sweep on hover */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/25 to-transparent skew-x-[-20deg] translate-x-[-100%] group-hover:translate-x-[380%] transition-transform duration-700 ease-out"
      />

      {/* Pin indicator dot */}
      {variant === 'primary' && (
        <span className="relative flex h-2 w-2 shrink-0">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white/75 opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-white" />
        </span>
      )}

      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
    </button>
  );
}
