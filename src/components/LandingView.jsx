import React from 'react';
import {
  Play,
  Image as ImageIcon,
  Map as MapIcon,
  Mic,
  Music,
  Wand2,
  Download,
  ArrowRight,
  Sparkles,
} from 'lucide-react';

const FEATURES = [
  {
    Icon: ImageIcon,
    title: 'Finds the pictures',
    desc: 'Real photos from public archives, matched automatically to every line of your script.',
  },
  {
    Icon: MapIcon,
    title: 'Draws the maps',
    desc: 'Name a city, border, or route in the script and the animated map shows it.',
  },
  {
    Icon: Mic,
    title: 'Follows your voice',
    desc: 'Captions, pictures, and cuts land smoothly in sync with your uploaded voice-over.',
  },
  {
    Icon: Music,
    title: 'Adds music and sound',
    desc: 'Built-in ambient documentary score tuned to the mood of your chosen style.',
  },
  {
    Icon: Wand2,
    title: 'Changes one shot',
    desc: 'Type what you want for a single shot. The rest stays intact, with instant undo.',
  },
  {
    Icon: Download,
    title: 'Gives you the film',
    desc: 'Export a rendered video plus a formatted list of picture credits ready to publish.',
  },
];

const STEPS = [
  { n: '01', title: 'Bring your script and voice', desc: 'Paste your script and drop in an .mp3 or .wav narration.' },
  { n: '02', title: 'Pick a style', desc: 'True Crime, Map Wars, or Deep History — each with its own look.' },
  { n: '03', title: 'Build the film', desc: 'Aether plans every shot, pulls archival photos, and draws the maps.' },
  { n: '04', title: 'Change any shot', desc: 'Explore chapters, edit on the timeline, or tell the AI what to swap.' },
];

const FILMS = [
  {
    id: 'mona-lisa',
    title: 'The Missing Mona Lisa (1911)',
    genre: 'True crime',
    style: 'true-crime',
    accent: '#e8b931',
    script: `On the morning of August twenty-first, nineteen eleven, the Louvre Museum in Paris was closed for cleaning. Inside the Salon Carré hung the most famous painting on Earth, yet nobody was watching it. At seven A.M., a handyman named Vincenzo Peruggia walked straight up to the Mona Lisa and lifted it off the wall. He unframed the masterpiece inside a service stairwell, tucked it beneath his white smock, and stepped calmly into the streets of Paris. For twenty-eight hours, not a single guard noticed the empty nails. When the painter Louis Béroud arrived to sketch the portrait, he discovered only four iron hooks staring back at him. France erupted into panic, and newspapers offered a reward so large that even Pablo Picasso was questioned by police. Two years later, a letter arrived in Florence offering to return the painting to Italy.`,
  },
  {
    id: 'berlin-airlift',
    title: 'The Berlin Airlift (1948)',
    genre: 'War & geopolitics',
    style: 'map-wars',
    accent: '#3b78ff',
    script: `In June nineteen forty-eight, the Soviet Union blocked every road, railway, and canal leading into West Berlin. Two million people were cut off from food, coal, and medicine inside divided Germany. Rather than retreat or trigger a war, Allied commanders in London and Washington launched the largest airlift in history. Cargo planes landed at Tempelhof Airport every ninety seconds, day and night, through fog and winter storms. Over fifteen months, pilots flew more than two hundred and seventy thousand missions into the city. In May nineteen forty-nine, the blockade finally collapsed, proving Berlin would remain connected by air.`,
  },
  {
    id: 'alexandria',
    title: 'Library of Alexandria',
    genre: 'Ancient history',
    style: 'deep-history',
    accent: '#10b981',
    script: `Founded on the coast of Egypt over two thousand years ago, the Great Library of Alexandria tried to collect every book ever written. Ships arriving in the harbor were searched for scrolls, which scribes copied before returning the originals to their captains. Scholars from across the Mediterranean gathered in Cairo and Alexandria to measure the circumference of the Earth and map the stars. When war reached Egypt from Rome, fire swept near the docks and threatened the ancient collection. Though the exact day of its loss remains debated, the dream of a single archive for human knowledge never disappeared.`,
  },
];

