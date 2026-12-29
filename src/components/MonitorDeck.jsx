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
} from 'lucide-react';
import ShotPreview from './ShotPreview.jsx';

function formatSmpte(sec) {
  const safe = Math.max(0, Number(sec) || 0);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const frames = Math.floor((safe % 1) * 30);
  return `00:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}:${String(frames).padStart(2, '0')}`;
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

  // Subtle animated stereo VU meter during playback
  useEffect(() => {
    const activeAudio = isPlaying && (musicEnabled || (audioUrl && !audioMuted));
    if (!activeAudio) {
      setVuLevel([0, 0]);
      return;
    }
    const id = setInterval(() => {
      setVuLevel([
        0.35 + Math.random() * 0.58,
        0.3 + Math.random() * 0.62,
      ]);
    }, 95);
    return () => clearInterval(id);
  }, [isPlaying, musicEnabled, audioUrl, audioMuted]);

  const resLabel = aspectRatio === '9:16' ? '1080×1920' : '1920×1080';
  const bars = 10;

  return (
    <section className="flex flex-col min-h-0 overflow-hidden studio-stage-bg border-r border-[#cfc8ba]">
      {/* Program Monitor Top Header Strip */}
      <div className="h-7 px-3 border-b border-[#cfc8ba] bg-[#f9f7f3] flex items-center justify-between text-[11px] shrink-0">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-[#18181b]">Program</span>
          <span className="font-mono-tech text-[10px] text-[#7a7469]">{resLabel} · 30fps</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setShowSafeArea((s) => !s)}
            title="Toggle Safe Area Grid"
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] cursor-pointer border"
            style={{
              backgroundColor: showSafeArea ? '#18181b' : 'transparent',
              borderColor: showSafeArea ? '#18181b' : 'transparent',
              color: showSafeArea ? '#f9f7f3' : '#6b665c',
            }}
          >
            <Grid className="w-2.5 h-2.5" /> Safe
          </button>
          <span className="text-[10px] text-[#7a7469] hidden sm:inline">{preset.name}</span>
        </div>
      </div>

      {/* Main Framed Monitor Viewport */}
      <div className="flex-1 p-4 sm:p-6 flex items-center justify-center min-h-0 overflow-hidden">
        <div className="relative w-full max-w-2xl">
          <div className="relative rounded-xl overflow-hidden bg-[#09090b] shadow-[0_14px_40px_rgba(24,24,27,0.22)] ring-1 ring-[#18181b]/15">
            <ShotPreview
              shot={shot}
              preset={preset}
              isPlaying={isPlaying}
              playTime={playTime}
              aspectRatio={aspectRatio}
            />

            {/* Optional Safe Area Grid Overlay */}
            {showSafeArea && (
              <div className="pointer-events-none absolute inset-0">
                <div className="absolute inset-[10%] border border-dashed border-white/45" />
                <div className="absolute inset-y-0 left-1/2 border-l border-white/25" />
                <div className="absolute inset-x-0 top-1/2 border-t border-white/25" />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Clean Transport Bar & VU Meter */}
      <div className="h-12 px-3 border-t border-[#cfc8ba] bg-[#f9f7f3] flex items-center justify-between gap-2 shrink-0 select-none">
        {/* Crisp LED Timecode */}
        <div className="px-2.5 py-1 rounded-md bg-[#18181b] font-mono-tech text-[11px] tabular-nums tracking-wider text-[#f9f7f3] shrink-0">
          {formatSmpte(playTime)}
        </div>

        {/* Center Transport Buttons */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => onSeek(0)}
            title="Start"
            className="p-1.5 rounded-md hover:bg-[#e9e5dc] text-[#524e46] hover:text-[#18181b] cursor-pointer"
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onPrevClip}
            title="Previous clip"
            className="p-1.5 rounded-md hover:bg-[#e9e5dc] text-[#524e46] hover:text-[#18181b] cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onTogglePlay}
            title="Play / Pause (Space)"
            className="px-3.5 py-1.5 rounded-full cursor-pointer flex items-center gap-1.5 text-xs font-semibold bg-[#ff5a26] text-white hover:bg-[#e54b1b] shadow-sm"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{isPlaying ? 'Pause' : 'Play'}</span>
          </button>
          <button
            onClick={onNextClip}
            title="Next clip"
            className="p-1.5 rounded-md hover:bg-[#e9e5dc] text-[#524e46] hover:text-[#18181b] cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onSeek(totalDuration)}
            title="End"
            className="p-1.5 rounded-md hover:bg-[#e9e5dc] text-[#524e46] hover:text-[#18181b] cursor-pointer"
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setLoop((l) => !l)}
            title="Loop toggle"
            className="hidden sm:inline-flex p-1.5 rounded-md cursor-pointer"
            style={{
              backgroundColor: loop ? '#e9e5dc' : 'transparent',
              color: loop ? '#18181b' : '#7a7469',
            }}
          >
            <Repeat className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Stereo Level Meter */}
        <div className="hidden md:flex flex-col gap-0.5 px-2 py-1 rounded-md bg-[#ece8e0] border border-[#cfc8ba] shrink-0" title="Audio Level VU">
          {[0, 1].map((ch) => (
            <div key={ch} className="flex items-center gap-[2px]">
              <span className="text-[7px] font-mono-tech text-[#7a7469] w-2">{ch === 0 ? 'L' : 'R'}</span>
              {Array.from({ length: bars }).map((_, idx) => {
                const lit = vuLevel[ch] * bars > idx;
                const color = idx >= 8 ? '#ff5a26' : idx >= 6 ? '#d97706' : '#2f855a';
                return (
                  <span
                    key={idx}
                    className="w-1.5 h-1.5 rounded-[1px] transition-colors duration-75"
                    style={{ backgroundColor: lit ? color : '#d8d2c7' }}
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
