import React, { useState } from 'react';
import { Play, MapPin, Image as ImageIcon, Terminal, Laptop, Monitor } from 'lucide-react';
import PixelLogo from '../ui/PixelLogo.jsx';

const SCREENS = {
  mac: {
    label: 'macOS',
    tag: 'Apple Silicon · .dmg',
    Icon: Laptop,
    cmd: 'aether render "mona-lisa.story" --style=true-crime --4k',
    scene: 'Paris → Florence · 1911',
  },
  windows: {
    label: 'Windows',
    tag: 'Win 10/11 x64 · .exe',
    Icon: Monitor,
    cmd: 'aether.exe build "berlin-airlift.story" --gpu=cuda',
    scene: 'London → Berlin · 1948',
  },
  linux: {
    label: 'Linux',
    tag: '.AppImage / .deb',
    Icon: Terminal,
    cmd: './Aether.AppImage --render alexandria.story --fps=60',
    scene: 'Alexandria → Rome · 48 BC',
  },
};

/**
 * Pin UI-inspired retro-modern Desk Computer showcasing Aether running natively on OS.
 */
export default function DeskComputer({ onSelectOs }) {
  const [os, setOs] = useState('mac');
  const active = SCREENS[os];

  return (
    <div className="flex flex-col items-center">
      {/* OS Switcher Pills */}
      <div className="mb-6 inline-flex items-center gap-1 p-1 rounded-full bg-[#0e1422] border border-white/[0.1]">
        {Object.entries(SCREENS).map(([key, meta]) => (
          <button
            key={key}
            onClick={() => setOs(key)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer transition-all ${
              os === key
                ? 'bg-[#2363f5] text-white shadow-[0_4px_16px_rgba(35,99,245,0.45)]'
                : 'text-[#9aa7be] hover:text-white'
            }`}
          >
            <meta.Icon className="w-3.5 h-3.5" />
            {meta.label}
          </button>
        ))}
      </div>

      {/* Retro-Modern Monitor Chassis */}
      <div
        className="relative w-full max-w-2xl rounded-[28px] p-3.5 sm:p-5 bg-gradient-to-b from-[#1f2636] to-[#111520] border-2 border-[#313c54]"
        style={{
          boxShadow:
            'inset 0 2px 0 rgba(255,255,255,0.18), 0 18px 0 #080b12, 0 36px 80px rgba(0,0,0,0.75)',
        }}
      >
        {/* Top bezel camera LED */}
        <div className="flex items-center justify-between mb-2.5 px-1">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#ff5f56]" />
            <span className="w-2 h-2 rounded-full bg-[#ffbd2e]" />
            <span className="w-2 h-2 rounded-full bg-[#27c93f]" />
          </div>
          <span className="font-mono-tech text-[10px] text-[#7f8faa]">{active.tag}</span>
        </div>

        {/* Glowing CRT / Studio Screen */}
        <div className="relative aspect-[16/10] rounded-2xl overflow-hidden bg-[#070a10] border border-[#23314d] p-4 sm:p-5 flex flex-col justify-between">
          {/* Top app bar inside screen */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <PixelLogo size={20} />
              <span className="font-display font-semibold text-xs text-white/90">Aether Desktop</span>
            </div>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#2363f5]/20 border border-[#5f90ff]/40 text-[10px] font-mono-tech text-[#8eb4ff]">
              <MapPin className="w-2.5 h-2.5" /> {active.scene}
            </span>
          </div>

          {/* Center mock documentary frame + play button */}
          <div
            className="my-3 flex-1 rounded-xl border border-white/[0.08] relative overflow-hidden flex items-center justify-center"
            style={{
              background:
                'radial-gradient(circle at 35% 35%, rgba(35,99,245,0.32), #070a10 70%)',
            }}
          >
            <div className="w-12 h-12 rounded-full bg-white/10 backdrop-blur border border-white/25 flex items-center justify-center">
              <Play className="w-5 h-5 text-white ml-0.5" />
            </div>
            <div className="absolute bottom-2.5 left-3 flex items-center gap-1.5 text-[10px] font-mono-tech text-white/75">
              <ImageIcon className="w-3 h-3 text-[#7da8ff]" /> Archive matched · 30fps
            </div>
          </div>

          {/* Bottom mini timeline + CLI line */}
          <div className="space-y-2">
            <div className="grid grid-cols-6 gap-1 h-3">
              <div className="col-span-2 rounded bg-[#2363f5]/70" />
              <div className="col-span-1 rounded bg-[#73f0ff]/60" />
              <div className="col-span-2 rounded bg-[#2363f5]/45" />
              <div className="col-span-1 rounded bg-white/25" />
            </div>
            <div className="font-mono-tech text-[10px] text-[#73f0ff]/90 bg-white/[0.04] border border-white/[0.06] rounded-lg px-2.5 py-1.5 truncate">
              $ {active.cmd}
            </div>
          </div>
        </div>

        {/* Bottom chin */}
        <div className="mt-3 flex items-center justify-between px-2">
          <span className="font-mono-tech text-[9px] tracking-[0.2em] uppercase text-[#5e6e8b]">
            Local GPU · Zero Cloud Queue
          </span>
          <button
            onClick={() => onSelectOs?.(active.label)}
            className="text-[11px] font-semibold text-[#7da8ff] hover:text-white cursor-pointer transition-colors"
          >
            Reserve {active.label} build →
          </button>
        </div>
      </div>

      {/* Monitor Stand Neck & Base */}
      <div className="w-24 h-7 bg-gradient-to-b from-[#111520] to-[#1d2434] border-x border-[#2b364d]" />
      <div
        className="w-56 h-3 rounded-t-xl bg-gradient-to-b from-[#283247] to-[#121722] border border-[#3a4763]"
        style={{ boxShadow: '0 8px 24px rgba(0,0,0,0.65)' }}
      />
    </div>
  );
}
