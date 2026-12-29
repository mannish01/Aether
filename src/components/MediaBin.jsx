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
  MapPin,
} from 'lucide-react';
import { fetchArchivalImages } from '../lib/mediaFetcher.js';

export const LOOK_PRESETS = [
  { id: 'normal', label: 'Original', grade: { brightness: 100, contrast: 100, saturation: 100, sepia: 0, hue: 0, blur: 0 } },
  { id: 'noir', label: 'Noir B&W', grade: { brightness: 94, contrast: 132, saturation: 0, sepia: 0, hue: 0, blur: 0 } },
  { id: 'warm-film', label: 'Warm Film', grade: { brightness: 104, contrast: 108, saturation: 112, sepia: 32, hue: -4, blur: 0 } },
  { id: 'cold-war', label: 'Cold Slate', grade: { brightness: 96, contrast: 118, saturation: 72, sepia: 0, hue: 14, blur: 0 } },
  { id: 'bleach', label: 'Bleach', grade: { brightness: 102, contrast: 138, saturation: 42, sepia: 10, hue: 0, blur: 0 } },
  { id: 'vintage', label: '1970s', grade: { brightness: 98, contrast: 94, saturation: 85, sepia: 45, hue: -8, blur: 0.4 } },
  { id: 'vivid', label: 'Vivid', grade: { brightness: 106, contrast: 116, saturation: 142, sepia: 0, hue: 0, blur: 0 } },
  { id: 'dramatic', label: 'Moody', grade: { brightness: 78, contrast: 136, saturation: 75, sepia: 8, hue: 0, blur: 0 } },
];

