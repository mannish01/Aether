import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Play,
  Pause,
  Sparkles,
  Undo2,
  Redo2,
  Download,
  Settings,
  Image,
  Map as MapIcon,
  Type,
  Upload,
  RefreshCw,
  Wand2,
  FileText,
  Film,
  X,
  Check,
  Loader2,
} from 'lucide-react';
import { STYLE_PRESETS, DEMO_PROJECT } from './lib/styles.js';
import { fetchArchivalImage, buildCreditsText } from './lib/mediaFetcher.js';
import { generateStoryboardWithAI, applyShotPromptEdit } from './lib/storyboard.js';
import ShotPreview from './components/ShotPreview.jsx';

const KEY_STORAGE = 'aether_ai_settings_v1';

export default function App() {
  const [title, setTitle] = useState(DEMO_PROJECT.title);
  const [styleId, setStyleId] = useState(DEMO_PROJECT.style);
  const [script, setScript] = useState(DEMO_PROJECT.script);
  const [shots, setShots] = useState(DEMO_PROJECT.shots);
  const [history, setHistory] = useState([]);
  const [future, setFuture] = useState([]);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [leftTab, setLeftTab] = useState('shots'); // 'shots' | 'script'

  const [audioUrl, setAudioUrl] = useState('');
  const [audioDuration, setAudioDuration] = useState(null);
  const audioRef = useRef(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [playTime, setPlayTime] = useState(0);

  const [generating, setGenerating] = useState(false);
  const [fetchingMedia, setFetchingMedia] = useState(false);
  const [shotPrompt, setShotPrompt] = useState('');
  const [toast, setToast] = useState('');

  const [showSettings, setShowSettings] = useState(false);
  const [aiSettings, setAiSettings] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(KEY_STORAGE) || '{"provider":"local","apiKey":""}');
    } catch {
      return { provider: 'local', apiKey: '' };
    }
  });

  const preset = STYLE_PRESETS[styleId] || STYLE_PRESETS['true-crime'];
  const activeShot = shots[selectedIdx] || null;
  const totalDuration = shots.length ? shots[shots.length - 1].end : 0;

  const notify = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2600);
  }, []);

  // Persist BYO API settings locally
  useEffect(() => {
    try {
      localStorage.setItem(KEY_STORAGE, JSON.stringify(aiSettings));
    } catch {
      // ignore
    }
  }, [aiSettings]);

  // Helper to commit shot mutations onto the Undo stack
  const commitShots = useCallback(
    (updater) => {
      setShots((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        setHistory((h) => [...h.slice(-24), prev]);
        setFuture([]);
        return next;
      });
    },
    []
  );

  const undo = useCallback(() => {
    setHistory((h) => {
      if (!h.length) return h;
      const previous = h[h.length - 1];
      setFuture((f) => [shots, ...f.slice(0, 24)]);
      setShots(previous);
      notify('Undid last shot edit');
      return h.slice(0, -1);
    });
  }, [shots, notify]);

  const redo = useCallback(() => {
    setFuture((f) => {
      if (!f.length) return f;
      const next = f[0];
      setHistory((h) => [...h, shots]);
      setShots(next);
      notify('Redid shot edit');
      return f.slice(1);
    });
  }, [shots, notify]);

  // Keyboard shortcuts: Ctrl+Z / Ctrl+Y / Space
  useEffect(() => {
    const onKey = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if ((e.metaKey || e.ctrlKey) && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))) {
        e.preventDefault();
        redo();
      } else if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo]);

  // Auto-fetch missing Wikimedia Commons images on initial load
  const hydrateMissingMedia = useCallback(async (targetShots) => {
    setFetchingMedia(true);
    const updated = [...targetShots];
    await Promise.all(
      updated.map(async (s, i) => {
        if (s.type === 'photo' && !s.imageUrl) {
          const media = await fetchArchivalImage(s.query);
          if (media) {
            updated[i] = {
              ...updated[i],
              imageUrl: media.imageUrl,
              credit: media.credit,
              sourceUrl: media.sourceUrl,
            };
          }
        }
      })
    );
    setShots(updated);
    setFetchingMedia(false);
  }, []);

  useEffect(() => {
    hydrateMissingMedia(DEMO_PROJECT.shots);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Playback timer synced with optional uploaded voice-over
  useEffect(() => {
    if (!isPlaying) {
      audioRef.current?.pause();
      return;
    }
    if (audioRef.current && audioUrl) {
      audioRef.current.currentTime = playTime;
      audioRef.current.play().catch(() => {});
    }
    const startWall = performance.now() - playTime * 1000;
    let rafId;
    const tick = () => {
      const t = (performance.now() - startWall) / 1000;
      if (t >= totalDuration) {
        setPlayTime(0);
        setIsPlaying(false);
        return;
      }
      setPlayTime(t);
      const foundIdx = shots.findIndex((s) => t >= s.start && t < s.end);
      if (foundIdx >= 0 && foundIdx !== selectedIdx) setSelectedIdx(foundIdx);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, totalDuration, shots, audioUrl]);

  const handleAudioUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    const url = URL.createObjectURL(file);
    setAudioUrl(url);
    const probe = new Audio(url);
    probe.addEventListener('loadedmetadata', () => {
      if (Number.isFinite(probe.duration)) {
        setAudioDuration(probe.duration);
        notify(`Voice-over loaded (${probe.duration.toFixed(1)}s)`);
      }
    });
  };

  const handleGenerate = async () => {
    if (!script.trim()) return;
    setGenerating(true);
    setIsPlaying(false);
    setPlayTime(0);
    try {
      const planned = await generateStoryboardWithAI({
        script,
        totalDurationSec: audioDuration,
        style: styleId,
        provider: aiSettings.provider,
        apiKey: aiSettings.apiKey,
      });
      if (planned.length) {
        commitShots(planned);
        setSelectedIdx(0);
        setLeftTab('shots');
        await hydrateMissingMedia(planned);
        notify(`Planned ${planned.length} shots (${aiSettings.provider === 'local' ? 'local engine' : aiSettings.provider})`);
      }
    } finally {
      setGenerating(false);
    }
  };

  const handleApplyShotPrompt = async (e) => {
    e?.preventDefault();
    if (!activeShot || !shotPrompt.trim()) return;
    const edited = applyShotPromptEdit(activeShot, shotPrompt);
    const promptSnapshot = shotPrompt;
    setShotPrompt('');

    commitShots((prev) => prev.map((s, i) => (i === selectedIdx ? edited : s)));

    if (edited.type === 'photo' && !edited.imageUrl) {
      setFetchingMedia(true);
      const media = await fetchArchivalImage(edited.query);
      setFetchingMedia(false);
      if (media) {
        setShots((prev) =>
          prev.map((s, i) =>
            i === selectedIdx
              ? { ...s, imageUrl: media.imageUrl, credit: media.credit, sourceUrl: media.sourceUrl }
              : s
          )
        );
      }
    }
    notify(`Updated ${activeShot.id}: "${promptSnapshot}"`);
  };

  const handleRefetchActiveShot = async () => {
    if (!activeShot) return;
    setFetchingMedia(true);
    const media = await fetchArchivalImage(activeShot.query);
    setFetchingMedia(false);
    if (media) {
      commitShots((prev) =>
        prev.map((s, i) =>
          i === selectedIdx
            ? { ...s, type: 'photo', imageUrl: media.imageUrl, credit: media.credit, sourceUrl: media.sourceUrl }
            : s
        )
      );
      notify('Fetched archival image');
    } else {
      notify('No match found — try a shorter keyword');
    }
  };

  const handleCustomImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file || !activeShot) return;
    const url = URL.createObjectURL(file);
    commitShots((prev) =>
      prev.map((s, i) =>
        i === selectedIdx ? { ...s, type: 'photo', imageUrl: url, credit: `Local file: ${file.name}` } : s
      )
    );
    notify('Replaced shot with local image');
  };

  const downloadFile = (content, filename, type) => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-dvh flex flex-col bg-[#0b0b0c] text-[#eceae4]">
      {audioUrl && <audio ref={audioRef} src={audioUrl} className="hidden" />}

      {/* Top Studio Header */}
      <header className="sticky top-0 z-30 h-14 px-4 sm:px-6 border-b border-[#24242b] bg-[#0b0b0c]/90 backdrop-blur flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-2 shrink-0">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: preset.accent }} />
            <span className="font-semibold tracking-tight text-base">aether</span>
          </div>
          <span className="text-[#3a3a45] hidden sm:inline">/</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="hidden sm:block bg-transparent outline-none text-xs text-[#b7b6b0] focus:text-[#eceae4] min-w-[160px] truncate"
          />
        </div>

        {/* Style Toggle */}
        <div className="hidden md:flex items-center gap-1 p-1 rounded-lg bg-[#141417] border border-[#2a2a31]">
          {Object.values(STYLE_PRESETS).map((st) => {
            const active = st.id === styleId;
            return (
              <button
                key={st.id}
                onClick={() => setStyleId(st.id)}
                className="px-3 py-1 rounded text-xs font-medium transition-colors cursor-pointer"
                style={{
                  backgroundColor: active ? st.accent : 'transparent',
                  color: active ? '#0b0b0c' : '#8b8b93',
                }}
              >
                {st.name}
              </button>
            );
          })}
        </div>

        {/* Studio Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={undo}
            disabled={!history.length}
            title="Undo (Ctrl+Z)"
            className="p-2 rounded-lg border border-[#2a2a31] bg-[#141417] hover:bg-[#1c1c21] disabled:opacity-35 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={redo}
            disabled={!future.length}
            title="Redo (Ctrl+Y)"
            className="p-2 rounded-lg border border-[#2a2a31] bg-[#141417] hover:bg-[#1c1c21] disabled:opacity-35 cursor-pointer"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setShowSettings(true)}
            title="BYO AI API Key Settings"
            className="p-2 rounded-lg border border-[#2a2a31] bg-[#141417] hover:bg-[#1c1c21] cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => {
              downloadFile(buildCreditsText({ title, shots }), 'credits.txt', 'text/plain');
              notify('Downloaded credits.txt');
            }}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#2a2a31] bg-[#141417] hover:bg-[#1c1c21] text-xs cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" /> credits
          </button>
          <button
            onClick={() => {
              downloadFile(JSON.stringify({ title, style: styleId, script, shots }, null, 2), 'project.json', 'application/json');
              notify('Exported project.json');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: preset.accent, color: '#0b0b0c' }}
          >
            <Download className="w-3.5 h-3.5" /> export
          </button>
        </div>
      </header>

      {/* Main 3-Column Studio Workspace */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
        {/* LEFT: Script / Shots List */}
        <aside className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-[#24242b] flex flex-col max-h-[420px] lg:max-h-[calc(100dvh-56px)]">
          <div className="flex border-b border-[#24242b] p-2 gap-1">
            <button
              onClick={() => setLeftTab('shots')}
              className={`flex-1 py-1.5 rounded-md text-xs font-medium cursor-pointer flex items-center justify-center gap-1.5 ${
                leftTab === 'shots' ? 'bg-[#1c1c21] text-[#eceae4]' : 'text-[#8b8b93] hover:text-[#eceae4]'
              }`}
            >
              <Film className="w-3.5 h-3.5" /> Shots ({shots.length})
            </button>
            <button
              onClick={() => setLeftTab('script')}
              className={`flex-1 py-1.5 rounded-md text-xs font-medium cursor-pointer flex items-center justify-center gap-1.5 ${
                leftTab === 'script' ? 'bg-[#1c1c21] text-[#eceae4]' : 'text-[#8b8b93] hover:text-[#eceae4]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" /> Script &amp; Voice
            </button>
          </div>

          {leftTab === 'shots' ? (
            <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
              {shots.map((s, idx) => {
                const isActive = idx === selectedIdx;
                const Icon = s.type === 'map' ? MapIcon : s.type === 'title_card' ? Type : Image;
                return (
                  <button
                    key={s.id}
                    onClick={() => {
                      setSelectedIdx(idx);
                      setPlayTime(s.start);
                    }}
                    className={`w-full text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                      isActive ? 'bg-[#1a1a20]' : 'bg-[#121215] border-[#222228] hover:border-[#34343f]'
                    }`}
                    style={isActive ? { borderColor: preset.accent } : undefined}
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono-tech text-[#8b8b93] mb-1">
                      <span className="inline-flex items-center gap-1" style={isActive ? { color: preset.accent } : undefined}>
                        <Icon className="w-3 h-3" /> {String(idx + 1).padStart(2, '0')} · {s.type}
                      </span>
                      <span>{(s.end - s.start).toFixed(1)}s</span>
                    </div>
                    <p className="text-xs text-[#d8d6cf] line-clamp-2 leading-relaxed">{s.text}</p>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-3">
              <textarea
                value={script}
                onChange={(e) => setScript(e.target.value)}
                placeholder="Paste your documentary script here..."
                className="flex-1 min-h-[190px] w-full rounded-lg bg-[#141417] border border-[#2a2a31] p-3 text-xs leading-relaxed outline-none focus:border-[#e8b931] resize-none"
              />

              <label className="flex items-center justify-center gap-2 py-2 px-3 rounded-lg border border-dashed border-[#34343f] hover:border-[#e8b931] text-xs text-[#b7b6b0] cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {audioUrl ? `Voice-over ready (${audioDuration?.toFixed(1) || '—'}s)` : 'Upload voice-over (.mp3 / .wav)'}
                <input type="file" accept="audio/*" onChange={handleAudioUpload} className="hidden" />
              </label>

              <button
                onClick={handleGenerate}
                disabled={generating}
                className="w-full py-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                style={{ backgroundColor: preset.accent, color: '#0b0b0c' }}
              >
                {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                {generating ? 'Planning shots...' : 'Generate storyboard'}
              </button>
              <p className="text-[10px] text-[#7a7a84] text-center">
                Engine: <span className="text-[#eceae4]">{aiSettings.provider}</span> · Wikimedia Commons archives
              </p>
            </div>
          )}
        </aside>

        {/* CENTER: Preview Stage & Timeline */}
        <section className="lg:col-span-6 p-4 sm:p-6 flex flex-col items-center justify-center gap-4">
          <div className="w-full max-w-3xl space-y-3">
            <ShotPreview shot={activeShot} preset={preset} isPlaying={isPlaying} />

            {/* Transport Controls */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsPlaying((p) => !p)}
                className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer shrink-0"
                style={{ backgroundColor: preset.accent, color: '#0b0b0c' }}
                title="Play / Pause (Space)"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
              </button>

              <input
                type="range"
                min={0}
                max={totalDuration || 1}
                step={0.1}
                value={playTime}
                onChange={(e) => {
                  const t = Number(e.target.value);
                  setPlayTime(t);
                  const idx = shots.findIndex((s) => t >= s.start && t < s.end);
                  if (idx >= 0) setSelectedIdx(idx);
                }}
                className="flex-1 accent-[#e8b931] cursor-pointer"
              />

              <span className="text-[11px] font-mono-tech text-[#8b8b93] tabular-nums shrink-0">
                {playTime.toFixed(1)}s / {totalDuration.toFixed(1)}s
              </span>
            </div>

            {/* Compact Segmented Shot Timeline */}
            <div className="flex gap-1 w-full">
              {shots.map((s, idx) => {
                const widthPct = totalDuration ? ((s.end - s.start) / totalDuration) * 100 : 100 / shots.length;
                const active = idx === selectedIdx;
                return (
                  <button
                    key={s.id}
                    onClick={() => {
                      setSelectedIdx(idx);
                      setPlayTime(s.start);
                    }}
                    title={`Shot ${idx + 1}: ${s.type}`}
                    className="h-2.5 rounded-sm transition-all cursor-pointer"
                    style={{
                      width: `${widthPct}%`,
                      backgroundColor: active ? preset.accent : s.type === 'map' ? '#3b5166' : '#26262e',
                    }}
                  />
                );
              })}
            </div>

            <div className="flex items-center justify-between text-[11px] text-[#7a7a84]">
              <span>
                {fetchingMedia ? 'Fetching archival media from Wikimedia Commons...' : `Style: ${preset.name}`}
              </span>
              <span className="font-mono-tech">{activeShot?.credit || ''}</span>
            </div>
          </div>
        </section>

        {/* RIGHT: Targeted Shot Editor */}
        <aside className="lg:col-span-3 border-t lg:border-t-0 lg:border-l border-[#24242b] p-4 space-y-4 overflow-y-auto lg:max-h-[calc(100dvh-56px)]">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-mono-tech uppercase tracking-[0.2em] text-[#8b8b93]">
              Shot Inspector
            </h2>
            {activeShot && (
              <span className="text-[11px] font-mono-tech" style={{ color: preset.accent }}>
                #{String(selectedIdx + 1).padStart(2, '0')}
              </span>
            )}
          </div>

          {activeShot && (
            <>
              {/* Targeted AI Prompt Input */}
              <form onSubmit={handleApplyShotPrompt} className="space-y-2">
                <label className="text-[11px] text-[#b7b6b0]">Change only this shot</label>
                <div className="flex gap-1.5">
                  <input
                    value={shotPrompt}
                    onChange={(e) => setShotPrompt(e.target.value)}
                    placeholder="e.g. show on map of Berlin"
                    className="flex-1 min-w-0 rounded-lg bg-[#141417] border border-[#2a2a31] px-2.5 py-2 text-xs outline-none focus:border-[#e8b931]"
                  />
                  <button
                    type="submit"
                    className="px-2.5 py-2 rounded-lg text-xs font-semibold cursor-pointer shrink-0"
                    style={{ backgroundColor: preset.accent, color: '#0b0b0c' }}
                    title="Apply change to this shot"
                  >
                    <Wand2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>

              {/* Shot Type Switch */}
              <div className="space-y-1.5">
                <label className="text-[11px] text-[#8b8b93]">Type</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'photo', label: 'Photo', Icon: Image },
                    { id: 'map', label: 'Map', Icon: MapIcon },
                    { id: 'title_card', label: 'Title', Icon: Type },
                  ].map(({ id, label, Icon }) => {
                    const active = activeShot.type === id;
                    return (
                      <button
                        key={id}
                        onClick={() =>
                          commitShots((prev) =>
                            prev.map((s, i) =>
                              i === selectedIdx
                                ? {
                                    ...s,
                                    type: id,
                                    coords: id === 'map' && !s.coords ? [2.35, 48.86] : s.coords,
                                    location: id === 'map' && !s.location ? 'Paris, France' : s.location,
                                  }
                                : s
                            )
                          )
                        }
                        className="py-1.5 rounded-lg border text-[11px] flex items-center justify-center gap-1 cursor-pointer"
                        style={{
                          backgroundColor: active ? 'var(--accent-dim)' : '#141417',
                          borderColor: active ? preset.accent : '#2a2a31',
                          color: active ? preset.accent : '#8b8b93',
                        }}
                      >
                        <Icon className="w-3 h-3" /> {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Motion Control */}
              <div className="space-y-1.5">
                <label className="text-[11px] text-[#8b8b93]">Camera motion</label>
                <select
                  value={activeShot.motion || 'zoom_in'}
                  onChange={(e) =>
                    commitShots((prev) => prev.map((s, i) => (i === selectedIdx ? { ...s, motion: e.target.value } : s)))
                  }
                  className="w-full rounded-lg bg-[#141417] border border-[#2a2a31] px-2.5 py-2 text-xs outline-none"
                >
                  <option value="zoom_in">Slow zoom in</option>
                  <option value="zoom_out">Slow zoom out</option>
                  <option value="pan_left">Pan left</option>
                  <option value="pan_right">Pan right</option>
                  <option value="static">Static</option>
                </select>
              </div>

              {/* Subtitle / Overlay */}
              <div className="space-y-1.5">
                <label className="text-[11px] text-[#8b8b93]">Overlay label</label>
                <input
                  value={activeShot.subtitle || ''}
                  onChange={(e) =>
                    setShots((prev) => prev.map((s, i) => (i === selectedIdx ? { ...s, subtitle: e.target.value } : s)))
                  }
                  className="w-full rounded-lg bg-[#141417] border border-[#2a2a31] px-2.5 py-2 text-xs outline-none focus:border-[#e8b931]"
                />
              </div>

              {/* Archive Search & Swap */}
              <div className="space-y-1.5">
                <label className="text-[11px] text-[#8b8b93]">Archive search query</label>
                <div className="flex gap-1.5">
                  <input
                    value={activeShot.query || ''}
                    onChange={(e) =>
                      setShots((prev) => prev.map((s, i) => (i === selectedIdx ? { ...s, query: e.target.value } : s)))
                    }
                    className="flex-1 min-w-0 rounded-lg bg-[#141417] border border-[#2a2a31] px-2.5 py-2 text-xs outline-none focus:border-[#e8b931]"
                  />
                  <button
                    onClick={handleRefetchActiveShot}
                    title="Re-fetch photo from Wikimedia Commons"
                    className="p-2 rounded-lg border border-[#2a2a31] bg-[#141417] hover:bg-[#1c1c21] cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${fetchingMedia ? 'animate-spin' : ''}`} />
                  </button>
                </div>
                <label className="w-full py-1.5 px-2.5 rounded-lg border border-dashed border-[#34343f] hover:border-[#e8b931] text-[11px] text-[#b7b6b0] flex items-center justify-center gap-1.5 cursor-pointer">
                  <Upload className="w-3 h-3" /> replace with local image
                  <input type="file" accept="image/*" onChange={handleCustomImageUpload} className="hidden" />
                </label>
              </div>
            </>
          )}
        </aside>
      </main>

      {/* Settings Modal (BYO API Key) */}
      {showSettings && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#141417] border border-[#2a2a31] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-sm">AI Storyboard Engine (BYO Key)</h3>
              <button onClick={() => setShowSettings(false)} className="text-[#8b8b93] hover:text-[#eceae4] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#8b8b93] leading-relaxed">
              Your API key stays strictly in your browser&apos;s <code className="text-[#eceae4]">localStorage</code>. Use{' '}
              <strong>Local</strong> for instant zero-key planning.
            </p>
            <div className="space-y-3">
              <div>
                <label className="text-[11px] text-[#8b8b93] block mb-1">Provider</label>
                <select
                  value={aiSettings.provider}
                  onChange={(e) => setAiSettings((s) => ({ ...s, provider: e.target.value }))}
                  className="w-full rounded-lg bg-[#0b0b0c] border border-[#2a2a31] px-3 py-2 text-xs outline-none"
                >
                  <option value="local">Local Smart Planner (free · no key)</option>
                  <option value="groq">Groq (Llama 3.3 70B)</option>
                  <option value="gemini">Google Gemini (2.0 Flash)</option>
                </select>
              </div>
              {aiSettings.provider !== 'local' && (
                <div>
                  <label className="text-[11px] text-[#8b8b93] block mb-1">API Key</label>
                  <input
                    type="password"
                    value={aiSettings.apiKey}
                    onChange={(e) => setAiSettings((s) => ({ ...s, apiKey: e.target.value }))}
                    placeholder="Paste your API key..."
                    className="w-full rounded-lg bg-[#0b0b0c] border border-[#2a2a31] px-3 py-2 text-xs outline-none focus:border-[#e8b931]"
                  />
                </div>
              )}
            </div>
            <div className="flex justify-end">
              <button
                onClick={() => setShowSettings(false)}
                className="px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: preset.accent, color: '#0b0b0c' }}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-3.5 py-2 rounded-full bg-[#1c1c21] border border-[#e8b931]/60 text-xs flex items-center gap-1.5 shadow-xl">
          <Check className="w-3.5 h-3.5 text-[#e8b931]" /> {toast}
        </div>
      )}
    </div>
  );
}
