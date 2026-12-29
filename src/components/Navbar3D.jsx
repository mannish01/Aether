import React, { useState, useEffect } from 'react';
import { Download } from 'lucide-react';

const NAV_ITEMS = [
  { id: 'features', label: 'Features' },
  { id: 'showcase', label: 'Showcase' },
  { id: 'download', label: 'Desktop' },
  { id: 'pricing', label: 'Pricing' },
];

/**
 * Tactile, hard-3D extruded hardware navbar inspired by mechanical keycaps & Pin UI depth.
 */
export default function Navbar3D({ scrollProgress = 0, onDownload }) {
  const [activeId, setActiveId] = useState('features');

  useEffect(() => {
    const ids = NAV_ITEMS.map((item) => item.id);
    const onScroll = () => {
      let current = 'features';
      for (const id of ids) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= 220) current = id;
      }
      setActiveId(current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className="fixed top-4 inset-x-0 z-50 px-3 sm:px-6 pointer-events-none select-none">
      <div
        className="pointer-events-auto relative max-w-5xl mx-auto rounded-2xl bg-gradient-to-b from-[#1a2130] to-[#0f131d] border-2 border-[#2a344a] px-2.5 sm:px-3.5 py-2 flex items-center justify-between gap-2 sm:gap-4"
        style={{
          boxShadow:
            'inset 0 1px 0 rgba(255,255,255,0.22), inset 0 -2px 0 rgba(0,0,0,0.45), 0 6px 0 #070a11, 0 16px 34px rgba(0,0,0,0.78)',
        }}
      >
        {/* Hard 3D Logo Keycap */}
        <a
          href="#top"
          className="group inline-flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-gradient-to-b from-[#232c40] to-[#161c2a] border border-[#36435e] transition-all duration-100 active:translate-y-[3px] shrink-0"
          style={{
            boxShadow:
              'inset 0 1px 0 rgba(255,255,255,0.25), 0 4px 0 #0a0d15, 0 6px 12px rgba(0,0,0,0.5)',
          }}
        >
          <span
            className="w-2.5 h-2.5 rounded-full bg-[#2363f5] border border-[#8db0ff]"
            style={{ boxShadow: '0 0 10px #2363f5, inset 0 1px 1px rgba(255,255,255,0.6)' }}
          />
          <span className="font-display font-extrabold tracking-tight text-sm text-white leading-none">
            aether
          </span>
        </a>

        {/* Hard 3D Mechanical Nav Keys */}
        <nav
          className="hidden md:flex items-center gap-1.5 p-1 rounded-xl bg-[#0a0d14] border border-[#222a3b]"
          style={{
            boxShadow: 'inset 0 3px 6px rgba(0,0,0,0.65), inset 0 -1px 0 rgba(255,255,255,0.06)',
          }}
        >
          {NAV_ITEMS.map((item) => {
            const active = activeId === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={() => setActiveId(item.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all duration-100 cursor-pointer border ${
                  active
                    ? 'bg-gradient-to-b from-[#3b7bff] to-[#1e57dc] border-[#78a5ff] text-white translate-y-[1px]'
                    : 'bg-gradient-to-b from-[#1d2434] to-[#131824] border-[#2e384e] text-[#c7d2e8] hover:text-white hover:-translate-y-[1px] active:translate-y-[2px]'
                }`}
                style={{
                  boxShadow: active
                    ? 'inset 0 1px 0 rgba(255,255,255,0.35), 0 2px 0 #0f3287, 0 4px 12px rgba(35,99,245,0.45)'
                    : 'inset 0 1px 0 rgba(255,255,255,0.14), 0 3px 0 #070a11',
                }}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Hard 3D Primary Download Button */}
        <button
          onClick={onDownload}
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-xl text-xs font-bold tracking-wide text-white bg-gradient-to-b from-[#3d7eff] to-[#1a52d4] border border-[#8ab2ff] transition-all duration-100 hover:-translate-y-[1px] active:translate-y-[3px] cursor-pointer shrink-0"
          style={{
            boxShadow:
              'inset 0 1px 0 rgba(255,255,255,0.45), 0 4px 0 #0d2c78, 0 8px 18px rgba(35,99,245,0.42)',
          }}
        >
          <Download className="w-3.5 h-3.5" />
          <span>Download</span>
        </button>

        {/* Recessed Scroll Progress Groove */}
        <div
          aria-hidden="true"
          className="absolute left-4 right-4 bottom-0 h-[3px] rounded-full bg-[#070a11] overflow-hidden translate-y-[1.5px]"
        >
          <div
            className="h-full bg-gradient-to-r from-[#2363f5] via-[#78a5ff] to-white transition-[width] duration-75"
            style={{ width: `${Math.max(0, Math.min(100, scrollProgress * 100))}%` }}
          />
        </div>
      </div>
    </header>
  );
}
