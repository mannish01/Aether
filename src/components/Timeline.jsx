import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  Scissors,
  Plus,
  Copy,
  Trash2,
  Volume2,
  VolumeX,
  Music,
  Image,
  Map as MapIcon,
  Type,
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  ChevronRight,
  Flag,
  Video,
} from 'lucide-react';

function formatTimecode(sec) {
  const safe = Math.max(0, Number(sec) || 0);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const tenths = Math.floor((safe % 1) * 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

export default function Timeline({
  shots,
  selectedIdx,
  onSelectShot,
  playTime,
  totalDuration,
  isPlaying,
  onTogglePlay,
  onSeek,
  onSplit,
  onAddShot,
  onDuplicateShot,
  onDeleteShot,
  onReorderShot,
  onTrimShot,
  preset,
  audioUrl,
  audioMuted,
  onToggleAudioMute,
  audioVolume,
  onAudioVolumeChange,
  musicEnabled,
  onToggleMusic,
  musicVolume,
  onMusicVolumeChange,
  markers = [],
  onAddMarker,
  onRemoveMarker,
}) {
  const [pxPerSec, setPxPerSec] = useState(34);
  const [dragIdx, setDragIdx] = useState(null);
  const [dropIdx, setDropIdx] = useState(null);
  const [waveform, setWaveform] = useState([]);
  const [trimState, setTrimState] = useState(null);
  const scrollerRef = useRef(null);
  const rulerRef = useRef(null);

  const trackWidth = Math.max(680, Math.ceil((totalDuration + 2) * pxPerSec));

  // Decode real waveform peaks from uploaded voice-over
  useEffect(() => {
    if (!audioUrl) {
      setWaveform([]);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(audioUrl);
        const buf = await res.arrayBuffer();
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const decoded = await ctx.decodeAudioData(buf);
        const channel = decoded.getChannelData(0);
        const bars = 180;
        const blockSize = Math.max(1, Math.floor(channel.length / bars));
        const peaks = [];
        for (let i = 0; i < bars; i++) {
          let sum = 0;
          const start = i * blockSize;
          for (let j = 0; j < blockSize; j += 4) {
            sum += Math.abs(channel[start + j] || 0);
          }
          peaks.push(Math.min(1, (sum / (blockSize / 4)) * 2.4));
        }
        ctx.close().catch(() => {});
        if (!cancelled) setWaveform(peaks);
      } catch {
        if (!cancelled) setWaveform([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [audioUrl]);

  // Drag playhead on ruler
  const scrubFromClientX = useCallback(
    (clientX) => {
      const el = rulerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const x = Math.max(0, Math.min(trackWidth, clientX - rect.left));
      onSeek(Math.min(totalDuration, x / pxPerSec));
    },
    [onSeek, pxPerSec, totalDuration, trackWidth]
  );

  const startRulerScrub = (e) => {
    e.preventDefault();
    scrubFromClientX(e.clientX);
    const onMove = (ev) => scrubFromClientX(ev.clientX);
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Drag trim edge handle
  const startTrim = (e, idx, side) => {
    e.stopPropagation();
    e.preventDefault();
    const shot = shots[idx];
    if (!shot) return;
    const startX = e.clientX;
    const startDur = shot.end - shot.start;
    setTrimState({ idx, side, liveDur: startDur });

    const onMove = (ev) => {
      const dx = ev.clientX - startX;
      const deltaSec = (side === 'right' ? dx : -dx) / pxPerSec;
      const nextDur = Math.max(1.5, Math.min(30, Number((startDur + deltaSec).toFixed(1))));
      setTrimState({ idx, side, liveDur: nextDur });
    };

    const onUp = (ev) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      const dx = ev.clientX - startX;
      const deltaSec = (side === 'right' ? dx : -dx) / pxPerSec;
      const nextDur = Math.max(1.5, Math.min(30, Number((startDur + deltaSec).toFixed(1))));
      setTrimState(null);
      if (Math.abs(nextDur - startDur) >= 0.1) {
        onTrimShot(idx, nextDur);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Ruler ticks
  const tickStep = pxPerSec >= 55 ? 1 : pxPerSec >= 26 ? 2 : 5;
  const ticks = [];
  for (let t = 0; t <= Math.ceil(totalDuration + 2); t += tickStep) {
    ticks.push(t);
  }

  return (
    <div className="border-t border-white/[0.06] bg-[#0a0a0e] flex flex-col select-none shrink-0">
      {/* Timeline Toolbar */}
      <div className="h-10 px-3 border-b border-white/[0.05] flex items-center justify-between gap-2 overflow-x-auto bg-[#0d0d12]">
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => onSeek(0)}
            title="Jump to start"
            className="p-1.5 rounded hover:bg-[#1c1c21] text-[#b7b6b0] hover:text-[#eceae4] cursor-pointer"
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onSeek(Math.max(0, playTime - 0.1))}
            title="Step back 0.1s (←)"
            className="p-1 rounded hover:bg-[#1c1c21] text-[#b7b6b0] hover:text-[#eceae4] cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onTogglePlay}
            title="Play / Pause (Space)"
            className="w-7 h-7 rounded-full flex items-center justify-center cursor-pointer shrink-0"
            style={{ backgroundColor: preset.accent, color: '#0b0b0c' }}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
          </button>
          <button
            onClick={() => onSeek(Math.min(totalDuration, playTime + 0.1))}
            title="Step forward 0.1s (→)"
            className="p-1 rounded hover:bg-[#1c1c21] text-[#b7b6b0] hover:text-[#eceae4] cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>

          <span className="ml-1 text-[11px] font-mono-tech tabular-nums text-[#eceae4] bg-[#16161b] px-2 py-0.5 rounded border border-[#26262e]">
            {formatTimecode(playTime)} <span className="text-[#6f6f79]">/ {formatTimecode(totalDuration)}</span>
          </span>

          <div className="w-px h-5 bg-[#24242b] mx-1" />

          <button
            onClick={onAddMarker}
            title="Add marker at playhead (M)"
            className="p-1.5 rounded bg-[#16161b] border border-[#2a2a31] hover:border-[var(--accent)] text-[#b7b6b0] hover:text-[#eceae4] cursor-pointer"
          >
            <Flag className="w-3 h-3" />
          </button>

          <button
            onClick={onSplit}
            title="Split clip at playhead (S)"
            className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] bg-[#16161b] border border-[#2a2a31] hover:border-[var(--accent)] text-[#d8d6cf] cursor-pointer"
          >
            <Scissors className="w-3 h-3" /> Split
          </button>
          <button
            onClick={onAddShot}
            title="Add new clip"
            className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] bg-[#16161b] border border-[#2a2a31] hover:border-[var(--accent)] text-[#d8d6cf] cursor-pointer"
          >
            <Plus className="w-3 h-3" /> Clip
          </button>
          <button
            onClick={() => onDuplicateShot(selectedIdx)}
            title="Duplicate selected clip"
            className="p-1.5 rounded bg-[#16161b] border border-[#2a2a31] hover:border-[#44444f] text-[#b7b6b0] hover:text-[#eceae4] cursor-pointer"
          >
            <Copy className="w-3 h-3" />
          </button>
          <button
            onClick={() => onDeleteShot(selectedIdx)}
            title="Delete selected clip (Del)"
            className="p-1.5 rounded bg-[#16161b] border border-[#2a2a31] hover:border-red-500/50 text-[#b7b6b0] hover:text-red-400 cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => setPxPerSec((z) => Math.max(14, z - 8))}
            title="Zoom out timeline"
            className="p-1 rounded hover:bg-[#1c1c21] text-[#8b8b93] hover:text-[#eceae4] cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <input
            type="range"
            min={14}
            max={90}
            value={pxPerSec}
            onChange={(e) => setPxPerSec(Number(e.target.value))}
            className="w-20 cursor-pointer"
            style={{ accentColor: preset.accent }}
          />
          <button
            onClick={() => setPxPerSec((z) => Math.min(90, z + 8))}
            title="Zoom in timeline"
            className="p-1 rounded hover:bg-[#1c1c21] text-[#8b8b93] hover:text-[#eceae4] cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Track Headers + Scrollable Multi-Track Body */}
      <div className="flex min-h-0">
        {/* Sticky Left Track Labels */}
        <div className="w-16 sm:w-20 border-r border-white/[0.06] bg-[#0c0c10] shrink-0 flex flex-col">
          <div className="h-6 border-b border-white/[0.05] px-2 flex items-center justify-center text-[8px] font-mono-tech uppercase tracking-widest text-[#555562]">
            Track
          </div>
          <div className="h-14 border-b border-white/[0.05] flex items-center justify-center gap-1 text-[10px] font-mono-tech text-[#c7c6ce]" title="Video track">
            <Image className="w-3 h-3 shrink-0" style={{ color: preset.accent }} />
            <span>V1</span>
          </div>
          <div className="h-7 border-b border-white/[0.05] flex items-center justify-center gap-1 text-[10px] font-mono-tech text-[#7d7d8a]" title="Captions track">
            <Type className="w-3 h-3 shrink-0" />
            <span>T1</span>
          </div>
          <div className="h-9 border-b border-white/[0.05] px-1.5 flex items-center justify-center gap-1 text-[10px] font-mono-tech text-[#7d7d8a]" title="Voice-over track">
            <span>A1</span>
            <button
              onClick={onToggleAudioMute}
              title={audioMuted ? 'Unmute' : 'Mute'}
              className="hover:text-white cursor-pointer"
            >
              {audioMuted ? <VolumeX className="w-3 h-3 text-red-400" /> : <Volume2 className="w-3 h-3" />}
            </button>
          </div>
          <div className="h-8 px-1.5 flex items-center justify-center gap-1 text-[10px] font-mono-tech text-[#7d7d8a]" title="Ambient score">
            <button
              onClick={onToggleMusic}
              title={musicEnabled ? 'Mute score' : 'Enable score'}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] cursor-pointer transition-colors"
              style={{
                backgroundColor: musicEnabled ? preset.accentDim : 'rgba(255,255,255,0.04)',
                color: musicEnabled ? preset.accent : '#666673',
              }}
            >
              <Music className="w-2.5 h-2.5" />
              <span>{musicEnabled ? 'ON' : 'OFF'}</span>
            </button>
          </div>
        </div>

        {/* Scrollable Tracks */}
        <div ref={scrollerRef} className="flex-1 overflow-x-auto overflow-y-hidden relative">
          <div style={{ width: trackWidth }} className="relative">
            {/* Playhead Line */}
            <div
              className="absolute top-0 bottom-0 w-[2px] z-20 pointer-events-none"
              style={{ left: playTime * pxPerSec, backgroundColor: preset.accent }}
            >
              <div
                className="w-2.5 h-2.5 -ml-[4px] rotate-45 -mt-1"
                style={{ backgroundColor: preset.accent }}
              />
            </div>

            {/* Ruler */}
            <div
              ref={rulerRef}
              onPointerDown={startRulerScrub}
              className="h-6 border-b border-[#202026] bg-[#121216] relative cursor-ew-resize"
            >
              {ticks.map((t) => (
                <div
                  key={t}
                  className="absolute top-0 bottom-0 border-l border-[#2a2a33] pl-1 flex items-end pb-0.5 text-[9px] font-mono-tech text-[#6f6f79]"
                  style={{ left: t * pxPerSec }}
                >
                  {t}s
                </div>
              ))}
              {markers.map((m) => (
                <button
                  key={m.id}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onSeek(m.time);
                  }}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    onRemoveMarker?.(m.id);
                  }}
                  title={`${m.label} (${m.time.toFixed(1)}s) — click to jump, double-click to remove`}
                  style={{ left: m.time * pxPerSec - 5 }}
                  className="absolute top-0.5 z-30 text-amber-400 hover:scale-125 transition-transform cursor-pointer"
                >
                  <Flag className="w-3 h-3 fill-current" />
                </button>
              ))}
            </div>

            {/* V1 Video Track */}
            <div className="h-14 border-b border-[#202026] relative bg-[#0c0c0f]">
              {shots.map((shot, idx) => {
                const dur = trimState?.idx === idx ? trimState.liveDur : shot.end - shot.start;
                const width = Math.max(28, dur * pxPerSec);
                const left = shot.start * pxPerSec;
                const active = idx === selectedIdx;
                const isDropTarget = dropIdx === idx && dragIdx !== null && dragIdx !== idx;
                const Icon = shot.type === 'video' ? Video : shot.type === 'map' ? MapIcon : shot.type === 'title_card' ? Type : Image;

                return (
                  <div
                    key={shot.id}
                    draggable
                    onDragStart={() => setDragIdx(idx)}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDropIdx(idx);
                    }}
                    onDragLeave={() => setDropIdx(null)}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (dragIdx !== null && dragIdx !== idx) onReorderShot(dragIdx, idx);
                      setDragIdx(null);
                      setDropIdx(null);
                    }}
                    onDragEnd={() => {
                      setDragIdx(null);
                      setDropIdx(null);
                    }}
                    onClick={() => {
                      onSelectShot(idx);
                      onSeek(shot.start);
                    }}
                    style={{
                      left,
                      width: width - 2,
                      borderColor: isDropTarget ? '#ffffff' : active ? preset.accent : '#2e2e38',
                    }}
                    className={`absolute top-1.5 bottom-1.5 rounded-md border overflow-hidden cursor-grab active:cursor-grabbing group ${
                      shot.type === 'map'
                        ? 'bg-[#1a2633]'
                        : shot.type === 'title_card'
                        ? 'bg-[#201c28]'
                        : 'bg-[#19191f]'
                    }`}
                  >
                    {/* Thumbnail background */}
                    {shot.type === 'photo' && shot.imageUrl && (
                      <img
                        src={shot.imageUrl}
                        alt=""
                        draggable={false}
                        className="absolute inset-0 w-full h-full object-cover opacity-45 pointer-events-none"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/45 to-black/70 pointer-events-none" />

                    {/* Content */}
                    <div className="relative z-10 h-full px-2 py-1 flex flex-col justify-between pointer-events-none">
                      <div className="flex items-center justify-between gap-1 text-[9px] font-mono-tech">
                        <span className="inline-flex items-center gap-1 truncate" style={{ color: active ? preset.accent : '#eceae4' }}>
                          <Icon className="w-2.5 h-2.5 shrink-0" />
                          {String(idx + 1).padStart(2, '0')} {shot.subtitle || shot.type}
                        </span>
                        <span className="text-white/70 shrink-0">{dur.toFixed(1)}s</span>
                      </div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[9px] text-white/65 truncate">{shot.text}</span>
                        <div className="flex items-center gap-0.5 shrink-0">
                          {shot.speed && shot.speed !== 1 && (
                            <span className="px-1 rounded bg-white/15 text-[8px] font-mono-tech text-amber-300">
                              {shot.speed}x
                            </span>
                          )}
                          {shot.transition === 'fade' && (
                            <span className="px-1 rounded bg-white/15 text-[8px] font-mono-tech text-white/80">
                              F
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Left & Right Trim Handles */}
                    <div
                      onPointerDown={(e) => startTrim(e, idx, 'left')}
                      title="Drag to trim clip duration"
                      className="absolute left-0 top-0 bottom-0 w-1.5 cursor-col-resize bg-transparent group-hover:bg-white/25 z-20"
                    />
                    <div
                      onPointerDown={(e) => startTrim(e, idx, 'right')}
                      title="Drag to trim clip duration"
                      className="absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize bg-transparent group-hover:bg-white/35 z-20"
                    />
                  </div>
                );
              })}
            </div>

            {/* C1 Caption Track */}
            <div className="h-7 border-b border-[#202026] relative bg-[#0f0f13]">
              {shots.map((shot, idx) => {
                if (shot.hideCaption) return null;
                const width = Math.max(20, (shot.end - shot.start) * pxPerSec - 2);
                return (
                  <div
                    key={`${shot.id}-cap`}
                    onClick={() => {
                      onSelectShot(idx);
                      onSeek(shot.start);
                    }}
                    style={{ left: shot.start * pxPerSec, width }}
                    className="absolute top-1 bottom-1 rounded bg-[#23232c] border border-[#343441] px-1.5 flex items-center text-[9px] text-[#c7c6be] truncate cursor-pointer hover:border-[#4b4b5c]"
                  >
                    {shot.text}
                  </div>
                );
              })}
            </div>

            {/* A1 Voice-Over Waveform Track */}
            <div className="h-9 border-b border-[#202026] relative bg-[#0d0e11] flex items-center">
              {audioUrl ? (
                <div
                  className="h-7 rounded mx-0.5 flex items-center gap-[2px] px-1.5 overflow-hidden border border-[#2c443b] bg-[#14201c]"
                  style={{ width: Math.min(trackWidth, Math.max(120, totalDuration * pxPerSec)), opacity: audioMuted ? 0.3 : 1 }}
                >
                  {(waveform.length ? waveform : Array.from({ length: 80 }, () => 0.35)).map((peak, i) => (
                    <span
                      key={i}
                      className="w-[2px] rounded-full bg-emerald-400/75 shrink-0"
                      style={{ height: `${Math.max(16, Math.round(peak * 95))}%` }}
                    />
                  ))}
                </div>
              ) : (
                <div className="px-3 text-[9.5px] font-mono-tech text-[#444450]">
                  No audio
                </div>
              )}
              {audioUrl && (
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={audioVolume}
                  onChange={(e) => onAudioVolumeChange(Number(e.target.value))}
                  title={`Voice-over volume: ${Math.round(audioVolume * 100)}%`}
                  className="absolute right-2 w-16 opacity-60 hover:opacity-100 cursor-pointer"
                  style={{ accentColor: '#34d399' }}
                />
              )}
            </div>

            {/* M1 Ambient Music Track */}
            <div className="h-8 relative bg-[#0b0b0e] flex items-center">
              {musicEnabled ? (
                <div
                  className="h-5 rounded px-2 flex items-center justify-between text-[9px] font-mono-tech border"
                  style={{
                    width: Math.max(100, totalDuration * pxPerSec),
                    borderColor: `${preset.accent}55`,
                    backgroundColor: preset.accentDim,
                    color: preset.accent,
                  }}
                >
                  <span className="truncate">Synthesized Ambient Score · {preset.name}</span>
                  <input
                    type="range"
                    min={0}
                    max={0.6}
                    step={0.02}
                    value={musicVolume}
                    onChange={(e) => onMusicVolumeChange(Number(e.target.value))}
                    title={`Music volume: ${Math.round(musicVolume * 100)}%`}
                    className="w-16 cursor-pointer"
                    style={{ accentColor: preset.accent }}
                  />
                </div>
              ) : (
                <span className="px-3 text-[9.5px] font-mono-tech text-[#444450]">
                  Score off
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
