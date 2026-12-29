import React, { useState, useEffect, useRef, useCallback } from 'react';

const IDLE_REACTIONS = ['idle', 'happy', 'thinking', 'sleepy'];
const WORDS = ['CUT!', 'SYNC!', 'PLAY!', 'MAP!', 'ZOOM!', 'CLIP!', 'SNAP!', 'VIBE!', 'NICE!', 'WOW!'];
const CLICK_WORDS = ['BOOP!', 'YAY!', 'BEEP!', 'READY!', 'ACTION!', 'SPARK!'];

/**
 * Interactive pixel-art robot pet beside the navbar logo.
 * Stays calmly parked until the pointer interacts with it, then glides,
 * flips toward the cursor, hops, and pops stylized speech bubbles.
 */
export default function NavbarRobotPet() {
  const zoneRef = useRef(null);
  const [posX, setPosX] = useState(4);
  const [dir, setDir] = useState(1);
  const [reaction, setReaction] = useState('happy');
  const [word, setWord] = useState('HI!');
  const [showBubble, setShowBubble] = useState(true);
  const [hopping, setHopping] = useState(false);
  const [stepFrame, setStepFrame] = useState(0);

  // Subtle idle expression change (no automatic walking)
  useEffect(() => {
    const mood = setInterval(() => {
      setReaction((prev) => {
        if (prev === 'love' || prev === 'excited') return 'idle';
        return IDLE_REACTIONS[Math.floor(Math.random() * IDLE_REACTIONS.length)];
      });
    }, 4500);
    return () => clearInterval(mood);
  }, []);

  // Auto-hide initial bubble gently after a moment
  useEffect(() => {
    const t = setTimeout(() => setShowBubble(false), 2600);
    return () => clearTimeout(t);
  }, []);

  // Move ONLY on pointer interaction inside the robot zone
  const handlePointerMove = useCallback(
    (e) => {
      const zone = zoneRef.current;
      if (!zone) return;
      const rect = zone.getBoundingClientRect();
      const relX = e.clientX - rect.left - 13; // center of 26px sprite
      const clamped = Math.max(0, Math.min(54, relX));
      if (Math.abs(clamped - posX) > 2) {
        setDir(clamped >= posX ? 1 : -1);
        setPosX(clamped);
        setStepFrame((f) => (f + 1) % 2);
      }
    },
    [posX]
  );

  const handlePointerEnter = useCallback(() => {
    const nextWord = WORDS[Math.floor(Math.random() * WORDS.length)];
    setReaction('happy');
    setWord(nextWord);
    setShowBubble(true);
  }, []);

  const handlePointerLeave = useCallback(() => {
    setReaction('idle');
    setTimeout(() => setShowBubble(false), 900);
  }, []);

  const handleBoop = useCallback(() => {
    const nextWord = CLICK_WORDS[Math.floor(Math.random() * CLICK_WORDS.length)];
    setReaction(Math.random() > 0.5 ? 'excited' : 'love');
    setWord(nextWord);
    setShowBubble(true);
    setHopping(true);
    setTimeout(() => setHopping(false), 420);
  }, []);

  return (
    <div
      ref={zoneRef}
      onPointerMove={handlePointerMove}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      className="relative hidden sm:flex items-center h-10 w-[86px] pointer-events-auto shrink-0 select-none"
      title="Move pointer or click the Aether bot"
    >
      <button
        type="button"
        onClick={handleBoop}
        style={{
          transform: `translateX(${posX}px) ${hopping ? 'translateY(-8px)' : 'translateY(0)'}`,
          transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className="relative cursor-pointer focus:outline-none"
        aria-label="Interactive Aether robot pet"
      >
        {/* Stylized glowing speech bubble with tail pointer */}
        <span
          className={`pointer-events-none absolute top-full mt-2 left-1/2 -translate-x-1/2 px-2.5 py-[3px] rounded-full bg-gradient-to-r from-[#112042] via-[#1b3a7d] to-[#112042] border border-[#6da0ff]/80 shadow-[0_6px_20px_rgba(35,99,245,0.55),inset_0_1px_0_rgba(255,255,255,0.3)] whitespace-nowrap transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] flex items-center gap-1 ${
            showBubble ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-50 -translate-y-2'
          }`}
        >
          {/* Tail triangle */}
          <span
            aria-hidden="true"
            className="absolute -top-[5px] left-1/2 -translate-x-1/2 w-2 h-2 rotate-45 bg-[#1b3a7d] border-l border-t border-[#6da0ff]/80"
          />
          <span className="w-1.5 h-1.5 rounded-full bg-[#73f0ff] shadow-[0_0_6px_#73f0ff]" />
          <span className="font-display italic font-extrabold text-[11px] tracking-wide bg-gradient-to-r from-white via-[#d9e8ff] to-[#73f0ff] bg-clip-text text-transparent">
            {word}
          </span>
        </span>

        {/* 16x16 Pixel-art Robot Sprite */}
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 16 16"
          width={26}
          height={26}
          shapeRendering="crispEdges"
          style={{
            transform: `scaleX(${dir})`,
            filter: 'drop-shadow(0 3px 8px rgba(35,99,245,0.35))',
          }}
          className="block"
        >
          {/* Antenna */}
          <rect
            x="7"
            y="0"
            width="2"
            height="2"
            fill={reaction === 'excited' || reaction === 'love' ? '#ff6b9d' : '#73b8ff'}
          />
          <rect x="7" y="2" width="2" height="1" fill="#3578ff" />

          {/* Head */}
          <rect x="3" y="3" width="10" height="8" fill="#3578ff" />
          <rect x="3" y="3" width="10" height="1" fill="#8db4ff" />
          <rect x="2" y="5" width="1" height="4" fill="#1c54e0" />
          <rect x="13" y="5" width="1" height="4" fill="#1c54e0" />
          <rect x="4" y="5" width="8" height="4" fill="#0b101b" />

          {/* Eyes by reaction */}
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

          {/* Body & pointer-reactive stepping feet */}
          <rect x="4" y="11" width="8" height="3" fill="#1c54e0" />
          <rect x="6" y="12" width="4" height="1" fill="#73b8ff" />
          <rect x="4" y={stepFrame === 0 ? '14' : '13'} width="2" height="2" fill="#8db4ff" />
          <rect x="10" y={stepFrame === 0 ? '13' : '14'} width="2" height="2" fill="#8db4ff" />
        </svg>
      </button>
    </div>
  );
}