export const TEXT_TEMPLATES = [
  { id: 'chapter', label: 'Chapter', subtitle: 'CHAPTER I', text: 'The Turning Point', duration: 4.0 },
  { id: 'stat', label: 'Stat', subtitle: 'KEY NUMBER', text: '28 Hours Unnoticed', duration: 3.5 },
  { id: 'quote', label: 'Quote', subtitle: 'WITNESS', text: '“Nobody noticed.”', duration: 4.5 },
  { id: 'location', label: 'Date', subtitle: 'ARCHIVE', text: 'August 21, 1911', duration: 3.2 },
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
  initialTab = 'chapters',
}) {
  const [tab, setTab] = useState(initialTab);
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
    { id: 'chapters', label: 'Chapters', Icon: ImageIcon },
    { id: 'media', label: 'Archive', Icon: FolderPlus },
    { id: 'titles', label: 'Titles', Icon: Type },
    { id: 'looks', label: 'Looks', Icon: Palette },
    { id: 'script', label: 'Script', Icon: Sparkles },
  ];
  const activeTabMeta = tabs.find((t) => t.id === tab) || tabs[0];

  return (
    <aside className="hidden lg:flex border-r border-[#1d222a] min-h-0 overflow-hidden bg-[#13161b] text-[#f4f4f5]">
      {/* Slim Vertical Tool Rail */}
      <div className="w-12 border-r border-[#1a1f27] bg-[#111114] flex flex-col items-center py-2 gap-1 shrink-0">
        {tabs.map(({ id, label, Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              onClick={() => setTab(id)}
              title={label}
              className={`w-9 h-9 rounded-lg flex items-center justify-center cursor-pointer transition-colors ${
                active ? 'bg-[#1d222a] text-[#f4f4f5]' : 'text-[#71717a] hover:text-[#e4e4e7] hover:bg-[#1a1a1f]'
              }`}
              style={active ? { color: preset.accent } : undefined}
            >
              <Icon className="w-4 h-4" />
            </button>
          );
        })}
      </div>

      {/* Drawer */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
        <div className="h-8 px-3 border-b border-[#1a1f27] bg-[#101318] flex items-center justify-between text-[11px] shrink-0">
          <span className="font-medium text-[#e4e4e7]">{activeTabMeta.label}</span>
          <span className="font-mono-tech text-[10px] text-[#71717a]">
            {tab === 'chapters' ? shots.length : tab === 'media' ? mediaItems.length : ''}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5 min-h-0">
          {tab === 'chapters' && (
            <div className="space-y-1.5">
              {shots.map((s, idx) => {
                const active = idx === selectedIdx;
                return (
                  <button
                    key={s.id}
                    onClick={() => onSelectShot(idx)}
                    className={`w-full text-left p-2 rounded-lg border transition-colors cursor-pointer flex gap-2.5 items-center ${
                      active ? 'bg-[#181c22]' : 'bg-[#101318] border-[#1a1f27] hover:border-[#34343f]'
                    }`}
                    style={active ? { borderColor: preset.accent } : undefined}
                  >
                    <div className="w-14 aspect-video rounded overflow-hidden bg-[#0b0d10] shrink-0 flex items-center justify-center">
                      {s.type === 'photo' && s.imageUrl ? (
                        <img src={s.imageUrl} alt="" className="w-full h-full object-cover" />
                      ) : s.type === 'map' ? (
                        <MapPin className="w-3.5 h-3.5" style={{ color: preset.accent }} />
                      ) : (
                        <Type className="w-3.5 h-3.5 text-[#8e8e98]" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between text-[10px] font-mono-tech text-[#8e8e98]">
                        <span style={active ? { color: preset.accent } : undefined}>
                          {s.subtitle || `Scene ${idx + 1}`}
                        </span>
                        <span>{(s.end - s.start).toFixed(1)}s</span>
                      </div>
                      <p className="text-[11px] text-[#d4d4dc] line-clamp-1">{s.text}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {tab === 'media' && (
            <>
              <label className="w-full py-2.5 px-3 rounded-lg bg-[#181c22] hover:bg-[#1d222a] border border-dashed border-[#3a3a45] hover:border-[#60a5fa] flex items-center justify-center gap-2 cursor-pointer transition-colors">
                <Upload className="w-3.5 h-3.5 text-[#e4e4e7]" />
                <span className="text-xs font-medium text-[#e4e4e7]">Import local media</span>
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
                      className="group relative aspect-video rounded-lg overflow-hidden border border-[#242a34] hover:border-[#60a5fa] bg-[#0b0d10] cursor-pointer"
                    >
                      {item.kind === 'image' && <img src={item.url} alt="" className="w-full h-full object-cover" />}
                      {item.kind === 'video' && (
                        <div className="w-full h-full flex items-center justify-center bg-[#172030] text-[#93c5fd]">
                          <Video className="w-4 h-4" />
                        </div>
                      )}
                      {item.kind === 'audio' && (
                        <div className="w-full h-full flex items-center justify-center bg-[#13261b] text-[#86efac]">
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

              <form
                onSubmit={handleSearchArchive}
                className="flex items-center gap-1 p-1 rounded-lg bg-[#0b0d10] border border-[#242a34] focus-within:border-[#4a4a55]"
              >
                <input
                  value={searchQ}
                  onChange={(e) => setSearchQ(e.target.value)}
                  placeholder="Search Wikimedia Commons..."
                  className="flex-1 min-w-0 bg-transparent px-2 py-1 text-xs text-[#f4f4f5] outline-none placeholder:text-[#5f5f6a]"
                />
                <button type="submit" className="w-6 h-6 rounded flex items-center justify-center hover:bg-[#181c22] cursor-pointer">
                  {searching ? <Loader2 className="w-3 h-3 animate-spin" /> : <Search className="w-3 h-3 text-[#8e8e98]" />}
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
                      className="group relative aspect-video rounded-lg overflow-hidden border border-[#242a34] hover:border-[#60a5fa] cursor-pointer"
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
                  className="aspect-video p-2 rounded-lg bg-[#0b0d10] border border-[#242a34] hover:border-[#4a4a55] flex flex-col items-center justify-center text-center cursor-pointer transition-colors"
                >
                  <span className="text-[10px] font-medium text-[#8e8e98]">{tpl.label}</span>
                  <span className="text-xs font-medium text-[#f4f4f5] mt-0.5 truncate max-w-full">{tpl.text}</span>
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
                    className="p-1.5 rounded-lg bg-[#0b0d10] border border-[#242a34] hover:border-[#4a4a55] text-center cursor-pointer transition-colors"
                  >
                    <div
                      className="w-full h-9 rounded-md mb-1"
                      style={{
                        background: 'linear-gradient(135deg, #f59e0b 0%, #3b82f6 55%, #18181b 100%)',
                        filter: `brightness(${look.grade.brightness}%) contrast(${look.grade.contrast}%) saturate(${look.grade.saturation}%) sepia(${look.grade.sepia}%) hue-rotate(${look.grade.hue}deg)`,
                      }}
                    />
                    <span className="text-[11px] text-[#e4e4e7] font-medium">{look.label}</span>
                  </button>
                ))}
              </div>
              <button
                onClick={() => onApplyLookAll(LOOK_PRESETS[1].grade)}
                className="w-full py-1.5 rounded-lg bg-[#181c22] hover:bg-[#1d222a] border border-[#242a34] text-xs font-medium text-[#e4e4e7] cursor-pointer"
              >
                Apply Noir to all clips
              </button>
            </div>
          )}

          {tab === 'script' && (
            <div className="flex flex-col gap-2 h-full">
              <textarea
                value={script}
                onChange={(e) => onScriptChange(e.target.value)}
                placeholder="Paste script..."
                className="flex-1 min-h-[160px] w-full rounded-lg bg-[#0b0d10] border border-[#242a34] p-2.5 text-xs text-[#f4f4f5] leading-relaxed outline-none focus:border-[#4a4a55] resize-none"
              />
              <label className="flex items-center justify-center gap-2 py-2 rounded-lg border border-dashed border-[#3a3a45] hover:border-[#60a5fa] text-xs text-[#b4b4bd] cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {audioUrl ? `VO ${audioDuration?.toFixed(1) || ''}s` : 'Upload voice-over'}
                <input type="file" accept="audio/*" onChange={onAudioUpload} className="hidden" />
              </label>
              <button
                onClick={onGenerate}
                disabled={generating}
                className="w-full py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                style={{ backgroundColor: preset.accent, color: '#0b0d10' }}
              >
                {generating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
                {generating ? 'Planning...' : 'Regenerate story'}
              </button>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
