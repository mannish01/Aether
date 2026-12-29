import React, { useEffect, useRef, useState } from 'react';

/**
 * Scroll-driven progressive word-by-word text fill animation.
 * Smoothly fills words from translucent muted ink to pure luminous white as user scrolls through.
 */
export default function ScrollFillText({
  text,
  accentWords = [],
  className = '',
}) {
  const containerRef = useRef(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let rafId = null;
    const update = () => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const start = vh * 0.88;
      const end = vh * 0.22;
      const raw = (start - rect.top) / Math.max(1, start - end);
      setProgress(Math.max(0, Math.min(1, raw)));
    };

    const onScroll = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  const words = String(text || '').split(/\s+/).filter(Boolean);
  const accentSet = new Set(accentWords.map((w) => w.toLowerCase()));

  return (
    <p ref={containerRef} className={`leading-[1.18] tracking-tight ${className}`}>
      {words.map((word, idx) => {
        const clean = word.toLowerCase().replace(/[^a-z0-9]/g, '');
        const isAccent = accentSet.has(clean);
        const wordStart = idx / Math.max(1, words.length);
        const wordEnd = (idx + 2.2) / Math.max(1, words.length);
        const local = Math.max(0, Math.min(1, (progress - wordStart) / (wordEnd - wordStart)));
        const opacity = 0.16 + local * 0.84;

        return (
          <span
            key={idx}
            className="inline-block mr-[0.26em] transition-[opacity,color] duration-75"
            style={{
              opacity,
              color: isAccent && local > 0.45 ? '#6ea0ff' : '#ffffff',
            }}
          >
            {word}
          </span>
        );
      })}
    </p>
  );
}
