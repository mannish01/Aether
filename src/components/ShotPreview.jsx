import React from 'react';
import { ImageOff } from 'lucide-react';
import MapCanvas from './MapCanvas.jsx';

export default function ShotPreview({ shot, preset, isPlaying }) {
  if (!shot) {
    return (
      <div className="w-full aspect-video rounded-xl bg-[#111114] border border-[#2a2a31] flex items-center justify-center text-sm text-[#8b8b93]">
        Generate or select a shot to preview
      </div>
    );
  }

  const duration = Math.max(2, (shot.end || 5) - (shot.start || 0));
  const motionClass =
    isPlaying && shot.motion && shot.motion !== 'static'
      ? `animate-kb-${shot.motion}`
      : '';

  return (
    <div
      className="relative w-full aspect-video rounded-xl overflow-hidden border border-[#2a2a31] select-none"
      style={{ backgroundColor: preset.bg }}
    >
      {/* Visual Layer */}
      {shot.type === 'map' ? (
        <div
          key={`${shot.id}-map-${isPlaying}`}
          className={`w-full h-full ${motionClass}`}
          style={{ animationDuration: `${duration}s` }}
        >
          <MapCanvas shot={shot} preset={preset} />
        </div>
      ) : shot.type === 'title_card' ? (
        <div className="w-full h-full flex flex-col items-center justify-center px-8 text-center bg-gradient-to-b from-[#16161a] to-[#08080a]">
          <div
            className="text-[11px] font-mono-tech uppercase tracking-[0.35em] mb-3"
            style={{ color: preset.accent }}
          >
            {shot.subtitle || 'CHAPTER'}
          </div>
          <h3 className="font-serif-display text-3xl sm:text-5xl text-[#eceae4] leading-tight max-w-2xl">
            {shot.text}
          </h3>
        </div>
      ) : shot.imageUrl ? (
        <img
          key={`${shot.id}-${shot.imageUrl}-${isPlaying}`}
          src={shot.imageUrl}
          alt={shot.query}
          className={`w-full h-full object-cover ${motionClass}`}
          style={{
            filter: preset.filter,
            animationDuration: `${duration}s`,
          }}
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-[#141418] text-[#8b8b93]">
          <ImageOff className="w-7 h-7 opacity-40" />
          <span className="text-xs font-mono-tech">no image yet · &ldquo;{shot.query}&rdquo;</span>
        </div>
      )}

      {/* Vignette & subtle film grain */}
      <div className="absolute inset-0 pointer-events-none" style={{ background: preset.vignette }} />
      <div className="absolute inset-0 pointer-events-none film-grain opacity-60" />

      {/* Top-right style subtitle tag */}
      {shot.type !== 'title_card' && shot.subtitle && (
        <div
          className="absolute top-3 right-3 px-2.5 py-1 rounded bg-black/65 border text-[10px] font-mono-tech tracking-[0.2em] uppercase"
          style={{ borderColor: preset.accent, color: preset.accent }}
        >
          {shot.subtitle}
        </div>
      )}

      {/* Bottom synced caption */}
      {shot.type !== 'title_card' && (
        <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6 bg-gradient-to-t from-black/90 via-black/45 to-transparent flex justify-center">
          <p
            className={`${preset.captionClass} text-center text-[#eceae4] max-w-[90%] leading-snug drop-shadow`}
          >
            {shot.text}
          </p>
        </div>
      )}

      {/* Small shot badge */}
      <div className="absolute bottom-2.5 left-3 text-[9px] font-mono-tech uppercase tracking-widest text-white/45">
        {shot.id.replace('_', ' ')} · {shot.start.toFixed(1)}s–{shot.end.toFixed(1)}s
      </div>
    </div>
  );
}
