import React, { useRef, useEffect } from 'react';
import { ImageOff } from 'lucide-react';
import MapCanvas from './MapCanvas.jsx';

export function buildFilterString(presetFilter, grade) {
  if (!grade) return presetFilter || 'none';
  const parts = [];
  if (presetFilter) parts.push(presetFilter);
  const b = grade.brightness ?? 100;
  const c = grade.contrast ?? 100;
  const s = grade.saturation ?? 100;
  const sep = grade.sepia ?? 0;
  const hue = grade.hue ?? 0;
  const blur = grade.blur ?? 0;
  if (b !== 100) parts.push(`brightness(${b}%)`);
  if (c !== 100) parts.push(`contrast(${c}%)`);
  if (s !== 100) parts.push(`saturate(${s}%)`);
  if (sep > 0) parts.push(`sepia(${sep}%)`);
  if (hue !== 0) parts.push(`hue-rotate(${hue}deg)`);
  if (blur > 0) parts.push(`blur(${blur}px)`);
  return parts.length ? parts.join(' ') : 'none';
}

export function buildTransformString(transform) {
  if (!transform) return undefined;
  const scale = (transform.scale ?? 100) / 100;
  const x = transform.x ?? 0;
  const y = transform.y ?? 0;
  const rot = transform.rotation ?? 0;
  if (scale === 1 && x === 0 && y === 0 && rot === 0) return undefined;
  return `translate(${x}%, ${y}%) scale(${scale}) rotate(${rot}deg)`;
}

