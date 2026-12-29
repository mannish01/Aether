import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, ArrowUp, Undo2, Loader2, Check } from 'lucide-react';

const QUICK_CHIPS = [
  { label: 'Tighter', cmd: 'Tighten pacing to 30 seconds total' },
  { label: 'Fade all', cmd: 'Apply fade transitions to all clips' },
  { label: '9:16', cmd: 'Switch to 9:16 vertical for Reels' },
  { label: 'Noir B&W', cmd: 'Make all clips black and white' },
  { label: 'Score', cmd: 'Turn on ambient music' },
  { label: 'Split', cmd: 'Split this shot in half' },
];

export default function AiAgentPanel({
  messages,
  onSendCommand,
  onUndo,
  canUndo,
  busy,
  preset,
  provider,
}) {
  const [input, setInput] = useState('');
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, busy]);

  const handleSubmit = (e) => {
    e?.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || busy) return;
    setInput('');
    onSendCommand(trimmed);
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Minimal Status Row */}
      <div className="pb-2 mb-2 flex items-center justify-between text-[10px]">
        <span className="inline-flex items-center gap-1.5 text-[#8c8c98] font-medium">
          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: preset.accent }} />
          {provider === 'local' ? 'Local' : provider}
        </span>
        {canUndo && (
          <button
            onClick={onUndo}
            className="inline-flex items-center gap-1 text-[#8c8c98] hover:text-white cursor-pointer"
          >
            <Undo2 className="w-3 h-3" /> Undo
          </button>
        )}
      </div>

      {/* Chat Stream */}
      <div className="flex-1 overflow-y-auto space-y-2 pr-0.5 min-h-[140px]">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center py-10 gap-2 opacity-60">
            <Sparkles className="w-5 h-5" style={{ color: preset.accent }} />
            <span className="text-[11px] text-[#9b9ba8]">Ask for any edit</span>
          </div>
        )}
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`rounded-2xl px-3 py-2 text-[12px] leading-snug ${
              msg.role === 'user'
                ? 'bg-white/10 text-white ml-6'
                : 'bg-[#14141a] text-[#e6e5df] mr-4 border border-white/[0.06]'
            }`}
          >
            <p>{msg.text}</p>
            {Array.isArray(msg.actions) && msg.actions.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1">
                {msg.actions.map((line, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-white/[0.05] text-[9.5px] text-[#c7c6ce]"
                  >
                    <Check className="w-2.5 h-2.5 shrink-0" style={{ color: preset.accent }} />
                    {line}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
        {busy && (
          <div className="inline-flex items-center gap-2 px-3 py-2 rounded-2xl bg-[#14141a] border border-white/[0.06] text-[11px] text-[#9a9aa6]">
            <Loader2 className="w-3 h-3 animate-spin" style={{ color: preset.accent }} />
            Applying...
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Compact Action Chips */}
      <div className="pt-2 pb-2 flex flex-wrap gap-1">
        {QUICK_CHIPS.map((chip) => (
          <button
            key={chip.label}
            onClick={() => onSendCommand(chip.cmd)}
            disabled={busy}
            className="text-[10px] font-medium px-2.5 py-1 rounded-full bg-white/[0.05] hover:bg-white/[0.11] text-[#d4d3da] cursor-pointer disabled:opacity-40 transition-colors"
          >
            {chip.label}
          </button>
        ))}
      </div>

      {/* Sleek Composer */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-1.5 p-1 rounded-full bg-[#15151c] border border-white/[0.09] focus-within:border-[var(--accent)] transition-colors"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Edit command..."
          className="flex-1 min-w-0 bg-transparent px-3 py-1.5 text-xs outline-none placeholder:text-[#666673]"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="w-7 h-7 rounded-full flex items-center justify-center cursor-pointer shrink-0 disabled:opacity-30 transition-transform active:scale-95"
          style={{ backgroundColor: preset.accent, color: '#070709' }}
        >
          <ArrowUp className="w-3.5 h-3.5 stroke-[2.5]" />
        </button>
      </form>
    </div>
  );
}
