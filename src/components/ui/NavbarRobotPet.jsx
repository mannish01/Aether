import React, { useState, useEffect, useRef } from 'react';

const WORDS = {
  walk: ['CUT', 'SYNC', 'MAP', 'ZOOM', 'CLIP', 'SNAP'],
  climb: ['CLIMB', 'UP!', 'STEP', 'TOP!'],
  hang: ['HANG', 'WHOA', 'HOLD', 'SWING'],
  sit: ['CHILL', 'READY', 'WAIT'],
  stop: ['HEY!', 'OH!', 'HI!', 'STOP'],
};

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Full-navbar autonomous humanoid pixel robot pet.
 * - Freezes/stops whenever the user interacts anywhere on the page.
 * - When the user is idle, roams across the entire navbar:
 *   walks, climbs up the pixelated A logo (with step progression),
 *   and hangs from the bottom edge of the navbar by its hands.
 * - Simple clean floating text with a curved SVG underline (no box, no glow).
 */
export default function NavbarRobotPet() {
  const trackRef = useRef(null);
  const idleTimerRef = useRef(null);
  const isUserActiveRef = useRef(false);
  const stateRef = useRef({
    mode: 'walk', // 'walk' | 'to_logo' | 'climb' | 'hang' | 'sit' | 'stopped'
    x: 90,
    dir: 1,
    climbProgress: 0, // 0 bottom -> 1 top of logo
    climbDir: 1,
    hangProgress: 0, // 0 upright -> 1 dangling below navbar
    hangTimer: 0,
    sitTimer: 0,
    frame: 0,
  });

  const [render, setRender] = useState({
    mode: 'walk',
    x: 90,
    dir: 1,
    climbProgress: 0,
    hangProgress: 0,
    frame: 0,
  });
  const [word, setWord] = useState('HI');
  const [showWord, setShowWord] = useState(true);
  const wordTimerRef = useRef(null);

  const say = (text, duration = 2000) => {
    setWord(text);
    setShowWord(true);
    if (wordTimerRef.current) clearTimeout(wordTimerRef.current);
    wordTimerRef.current = setTimeout(() => setShowWord(false), duration);
  };

  // Global user activity detector: any interaction stops the robot; idle resumes roaming
  useEffect(() => {
    const onUserActivity = () => {
      if (!isUserActiveRef.current) {
        isUserActiveRef.current = true;
        if (stateRef.current.mode !== 'climb' && stateRef.current.mode !== 'hang') {
          stateRef.current.mode = 'stopped';
          say(pick(WORDS.stop), 1400);
        }
      }
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      idleTimerRef.current = setTimeout(() => {
        isUserActiveRef.current = false;
        const s = stateRef.current;
        if (s.mode === 'stopped') {
          const r = Math.random();
          if (r < 0.3) {
            s.mode = 'to_logo';
            say('CLIMB', 1800);
          } else if (r < 0.58) {
            s.mode = 'hang';
            s.hangTimer = 28;
            say(pick(WORDS.hang), 2200);
          } else {
            s.mode = 'walk';
            say(pick(WORDS.walk), 1800);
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

  // Main animation tick (runs smoothly at ~10 fps for crisp pixel motion)
  useEffect(() => {
    const tick = setInterval(() => {
      const s = stateRef.current;
      const trackW = Math.max(260, (trackRef.current?.clientWidth || 900) - 34);
      s.frame = (s.frame + 1) % 4;

      if (s.mode === 'stopped') {
        s.hangProgress = Math.max(0, s.hangProgress - 0.15);
      } else if (s.mode === 'walk') {
        s.climbProgress = 0;
        s.hangProgress = 0;
        s.x += s.dir * 5;
        if (s.x >= trackW) {
          s.x = trackW;
          s.dir = -1;
        } else if (s.x <= 8) {
          s.x = 8;
          s.dir = 1;
        }

        // Occasionally pick a fun action while roaming idle
        if (Math.random() < 0.025) {
          const r = Math.random();
          if (r < 0.32) {
            s.mode = 'to_logo';
            say('CLIMB', 1800);
          } else if (r < 0.6) {
            s.mode = 'hang';
            s.hangTimer = 26;
            say(pick(WORDS.hang), 2200);
          } else {
            s.mode = 'sit';
            s.sitTimer = 18;
            say(pick(WORDS.sit), 1800);
          }
        }
      } else if (s.mode === 'to_logo') {
        s.dir = -1;
        s.x = Math.max(4, s.x - 7);
        if (s.x <= 5) {
          s.mode = 'climb';
          s.climbProgress = 0;
          s.climbDir = 1;
          say('UP!', 1600);
        }
      } else if (s.mode === 'climb') {
        // Visible stepped climbing progression up & down the A logo
        s.climbProgress += s.climbDir * 0.09;
        if (s.climbProgress >= 1) {
          s.climbProgress = 1;
          s.climbDir = -1;
          say('TOP!', 1500);
        } else if (s.climbProgress <= 0 && s.climbDir === -1) {
          s.climbProgress = 0;
          s.climbDir = 1;
          s.mode = isUserActiveRef.current ? 'stopped' : 'walk';
          s.dir = 1;
          say('DOWN', 1400);
        }
      } else if (s.mode === 'hang') {
        // Drop down to grip the bottom edge of the navbar
        s.hangProgress = Math.min(1, s.hangProgress + 0.16);
        s.hangTimer -= 1;
        if (s.hangTimer <= 0) {
          s.hangProgress = 0;
          s.mode = isUserActiveRef.current ? 'stopped' : 'walk';
          say('SAFE', 1400);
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
    }, 110);

    return () => clearInterval(tick);
  }, []);

  const isClimbing = render.mode === 'climb';
  const isHanging = render.mode === 'hang';
  const isWalking = render.mode === 'walk' || render.mode === 'to_logo';
  const isStopped = render.mode === 'stopped';

  // Vertical position: climbs up the logo (-14px) or hangs down below navbar bottom (+30px)
  const offsetY = isClimbing
    ? 10 - render.climbProgress * 22
    : isHanging
    ? 10 + render.hangProgress * 24
    : isWalking && render.frame % 2 === 0
    ? 8
    : 10;

  const legSwing = isWalking || isClimbing ? (render.frame % 2 === 0 ? 1 : -1) : 0;
  const hangSway = isHanging ? (render.frame < 2 ? -1 : 1) : 0;

  return (
    <div
      ref={trackRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 inset-y-0 overflow-visible z-40"
    >
      <div
        style={{
          transform: `translate3d(${render.x}px, ${offsetY}px, 0)`,
          transition: 'transform 110ms linear',
        }}
        className="absolute left-0 top-0 flex flex-col items-center"
      >
        {/* Simple floating text with curved SVG underline (NO box, NO glow) */}
        <div
          className={`mb-0.5 flex flex-col items-center transition-opacity duration-200 ${
            showWord ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <span className="text-[10px] font-semibold tracking-wider text-white/95 leading-none whitespace-nowrap">
            {word}
          </span>
          <svg
            width="28"
            height="6"
            viewBox="0 0 28 6"
            fill="none"
            className="-mt-[1px]"
          >
            <path
              d="M2 2 Q14 6.5 26 2"
              stroke="#7da8ff"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </div>

        {/* Tiny climb progress bar only while climbing the logo */}
        {isClimbing && (
          <div className="mb-0.5 w-6 h-[2px] bg-white/20 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#7da8ff]"
              style={{ width: `${Math.round(render.climbProgress * 100)}%` }}
            />
          </div>
        )}

        {/* 18x22 Humanoid Pixel Robot */}
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 18 22"
          width={24}
          height={29}
          shapeRendering="crispEdges"
          style={{
            transform: `scaleX(${render.dir}) ${isHanging ? `rotate(${hangSway * 5}deg)` : ''}`,
            transformOrigin: isHanging ? 'top center' : 'center',
          }}
          className="block"
        >
          {/* Antenna */}
          <rect x="8" y="0" width="2" height="2" fill={isClimbing || isHanging ? '#ffd166' : '#73b8ff'} />
          <rect x="8" y="2" width="2" height="1" fill="#3578ff" />

          {/* Humanoid Head & Visor */}
          <rect x="5" y="3" width="8" height="6" fill="#3578ff" />
          <rect x="5" y="3" width="8" height="1" fill="#9bc0ff" />
          <rect x="6" y="5" width="6" height="3" fill="#0b101b" />
          {/* Eyes */}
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

          {/* Neck */}
          <rect x="8" y="9" width="2" height="1" fill="#1c54e0" />

          {/* Humanoid Torso */}
          <rect x="5" y="10" width="8" height="6" fill="#2363f5" />
          <rect x="6" y="11" width="6" height="1" fill="#73b8ff" />
          <rect x="8" y="12" width="2" height="2" fill="#dbe8ff" />

          {/* Arms — raised UP when climbing or hanging off navbar bottom */}
          {isHanging || isClimbing ? (
            <g fill="#8db4ff">
              <rect x="3" y={legSwing > 0 ? '4' : '5'} width="2" height="6" />
              <rect x="13" y={legSwing > 0 ? '5' : '4'} width="2" height="6" />
            </g>
          ) : (
            <g fill="#8db4ff">
              <rect x="3" y={legSwing > 0 ? '10' : '11'} width="2" height="5" />
              <rect x="13" y={legSwing > 0 ? '11' : '10'} width="2" height="5" />
            </g>
          )}

          {/* Legs — articulated walk/climb/dangle */}
          <rect x="6" y={legSwing > 0 ? '16' : '15'} width="2" height="5" fill="#1c54e0" />
          <rect x="10" y={legSwing > 0 ? '15' : '16'} width="2" height="5" fill="#1c54e0" />
          {/* Feet */}
          <rect x="5" y={legSwing > 0 ? '20' : '19'} width="3" height="2" fill="#dbe8ff" />
          <rect x="10" y={legSwing > 0 ? '19' : '20'} width="3" height="2" fill="#dbe8ff" />
        </svg>
      </div>
    </div>
  );
}
