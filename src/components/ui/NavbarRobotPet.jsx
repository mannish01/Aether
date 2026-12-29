import React, { useState, useEffect, useCallback } from 'react';

const REACTIONS = ['idle', 'happy', 'excited', 'thinking', 'sleepy', 'love'];
const WORDS = [
  'CUT!',
  'SYNC!',
  'PLAY!',
  'MAP!',
  'ZOOM!',
  'CLIP!',
  'SNAP!',
  'HI!',
  'VIBE!',
  'ZAP!',
  'NICE!',
  'WOW!',
];
const CLICK_WORDS = ['BOOP!', 'YAY!', 'BEEP!', 'HELLO!', 'READY!', 'ACTION!'];

/**
 * Animated pixel-art robot pet that walks along the navbar zone,
 * shows expressive reactions, and pops short one-word bubbles.
 */
export default function NavbarRobotPet() {
  const [posX, setPosX] = useState(0); // 0..42px horizontal patrol
  const [dir, setDir] = useState(1); // 1 = right, -1 = left
  const [reaction, setReaction] = useState('happy');
  const [word, setWord] = useState('HI!');
  const [showBubble, setShowBubble] = useState(true);
  const [hopping, setHopping] = useState(false);

  // Patrol walk cycle along the navbar beside the logo
  useEffect(() => {
    const walk = setInterval(() => {
      setPosX((x) => {
        const next = x + dir * 2;
        if (next >= 42) {
          setDir(-1);
          return 42;
        }
        if (next <= 0) {
          setDir(1);
          return 0;
        }
        return next;
      });
    }, 180);
    return () => clearInterval(walk);
  }, [dir]);

  // Periodic spontaneous reaction + one-word bubble pop
  useEffect(() => {
    const mood = setInterval(() => {
      const nextReaction = REACTIONS[Math.floor(Math.random() * REACTIONS.length)];
      const nextWord = WORDS[Math.floor(Math.random() * WORDS.length)];
      setReaction(nextReaction);
      setWord(nextWord);
      setShowBubble(true);
      const hide = setTimeout(() => setShowBubble(false), 2100);
      return () => clearTimeout(hide);
    }, 3600);
    return () => clearInterval(mood);
  }, []);

  const triggerBoop = useCallback(() => {
    const nextWord = CLICK_WORDS[Math.floor(Math.random() * CLICK_WORDS.length)];
    setReaction(Math.random() > 0.5 ? 'excited' : 'love');
    setWord(nextWord);
    setShowBubble(true);
    setHopping(true);
    setTimeout(() => setHopping(false), 420);
  }, []);

  return (
    <div
      className="relative hidden sm:flex items-center h-9 w-[74px] pointer-events-auto shrink-0 select-none"
      title="Click the Aether bot!"
    >
      <button
        type="button"
        onClick={triggerBoop}
        onMouseEnter={() => {
          setReaction('happy');
          setWord('HI!');
          setShowBubble(true);
        }}
        style={{
          transform: `translateX(${posX}px) ${hopping ? 'translateY(-7px)' : 'translateY(0)'}`,
        }}
        className="relative cursor-pointer transition-transform duration-150 ease-out focus:outline-none"
        aria-label="Interactive Aether robot pet"
      >
        {/* Pop-out one-word speech bubble (below pet so it never clips at top edge) */}
        <span
          className={`pointer-events-none absolute top-full mt-1 left-1/2 -translate-x-1/2 px-1.5 py-[1px] rounded bg-[#0e1525]/95 border border-[#5f90ff]/60 font-mono-tech text-[9px] font-bold tracking-wider text-white whitespace-nowrap shadow-[0_4px_12px_rgba(35,99,245,0.45)] transition-all duration-200 ${
            showBubble ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-75 -translate-y-1'
          }`}
        >
          {word}
        </span>

        {/* 16x16 Pixel-art Robot Sprite matching Aether's cobalt palette */}
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 16 16"
          width={26}
          height={26}
          shapeRendering="crispEdges"
          style={{
            transform: `scaleX(${dir})`,
            filter: 'drop-shadow(0 3px 6px rgba(0,0,0,0.65))',
          }}
          className="block"
        >
          {/* Antenna */}
          <rect x="7" y="0" width="2" height="2" fill={reaction === 'excited' || reaction === 'love' ? '#ff6b9d' : '#73b8ff'} />
          <rect x="7" y="2" width="2" height="1" fill="#3578ff" />

          {/* Head chassis (cobalt + dark visor) */}
          <rect x="3" y="3" width="10" height="8" fill="#3578ff" />
          <rect x="3" y="3" width="10" height="1" fill="#8db4ff" />
          <rect x="2" y="5" width="1" height="4" fill="#1c54e0" />
          <rect x="13" y="5" width="1" height="4" fill="#1c54e0" />
          <rect x="4" y="5" width="8" height="4" fill="#0b101b" />

          {/* Expressive pixel eyes by reaction */}
          {reaction === 'happy' || reaction === 'excited' ? (
            <g fill="#73f0ff">
              <rect x="5" y="6" width="2" height="1" />
              <rect x="9" y="6" width="2" height="1" />
              {reaction === 'excited' && (
                <>
                  <rect x="5" y="7" width="1" height="1" fill="#ffffff" />
                  <rect x="10" y="7" width="1" height="1" fill="#ffffff" />
                </>
              )}
            </g>
          ) : reaction === 'love' ? (
            <g fill="#ff6b9d">
              <rect x="5" y="6" width="2" height="2" />
              <rect x="9" y="6" width="2" height="2" />
            </g>
          ) : reaction === 'sleepy' ? (
            <g fill="#8db4ff">
              <rect x="5" y="7" width="2" height="1" />
              <rect x="9" y="7" width="2" height="1" />
            </g>
          ) : reaction === 'thinking' ? (
            <g fill="#ffd166">
              <rect x="6" y="6" width="2" height="2" />
              <rect x="10" y="6" width="1" height="2" />
            </g>
          ) : (
            <g fill="#73f0ff">
              <rect x="5" y="6" width="2" height="2" />
              <rect x="9" y="6" width="2" height="2" />
            </g>
          )}

          {/* Tiny body & walking feet */}
          <rect x="4" y="11" width="8" height="3" fill="#1c54e0" />
          <rect x="6" y="12" width="4" height="1" fill="#73b8ff" />
          <rect x="4" y={posX % 4 < 2 ? '14' : '13'} width="2" height="2" fill="#8db4ff" />
          <rect x="10" y={posX % 4 < 2 ? '13' : '14'} width="2" height="2" fill="#8db4ff" />
        </svg>
      </button>
    </div>
  );
}
