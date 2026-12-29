import React, { useState, useEffect, useRef } from 'react';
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
 * Pin UI "Liquid Tabs" style navbar:
 * - Translucent edge-to-edge glass bar with crisp bottom rail grounding the robot pet.
 * - Spring-animated sliding liquid pill morphs smoothly between nav items on hover & scroll.
 * - Free-floating stylized pixelated A logo + clean Download action.
 */
export default function Navbar3D({ onDownload }) {
  const [activeId, setActiveId] = useState('features');
  const [hoverId, setHoverId] = useState(null);
  const [pill, setPill] = useState({ left: 0, width: 0, opacity: 0 });
  const navRef = useRef(null);
  const linkRefs = useRef({});

  const targetId = hoverId || activeId;

  // Measure target link to glide the liquid pill seamlessly
  useEffect(() => {
    const el = linkRefs.current[targetId];
    const nav = navRef.current;
    if (!el || !nav) return;
    const navRect = nav.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    setPill({
      left: elRect.left - navRect.left,
      width: elRect.width,
      opacity: 1,
    });
  }, [targetId]);

  useEffect(() => {
    const onResize = () => {
      const el = linkRefs.current[targetId];
      const nav = navRef.current;
      if (!el || !nav) return;
      const navRect = nav.getBoundingClientRect();
      const elRect = el.getBoundingClientRect();
      setPill({ left: elRect.left - navRect.left, width: elRect.width, opacity: 1 });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [targetId]);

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
    <header className="fixed top-0 inset-x-0 z-50 h-16 bg-[#07090d]/70 backdrop-blur-xl border-b border-white/[0.12] select-none">
      <div className="relative max-w-6xl mx-auto h-full px-5 sm:px-8 flex items-center justify-between gap-4">
        {/* Free-floating stylized pixelated A logo */}
        <a
          href="#top"
          aria-label="Aether home"
          className="relative z-20 inline-flex items-center transition-transform duration-150 hover:scale-110 active:scale-95 shrink-0"
        >
          <PixelLogo size={28} />
        </a>

        {/* Liquid Tabs sliding morphing navigation */}
        <nav
          ref={navRef}
          onMouseLeave={() => setHoverId(null)}
          className="relative z-20 hidden md:flex items-center gap-1 p-1 rounded-full bg-white/[0.04] border border-white/[0.08]"
        >
          {/* Sliding liquid indicator pill */}
          <span
            aria-hidden="true"
            style={{
              transform: `translateX(${pill.left}px)`,
              width: `${pill.width}px`,
              opacity: pill.opacity,
            }}
            className="pointer-events-none absolute top-1 bottom-1 left-0 rounded-full bg-gradient-to-r from-[#2363f5] via-[#3b7bff] to-[#2363f5] shadow-[0_0_20px_rgba(35,99,245,0.55)] transition-all duration-300 ease-[cubic-bezier(0.34,1.35,0.64,1)]"
          />

          {NAV_ITEMS.map((item) => {
            const isTarget = targetId === item.id;
            return (
              <a
                key={item.id}
                ref={(node) => { linkRefs.current[item.id] = node; }}
                href={`#${item.id}`}
                onMouseEnter={() => setHoverId(item.id)}
                onClick={() => setActiveId(item.id)}
                className={`relative z-10 px-4 py-1.5 rounded-full text-[13px] font-medium transition-colors duration-200 cursor-pointer ${
                  isTarget ? 'text-white' : 'text-[#9cb0d1] hover:text-white'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Clean Download CTA */}
        <button
          onClick={onDownload}
          className="relative z-20 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[13px] font-semibold bg-white text-[#07090d] hover:bg-[#dce8ff] transition-colors duration-150 cursor-pointer shrink-0 shadow-[0_4px_16px_rgba(255,255,255,0.16)]"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Download</span>
        </button>

        {/* Seamless humanoid robot grounded directly on the bottom rail */}
        <NavbarRobotPet />
      </div>
    </header>
  );
}