export default function LandingView({ onOpenStudio, onOpenEditor, onLoadFilm }) {
  return (
    <div className="flex-1 overflow-y-auto bg-[#0b0d10] text-white">
      {/* Subtle top blue ambient glow */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px] opacity-30"
        style={{
          background: 'radial-gradient(ellipse 65% 55% at 50% 0%, rgba(35, 99, 245, 0.55), transparent 70%)',
        }}
      />

      <div className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 py-14 sm:py-20 space-y-20">
        {/* Hero */}
        <section className="text-center max-w-3xl mx-auto space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#13161b] border border-[#232933] text-xs text-[#8db0ff]">
            <Sparkles className="w-3.5 h-3.5 text-[#3b78ff]" />
            <span>Runs locally in your browser · Free Wikimedia archives</span>
          </div>

          <h1 className="font-display text-4xl sm:text-6xl font-bold tracking-tight leading-[1.05] text-white">
            Write the story.
            <br />
            <span className="text-[#5f90ff]">Get the documentary.</span>
          </h1>

          <p className="text-base sm:text-lg text-[#939ba8] max-w-xl mx-auto leading-relaxed">
            Aether finds the pictures, draws the maps, and cuts the film to your voice. Then change any shot by typing or inside the full editor.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              onClick={onOpenStudio}
              className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#2363f5] hover:bg-[#1b55e3] text-white inline-flex items-center gap-2 cursor-pointer transition-colors shadow-[0_0_24px_rgba(35,99,245,0.4)]"
            >
              Open Studio <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={onOpenEditor}
              className="px-5 py-2.5 rounded-xl text-sm font-medium bg-[#13161b] hover:bg-[#181c22] border border-[#232933] text-white inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Play className="w-4 h-4 text-[#5f90ff]" /> Open Editor
            </button>
          </div>
        </section>

        {/* Films Showcase */}
        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white">Films made with Aether</h2>
              <p className="text-sm text-[#939ba8] mt-1">Click any film to open, explore its maps, and edit every shot.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {FILMS.map((film) => (
              <button
                key={film.id}
                onClick={() => onLoadFilm(film)}
                className="group text-left rounded-2xl bg-[#13161b] border border-[#1d222a] hover:border-[#2363f5]/70 overflow-hidden transition-all cursor-pointer flex flex-col"
              >
                <div
                  className="aspect-video relative flex items-center justify-center p-5"
                  style={{
                    background: `radial-gradient(circle at 30% 30%, ${film.accent}33, #0b0d10 75%)`,
                  }}
                >
                  <div className="w-12 h-12 rounded-full bg-[#2363f5] group-hover:scale-110 transition-transform flex items-center justify-center shadow-[0_0_24px_rgba(35,99,245,0.5)]">
                    <Play className="w-5 h-5 text-white ml-0.5" />
                  </div>
                  <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-black/55 border border-white/10 text-[10px] font-medium text-white/90">
                    {film.genre}
                  </span>
                </div>
                <div className="p-4 space-y-1">
                  <div className="font-display font-semibold text-base text-white group-hover:text-[#8db0ff] transition-colors">
                    {film.title}
                  </div>
                  <div className="text-xs text-[#939ba8]">Open in Studio &amp; Editor</div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* 6 Features Grid */}
        <section className="space-y-5">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white">
              The slow part of editing, done for you
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {FEATURES.map(({ Icon, title, desc }) => (
              <div
                key={title}
                className="p-5 rounded-2xl bg-[#13161b] border border-[#1d222a] space-y-3"
              >
                <div className="w-9 h-9 rounded-xl bg-[#2363f5]/15 border border-[#2363f5]/30 flex items-center justify-center">
                  <Icon className="w-4 h-4 text-[#5f90ff]" />
                </div>
                <h3 className="font-display font-semibold text-base text-white">{title}</h3>
                <p className="text-sm text-[#939ba8] leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 4 Steps */}
        <section className="rounded-2xl bg-[#13161b] border border-[#1d222a] p-6 sm:p-8 space-y-6">
          <h2 className="font-display text-2xl font-semibold text-white">Four steps. One finished film.</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {STEPS.map((st) => (
              <div key={st.n} className="space-y-1.5">
                <div className="font-mono-tech text-xs text-[#5f90ff]">{st.n}</div>
                <div className="font-display font-semibold text-sm text-white">{st.title}</div>
                <p className="text-xs text-[#939ba8] leading-relaxed">{st.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
