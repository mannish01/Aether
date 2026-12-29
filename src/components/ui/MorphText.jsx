import React, { useEffect, useState } from 'react';

/**
 * Smooth blur + vertical cross-morph rotating text component.
 */
export default function MorphText({
  words = ['documentary.', 'investigation.', 'map story.', 'video essay.'],
  intervalMs = 2600,
  className = '',
}) {
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState('in'); // 'in' | 'out'

  useEffect(() => {
    const timer = setInterval(() => {
      setPhase('out');
      const swap = setTimeout(() => {
        setIndex((i) => (i + 1) % words.length);
        setPhase('in');
      }, 360);
      return () => clearTimeout(swap);
    }, intervalMs);

    return () => clearInterval(timer);
  }, [words.length, intervalMs]);

  return (
    <span className={`inline-grid align-bottom overflow-visible ${className}`}>
      <span
        className="col-start-1 row-start-1 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
        style={{
          opacity: phase === 'in' ? 1 : 0,
          filter: phase === 'in' ? 'blur(0px)' : 'blur(10px)',
          transform: phase === 'in' ? 'translateY(0%) scale(1)' : 'translateY(-18%) scale(0.96)',
        }}
      >
        {words[index]}
      </span>
    </span>
  );
}
