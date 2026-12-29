import React, { useState, useEffect } from 'react';
import { Download } from 'lucide-react';
import PixelLogo from './ui/PixelLogo.jsx';
import NavbarRobotPet from './ui/NavbarRobotPet.jsx';

const NAV_ITEMS = [
  { id: 'features', label: 'Features' },
  { id: 'showcase', label: 'Showcase' },
  { id: 'download', label: 'Desktop' },
  { id: 'pricing', label: 'Pricing' },
];

/**
 * Completely borderless floating navigation — zero background, zero border, zero box.
 * Just the stylized pixelated A logo, links, and Download floating over the page.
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
    <header className="fixed top-0 inset-x-0 z-50 h-16 pointer-events-none select-none">
      <div className="max-w-6xl mx-auto h-full px-5 sm:px-8 flex items-center justify-between gap-4">
        {/* Free-floating stylized pixelated A logo + interactive walking robot pet */}
        <div className="pointer-events-auto inline-flex items-center gap-2 shrink-0">
          <a
            href="#top"
            aria-label="Aether home"
            className="inline-flex items-center transition-transform duration-150 hover:scale-110 active:scale-95 shrink-0"
          >
            <PixelLogo size={28} />
          </a>
          <NavbarRobotPet />
        </div>

        {/* Completely borderless floating links */}
        <nav className="pointer-events-auto hidden md:flex items-center gap-8">
          {NAV_ITEMS.map((item) => {
            const active = activeId === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={() => setActiveId(item.id)}
                className={`text-[13px] font-medium transition-colors duration-150 cursor-pointer drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)] ${
                  active ? 'text-white' : 'text-[#9cb0d1] hover:text-white'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Borderless floating Download action */}
        <button
          onClick={onDownload}
          className="pointer-events-auto inline-flex items-center gap-1.5 text-[13px] font-medium text-[#7da8ff] hover:text-white transition-colors duration-150 cursor-pointer shrink-0 drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Download</span>
        </button>
      </div>
    </header>
  );
}
