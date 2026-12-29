import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQS = [
  {
    q: 'When do the macOS, Windows, and Linux apps launch?',
    a: 'We are building the native desktop engine right now. Early access invites go out in waves starting with Linux (.AppImage/.deb), macOS (Apple Silicon & Intel .dmg), and Windows (.exe).',
  },
  {
    q: 'Do I need to pay for an AI API key?',
    a: 'No. Starter works out of the box with Aether’s local smart planner and Wikimedia Commons public archives. If you want LLM directing, plug in your own Gemini or Groq key.',
  },
  {
    q: 'Does my footage leave my computer?',
    a: 'No. Rendering, project manifests, captions, and edits stay strictly local on your drive — zero cloud upload queues and zero watermarks on paid plans.',
  },
  {
    q: 'Where do the documentary images come from?',
    a: 'From public-domain and Creative Commons libraries like Wikimedia Commons, with an automatic credits.txt file generated for every project so you can paste attribution straight into your description.',
  },
  {
    q: 'Can I edit manually without the AI agent?',
    a: 'Yes. Switch seamlessly between prompt-driven single-shot edits and a full multi-track timeline with trim handles, transitions, color grading, and undo/redo.',
  },
];

export default function FaqSection() {
  const [openIdx, setOpenIdx] = useState(0);

  return (
    <section id="faq" className="py-24 px-5 scroll-mt-20">
      <div className="max-w-3xl mx-auto space-y-10">
        <div className="text-center space-y-3">
          <div className="font-mono-tech text-xs uppercase tracking-[0.22em] text-[#5f90ff]">FAQ</div>
          <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white">
            Common questions
          </h2>
        </div>

        <div className="divide-y divide-white/[0.08] rounded-3xl bg-[#0d121d]/75 border border-white/[0.09] backdrop-blur-md overflow-hidden">
          {FAQS.map((item, idx) => {
            const open = openIdx === idx;
            return (
              <div key={item.q}>
                <button
                  onClick={() => setOpenIdx(open ? -1 : idx)}
                  className="w-full px-6 py-5 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-white/[0.02] transition-colors"
                >
                  <span className="font-display font-semibold text-base text-white">{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#7da8ff] shrink-0 transition-transform duration-300 ${
                      open ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                <div
                  className={`grid transition-all duration-300 ease-out ${
                    open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                  }`}
                >
                  <div className="overflow-hidden">
                    <p className="px-6 pb-5 text-sm text-[#99a7c2] leading-relaxed">{item.a}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
