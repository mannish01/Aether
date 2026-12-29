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
 * Seamless translucent navbar with a razor-thin bottom rail that serves as
 * the exact ground line the humanoid robot walks along, climbs from, and hangs off.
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
    <header className="fixed top-0 inset-x-0 z-50 h-14 bg-[#07090d]/45 backdrop-blur-md border-b border-white/[0.12] select-none">
      <div className="relative max-w-6xl mx-auto h-full px-5 sm:px-8 flex items-center justify-between gap-4">
        {/* Free-floating stylized pixelated A logo */}
        <a
          href="#top"
          aria-label="Aether home"
          className="relative z-20 inline-flex items-center transition-transform duration-150 hover:scale-110 active:scale-95 shrink-0"
        >
          <PixelLogo size={26} />
        </a>

        {/* Clean boxless nav links */}
        <nav className="relative z-20 hidden md:flex items-center gap-8">
          {NAV_ITEMS.map((item) => {
            const active = activeId === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={() => setActiveId(item.id)}
                className={`text-[13px] font-medium transition-colors duration-150 cursor-pointer ${
                  active ? 'text-white' : 'text-[#9aa7be] hover:text-white'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Clean boxless Download action */}
        <button
          onClick={onDownload}
          className="relative z-20 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#7da8ff] hover:text-white transition-colors duration-150 cursor-pointer shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Download</span>
        </button>

        {/* Seamless robot track seated directly on the navbar's bottom rail */}
        <NavbarRobotPet />
      </div>
    </header>
  );
}
