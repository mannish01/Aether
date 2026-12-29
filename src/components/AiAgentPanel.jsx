import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, ArrowUp, Undo2, Loader2, Check } from 'lucide-react';

const QUICK_CHIPS = [
  { label: 'Tighter pacing', cmd: 'Tighten pacing to 30 seconds total' },
  { label: 'Fade all', cmd: 'Apply fade transitions to all clips' },
  { label: 'Map view', cmd: 'Show this shot on a map' },
  { label: '9:16 vertical', cmd: 'Switch to 9:16 vertical for Reels' },
  { label: 'Add music', cmd: 'Turn on ambient music' },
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
      <div className="pb-2 mb-2 flex items-center justify-between text-[11px]">
        <span className="inline-flex items-center gap-1.5 text-[#8e8e98] font-medium">
          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: preset.accent }} />
          {provider === 'local' ? 'AI Co-Editor' : provider}
        </span>
        {canUndo && (
          <button
            onClick={onUndo}
            className="inline-flex items-center gap-1 text-[#a1a1aa] hover:text-white cursor-pointer"
          >
            <Undo2 className="w-3 h-3" /> Undo
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto space-y-2 pr-0.5 min-h-[140px]">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center py-8 gap-2 text-[#71717a]">
            <Sparkles className="w-5 h-5" style={{ color: preset.accent }} />
            <span className="text-xs text-[#a1a1aa]">Describe an edit to this scene or timeline</span>
          </div>
        )}
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`rounded-xl px-3 py-2 text-xs leading-snug ${
              msg.role === 'user'
                ? 'bg-[#26262d] text-[#f4f4f5] ml-5'
                : 'bg-[#1e1e23] text-[#e4e4e7] mr-3 border border-[#2c2c34]'
            }`}
          >
            <p>{msg.text}</p>
            {Array.isArray(msg.actions) && msg.actions.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1">
                {msg.actions.map((line, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#151518] text-[10px] text-[#c4c4cc]"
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
          <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-[#1e1e23] border border-[#2c2c34] text-xs text-[#a1a1aa]">
            <Loader2 className="w-3 h-3 animate-spin" style={{ color: preset.accent }} />
            Applying...
          </div>
        )}
        <div ref={endRef} />
      </div>

      <div className="pt-2 pb-2 flex flex-wrap gap-1">
        {QUICK_CHIPS.map((chip) => (
          <button
            key={chip.label}
            onClick={() => onSendCommand(chip.cmd)}
            disabled={busy}
            className="text-[10.5px] px-2.5 py-1 rounded-full bg-[#1e1e23] border border-[#2c2c34] hover:border-[#4a4a55] text-[#d4d4dc] cursor-pointer disabled:opacity-40 transition-colors"
          >
            {chip.label}
          </button>
        ))}
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-1.5 p-1 rounded-full bg-[#0d0d0f] border border-[#2c2c34] focus-within:border-[#4a4a55] transition-colors"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask AI to edit..."
          className="flex-1 min-w-0 bg-transparent px-3 py-1.5 text-xs text-[#f4f4f5] outline-none placeholder:text-[#5f5f6a]"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="w-7 h-7 rounded-full flex items-center justify-center cursor-pointer shrink-0 disabled:opacity-30 bg-[#f4f4f5] text-[#0d0d0f] hover:bg-white transition-colors"
        >
          <ArrowUp className="w-3.5 h-3.5 stroke-[2.5]" />
        </button>
      </form>
    </div>
  );
}
