import React, { useState, useEffect } from 'react';
import { Download } from 'lucide-react';
import PixelLogo from './ui/PixelLogo.jsx';

const NAV_ITEMS = [
  { id: 'features', label: 'Features' },
  { id: 'showcase', label: 'Showcase' },
  { id: 'download', label: 'Desktop' },
  { id: 'pricing', label: 'Pricing' },
];

/**
 * Clean hard-3D extruded navbar chassis with free-floating pixelated A logo
 * and boxless navigation links.
 */
export default function Navbar3D({ onDownload }) {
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
    <header className="fixed top-4 inset-x-0 z-50 px-4 sm:px-6 pointer-events-none select-none">
      <div
        className="pointer-events-auto relative max-w-5xl mx-auto rounded-2xl bg-gradient-to-b from-[#1a2130] to-[#0f131d] border-2 border-[#2a344a] px-5 sm:px-6 h-14 flex items-center justify-between gap-4"
        style={{
          boxShadow:
            'inset 0 1px 0 rgba(255,255,255,0.22), inset 0 -2px 0 rgba(0,0,0,0.45), 0 6px 0 #070a11, 0 16px 34px rgba(0,0,0,0.78)',
        }}
      >
        {/* Free-floating stylized pixelated A logo (no box, no text) */}
        <a
          href="#top"
          aria-label="Aether home"
          className="inline-flex items-center transition-transform duration-150 hover:scale-110 active:scale-95 shrink-0"
        >
          <PixelLogo size={30} />
        </a>

        {/* Boxless nav links */}
        <nav className="hidden md:flex items-center gap-8">
          {NAV_ITEMS.map((item) => {
            const active = activeId === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={() => setActiveId(item.id)}
                className={`relative text-sm font-medium tracking-wide transition-colors duration-150 cursor-pointer ${
                  active ? 'text-white' : 'text-[#9cb0d1] hover:text-white'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute left-0 right-0 -bottom-1.5 h-[2px] rounded-full bg-[#3b7bff] shadow-[0_0_8px_#3b7bff]" />
                )}
              </a>
            );
          })}
        </nav>

        {/* Boxless Download link/action */}
        <button
          onClick={onDownload}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#7da8ff] hover:text-white transition-colors duration-150 cursor-pointer shrink-0"
        >
          <Download className="w-4 h-4" />
          <span>Download</span>
        </button>
      </div>
    </header>
  );
}
