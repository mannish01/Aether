import React, { useState } from 'react';
import { Sparkles, MapPin, Film, Type, RotateCcw } from 'lucide-react';

const PRESETS = [
  {
    id: 'photo',
    prompt: 'Default archival shot',
    type: 'photo',
    caption: 'Inside the Salon Carré hung the most famous painting on Earth.',
    badge: 'PARIS · 1911',
    filter: 'contrast(1.08) brightness(0.88)',
    bg: 'radial-gradient(circle at 35% 30%, #2a3c63 0%, #0d121d 65%, #07090d 100%)',
  },
  {
    id: 'map',
    prompt: 'Show on map of Berlin',
    type: 'map',
    caption: 'Allied cargo planes flew directly into West Berlin every ninety seconds.',
    badge: '52.52°N · 13.40°E',
    filter: 'none',
    bg: 'radial-gradient(circle at 60% 45%, #163b87 0%, #0a1224 68%, #07090d 100%)',
  },
  {
    id: 'noir',
    prompt: 'Make it Noir B&W',
    type: 'photo',
    caption: 'For twenty-eight hours, not a single guard noticed the empty nails.',
    badge: 'NOIR GRADE',
    filter: 'grayscale(1) contrast(1.3)',
    bg: 'radial-gradient(circle at 40% 40%, #2a2f3a 0%, #0f1116 65%, #050608 100%)',
  },
  {
    id: 'title',
    prompt: 'Switch to title card',
    type: 'title',
    caption: '28 HOURS UNNOTICED',
    badge: 'CHAPTER II',
    filter: 'none',
    bg: 'linear-gradient(180deg, #101729 0%, #07090d 100%)',
  },
];

/**
 * Interactive Prompt-to-Shot demo widget showing how Aether edits one shot cleanly.
 */
export default function PromptDemo() {
  const [activeId, setActiveId] = useState('photo');
  const [history, setHistory] = useState([]);
  const current = PRESETS.find((p) => p.id === activeId) || PRESETS[0];

  const selectPreset = (id) => {
    if (id === activeId) return;
    setHistory((h) => [...h, activeId]);
    setActiveId(id);
  };

  const undo = () => {
    if (!history.length) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setActiveId(prev);
  };

  return (
    <div className="rounded-3xl bg-[#0d121d]/85 backdrop-blur-xl border border-white/[0.1] p-4 sm:p-6 shadow-[0_24px_70px_rgba(0,0,0,0.55)] space-y-5">
      {/* Mock Program Preview */}
      <div
        className="relative aspect-video rounded-2xl overflow-hidden border border-white/[0.1] flex flex-col items-center justify-center p-6 text-center transition-all duration-500"
        style={{ background: current.bg, filter: current.filter }}
      >
        <span className="absolute top-3.5 left-4 px-2.5 py-1 rounded-full bg-black/55 border border-white/15 font-mono-tech text-[10px] tracking-wider text-white/90">
          {current.badge}
        </span>

        {current.type === 'map' && (
          <div className="relative mb-4 flex items-center justify-center">
            <span className="absolute w-24 h-24 rounded-full border border-[#5f90ff]/35 animate-ping" />
            <span className="absolute w-14 h-14 rounded-full border border-[#73b8ff]/50" />
            <div className="w-9 h-9 rounded-full bg-[#2363f5] flex items-center justify-center shadow-[0_0_25px_#2363f5]">
              <MapPin className="w-4 h-4 text-white" />
            </div>
          </div>
        )}

        {current.type === 'photo' && (
          <div className="mb-4 w-12 h-12 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center">
            <Film className="w-5 h-5 text-[#8db4ff]" />
          </div>
        )}

        {current.type === 'title' ? (
          <div className="space-y-2">
            <div className="font-mono-tech text-[11px] uppercase tracking-[0.28em] text-[#7da8ff]">
              {current.badge}
            </div>
            <div className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white">
              {current.caption}
            </div>
          </div>
        ) : (
          <p className="font-display text-lg sm:text-2xl font-medium text-white max-w-xl leading-snug">
            {current.caption}
          </p>
        )}
      </div>

      {/* Prompt Bar + Action Chips */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#8db4ff] mr-1">
            <Sparkles className="w-3.5 h-3.5" /> Try a prompt:
          </span>
          {PRESETS.map((p) => {
            const active = p.id === activeId;
            return (
              <button
                key={p.id}
                onClick={() => selectPreset(p.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer border ${
                  active
                    ? 'bg-[#2363f5] border-[#6da0ff] text-white shadow-[0_0_16px_rgba(35,99,245,0.45)]'
                    : 'bg-white/[0.04] border-white/[0.1] text-[#b5c2d9] hover:text-white hover:border-white/25'
                }`}
              >
                {p.type === 'title' && <Type className="w-3 h-3 inline mr-1 -mt-0.5" />}
                {p.prompt}
              </button>
            );
          })}
        </div>

        <button
          onClick={undo}
          disabled={!history.length}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9cb0d1] hover:text-white disabled:opacity-30 cursor-pointer shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Undo
        </button>
      </div>
    </div>
  );
}
