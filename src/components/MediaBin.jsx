import React, { useState } from 'react';
import {
  FolderPlus,
  Search,
  Image as ImageIcon,
  Video,
  Type,
  Sparkles,
  Wand2,
  Loader2,
  Upload,
  Plus,
  Palette,
  Music,
} from 'lucide-react';
import { fetchArchivalImages } from '../lib/mediaFetcher.js';

export const LOOK_PRESETS = [
  { id: 'normal', label: 'Raw', grade: { brightness: 100, contrast: 100, saturation: 100, sepia: 0, hue: 0, blur: 0 } },
  { id: 'noir', label: 'Noir', grade: { brightness: 94, contrast: 132, saturation: 0, sepia: 0, hue: 0, blur: 0 } },
  { id: 'warm-film', label: 'Warm', grade: { brightness: 104, contrast: 108, saturation: 112, sepia: 32, hue: -4, blur: 0 } },
  { id: 'cold-war', label: 'Slate', grade: { brightness: 96, contrast: 118, saturation: 72, sepia: 0, hue: 14, blur: 0 } },
  { id: 'bleach', label: 'Bleach', grade: { brightness: 102, contrast: 138, saturation: 42, sepia: 10, hue: 0, blur: 0 } },
  { id: 'vintage', label: '70s', grade: { brightness: 98, contrast: 94, saturation: 85, sepia: 45, hue: -8, blur: 0.4 } },
  { id: 'vivid', label: 'Vivid', grade: { brightness: 106, contrast: 116, saturation: 142, sepia: 0, hue: 0, blur: 0 } },
  { id: 'dramatic', label: 'Moody', grade: { brightness: 78, contrast: 136, saturation: 75, sepia: 8, hue: 0, blur: 0 } },
];

export const TEXT_TEMPLATES = [
  { id: 'chapter', label: 'Chapter', subtitle: 'CHAPTER I', text: 'The Turning Point', duration: 4.0 },
  { id: 'stat', label: 'Stat', subtitle: 'DATA', text: '28 HOURS', duration: 3.5 },
  { id: 'quote', label: 'Quote', subtitle: 'QUOTE', text: '“Nobody noticed.”', duration: 4.5 },
  { id: 'location', label: 'Date', subtitle: '1911', text: 'PARIS, FRANCE', duration: 3.2 },
];

