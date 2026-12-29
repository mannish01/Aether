import React from 'react';
import { Sparkles, Upload, Loader2, Map as MapIcon, BookOpen, Film } from 'lucide-react';
import { STYLE_PRESETS } from '../lib/styles.js';

const SAMPLE_STORIES = [
  {
    id: 'mona-lisa',
    title: 'The Missing Mona Lisa (1911)',
    style: 'true-crime',
    meta: 'Paris · Florence · 8 scenes',
    script: `On the morning of August twenty-first, nineteen eleven, the Louvre Museum in Paris was closed for cleaning. Inside the Salon Carré hung the most famous painting on Earth, yet nobody was watching it. At seven A.M., a handyman named Vincenzo Peruggia walked straight up to the Mona Lisa and lifted it off the wall. He unframed the masterpiece inside a service stairwell, tucked it beneath his white smock, and stepped calmly into the streets of Paris. For twenty-eight hours, not a single guard noticed the empty nails. When the painter Louis Béroud arrived to sketch the portrait, he discovered only four iron hooks staring back at him. France erupted into panic, and newspapers offered a reward so large that even Pablo Picasso was questioned by police. Two years later, a letter arrived in Florence offering to return the painting to Italy.`,
  },
  {
    id: 'berlin-airlift',
    title: 'The Berlin Airlift (1948)',
    style: 'map-wars',
    meta: 'London · Berlin · 6 scenes',
    script: `In June nineteen forty-eight, the Soviet Union blocked every road, railway, and canal leading into West Berlin. Two million people were cut off from food, coal, and medicine inside divided Germany. Rather than retreat or trigger a war, Allied commanders in London and Washington launched the largest airlift in history. Cargo planes landed at Tempelhof Airport every ninety seconds, day and night, through fog and winter storms. Over fifteen months, pilots flew more than two hundred and seventy thousand missions into the city. In May nineteen forty-nine, the blockade finally collapsed, proving Berlin would remain connected by air.`,
  },
  {
    id: 'alexandria',
    title: 'Library of Alexandria',
    style: 'deep-history',
    meta: 'Egypt · Rome · 5 scenes',
    script: `Founded on the coast of Egypt over two thousand years ago, the Great Library of Alexandria tried to collect every book ever written. Ships arriving in the harbor were searched for scrolls, which scribes copied before returning the originals to their captains. Scholars from across the Mediterranean gathered in Cairo and Alexandria to measure the circumference of the Earth and map the stars. When war reached Egypt from Rome, fire swept near the docks and threatened the ancient collection. Though the exact day of its loss remains debated, the dream of a single archive for human knowledge never disappeared.`,
  },
];

export default function StorySetupView({
  title,
  onTitleChange,
  script,
  onScriptChange,
  styleId,
  onStyleChange,
  audioUrl,
  audioDuration,
  onAudioUpload,
  generating,
  onGenerate,
  preset,
}) {
  return (
    <main className="flex-1 overflow-y-auto bg-[#0d0d0f] px-4 py-8 sm:py-12">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Heading */}
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#f4f4f5]">
            Turn a script into an interactive documentary
          </h1>
          <p className="text-sm text-[#8e8e98]">
            Paste your narration below or load a sample story. Aether maps locations, fetches archival photos, and builds chapters you can explore or edit.
          </p>
        </div>

        {/* Sample Stories */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {SAMPLE_STORIES.map((story) => (
            <button
              key={story.id}
              onClick={() => {
                onTitleChange(story.title);
                onStyleChange(story.style);
                onScriptChange(story.script);
              }}
              className="text-left p-3.5 rounded-xl bg-[#151518] border border-[#2c2c34] hover:border-[#3f3f4a] transition-colors cursor-pointer space-y-1"
            >
              <div className="text-xs font-medium text-[#f4f4f5] truncate">{story.title}</div>
              <div className="text-[11px] text-[#8e8e98] flex items-center gap-1.5">
                <MapIcon className="w-3 h-3 shrink-0" />
                <span className="truncate">{story.meta}</span>
              </div>
            </button>
          ))}
        </div>

        {/* Main Script Card */}
        <div className="rounded-2xl bg-[#151518] border border-[#2c2c34] p-4 sm:p-5 space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#b4b4bd]">Project title</label>
            <input
              value={title}
              onChange={(e) => onTitleChange(e.target.value)}
              placeholder="e.g. The Missing Mona Lisa (1911)"
              className="w-full rounded-lg bg-[#0d0d0f] border border-[#2c2c34] px-3 py-2 text-sm text-[#f4f4f5] outline-none focus:border-[#3b82f6]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#b4b4bd]">Documentary script</label>
            <textarea
              value={script}
              onChange={(e) => onScriptChange(e.target.value)}
              rows={8}
              placeholder="Paste your documentary script here. Mention cities, years, or events to auto-generate animated maps and archival visuals..."
              className="w-full rounded-lg bg-[#0d0d0f] border border-[#2c2c34] p-3 text-sm leading-relaxed text-[#f4f4f5] outline-none focus:border-[#3b82f6] resize-y"
            />
          </div>

          {/* Style + Audio Row */}
          <div className="flex flex-col sm:flex-row gap-3 sm:items-end justify-between pt-1">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#b4b4bd] block">Visual style</label>
              <div className="flex flex-wrap gap-1.5">
                {Object.values(STYLE_PRESETS).map((st) => {
                  const active = st.id === styleId;
                  return (
                    <button
                      key={st.id}
                      onClick={() => onStyleChange(st.id)}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors"
                      style={{
                        backgroundColor: active ? st.accentDim : '#0d0d0f',
                        borderColor: active ? st.accent : '#2c2c34',
                        color: active ? st.accent : '#b4b4bd',
                      }}
                    >
                      {st.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg border border-dashed border-[#3a3a45] hover:border-[#60a5fa] bg-[#0d0d0f] text-xs text-[#d4d4dc] cursor-pointer shrink-0">
              <Upload className="w-3.5 h-3.5" />
              {audioUrl ? `Voice-over (${audioDuration?.toFixed(1) || '—'}s)` : 'Add voice-over (.mp3 / .wav)'}
              <input type="file" accept="audio/*" onChange={onAudioUpload} className="hidden" />
            </label>
          </div>

          {/* Primary Action */}
          <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-t border-[#24242b]">
            <div className="flex items-center gap-4 text-[11px] text-[#8e8e98]">
              <span className="inline-flex items-center gap-1"><BookOpen className="w-3.5 h-3.5" /> Archival photos</span>
              <span className="inline-flex items-center gap-1"><MapIcon className="w-3.5 h-3.5" /> Auto maps</span>
              <span className="inline-flex items-center gap-1"><Film className="w-3.5 h-3.5" /> Full editor</span>
            </div>
            <button
              onClick={onGenerate}
              disabled={generating || !script.trim()}
              className="px-5 py-2.5 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 transition-colors"
              style={{ backgroundColor: preset.accent, color: '#0d0d0f' }}
            >
              {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {generating ? 'Building documentary...' : 'Build documentary'}
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
