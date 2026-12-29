import React from 'react';

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

function OdometerDigit({ char }) {
  const num = Number(char);
  if (Number.isNaN(num)) {
    return <span className="inline-block leading-none">{char}</span>;
  }

  return (
    <span className="relative inline-block h-[1em] w-[0.62em] overflow-hidden align-top leading-none">
      <span
        className="flex flex-col transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
        style={{ transform: `translateY(-${num * 10}%)` }}
      >
        {DIGITS.map((d) => (
          <span key={d} className="h-[1em] flex items-center justify-center leading-none">
            {d}
          </span>
        ))}
      </span>
    </span>
  );
}

/**
 * Pin UI-inspired rolling odometer price display.
 * Smoothly scrolls each digit wheel when switching Monthly <-> Annual billing.
 */
export default function OdometerNumber({ value, prefix = '$', className = '' }) {
  const chars = String(value).split('');
  return (
    <span className={`inline-flex items-baseline font-display tabular-nums leading-none ${className}`}>
      <span className="mr-0.5 leading-none">{prefix}</span>
      {chars.map((c, idx) => (
        <OdometerDigit key={`${idx}-${chars.length}`} char={c} />
      ))}
    </span>
  );
}