export default function MediaBin({
  shots,
  selectedIdx,
  onSelectShot,
  onAddAssetShot,
  onApplyLook,
  onApplyLookAll,
  mediaItems,
  onImportLocalFiles,
  script,
  onScriptChange,
  audioUrl,
  audioDuration,
  onAudioUpload,
  generating,
  onGenerate,
  preset,
}) {
  const [tab, setTab] = useState('media');
  const [searchQ, setSearchQ] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState([]);

  const handleSearchArchive = async (e) => {
    e?.preventDefault();
    if (!searchQ.trim()) return;
    setSearching(true);
    const list = await fetchArchivalImages(searchQ.trim(), 9);
    setSearchResults(list);
    setSearching(false);
  };

  const tabs = [
    { id: 'media', label: 'Media', Icon: FolderPlus },
    { id: 'clips', label: 'Clips', Icon: ImageIcon },
    { id: 'titles', label: 'Titles', Icon: Type },
    { id: 'looks', label: 'Looks', Icon: Palette },
    { id: 'script', label: 'Script', Icon: Sparkles },
  ];
  const activeTabMeta = tabs.find((t) => t.id === tab) || tabs[0];

  return (
    <aside className="hidden lg:flex border-r border-[#3d3329] min-h-0 overflow-hidden bg-[#1d1814]">
      {/* Narrow Vertical Tool Rail (like Premiere / Resolve) */}
      <div className="w-11 border-r border-[#342b22] bg-[#14110e] flex flex-col items-center py-1.5 gap-1 shrink-0">
        {tabs.map(({ id, label, Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              onClick={() => setTab(id)}
              title={label}
              className={`w-8 h-8 rounded-sm flex items-center justify-center cursor-pointer transition-all border ${
                active
                  ? 'bg-[#302820] border-[#4d3f31] shadow-inner'
                  : 'text-[#8e7f6d] hover:text-[#f4ebd9] hover:bg-[#1f1a15] border-transparent'
              }`}
              style={active ? { color: preset.accent } : undefined}
            >
              <Icon className="w-4 h-4" />
            </button>
          );
        })}
      </div>

      {/* Drawer Panel */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
        <div className="h-7 px-2.5 border-b border-[#2e261f] bg-[#16120e] flex items-center justify-between text-[9.5px] font-mono-tech uppercase tracking-wider shrink-0">
          <span className="text-[#f0a830] font-semibold">{activeTabMeta.label}</span>
          <span className="text-[#786958]">{tab === 'clips' ? shots.length : tab === 'media' ? mediaItems.length : ''}</span>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-2.5 space-y-3 min-h-0">
        {tab === 'media' && (
          <>
            <label className="w-full py-2.5 px-3 rounded-sm bg-[#26201a] hover:bg-[#302820] border border-dashed border-[#5a4b3b] hover:border-[var(--accent)] flex items-center justify-center gap-2 cursor-pointer transition-colors">
              <Upload className="w-3.5 h-3.5" style={{ color: preset.accent }} />
              <span className="text-[10.5px] font-mono-tech uppercase text-[#f4ebd9]">Import Media</span>
              <input
                type="file"
                multiple
                accept="image/*,video/*,audio/*"
                onChange={onImportLocalFiles}
                className="hidden"
              />
            </label>

            {mediaItems.length > 0 && (
              <div className="grid grid-cols-2 gap-1.5">
                {mediaItems.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => {
                      if (item.kind === 'audio') {
                        onAudioUpload({ target: { files: [item.file] } });
                      } else {
                        onAddAssetShot({
                          type: item.kind === 'video' ? 'video' : 'photo',
                          imageUrl: item.url,
                          videoUrl: item.kind === 'video' ? item.url : '',
                          query: item.name,
                          text: item.name.replace(/\.[^.]+$/, ''),
                          subtitle: '',
                          credit: item.name,
                          duration: item.duration || 5.0,
                        });
                      }
                    }}
                    title={item.name}
                    className="group relative aspect-video rounded-lg overflow-hidden border border-white/[0.07] hover:border-[var(--accent)] bg-[#14141b] cursor-pointer"
                  >
                    {item.kind === 'image' && (
                      <img src={item.url} alt="" className="w-full h-full object-cover" />
                    )}
                    {item.kind === 'video' && (
                      <div className="w-full h-full flex items-center justify-center bg-[#151d28] text-[#9fb3c8]">
                        <Video className="w-4 h-4" />
                      </div>
                    )}
                    {item.kind === 'audio' && (
                      <div className="w-full h-full flex items-center justify-center bg-[#11211b] text-emerald-300">
                        <Music className="w-4 h-4" />
                      </div>
                    )}
                    <div className="absolute top-1 right-1 w-4 h-4 rounded-full bg-black/75 hidden group-hover:flex items-center justify-center">
                      <Plus className="w-2.5 h-2.5 text-white" />
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* Archive Search */}
            <form
              onSubmit={handleSearchArchive}
              className="flex items-center gap-1 p-1 rounded-sm bg-[#100d0a] border border-[#3d3329] focus-within:border-[var(--accent)]"
            >
              <input
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder="ARCHIVE SEARCH..."
                className="flex-1 min-w-0 bg-transparent px-2 py-1 text-[10.5px] font-mono-tech outline-none placeholder:text-[#6f6253]"
              />
              <button
                type="submit"
                className="w-6 h-6 rounded-lg flex items-center justify-center hover:bg-white/10 cursor-pointer"
              >
                {searching ? <Loader2 className="w-3 h-3 animate-spin" /> : <Search className="w-3 h-3 text-[#9a9aa6]" />}
              </button>
            </form>

            {searchResults.length > 0 && (
              <div className="grid grid-cols-2 gap-1.5">
                {searchResults.map((res, idx) => (
                  <button
                    key={idx}
                    onClick={() =>
                      onAddAssetShot({
                        type: 'photo',
                        imageUrl: res.imageUrl,
                        query: searchQ,
                        text: res.title.replace(/\.[^.]+$/, '').slice(0, 50),
                        subtitle: searchQ.toUpperCase().slice(0, 16),
                        credit: res.credit,
                        sourceUrl: res.sourceUrl,
                      })
                    }
                    title={res.title}
                    className="group relative aspect-video rounded-lg overflow-hidden border border-white/[0.07] hover:border-[var(--accent)] cursor-pointer"
                  >
                    <img src={res.imageUrl} alt="" className="w-full h-full object-cover" />
                    <div className="absolute top-1 right-1 w-4 h-4 rounded-full bg-black/75 hidden group-hover:flex items-center justify-center">
                      <Plus className="w-2.5 h-2.5 text-white" />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        {tab === 'clips' && (
          <div className="grid grid-cols-2 gap-1.5">
            {shots.map((s, idx) => {
              const active = idx === selectedIdx;
              return (
                <button
                  key={s.id}
                  onClick={() => onSelectShot(idx)}
                  className="relative aspect-video rounded-lg overflow-hidden border transition-all cursor-pointer bg-[#14141a]"
                  style={{ borderColor: active ? preset.accent : 'rgba(255,255,255,0.08)' }}
                >
                  {s.type === 'photo' && s.imageUrl ? (
                    <img src={s.imageUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[10px] font-mono-tech text-[#8f8f9b] uppercase">
                      {s.type === 'title_card' ? 'Title' : s.type}
                    </div>
                  )}
                  <div className="absolute inset-x-0 bottom-0 px-1.5 py-0.5 bg-gradient-to-t from-black/90 to-transparent flex items-center justify-between text-[9px] font-mono-tech">
                    <span style={active ? { color: preset.accent } : { color: '#fff' }}>
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="text-white/75">{(s.end - s.start).toFixed(1)}s</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {tab === 'titles' && (
          <div className="grid grid-cols-2 gap-1.5">
            {TEXT_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                onClick={() =>
                  onAddAssetShot({
                    type: 'title_card',
                    text: tpl.text,
                    subtitle: tpl.subtitle,
                    duration: tpl.duration,
                    transition: 'fade',
                    credit: 'Aether',
                  })
                }
                className="aspect-video p-2 rounded-xl bg-gradient-to-b from-[#1a1a22] to-[#101015] border border-white/[0.07] hover:border-[var(--accent)] flex flex-col items-center justify-center text-center cursor-pointer transition-colors"
              >
                <span className="text-[8px] font-mono-tech uppercase tracking-widest opacity-80" style={{ color: preset.accent }}>
                  {tpl.label}
                </span>
                <span className="text-[11px] font-serif-display text-white mt-0.5 truncate max-w-full">
                  {tpl.text}
                </span>
              </button>
            ))}
          </div>
        )}

        {tab === 'looks' && (
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-1.5">
              {LOOK_PRESETS.map((look) => (
                <button
                  key={look.id}
                  onClick={() => onApplyLook(look.grade)}
                  className="p-1.5 rounded-xl bg-[#14141a] border border-white/[0.07] hover:border-[var(--accent)] text-center cursor-pointer transition-colors"
                >
                  <div
                    className="w-full h-9 rounded-lg mb-1"
                    style={{
                      background: 'linear-gradient(135deg, #e8b931 0%, #3b5166 55%, #0e0e14 100%)',
                      filter: `brightness(${look.grade.brightness}%) contrast(${look.grade.contrast}%) saturate(${look.grade.saturation}%) sepia(${look.grade.sepia}%) hue-rotate(${look.grade.hue}deg)`,
                    }}
                  />
                  <span className="text-[10px] text-[#d4d3da] font-medium">{look.label}</span>
                </button>
              ))}
            </div>
            <button
              onClick={() => onApplyLookAll(LOOK_PRESETS[1].grade)}
              className="w-full py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-[10px] font-medium text-[#d4d3da] cursor-pointer"
            >
              Noir all clips
            </button>
          </div>
        )}

        {tab === 'script' && (
          <div className="flex flex-col gap-2 h-full">
            <textarea
              value={script}
              onChange={(e) => onScriptChange(e.target.value)}
              placeholder="Paste script..."
              className="flex-1 min-h-[160px] w-full rounded-xl bg-[#14141a] border border-white/[0.07] p-2.5 text-xs leading-relaxed outline-none focus:border-[var(--accent)] resize-none"
            />
            <label className="flex items-center justify-center gap-2 py-2 rounded-xl border border-dashed border-white/[0.14] hover:border-[var(--accent)] text-[11px] text-[#c7c6ce] cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              {audioUrl ? `VO ${audioDuration?.toFixed(1) || ''}s` : 'Upload VO'}
              <input type="file" accept="audio/*" onChange={onAudioUpload} className="hidden" />
            </label>
            <button
              onClick={onGenerate}
              disabled={generating}
              className="w-full py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
              style={{ backgroundColor: preset.accent, color: '#070709' }}
            >
              {generating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
              {generating ? 'Planning...' : 'Generate'}
            </button>
          </div>
        )}
        </div>
      </div>
    </aside>
  );
}