export default function ShotPreview({
  shot,
  preset,
  isPlaying,
  playTime = 0,
  aspectRatio = '16:9',
}) {
  const videoRef = useRef(null);
  const isVertical = aspectRatio === '9:16';

  const duration = Math.max(1.5, (shot?.end || 5) - (shot?.start || 0));
  const localTime = Math.max(0, playTime - (shot?.start || 0));
  const speed = shot?.speed ?? 1;

  // Keep local <video> clips in sync with playhead & speed
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || shot?.type !== 'video') return;
    vid.playbackRate = speed;
    vid.muted = Boolean(shot.muted);
    const targetTime = localTime * speed;
    if (Math.abs(vid.currentTime - targetTime) > 0.25) {
      vid.currentTime = targetTime;
    }
    if (isPlaying) {
      vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  }, [isPlaying, localTime, speed, shot?.type, shot?.muted, shot?.videoUrl]);

  if (!shot) {
    return (
      <div
        className={`w-full ${isVertical ? 'max-w-[300px] aspect-[9/16] mx-auto' : 'aspect-video'} rounded-xl bg-[#111114] border border-[#2a2a31] flex items-center justify-center text-sm text-[#8b8b93]`}
      >
        Generate or select a clip to preview
      </div>
    );
  }

  const localProgress = Math.max(0, Math.min(1, localTime / duration));
  const words = String(shot.text || '').split(/\s+/).filter(Boolean);
  const activeWordIdx =
    isPlaying && words.length > 0 ? Math.min(words.length - 1, Math.floor(localProgress * words.length)) : -1;

  const motionClass =
    isPlaying && shot.motion && shot.motion !== 'static' && shot.type !== 'video' ? `animate-kb-${shot.motion}` : '';

  const combinedFilter = buildFilterString(preset.filter, shot.grade);
  const transformStr = buildTransformString(shot.transform);
  const layerOpacity = (shot.transform?.opacity ?? 100) / 100;

  let fadeOpacity = 1;
  if (shot.transition === 'fade' && isPlaying) {
    const fadeEdge = Math.min(0.18, 0.55 / duration);
    if (localProgress < fadeEdge) fadeOpacity = localProgress / fadeEdge;
    else if (localProgress > 1 - fadeEdge) fadeOpacity = (1 - localProgress) / fadeEdge;
  }

  const captionPosClass =
    shot.captionPosition === 'top'
      ? 'top-0 bg-gradient-to-b from-black/85 via-black/40 to-transparent items-start'
      : shot.captionPosition === 'center'
      ? 'inset-0 items-center bg-black/25'
      : 'bottom-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent items-end';

  return (
    <div
      className={`relative w-full ${
        isVertical ? 'max-w-[300px] aspect-[9/16] mx-auto' : 'aspect-video'
      } rounded-xl overflow-hidden border border-[#2a2a31] select-none shadow-2xl transition-all duration-300`}
      style={{ backgroundColor: preset.bg }}
    >
      {/* Visual Layer with Transform + Fade */}
      <div
        className="w-full h-full"
        style={{
          opacity: Math.max(0, Math.min(1, fadeOpacity * layerOpacity)),
          transform: transformStr,
          transformOrigin: 'center',
        }}
      >
        {shot.type === 'video' && (shot.videoUrl || shot.imageUrl) ? (
          <video
            ref={videoRef}
            src={shot.videoUrl || shot.imageUrl}
            playsInline
            loop
            className="w-full h-full object-cover"
            style={{ filter: combinedFilter }}
          />
        ) : shot.type === 'map' ? (
          <div
            key={`${shot.id}-map-${isPlaying}`}
            className={`w-full h-full ${motionClass}`}
            style={{ animationDuration: `${duration}s`, filter: shot.grade ? buildFilterString('', shot.grade) : undefined }}
          >
            <MapCanvas shot={shot} preset={preset} />
          </div>
        ) : shot.type === 'title_card' ? (
          <div className="w-full h-full flex flex-col items-center justify-center px-6 text-center bg-gradient-to-b from-[#16161a] to-[#08080a]">
            <div
              className="text-[11px] font-mono-tech uppercase tracking-[0.35em] mb-3"
              style={{ color: preset.accent }}
            >
              {shot.subtitle || 'CHAPTER'}
            </div>
            <h3
              className={`font-serif-display ${
                isVertical ? 'text-3xl' : 'text-3xl sm:text-5xl'
              } text-[#eceae4] leading-tight max-w-2xl`}
            >
              {shot.text}
            </h3>
          </div>
        ) : shot.imageUrl ? (
          <img
            key={`${shot.id}-${shot.imageUrl}-${isPlaying}`}
            src={shot.imageUrl}
            alt={shot.query}
            crossOrigin="anonymous"
            className={`w-full h-full object-cover ${motionClass}`}
            style={{
              filter: combinedFilter,
              animationDuration: `${duration}s`,
            }}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-[#141418] text-[#8b8b93] px-4 text-center">
            <ImageOff className="w-7 h-7 opacity-40" />
            <span className="text-xs font-mono-tech">no media yet · &ldquo;{shot.query}&rdquo;</span>
          </div>
        )}
      </div>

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

      {/* Synced Caption Overlay */}
      {shot.type !== 'title_card' && !shot.hideCaption && (
        <div className={`absolute inset-x-0 p-4 sm:p-5 flex justify-center pointer-events-none ${captionPosClass}`}>
          <p
            className={`${preset.captionClass} ${
              isVertical ? '!text-lg' : ''
            } text-center text-[#eceae4] max-w-[92%] leading-snug drop-shadow`}
          >
            {activeWordIdx >= 0
              ? words.map((word, idx) => (
                  <span
                    key={idx}
                    style={{
                      color:
                        idx === activeWordIdx
                          ? preset.accent
                          : idx < activeWordIdx
                          ? '#eceae4'
                          : 'rgba(236,234,228,0.62)',
                      transition: 'color 120ms linear',
                    }}
                  >
                    {word}
                    {idx < words.length - 1 ? ' ' : ''}
                  </span>
                ))
              : shot.text}
          </p>
        </div>
      )}

      {/* Small shot badge */}
      <div className="absolute bottom-2.5 left-3 text-[9px] font-mono-tech uppercase tracking-widest text-white/45">
        {shot.id.replace('_', ' ')} · {shot.start.toFixed(1)}s–{shot.end.toFixed(1)}s
        {speed !== 1 ? ` · ${speed}x` : ''}
      </div>

      {/* Shot progress hairline */}
      <div className="absolute inset-x-0 bottom-0 h-[2px] bg-white/10 pointer-events-none">
        <div
          className="h-full transition-[width] duration-75"
          style={{ width: `${localProgress * 100}%`, backgroundColor: preset.accent }}
        />
      </div>
    </div>
  );
}
