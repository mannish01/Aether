import React, { useState, useEffect, useRef } from 'react';

const WORDS = {
  walk: ['CUT', 'SYNC', 'MAP', 'ZOOM', 'CLIP', 'SNAP'],
  climb: ['UP!', 'STEP', 'TOP!'],
  hang: ['WHOA', 'HOLD', 'SWING'],
  sit: ['CHILL', 'READY'],
  stop: ['HEY!', 'OH!', 'HI!'],
};

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Humanoid pixel robot physically grounded on the navbar's bottom rail.
 * - Feet rest directly on the 1px border when walking/sitting.
 * - Hands grip that exact same border when hanging underneath.
 * - Climbs up the left edge alongside the pixelated A logo.
 * - Stops immediately on any user input; roams smoothly when idle.
 */
export default function NavbarRobotPet() {
  const trackRef = useRef(null);
  const idleTimerRef = useRef(null);
  const isUserActiveRef = useRef(false);
  const wordTimerRef = useRef(null);

  const stateRef = useRef({
    mode: 'walk', // 'walk' | 'to_logo' | 'climb' | 'hang' | 'sit' | 'stopped'
    x: 68,
    dir: 1,
    climbProgress: 0,
    climbDir: 1,
    hangProgress: 0,
    hangTimer: 0,
    sitTimer: 0,
    frame: 0,
  });

  const [render, setRender] = useState({
    mode: 'walk',
    x: 68,
    dir: 1,
    climbProgress: 0,
    hangProgress: 0,
    frame: 0,
  });
  const [word, setWord] = useState('HI');
  const [showWord, setShowWord] = useState(true);

  const say = (text, duration = 1800) => {
    setWord(text);
    setShowWord(true);
    if (wordTimerRef.current) clearTimeout(wordTimerRef.current);
    wordTimerRef.current = setTimeout(() => setShowWord(false), duration);
  };

  useEffect(() => {
    const onUserActivity = () => {
      if (!isUserActiveRef.current) {
        isUserActiveRef.current = true;
        if (stateRef.current.mode !== 'climb' && stateRef.current.mode !== 'hang') {
          stateRef.current.mode = 'stopped';
          say(pick(WORDS.stop), 1300);
        }
      }
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      idleTimerRef.current = setTimeout(() => {
        isUserActiveRef.current = false;
        const s = stateRef.current;
        if (s.mode === 'stopped') {
          const r = Math.random();
          if (r < 0.28) {
            s.mode = 'to_logo';
            say('CLIMB', 1500);
          } else if (r < 0.56) {
            s.mode = 'hang';
            s.hangTimer = 30;
            say(pick(WORDS.hang), 2000);
          } else {
            s.mode = 'walk';
            say(pick(WORDS.walk), 1600);
          }
        }
      }, 1700);
    };

    const events = ['pointermove', 'mousedown', 'keydown', 'scroll', 'touchstart'];
    events.forEach((ev) => window.addEventListener(ev, onUserActivity, { passive: true }));
    return () => {
      events.forEach((ev) => window.removeEventListener(ev, onUserActivity));
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      if (wordTimerRef.current) clearTimeout(wordTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const tick = setInterval(() => {
      const s = stateRef.current;
      const trackW = Math.max(220, (trackRef.current?.clientWidth || 900) - 24);
      s.frame = (s.frame + 1) % 4;

      if (s.mode === 'stopped') {
        s.hangProgress = Math.max(0, s.hangProgress - 0.18);
      } else if (s.mode === 'walk') {
        s.climbProgress = 0;
        s.hangProgress = 0;
        s.x += s.dir * 3.5;
        if (s.x >= trackW - 24) {
          s.x = trackW - 24;
          s.dir = -1;
        } else if (s.x <= 48) {
          s.x = 48;
          s.dir = 1;
        }

        if (Math.random() < 0.022) {
          const r = Math.random();
          if (r < 0.3) {
            s.mode = 'to_logo';
            say('CLIMB', 1500);
          } else if (r < 0.58) {
            s.mode = 'hang';
            s.hangTimer = 28;
            say(pick(WORDS.hang), 2000);
          } else {
            s.mode = 'sit';
            s.sitTimer = 18;
            say(pick(WORDS.sit), 1600);
          }
        }
      } else if (s.mode === 'to_logo') {
        s.dir = -1;
        s.x = Math.max(20, s.x - 5.5);
        if (s.x <= 22) {
          s.mode = 'climb';
          s.climbProgress = 0;
          s.climbDir = 1;
          say('UP!', 1500);
        }
      } else if (s.mode === 'climb') {
        s.climbProgress += s.climbDir * 0.08;
        if (s.climbProgress >= 1) {
          s.climbProgress = 1;
          s.climbDir = -1;
          say('TOP!', 1400);
        } else if (s.climbProgress <= 0 && s.climbDir === -1) {
          s.climbProgress = 0;
          s.climbDir = 1;
          s.mode = isUserActiveRef.current ? 'stopped' : 'walk';
          s.dir = 1;
          s.x = 48;
          say('SYNC', 1300);
        }
      } else if (s.mode === 'hang') {
        s.hangProgress = Math.min(1, s.hangProgress + 0.16);
        s.hangTimer -= 1;
        if (s.hangTimer <= 0) {
          s.hangProgress = 0;
          s.mode = isUserActiveRef.current ? 'stopped' : 'walk';
          say('SAFE', 1200);
        }
      } else if (s.mode === 'sit') {
        s.sitTimer -= 1;
        if (s.sitTimer <= 0) {
          s.mode = isUserActiveRef.current ? 'stopped' : 'walk';
        }
      }

      setRender({
        mode: s.mode,
        x: s.x,
        dir: s.dir,
        climbProgress: s.climbProgress,
        hangProgress: s.hangProgress,
        frame: s.frame,
      });
    }, 90);

    return () => clearInterval(tick);
  }, []);

  const isClimbing = render.mode === 'climb';
  const isHanging = render.mode === 'hang';
  const isWalking = render.mode === 'walk' || render.mode === 'to_logo';
  const isStopped = render.mode === 'stopped';

  // Exact grounding relative to bottom rail (bottom: 0)
  // Walking: feet sit flush ON the rail (translateY: 0)
  // Climbing: climbs upward along the A logo (0 -> -24px)
  // Hanging: drops downward BELOW the rail so hands grip the 1px line (+22px)
  const translateY = isClimbing
    ? -render.climbProgress * 24
    : isHanging
    ? render.hangProgress * 22
    : 0;

  const legSwing = isWalking || isClimbing ? (render.frame % 2 === 0 ? 1 : -1) : 0;
  const hangSway = isHanging ? (render.frame < 2 ? -1 : 1) : 0;

  return (
    <div
      ref={trackRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 h-0 z-30 overflow-visible"
    >
      <div
        style={{
          transform: `translate3d(${render.x}px, ${translateY}px, 0)`,
          transition: 'transform 100ms linear',
        }}
        className="absolute left-0 bottom-0 flex flex-col items-center"
      >
        {/* Simple floating text with curved underline (appears below when hanging so it's always readable) */}
        <div
          className={`absolute left-1/2 -translate-x-1/2 flex flex-col items-center transition-opacity duration-200 ${
            isHanging ? 'top-full mt-0.5' : 'bottom-full mb-0.5'
          } ${showWord ? 'opacity-100' : 'opacity-0'}`}
        >
          <span className="text-[9.5px] font-medium tracking-wider text-white/90 leading-none whitespace-nowrap">
            {word}
          </span>
          <svg width="24" height="5" viewBox="0 0 24 5" fill="none">
            <path d="M2 1.5 Q12 5 22 1.5" stroke="#7da8ff" strokeWidth="1.3" strokeLinecap="round" />
          </svg>
        </div>

        {/* Tiny climb progression bar right above robot while climbing the logo */}
        {isClimbing && (
          <div className="mb-0.5 w-5 h-[2px] bg-white/20 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#7da8ff]"
              style={{ width: `${Math.round(render.climbProgress * 100)}%` }}
            />
          </div>
        )}

        {/* 18x22 Humanoid Pixel Robot grounded on bottom: 0 */}
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 18 22"
          width={20}
          height={24}
          shapeRendering="crispEdges"
          style={{
            transform: `scaleX(${render.dir}) ${isHanging ? `rotate(${hangSway * 4}deg)` : ''}`,
            transformOrigin: isHanging ? 'top center' : 'bottom center',
          }}
          className="block"
        >
          {/* Antenna */}
          <rect x="8" y="0" width="2" height="2" fill={isClimbing || isHanging ? '#ffd166' : '#73b8ff'} />
          <rect x="8" y="2" width="2" height="1" fill="#3578ff" />

          {/* Head */}
          <rect x="5" y="3" width="8" height="6" fill="#3578ff" />
          <rect x="5" y="3" width="8" height="1" fill="#9bc0ff" />
          <rect x="6" y="5" width="6" height="3" fill="#0b101b" />
          {isStopped ? (
            <g fill="#ffd166">
              <rect x="7" y="5" width="1" height="2" />
              <rect x="10" y="5" width="1" height="2" />
            </g>
          ) : isHanging ? (
            <g fill="#ffffff">
              <rect x="7" y="5" width="2" height="2" />
              <rect x="10" y="5" width="1" height="2" />
            </g>
          ) : (
            <g fill="#73f0ff">
              <rect x="7" y="6" width="1" height="1" />
              <rect x="10" y="6" width="1" height="1" />
            </g>
          )}

          {/* Neck & Torso */}
          <rect x="8" y="9" width="2" height="1" fill="#1c54e0" />
          <rect x="5" y="10" width="8" height="6" fill="#2363f5" />
          <rect x="6" y="11" width="6" height="1" fill="#73b8ff" />
          <rect x="8" y="12" width="2" height="2" fill="#dbe8ff" />

          {/* Arms — grip the navbar bottom rail when hanging, reach up when climbing */}
          {isHanging || isClimbing ? (
            <g fill="#8db4ff">
              <rect x="3" y={legSwing > 0 ? '2' : '3'} width="2" height="8" />
              <rect x="13" y={legSwing > 0 ? '3' : '2'} width="2" height="8" />
            </g>
          ) : (
            <g fill="#8db4ff">
              <rect x="3" y={legSwing > 0 ? '10' : '11'} width="2" height="5" />
              <rect x="13" y={legSwing > 0 ? '11' : '10'} width="2" height="5" />
            </g>
          )}

          {/* Legs & Feet */}
          <rect x="6" y={legSwing > 0 ? '16' : '15'} width="2" height="5" fill="#1c54e0" />
          <rect x="10" y={legSwing > 0 ? '15' : '16'} width="2" height="5" fill="#1c54e0" />
          <rect x="5" y={legSwing > 0 ? '20' : '19'} width="3" height="2" fill="#dbe8ff" />
          <rect x="10" y={legSwing > 0 ? '19' : '20'} width="3" height="2" fill="#dbe8ff" />
        </svg>
      </div>
    </div>
  );
}
