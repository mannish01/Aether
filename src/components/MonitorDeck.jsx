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
    <section className="flex flex-col min-h-0 overflow-hidden studio-stage-bg border-r border-[#3d3329]">
      {/* Program Monitor Top Header Strip */}
      <div className="h-7 px-3 border-b border-[#2e261f] bg-[#16120e] flex items-center justify-between text-[9.5px] font-mono-tech uppercase tracking-wider shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-[#f0a830] font-semibold">Program</span>
          <span className="text-[#786958]">{resLabel} · 30 FPS</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setShowSafeArea((s) => !s)}
            title="Toggle Safe Area Grid"
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm cursor-pointer border"
            style={{
              backgroundColor: showSafeArea ? '#302820' : 'transparent',
              borderColor: showSafeArea ? preset.accent : 'transparent',
              color: showSafeArea ? '#f4ebd9' : '#8e7f6d',
            }}
          >
            <Grid className="w-2.5 h-2.5" /> Safe
          </button>
          <span className="text-[#6f6253] hidden sm:inline">{preset.name}</span>
        </div>
      </div>

      {/* Main Framed Monitor Viewport */}
      <div className="flex-1 p-3 sm:p-5 flex items-center justify-center min-h-0 overflow-hidden">
        <div className="relative w-full max-w-2xl">
          {/* Corner registration brackets */}
          <div className="pointer-events-none absolute -top-1.5 -left-1.5 w-3 h-3 border-t-2 border-l-2 border-[#6e5d4b]" />
          <div className="pointer-events-none absolute -top-1.5 -right-1.5 w-3 h-3 border-t-2 border-r-2 border-[#6e5d4b]" />
          <div className="pointer-events-none absolute -bottom-1.5 -left-1.5 w-3 h-3 border-b-2 border-l-2 border-[#6e5d4b]" />
          <div className="pointer-events-none absolute -bottom-1.5 -right-1.5 w-3 h-3 border-b-2 border-r-2 border-[#6e5d4b]" />

          <div className="relative rounded-sm p-1 bg-[#0b0907] border-2 border-[#3d3329] shadow-[0_12px_40px_rgba(0,0,0,0.65)]">
            <ShotPreview
              shot={shot}
              preset={preset}
              isPlaying={isPlaying}
              playTime={playTime}
              aspectRatio={aspectRatio}
            />

            {/* Optional Safe Area Grid Overlay */}
            {showSafeArea && (
              <div className="pointer-events-none absolute inset-1">
                <div className="absolute inset-[10%] border border-dashed border-[#f0a830]/45" />
                <div className="absolute inset-y-0 left-1/2 border-l border-[#f0a830]/20" />
                <div className="absolute inset-x-0 top-1/2 border-t border-[#f0a830]/20" />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Hardware Transport Console & Analog VU Meter */}
      <div className="h-11 px-3 border-t border-[#3d3329] bg-[#1a1511] flex items-center justify-between gap-2 shrink-0 select-none">
        {/* LED SMPTE Timecode */}
        <div className="px-2 py-1 rounded-sm bg-[#0b0907] border border-[#3d3329] font-mono-tech text-[11px] tabular-nums tracking-wider text-[#f0a830] shadow-inner shrink-0">
          {formatSmpte(playTime)}
        </div>

        {/* Center Tactile Transport Buttons */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => onSeek(0)}
            title="Start"
            className="p-1.5 rounded-sm bg-[#26201a] border border-[#3d3329] hover:border-[#f0a830] text-[#d4c6b0] cursor-pointer"
          >
            <SkipBack className="w-3 h-3" />
          </button>
          <button
            onClick={onPrevClip}
            title="Previous clip"
            className="p-1.5 rounded-sm bg-[#26201a] border border-[#3d3329] hover:border-[#f0a830] text-[#d4c6b0] cursor-pointer"
          >
            <ChevronLeft className="w-3 h-3" />
          </button>
          <button
            onClick={onTogglePlay}
            title="Play / Pause (Space)"
            className="px-3.5 py-1 rounded-sm border-b-2 border-black/40 active:translate-y-[1px] cursor-pointer flex items-center gap-1 font-mono-tech text-[10px] font-bold uppercase"
            style={{ backgroundColor: preset.accent, color: '#14110e' }}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{isPlaying ? 'Stop' : 'Play'}</span>
          </button>
          <button
            onClick={onNextClip}
            title="Next clip"
            className="p-1.5 rounded-sm bg-[#26201a] border border-[#3d3329] hover:border-[#f0a830] text-[#d4c6b0] cursor-pointer"
          >
            <ChevronRight className="w-3 h-3" />
          </button>
          <button
            onClick={() => onSeek(totalDuration)}
            title="End"
            className="p-1.5 rounded-sm bg-[#26201a] border border-[#3d3329] hover:border-[#f0a830] text-[#d4c6b0] cursor-pointer"
          >
            <SkipForward className="w-3 h-3" />
          </button>
          <button
            onClick={() => setLoop((l) => !l)}
            title="Loop toggle"
            className="hidden sm:inline-flex p-1.5 rounded-sm border cursor-pointer"
            style={{
              backgroundColor: loop ? '#302820' : '#26201a',
              borderColor: loop ? '#f0a830' : '#3d3329',
              color: loop ? '#f0a830' : '#8e7f6d',
            }}
          >
            <Repeat className="w-3 h-3" />
          </button>
        </div>

        {/* Analog Stereo VU Meter */}
        <div className="hidden md:flex flex-col gap-0.5 px-2 py-1 rounded-sm bg-[#0b0907] border border-[#3d3329] shrink-0" title="Audio Level VU">
          {[0, 1].map((ch) => (
            <div key={ch} className="flex items-center gap-[2px]">
              <span className="text-[7px] font-mono-tech text-[#786958] w-2">{ch === 0 ? 'L' : 'R'}</span>
              {Array.from({ length: bars }).map((_, idx) => {
                const lit = vuLevel[ch] * bars > idx;
                const color = idx >= 8 ? '#e85d2a' : idx >= 6 ? '#f0a830' : '#67b380';
                return (
                  <span
                    key={idx}
                    className="w-1.5 h-1.5 rounded-[1px] transition-colors duration-75"
                    style={{ backgroundColor: lit ? color : '#26201a' }}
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
