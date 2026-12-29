import React, { useState, useEffect } from 'react';
import { Check, Loader2, RotateCcw, Sparkles } from 'lucide-react';

const AGENT_STEPS = [
  {
    id: 'parse',
    title: 'Reading script & extracting locations',
    detail: 'Detected "Paris", "Florence", "1911", and 8 narrative beats.',
    duration: '0.4s',
  },
  {
    id: 'archive',
    title: 'Fetching archival photography',
    detail: 'Matched 6 public-domain stills from Wikimedia Commons with credits.',
    duration: '1.2s',
  },
  {
    id: 'maps',
    title: 'Plotting animated route maps',
    detail: 'Generated great-circle arc from Paris (48.86°N) → Florence (43.77°N).',
    duration: '0.7s',
  },
  {
    id: 'sync',
    title: 'Syncing cuts, captions & score',
    detail: 'Aligned Ken Burns push-ins and ducked ambient bed under narration.',
    duration: '0.9s',
  },
  {
    id: 'render',
    title: 'Ready for local GPU export',
    detail: 'Timeline built — change any single shot with a prompt.',
    duration: 'Done',
  },
];

/**
 * Pin UI-inspired Thinking Timeline showcasing how Aether's agent plans a film.
 */
export default function ThinkingTimeline() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [running, setRunning] = useState(true);

  useEffect(() => {
    if (!running) return;
    if (activeIdx >= AGENT_STEPS.length) {
      setRunning(false);
      return;
    }
    const timer = setTimeout(() => {
      setActiveIdx((i) => i + 1);
    }, 1150);
    return () => clearTimeout(timer);
  }, [activeIdx, running]);

  const replay = () => {
    setActiveIdx(0);
    setRunning(true);
  };

  return (
    <div className="rounded-3xl bg-[#0d121d]/85 backdrop-blur-xl border border-white/[0.1] p-6 sm:p-8 shadow-[0_24px_60px_rgba(0,0,0,0.5)]">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 pb-5 mb-6 border-b border-white/[0.08]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#2363f5]/20 border border-[#5f90ff]/40 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-[#7da8ff]" />
          </div>
          <div>
            <div className="font-display font-semibold text-sm text-white">Aether Agent Trace</div>
            <div className="font-mono-tech text-[10px] text-[#7f8faa]">
              {running ? 'Thinking through your script...' : 'Finished in 3.2s · 8 shots planned'}
            </div>
          </div>
        </div>
        <button
          onClick={replay}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-xs font-medium text-[#d3ddf0] cursor-pointer transition-colors"
        >
          <RotateCcw className="w-3 h-3" /> Replay
        </button>
      </div>

      {/* Connected Vertical Timeline */}
      <div className="relative space-y-5 pl-7">
        <div className="absolute left-[11px] top-2 bottom-2 w-px bg-white/[0.1]" />
        <div
          className="absolute left-[11px] top-2 w-px bg-gradient-to-b from-[#2363f5] to-[#73f0ff] transition-all duration-700"
          style={{
            height: `${Math.min(100, (activeIdx / Math.max(1, AGENT_STEPS.length - 1)) * 100)}%`,
          }}
        />

        {AGENT_STEPS.map((step, idx) => {
          const done = idx < activeIdx;
          const current = idx === activeIdx && running;
          return (
            <div
              key={step.id}
              className={`relative transition-all duration-500 ${
                idx <= activeIdx ? 'opacity-100 translate-y-0' : 'opacity-35 translate-y-1'
              }`}
            >
              {/* Node */}
              <div
                className={`absolute -left-7 top-0.5 w-6 h-6 rounded-full border flex items-center justify-center transition-colors ${
                  done
                    ? 'bg-[#2363f5] border-[#7da8ff] text-white'
                    : current
                    ? 'bg-[#101c38] border-[#5f90ff] text-[#73f0ff]'
                    : 'bg-[#0b0f18] border-white/[0.14] text-white/30'
                }`}
              >
                {done ? (
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                ) : current ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <span className="w-1.5 h-1.5 rounded-full bg-current" />
                )}
              </div>

              <div className="flex items-start justify-between gap-3">
                <div className="space-y-0.5">
                  <div className={`text-sm font-medium ${done || current ? 'text-white' : 'text-[#8c9ab5]'}`}>
                    {step.title}
                  </div>
                  <p className="text-xs text-[#8a99b5] leading-relaxed">{step.detail}</p>
                </div>
                <span className="font-mono-tech text-[10px] text-[#6d7d99] shrink-0 mt-0.5">
                  {done ? step.duration : current ? '...' : '—'}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
