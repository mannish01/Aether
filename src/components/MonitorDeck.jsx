import React, { useState, useEffect } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  ChevronLeft,
  ChevronRight,
  Grid,
  Repeat,
  MapPin,
} from 'lucide-react';
import ShotPreview from './ShotPreview.jsx';

function formatSmpte(sec) {
  const safe = Math.max(0, Number(sec) || 0);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const frames = Math.floor((safe % 1) * 30);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}:${String(frames).padStart(2, '0')}`;
}

export default function MonitorDeck({
  shot,
  preset,
  isPlaying,
  playTime,
  totalDuration,
  aspectRatio,
  onTogglePlay,
  onSeek,
  onPrevClip,
  onNextClip,
  musicEnabled,
  audioUrl,
  audioMuted,
}) {
  const [showSafeArea, setShowSafeArea] = useState(false);
  const [loop, setLoop] = useState(false);
  const [vuLevel, setVuLevel] = useState([0, 0]);

  useEffect(() => {
    const activeAudio = isPlaying && (musicEnabled || (audioUrl && !audioMuted));
    if (!activeAudio) {
      setVuLevel([0, 0]);
      return;
    }
    const id = setInterval(() => {
      setVuLevel([0.35 + Math.random() * 0.58, 0.3 + Math.random() * 0.62]);
    }, 95);
    return () => clearInterval(id);
  }, [isPlaying, musicEnabled, audioUrl, audioMuted]);

  const resLabel = aspectRatio === '9:16' ? '1080×1920' : '1920×1080';
  const bars = 8;

  return (
    <section className="flex flex-col min-h-0 overflow-hidden studio-stage-bg border-r border-[#1d222a]">
      {/* Slim Monitor Header */}
      <div className="h-8 px-3 border-b border-[#1a1f27] bg-[#101318] flex items-center justify-between text-[11px] shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-medium text-[#e4e4e7]">Preview</span>
          <span className="font-mono-tech text-[10px] text-[#71717a]">{resLabel}</span>
          {shot?.location && (
            <span className="hidden sm:inline-flex items-center gap-1 text-[10px] text-[#a1a1aa] px-1.5 py-0.5 rounded bg-[#181c22]">
              <MapPin className="w-2.5 h-2.5" style={{ color: preset.accent }} />
              {shot.location}
            </span>
          )}
        </div>
        <button
          onClick={() => setShowSafeArea((s) => !s)}
          title="Safe area guides"
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] cursor-pointer transition-colors"
          style={{
            backgroundColor: showSafeArea ? '#1d222a' : 'transparent',
            color: showSafeArea ? '#f4f4f5' : '#8e8e98',
          }}
        >
          <Grid className="w-3 h-3" /> Guides
        </button>
      </div>

      {/* Main Cinema Viewport */}
      <div className="flex-1 p-4 sm:p-6 flex items-center justify-center min-h-0 overflow-hidden">
        <div className="relative w-full max-w-3xl">
          <div className="relative rounded-xl overflow-hidden bg-[#09090b] shadow-[0_20px_50px_rgba(0,0,0,0.6)] ring-1 ring-white/[0.08]">
            <ShotPreview
              shot={shot}
              preset={preset}
              isPlaying={isPlaying}
              playTime={playTime}
              aspectRatio={aspectRatio}
            />
            {showSafeArea && (
              <div className="pointer-events-none absolute inset-0">
                <div className="absolute inset-[10%] border border-dashed border-white/35" />
                <div className="absolute inset-y-0 left-1/2 border-l border-white/15" />
                <div className="absolute inset-x-0 top-1/2 border-t border-white/15" />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Transport Bar */}
      <div className="h-12 px-3 border-t border-[#1d222a] bg-[#13161b] flex items-center justify-between gap-2 shrink-0 select-none">
        <div className="font-mono-tech text-xs tabular-nums text-[#e4e4e7] bg-[#0b0d10] border border-[#1d222a] px-2.5 py-1 rounded-md shrink-0">
          {formatSmpte(playTime)}
          <span className="text-[#5f5f6a]"> / {formatSmpte(totalDuration)}</span>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => onSeek(0)}
            title="Start"
            className="p-1.5 rounded-md hover:bg-[#181c22] text-[#a1a1aa] hover:text-white cursor-pointer"
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onPrevClip}
            title="Previous scene"
            className="p-1.5 rounded-md hover:bg-[#181c22] text-[#a1a1aa] hover:text-white cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onTogglePlay}
            title="Play / Pause (Space)"
            className="px-3.5 py-1.5 rounded-full cursor-pointer flex items-center gap-1.5 text-xs font-semibold transition-colors"
            style={{ backgroundColor: preset.accent, color: '#0b0d10' }}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{isPlaying ? 'Pause' : 'Play'}</span>
          </button>
          <button
            onClick={onNextClip}
            title="Next scene"
            className="p-1.5 rounded-md hover:bg-[#181c22] text-[#a1a1aa] hover:text-white cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onSeek(totalDuration)}
            title="End"
            className="p-1.5 rounded-md hover:bg-[#181c22] text-[#a1a1aa] hover:text-white cursor-pointer"
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setLoop((l) => !l)}
            title="Loop"
            className="hidden sm:inline-flex p-1.5 rounded-md cursor-pointer"
            style={{
              backgroundColor: loop ? '#1d222a' : 'transparent',
              color: loop ? '#f4f4f5' : '#71717a',
            }}
          >
            <Repeat className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="hidden md:flex flex-col gap-0.5 px-2 py-1 rounded-md bg-[#0b0d10] border border-[#1d222a] shrink-0" title="Audio level">
          {[0, 1].map((ch) => (
            <div key={ch} className="flex items-center gap-[2px]">
              <span className="text-[7px] font-mono-tech text-[#5f5f6a] w-2">{ch === 0 ? 'L' : 'R'}</span>
              {Array.from({ length: bars }).map((_, idx) => {
                const lit = vuLevel[ch] * bars > idx;
                const color = idx >= 7 ? '#ef4444' : idx >= 5 ? '#f59e0b' : '#22c55e';
                return (
                  <span
                    key={idx}
                    className="w-1.5 h-1.5 rounded-[1px] transition-colors duration-75"
                    style={{ backgroundColor: lit ? color : '#181c22' }}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
