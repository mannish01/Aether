import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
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
  Plus,
  Trash2,
  Copy,
  Sliders,
  Video,
  FolderOpen,
  RotateCcw,
  Bot,
  RectangleHorizontal,
  RectangleVertical,
} from 'lucide-react';
import { STYLE_PRESETS, DEMO_PROJECT, KNOWN_PLACES } from './lib/styles.js';
import { fetchArchivalImage, fetchArchivalImages, buildCreditsText } from './lib/mediaFetcher.js';
import { generateStoryboardWithAI, retimeShots } from './lib/storyboard.js';
import { runAiEditorCommand, applyEditorActions, splitShotHelper } from './lib/aiEditorAgent.js';
import { exportDocumentaryVideo } from './lib/videoExporter.js';
import ShotPreview from './components/ShotPreview.jsx';
import Timeline from './components/Timeline.jsx';
import AiAgentPanel from './components/AiAgentPanel.jsx';
import MediaBin from './components/MediaBin.jsx';

const KEY_STORAGE = 'aether_ai_settings_v1';
const PROJECT_STORAGE = 'aether_project_v1';

function loadSavedProject() {
  try {
    const raw = localStorage.getItem(PROJECT_STORAGE);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.shots) && parsed.shots.length > 0) {
      return parsed;
    }
  } catch {
    // ignore corrupt saved state
  }
  return null;
}

export default function App() {
  const initialProject = useRef(loadSavedProject()).current;

  const [title, setTitle] = useState(initialProject?.title || DEMO_PROJECT.title);
  const [styleId, setStyleId] = useState(
    initialProject?.style && STYLE_PRESETS[initialProject.style] ? initialProject.style : DEMO_PROJECT.style
  );
  const [aspectRatio, setAspectRatio] = useState(initialProject?.aspectRatio || '16:9');
  const [script, setScript] = useState(initialProject?.script || DEMO_PROJECT.script);
  const [shots, setShots] = useState(initialProject?.shots || DEMO_PROJECT.shots);
  const [history, setHistory] = useState([]);
  const [future, setFuture] = useState([]);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [leftTab, setLeftTab] = useState('shots'); // 'shots' | 'script'
  const [rightTab, setRightTab] = useState('agent'); // 'agent' | 'inspector'
  const [editorMode, setEditorMode] = useState(() => {
    try {
      const saved = localStorage.getItem('aether_editor_mode_v1');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  // Voice-over state
  const [audioUrl, setAudioUrl] = useState('');
  const [audioDuration, setAudioDuration] = useState(null);
  const [audioMuted, setAudioMuted] = useState(false);
  const [audioVolume, setAudioVolume] = useState(0.95);
  const audioRef = useRef(null);

  // Built-in ambient score bed (Web Audio synth)
  const [musicEnabled, setMusicEnabled] = useState(false);
  const [musicVolume, setMusicVolume] = useState(0.18);
  const musicRef = useRef({ ctx: null, gain: null });

  const selectedIdxRef = useRef(selectedIdx);
  selectedIdxRef.current = selectedIdx;

  const [isPlaying, setIsPlaying] = useState(false);
  const [playTime, setPlayTime] = useState(0);
  const [mediaItems, setMediaItems] = useState([]);
  const [markers, setMarkers] = useState([]);

  const [generating, setGenerating] = useState(false);
  const [fetchingMedia, setFetchingMedia] = useState(false);
  const [candidates, setCandidates] = useState([]);
  const [toast, setToast] = useState('');

  // AI Co-Editor chat state
  const [agentBusy, setAgentBusy] = useState(false);
  const [agentMessages, setAgentMessages] = useState([]);

  const [showSettings, setShowSettings] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportRes, setExportRes] = useState('720p');
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState({ percent: 0, status: '' });
  const exportAbortRef = useRef(null);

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

  const toastTimerRef = useRef(null);
  const notify = useCallback((msg) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(''), 2800);
  }, []);

  // Persist editor mode toggle
  useEffect(() => {
    try {
      localStorage.setItem('aether_editor_mode_v1', String(editorMode));
    } catch {
      // ignore
    }
  }, [editorMode]);

  // Persist BYO API settings locally
  useEffect(() => {
    try {
      localStorage.setItem(KEY_STORAGE, JSON.stringify(aiSettings));
    } catch {
      // ignore
    }
  }, [aiSettings]);

  // Auto-save project state locally
  useEffect(() => {
    try {
      localStorage.setItem(
        PROJECT_STORAGE,
        JSON.stringify({ title, style: styleId, aspectRatio, script, shots })
      );
    } catch {
      // ignore quota errors
    }
  }, [title, styleId, aspectRatio, script, shots]);

  useEffect(() => {
    setCandidates([]);
  }, [selectedIdx]);

  // Sync audio element volume/mute
  useEffect(() => {
    if (!audioRef.current) return;
    audioRef.current.muted = audioMuted;
    audioRef.current.volume = audioVolume;
  }, [audioMuted, audioVolume, audioUrl]);

  // Synthesized documentary ambient bed via Web Audio API
  useEffect(() => {
    const shouldPlay = isPlaying && musicEnabled;
    if (shouldPlay && !musicRef.current.ctx) {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        const ctx = new AudioCtx();
        const masterGain = ctx.createGain();
        masterGain.gain.value = musicVolume;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = styleId === 'map-wars' ? 280 : styleId === 'deep-history' ? 360 : 210;

        const baseFreq = styleId === 'map-wars' ? 73.42 : styleId === 'deep-history' ? 98.0 : 55.0;
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        osc1.type = 'sawtooth';
        osc2.type = 'triangle';
        osc1.frequency.value = baseFreq;
        osc2.frequency.value = baseFreq * 1.498;

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(masterGain);
        masterGain.connect(ctx.destination);
        osc1.start();
        osc2.start();
        musicRef.current = { ctx, gain: masterGain };
      } catch {
        // ignore audio init errors
      }
    } else if (!shouldPlay && musicRef.current.ctx) {
      musicRef.current.ctx.close().catch(() => {});
      musicRef.current = { ctx: null, gain: null };
    }
  }, [isPlaying, musicEnabled, styleId]);

  useEffect(() => {
    if (musicRef.current.gain) {
      musicRef.current.gain.gain.value = musicVolume;
    }
  }, [musicVolume]);

  useEffect(() => {
    return () => {
      musicRef.current.ctx?.close().catch(() => {});
    };
  }, []);

  // Helper to commit shot mutations onto the Undo stack
  const commitShots = useCallback((updater) => {
    setShots((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      setHistory((h) => [...h.slice(-24), prev]);
      setFuture([]);
      return next;
    });
  }, []);

  const undo = useCallback(() => {
    setHistory((h) => {
      if (!h.length) return h;
      const previous = h[h.length - 1];
      setFuture((f) => [shots, ...f.slice(0, 24)]);
      setShots(previous);
      setSelectedIdx((idx) => Math.min(idx, Math.max(0, previous.length - 1)));
      notify('Undid last edit');
      return h.slice(0, -1);
    });
  }, [shots, notify]);

  const redo = useCallback(() => {
    setFuture((f) => {
      if (!f.length) return f;
      const next = f[0];
      setHistory((h) => [...h, shots]);
      setShots(next);
      setSelectedIdx((idx) => Math.min(idx, Math.max(0, next.length - 1)));
      notify('Redid edit');
      return f.slice(1);
    });
  }, [shots, notify]);

  // Auto-fetch missing Wikimedia Commons images
  const hydrateMissingMedia = useCallback(async (targetShots) => {
    const missing = targetShots.some((s) => s.type === 'photo' && !s.imageUrl);
    if (!missing) return;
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
    hydrateMissingMedia(shots);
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
      if (foundIdx >= 0 && foundIdx !== selectedIdxRef.current) {
        setSelectedIdx(foundIdx);
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, totalDuration, shots, audioUrl]);

  const seekTo = useCallback(
    (t) => {
      const clamped = Math.max(0, Math.min(totalDuration || 0, t));
      setPlayTime(clamped);
      if (audioRef.current && audioUrl) {
        audioRef.current.currentTime = clamped;
      }
      const idx = shots.findIndex((s) => clamped >= s.start && clamped < s.end);
      if (idx >= 0) setSelectedIdx(idx);
    },
    [totalDuration, audioUrl, shots]
  );

  // Clip actions
  const handleAddShot = () => {
    const base = activeShot || { start: 0, end: 5 };
    const newShot = {
      id: `shot_${Date.now().toString(36)}`,
      start: base.end,
      end: base.end + 4.5,
      text: 'Add narration for this shot...',
      type: 'photo',
      query: 'historic archive',
      motion: preset.defaultMotion || 'zoom_in',
      transition: 'cut',
      location: '',
      coords: null,
      subtitle: 'NEW SHOT',
      imageUrl: '',
      credit: 'Pending fetch',
    };
    const insertIdx = shots.length ? selectedIdx + 1 : 0;
    commitShots((prev) => {
      const copy = [...prev];
      copy.splice(insertIdx, 0, newShot);
      return retimeShots(copy);
    });
    setSelectedIdx(insertIdx);
    notify('Added new clip');
  };

  const handleDuplicateShot = useCallback(
    (idx) => {
      const src = shots[idx];
      if (!src) return;
      const dup = { ...src, id: `shot_${Date.now().toString(36)}` };
      commitShots((prev) => {
        const copy = [...prev];
        copy.splice(idx + 1, 0, dup);
        return retimeShots(copy);
      });
      setSelectedIdx(idx + 1);
      notify('Duplicated clip');
    },
    [shots, commitShots, notify]
  );

  const handleDeleteShot = useCallback(
    (idx) => {
      if (shots.length <= 1) {
        notify('Keep at least one clip in the timeline');
        return;
      }
      commitShots((prev) => retimeShots(prev.filter((_, i) => i !== idx)));
      setSelectedIdx((cur) => Math.max(0, Math.min(cur, shots.length - 2)));
      notify('Deleted clip');
    },
    [shots.length, commitShots, notify]
  );

  const handleReorderShot = useCallback(
    (fromIdx, toIdx) => {
      if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= shots.length || toIdx >= shots.length) return;
      commitShots((prev) => {
        const copy = [...prev];
        const [item] = copy.splice(fromIdx, 1);
        copy.splice(toIdx, 0, item);
        return retimeShots(copy);
      });
      setSelectedIdx(toIdx);
      notify(`Moved clip #${fromIdx + 1} → #${toIdx + 1}`);
    },
    [shots.length, commitShots, notify]
  );

  const handleTrimShot = useCallback(
    (idx, newDur) => {
      const clamped = Math.max(1.5, Math.min(30, Number(newDur) || 4.5));
      commitShots((prev) =>
        retimeShots(prev.map((s, i) => (i === idx ? { ...s, end: s.start + clamped } : s)))
      );
    },
    [commitShots]
  );

  const handleSplitAtPlayhead = useCallback(() => {
    const res = splitShotHelper(shots, selectedIdx, playTime);
    if (!res.ok) {
      notify('Clip is too short to split (min 2.2s)');
      return;
    }
    commitShots(res.shots);
    setSelectedIdx(res.selectedIdx);
    notify('Split clip at playhead');
  }, [shots, selectedIdx, playTime, commitShots, notify]);

  // Keyboard shortcuts: Ctrl+Z / Ctrl+Y / Space / S (split) / Delete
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
      } else if (e.key.toLowerCase() === 's' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        handleSplitAtPlayhead();
      } else if (e.key.toLowerCase() === 'e' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        setEditorMode((m) => !m);
      } else if (e.key.toLowerCase() === 'm' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        setMarkers((prev) => [
          ...prev,
          { id: `mk_${Date.now()}`, time: Number(playTime.toFixed(2)), label: `Marker ${prev.length + 1}` },
        ]);
        notify(`Added marker at ${playTime.toFixed(1)}s`);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        seekTo(playTime - 0.1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        seekTo(playTime + 0.1);
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        handleDeleteShot(selectedIdxRef.current);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo, handleSplitAtPlayhead, handleDeleteShot]);

  // AI Co-Editor Agent handler
  const handleAgentCommand = async (promptText) => {
    const userMsg = { id: `u_${Date.now()}`, role: 'user', text: promptText };
    setAgentMessages((prev) => [...prev, userMsg]);
    setAgentBusy(true);

    try {
      const stateSnapshot = { shots, selectedIdx, styleId, aspectRatio, musicEnabled, playTime };
      const response = await runAiEditorCommand(promptText, stateSnapshot, aiSettings);
      const result = applyEditorActions(response.actions, stateSnapshot);

      commitShots(result.shots);
      setSelectedIdx(result.selectedIdx);
      if (result.styleId !== styleId) setStyleId(result.styleId);
      if (result.aspectRatio !== aspectRatio) setAspectRatio(result.aspectRatio);
      if (result.musicEnabled !== musicEnabled) setMusicEnabled(result.musicEnabled);

      const lowerCmd = promptText.toLowerCase();
      if (/\b(hide|close|exit)\b.*\b(editor|timeline)\b|\bsimple mode\b|\bstudio mode\b/.test(lowerCmd)) {
        setEditorMode(false);
      } else if (/\b(open|show|enable)\b.*\b(editor|timeline)\b|\beditor mode\b/.test(lowerCmd)) {
        setEditorMode(true);
      }

      setAgentMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'agent',
          text: response.reply,
          actions: result.summary,
        },
      ]);

      if (result.refetchIndices.length) {
        setFetchingMedia(true);
        await Promise.all(
          result.refetchIndices.map(async (idx) => {
            const target = result.shots[idx];
            if (!target?.query) return;
            const media = await fetchArchivalImage(target.query);
            if (media) {
              setShots((cur) =>
                cur.map((s, i) =>
                  i === idx
                    ? { ...s, imageUrl: media.imageUrl, credit: media.credit, sourceUrl: media.sourceUrl }
                    : s
                )
              );
            }
          })
        );
        setFetchingMedia(false);
      }
    } finally {
      setAgentBusy(false);
    }
  };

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
        notify(`Planned ${planned.length} shots`);
      }
    } finally {
      setGenerating(false);
    }
  };

  const handleRefetchActiveShot = async () => {
    if (!activeShot) return;
    setFetchingMedia(true);
    const list = await fetchArchivalImages(activeShot.query, 6);
    setFetchingMedia(false);
    if (list.length) {
      setCandidates(list);
      const media = list[0];
      commitShots((prev) =>
        prev.map((s, i) =>
          i === selectedIdx
            ? { ...s, type: 'photo', imageUrl: media.imageUrl, credit: media.credit, sourceUrl: media.sourceUrl }
            : s
        )
      );
      notify(`Loaded ${list.length} archival options`);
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
    notify('Replaced clip with local image');
  };

  const handleImportProject = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result || '{}'));
        if (!Array.isArray(data.shots) || !data.shots.length) {
          notify('Invalid project JSON — no shots found');
          return;
        }
        setTitle(data.title || 'Imported Documentary');
        if (data.style && STYLE_PRESETS[data.style]) setStyleId(data.style);
        if (data.aspectRatio === '9:16' || data.aspectRatio === '16:9') setAspectRatio(data.aspectRatio);
        if (typeof data.script === 'string') setScript(data.script);
        commitShots(retimeShots(data.shots));
        setSelectedIdx(0);
        setPlayTime(0);
        notify(`Imported ${data.shots.length} clips`);
      } catch {
        notify('Could not parse project JSON');
      }
    };
    reader.readAsText(file);
  };

  const handleResetDemo = () => {
    setTitle(DEMO_PROJECT.title);
    setStyleId(DEMO_PROJECT.style);
    setAspectRatio('16:9');
    setScript(DEMO_PROJECT.script);
    commitShots(DEMO_PROJECT.shots);
    setSelectedIdx(0);
    setPlayTime(0);
    hydrateMissingMedia(DEMO_PROJECT.shots);
    notify('Reset to Mona Lisa demo');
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

  const handleExportVideo = async () => {
    setIsPlaying(false);
    setExporting(true);
    setExportProgress({ percent: 0, status: 'Starting render...' });
    const controller = new AbortController();
    exportAbortRef.current = controller;

    try {
      const dims =
        aspectRatio === '9:16'
          ? exportRes === '1080p'
            ? { width: 1080, height: 1920 }
            : { width: 720, height: 1280 }
          : exportRes === '1080p'
          ? { width: 1920, height: 1080 }
          : { width: 1280, height: 720 };

      const blob = await exportDocumentaryVideo({
        shots,
        preset,
        audioUrl: audioMuted ? '' : audioUrl,
        ...dims,
        fps: 30,
        signal: controller.signal,
        onProgress: setExportProgress,
      });
      const safeName = (title || 'aether-documentary')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${safeName || 'aether-documentary'}.webm`;
      a.click();
      URL.revokeObjectURL(url);
      notify('Exported documentary video (.webm)');
    } catch (err) {
      notify(err?.message === 'Export cancelled.' ? 'Export cancelled' : err?.message || 'Video export failed');
    } finally {
      setExporting(false);
      exportAbortRef.current = null;
    }
  };

  const handleImportLocalFiles = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const added = files.map((file) => {
      const url = URL.createObjectURL(file);
      const kind = file.type.startsWith('video/')
        ? 'video'
        : file.type.startsWith('audio/')
        ? 'audio'
        : 'image';
      return {
        id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: file.name,
        kind,
        url,
        file,
        duration: kind === 'video' ? 6.0 : 5.0,
      };
    });
    setMediaItems((prev) => [...added, ...prev]);
    notify(`Imported ${added.length} media file${added.length > 1 ? 's' : ''}`);
  };

  const handleAddAssetShot = (asset) => {
    const newShot = {
      id: `shot_${Date.now().toString(36)}`,
      start: 0,
      end: asset.duration || 4.5,
      text: asset.text || 'New clip',
      type: asset.type || 'photo',
      query: asset.query || '',
      motion: asset.type === 'video' ? 'static' : preset.defaultMotion || 'zoom_in',
      transition: asset.transition || 'cut',
      location: asset.location || '',
      coords: asset.coords || null,
      subtitle: asset.subtitle || '',
      imageUrl: asset.imageUrl || '',
      videoUrl: asset.videoUrl || '',
      speed: 1,
      credit: asset.credit || 'Aether Studio',
      sourceUrl: asset.sourceUrl || '',
    };
    const insertIdx = shots.length ? selectedIdx + 1 : 0;
    commitShots((prev) => {
      const copy = [...prev];
      copy.splice(insertIdx, 0, newShot);
      return retimeShots(copy);
    });
    setSelectedIdx(insertIdx);
    notify(`Added ${asset.type.replace('_', ' ')} to timeline`);
  };

  const handleApplyLook = (grade) => {
    commitShots((prev) => prev.map((s, i) => (i === selectedIdx ? { ...s, grade: { ...grade } } : s)));
    notify(`Applied color look to clip #${selectedIdx + 1}`);
  };

  const handleApplyLookAll = (grade) => {
    commitShots((prev) => prev.map((s) => ({ ...s, grade: { ...grade } })));
    notify('Applied color look to all clips');
  };

  const handleAddMarker = () => {
    setMarkers((prev) => [
      ...prev,
      { id: `mk_${Date.now()}`, time: Number(playTime.toFixed(2)), label: `Marker ${prev.length + 1}` },
    ]);
    notify(`Added marker at ${playTime.toFixed(1)}s`);
  };

  const handleRemoveMarker = (id) => {
    setMarkers((prev) => prev.filter((m) => m.id !== id));
    notify('Removed marker');
  };

  const updateTransform = (field, val) => {
    setShots((prev) =>
      prev.map((s, i) =>
        i === selectedIdx
          ? {
              ...s,
              transform: {
                scale: s.transform?.scale ?? 100,
                x: s.transform?.x ?? 0,
                y: s.transform?.y ?? 0,
                rotation: s.transform?.rotation ?? 0,
                opacity: s.transform?.opacity ?? 100,
                [field]: Number(val),
              },
            }
          : s
      )
    );
  };

  const updateGrade = (field, val) => {
    setShots((prev) =>
      prev.map((s, i) =>
        i === selectedIdx
          ? {
              ...s,
              grade: {
                brightness: s.grade?.brightness ?? 100,
                contrast: s.grade?.contrast ?? 100,
                saturation: s.grade?.saturation ?? 100,
                sepia: s.grade?.sepia ?? 0,
                hue: s.grade?.hue ?? 0,
                blur: s.grade?.blur ?? 0,
                [field]: Number(val),
              },
            }
          : s
      )
    );
  };

  return (
    <div
      className="h-dvh flex flex-col bg-[#14110e] text-[#f4ebd9] overflow-hidden"
      style={{ '--accent': preset.accent, '--accent-dim': preset.accentDim }}
    >
      {audioUrl && <audio ref={audioRef} src={audioUrl} className="hidden" />}

      {/* Top Retro Tape-Deck Header */}
      <header className="h-12 px-3 sm:px-4 border-b-2 border-[#3d3329] bg-[#1d1814] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex items-center gap-2 shrink-0">
            <span className="w-2.5 h-2.5 rounded-full animate-pulse shadow-[0_0_8px_currentColor]" style={{ backgroundColor: preset.accent, color: preset.accent }} />
            <span className="font-mono-tech font-bold uppercase tracking-[0.2em] text-sm text-[#f4ebd9]">Aether</span>
          </div>
          <span className="text-[#3a3a45] hidden sm:inline">/</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="hidden sm:block bg-transparent outline-none text-xs text-[#b7b6b0] focus:text-[#eceae4] min-w-[140px] max-w-[220px] truncate"
          />
        </div>

        {/* Mode Toggle + Style + Aspect Ratio Switchers */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-[#141417] border border-[#2a2a31]">
            <button
              onClick={() => setEditorMode(false)}
              title="Simple Studio view (E)"
              className="px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer"
              style={{
                backgroundColor: !editorMode ? preset.accentDim : 'transparent',
                color: !editorMode ? preset.accent : '#8b8b93',
              }}
            >
              Studio
            </button>
            <button
              onClick={() => setEditorMode(true)}
              title="Full Video Editor view (E)"
              className="px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer inline-flex items-center gap-1"
              style={{
                backgroundColor: editorMode ? preset.accent : 'transparent',
                color: editorMode ? '#0b0b0c' : '#8b8b93',
              }}
            >
              <Film className="w-3 h-3" /> Editor
            </button>
          </div>

          <div className="hidden lg:flex items-center gap-0.5 p-0.5 rounded-lg bg-[#141417] border border-[#2a2a31]">
            {Object.values(STYLE_PRESETS).map((st) => {
              const active = st.id === styleId;
              return (
                <button
                  key={st.id}
                  onClick={() => setStyleId(st.id)}
                  className="px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer"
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

          <div className="hidden xl:flex items-center gap-0.5 p-0.5 rounded-lg bg-[#141417] border border-[#2a2a31]">
            {[
              { id: '16:9', label: '16:9', Icon: RectangleHorizontal },
              { id: '9:16', label: '9:16', Icon: RectangleVertical },
            ].map(({ id, label, Icon }) => {
              const active = aspectRatio === id;
              return (
                <button
                  key={id}
                  onClick={() => setAspectRatio(id)}
                  title={`Format ${label}`}
                  className="px-2 py-1 rounded text-[11px] font-mono-tech flex items-center gap-1 cursor-pointer"
                  style={{
                    backgroundColor: active ? preset.accentDim : 'transparent',
                    color: active ? preset.accent : '#8b8b93',
                  }}
                >
                  <Icon className="w-3 h-3" /> {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Studio Actions */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={undo}
            disabled={!history.length}
            title="Undo (Ctrl+Z)"
            className="p-1.5 rounded-lg border border-[#2a2a31] bg-[#141417] hover:bg-[#1c1c21] disabled:opacity-35 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={redo}
            disabled={!future.length}
            title="Redo (Ctrl+Y)"
            className="p-1.5 rounded-lg border border-[#2a2a31] bg-[#141417] hover:bg-[#1c1c21] disabled:opacity-35 cursor-pointer"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <label
            title="Import project.json"
            className="hidden sm:inline-flex p-1.5 rounded-lg border border-[#2a2a31] bg-[#141417] hover:bg-[#1c1c21] cursor-pointer"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <input type="file" accept="application/json,.json" onChange={handleImportProject} className="hidden" />
          </label>
          <button
            onClick={handleResetDemo}
            title="Reset to demo project"
            className="hidden sm:inline-flex p-1.5 rounded-lg border border-[#2a2a31] bg-[#141417] hover:bg-[#1c1c21] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setShowSettings(true)}
            title="BYO AI API Key Settings"
            className="p-1.5 rounded-lg border border-[#2a2a31] bg-[#141417] hover:bg-[#1c1c21] cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setShowExportModal(true)}
            className="ml-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-[11px] font-mono-tech font-bold uppercase tracking-wider cursor-pointer bg-[#f4ebd9] text-[#14110e] hover:bg-[#f0a830] border-b-2 border-[#9c8d7a] active:translate-y-[1px] transition-colors"
          >
            <Download className="w-3.5 h-3.5" /> Export
          </button>
        </div>
      </header>

      {/* Main 3-Column NLE Workspace */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-[276px_1fr_292px] min-h-0 overflow-hidden">
        {/* LEFT: Full Media Bin (Media, Clips, Text Templates, LUT Looks, Script & VO) */}
        <MediaBin
          shots={shots}
          selectedIdx={selectedIdx}
          onSelectShot={(idx) => {
            setSelectedIdx(idx);
            seekTo(shots[idx]?.start || 0);
          }}
          onAddAssetShot={handleAddAssetShot}
          onApplyLook={handleApplyLook}
          onApplyLookAll={handleApplyLookAll}
          mediaItems={mediaItems}
          onImportLocalFiles={handleImportLocalFiles}
          script={script}
          onScriptChange={setScript}
          audioUrl={audioUrl}
          audioDuration={audioDuration}
          onAudioUpload={handleAudioUpload}
          generating={generating}
          onGenerate={handleGenerate}
          preset={preset}
        />

        {/* CENTER: Video Preview Stage */}
        <section className="relative p-4 sm:p-6 flex flex-col items-center justify-center min-h-0 overflow-hidden studio-stage-bg">
          {/* Subtle ambient accent glow behind preview */}
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.07]"
            style={{
              background: `radial-gradient(circle at 50% 48%, ${preset.accent} 0%, transparent 58%)`,
            }}
          />
          <div className="relative z-10 w-full max-w-2xl flex flex-col gap-3 min-h-0 justify-center">
            <ShotPreview
              shot={activeShot}
              preset={preset}
              isPlaying={isPlaying}
              playTime={playTime}
              aspectRatio={aspectRatio}
            />

            {/* Compact Transport Bar shown when full Editor timeline is toggled OFF */}
            {!editorMode && (
              <div className="space-y-2 pt-1">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setIsPlaying((p) => !p)}
                    className="px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer shrink-0"
                    style={{ backgroundColor: preset.accent, color: '#070709' }}
                  >
                    {isPlaying ? 'Pause' : 'Play'}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={totalDuration || 1}
                    step={0.1}
                    value={playTime}
                    onChange={(e) => seekTo(Number(e.target.value))}
                    className="flex-1 cursor-pointer"
                    style={{ accentColor: preset.accent }}
                  />
                  <span className="text-[11px] font-mono-tech text-[#8b8b93] tabular-nums shrink-0">
                    {playTime.toFixed(1)}s / {totalDuration.toFixed(1)}s
                  </span>
                </div>
                <div className="flex gap-1 w-full">
                  {shots.map((s, idx) => {
                    const widthPct = totalDuration ? ((s.end - s.start) / totalDuration) * 100 : 100 / shots.length;
                    const active = idx === selectedIdx;
                    return (
                      <button
                        key={s.id}
                        onClick={() => {
                          setSelectedIdx(idx);
                          seekTo(s.start);
                        }}
                        title={`Clip ${idx + 1}: ${s.type}`}
                        className="h-1.5 rounded-full transition-all cursor-pointer"
                        style={{
                          width: `${widthPct}%`,
                          backgroundColor: active ? preset.accent : 'rgba(255,255,255,0.12)',
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            {fetchingMedia && (
              <div className="text-center text-[10px] font-mono-tech text-[#8b8b93]">
                Syncing archive media...
              </div>
            )}
          </div>
        </section>

        {/* RIGHT: AI Editing Agent / Manual Clip Inspector */}
        <aside className="border-t lg:border-t-0 lg:border-l border-[#3d3329] bg-[#1d1814] flex flex-col min-h-0 overflow-hidden">
          <div className="flex border-b border-[#24242b] p-1.5 gap-1 shrink-0">
            <button
              onClick={() => setRightTab('agent')}
              className={`flex-1 py-1.5 rounded-md text-[11px] font-medium cursor-pointer flex items-center justify-center gap-1.5 ${
                rightTab === 'agent' ? 'bg-[#1c1c21] text-[#eceae4]' : 'text-[#8b8b93] hover:text-[#eceae4]'
              }`}
              style={rightTab === 'agent' ? { color: preset.accent } : undefined}
            >
              <Bot className="w-3.5 h-3.5" /> AI Agent
            </button>
            <button
              onClick={() => setRightTab('inspector')}
              className={`flex-1 py-1.5 rounded-md text-[11px] font-medium cursor-pointer flex items-center justify-center gap-1.5 ${
                rightTab === 'inspector' ? 'bg-[#1c1c21] text-[#eceae4]' : 'text-[#8b8b93] hover:text-[#eceae4]'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" /> Inspector
            </button>
          </div>

          <div className="flex-1 p-3 overflow-y-auto min-h-0">
            {rightTab === 'agent' ? (
              <AiAgentPanel
                messages={agentMessages}
                onSendCommand={handleAgentCommand}
                onUndo={undo}
                canUndo={history.length > 0}
                busy={agentBusy}
                preset={preset}
                provider={aiSettings.provider}
              />
            ) : (
              activeShot && (
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono-tech" style={{ color: preset.accent }}>
                      CLIP #{String(selectedIdx + 1).padStart(2, '0')}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleDuplicateShot(selectedIdx)}
                        title="Duplicate clip"
                        className="p-1 rounded hover:bg-[#1c1c21] text-[#8b8b93] hover:text-[#eceae4] cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteShot(selectedIdx)}
                        title="Delete clip"
                        className="p-1 rounded hover:bg-[#1c1c21] text-[#8b8b93] hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Shot Type */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono-tech uppercase text-[#8b8b93]">Type</label>
                    <div className="grid grid-cols-3 gap-1">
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
                            className="py-1.5 rounded border text-[11px] flex items-center justify-center gap-1 cursor-pointer"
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

                  {/* Duration, Motion, Transition */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="text-[10px] font-mono-tech uppercase text-[#8b8b93]">Duration (s)</label>
                      <input
                        type="number"
                        min={1.5}
                        max={30}
                        step={0.5}
                        value={Number((activeShot.end - activeShot.start).toFixed(1))}
                        onChange={(e) => handleTrimShot(selectedIdx, e.target.value)}
                        className="w-full rounded bg-[#141417] border border-[#2a2a31] px-2 py-1.5 text-xs outline-none focus:border-[var(--accent)]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-mono-tech uppercase text-[#8b8b93]">Transition</label>
                      <select
                        value={activeShot.transition || 'cut'}
                        onChange={(e) =>
                          commitShots((prev) =>
                            prev.map((s, i) => (i === selectedIdx ? { ...s, transition: e.target.value } : s))
                          )
                        }
                        className="w-full rounded bg-[#141417] border border-[#2a2a31] px-2 py-1.5 text-xs outline-none"
                      >
                        <option value="cut">Hard Cut</option>
                        <option value="fade">Fade</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-mono-tech uppercase text-[#8b8b93]">Camera motion</label>
                    <select
                      value={activeShot.motion || 'zoom_in'}
                      onChange={(e) =>
                        commitShots((prev) =>
                          prev.map((s, i) => (i === selectedIdx ? { ...s, motion: e.target.value } : s))
                        )
                      }
                      className="w-full rounded bg-[#141417] border border-[#2a2a31] px-2 py-1.5 text-xs outline-none"
                    >
                      <option value="zoom_in">Slow zoom in</option>
                      <option value="zoom_out">Slow zoom out</option>
                      <option value="pan_left">Pan left</option>
                      <option value="pan_right">Pan right</option>
                      <option value="static">Static</option>
                    </select>
                  </div>

                  {/* Video Speed Control (for video clips) */}
                  {activeShot.type === 'video' && (
                    <div className="space-y-1">
                      <label className="text-[10px] font-mono-tech uppercase text-[#8b8b93]">Playback Speed</label>
                      <div className="grid grid-cols-5 gap-1">
                        {[0.5, 0.75, 1, 1.5, 2].map((sp) => (
                          <button
                            key={sp}
                            onClick={() =>
                              commitShots((prev) =>
                                prev.map((s, i) => (i === selectedIdx ? { ...s, speed: sp } : s))
                              )
                            }
                            className="py-1 rounded border text-[10px] font-mono-tech cursor-pointer"
                            style={{
                              borderColor: (activeShot.speed ?? 1) === sp ? preset.accent : '#2a2a31',
                              color: (activeShot.speed ?? 1) === sp ? preset.accent : '#8b8b93',
                              backgroundColor: (activeShot.speed ?? 1) === sp ? preset.accentDim : '#141417',
                            }}
                          >
                            {sp}x
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Transform Controls */}
                  <div className="space-y-1.5 pt-1 border-t border-[#22222a]">
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] font-mono-tech uppercase text-[#8b8b93]">Transform</label>
                      <button
                        onClick={() =>
                          commitShots((prev) =>
                            prev.map((s, i) => (i === selectedIdx ? { ...s, transform: undefined } : s))
                          )
                        }
                        className="text-[10px] text-[#7a7a84] hover:text-[#eceae4] cursor-pointer"
                      >
                        Reset
                      </button>
                    </div>
                    {[
                      { key: 'scale', label: 'Scale', min: 50, max: 200, unit: '%', def: 100 },
                      { key: 'x', label: 'Pos X', min: -50, max: 50, unit: '%', def: 0 },
                      { key: 'y', label: 'Pos Y', min: -50, max: 50, unit: '%', def: 0 },
                      { key: 'rotation', label: 'Rotate', min: -15, max: 15, unit: '°', def: 0 },
                      { key: 'opacity', label: 'Opacity', min: 0, max: 100, unit: '%', def: 100 },
                    ].map(({ key, label, min, max, unit, def }) => {
                      const val = activeShot.transform?.[key] ?? def;
                      return (
                        <div key={key} className="space-y-0.5">
                          <div className="flex justify-between text-[10px] text-[#a5a49d]">
                            <span>{label}</span>
                            <span className="font-mono-tech">
                              {val}
                              {unit}
                            </span>
                          </div>
                          <input
                            type="range"
                            min={min}
                            max={max}
                            value={val}
                            onChange={(e) => updateTransform(key, e.target.value)}
                            className="w-full cursor-pointer"
                            style={{ accentColor: preset.accent }}
                          />
                        </div>
                      );
                    })}
                  </div>

                  {/* Color Grading */}
                  <div className="space-y-1.5 pt-1 border-t border-[#22222a]">
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] font-mono-tech uppercase text-[#8b8b93]">Color Grade</label>
                      <button
                        onClick={() =>
                          commitShots((prev) =>
                            prev.map((s, i) => (i === selectedIdx ? { ...s, grade: undefined } : s))
                          )
                        }
                        className="text-[10px] text-[#7a7a84] hover:text-[#eceae4] cursor-pointer"
                      >
                        Reset
                      </button>
                    </div>
                    {[
                      { key: 'brightness', label: 'Brightness', min: 50, max: 150, unit: '%', def: 100 },
                      { key: 'contrast', label: 'Contrast', min: 60, max: 160, unit: '%', def: 100 },
                      { key: 'saturation', label: 'Saturation', min: 0, max: 180, unit: '%', def: 100 },
                      { key: 'sepia', label: 'Warmth / Sepia', min: 0, max: 100, unit: '%', def: 0 },
                      { key: 'hue', label: 'Tint (Hue)', min: -40, max: 40, unit: '°', def: 0 },
                      { key: 'blur', label: 'Soft Blur', min: 0, max: 8, unit: 'px', def: 0 },
                    ].map(({ key, label, min, max, unit, def }) => {
                      const val = activeShot.grade?.[key] ?? def;
                      return (
                        <div key={key} className="space-y-0.5">
                          <div className="flex justify-between text-[10px] text-[#a5a49d]">
                            <span>{label}</span>
                            <span className="font-mono-tech">
                              {val}
                              {unit}
                            </span>
                          </div>
                          <input
                            type="range"
                            min={min}
                            max={max}
                            step={key === 'blur' ? 0.5 : 1}
                            value={val}
                            onChange={(e) => updateGrade(key, e.target.value)}
                            className="w-full cursor-pointer"
                            style={{ accentColor: preset.accent }}
                          />
                        </div>
                      );
                    })}
                  </div>

                  {/* Caption Position */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono-tech uppercase text-[#8b8b93]">Caption Position</label>
                    <div className="grid grid-cols-3 gap-1">
                      {['top', 'center', 'bottom'].map((pos) => (
                        <button
                          key={pos}
                          onClick={() =>
                            commitShots((prev) =>
                              prev.map((s, i) => (i === selectedIdx ? { ...s, captionPosition: pos } : s))
                            )
                          }
                          className="py-1 rounded border text-[10px] capitalize cursor-pointer"
                          style={{
                            borderColor: (activeShot.captionPosition || 'bottom') === pos ? preset.accent : '#2a2a31',
                            color: (activeShot.captionPosition || 'bottom') === pos ? preset.accent : '#8b8b93',
                            backgroundColor:
                              (activeShot.captionPosition || 'bottom') === pos ? preset.accentDim : '#141417',
                          }}
                        >
                          {pos}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Narration & Captions */}
                  <div className="space-y-1.5 pt-1 border-t border-[#22222a]">
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] font-mono-tech uppercase text-[#8b8b93]">Caption Text</label>
                      <label className="inline-flex items-center gap-1 text-[10px] text-[#a5a49d] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={!activeShot.hideCaption}
                          onChange={(e) =>
                            commitShots((prev) =>
                              prev.map((s, i) =>
                                i === selectedIdx ? { ...s, hideCaption: !e.target.checked } : s
                              )
                            )
                          }
                        />
                        Show
                      </label>
                    </div>
                    <textarea
                      rows={2}
                      value={activeShot.text || ''}
                      onChange={(e) =>
                        setShots((prev) => prev.map((s, i) => (i === selectedIdx ? { ...s, text: e.target.value } : s)))
                      }
                      className="w-full rounded bg-[#141417] border border-[#2a2a31] px-2 py-1.5 text-xs outline-none focus:border-[var(--accent)] resize-none"
                    />
                    <input
                      value={activeShot.subtitle || ''}
                      onChange={(e) =>
                        setShots((prev) =>
                          prev.map((s, i) => (i === selectedIdx ? { ...s, subtitle: e.target.value } : s))
                        )
                      }
                      placeholder="Overlay badge label"
                      className="w-full rounded bg-[#141417] border border-[#2a2a31] px-2 py-1.5 text-xs outline-none focus:border-[var(--accent)]"
                    />
                  </div>

                  {/* Map Location Picker */}
                  {activeShot.type === 'map' && (
                    <div className="space-y-1">
                      <label className="text-[10px] font-mono-tech uppercase text-[#8b8b93]">Map Location</label>
                      <select
                        value={activeShot.location || ''}
                        onChange={(e) => {
                          const found = Object.values(KNOWN_PLACES).find((p) => p.name === e.target.value);
                          if (!found) return;
                          commitShots((prev) =>
                            prev.map((s, i) =>
                              i === selectedIdx ? { ...s, location: found.name, coords: found.coords } : s
                            )
                          );
                        }}
                        className="w-full rounded bg-[#141417] border border-[#2a2a31] px-2 py-1.5 text-xs outline-none"
                      >
                        {!Object.values(KNOWN_PLACES).some((p) => p.name === activeShot.location) && (
                          <option value={activeShot.location || ''}>{activeShot.location || 'Select city...'}</option>
                        )}
                        {Array.from(new Map(Object.values(KNOWN_PLACES).map((p) => [p.name, p])).values()).map((place) => (
                          <option key={place.name} value={place.name}>
                            {place.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Archive Search & Swap */}
                  <div className="space-y-1.5 pt-1 border-t border-[#22222a]">
                    <label className="text-[10px] font-mono-tech uppercase text-[#8b8b93]">Media Source</label>
                    <div className="flex gap-1.5">
                      <input
                        value={activeShot.query || ''}
                        onChange={(e) =>
                          setShots((prev) =>
                            prev.map((s, i) => (i === selectedIdx ? { ...s, query: e.target.value } : s))
                          )
                        }
                        className="flex-1 min-w-0 rounded bg-[#141417] border border-[#2a2a31] px-2 py-1.5 text-xs outline-none focus:border-[var(--accent)]"
                      />
                      <button
                        onClick={handleRefetchActiveShot}
                        title="Search Wikimedia Commons options"
                        className="p-1.5 rounded border border-[#2a2a31] bg-[#141417] hover:bg-[#1c1c21] cursor-pointer"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${fetchingMedia ? 'animate-spin' : ''}`} />
                      </button>
                    </div>
                    {candidates.length > 1 && (
                      <div className="grid grid-cols-3 gap-1">
                        {candidates.slice(0, 6).map((c, idx) => (
                          <button
                            key={idx}
                            onClick={() =>
                              commitShots((prev) =>
                                prev.map((s, i) =>
                                  i === selectedIdx
                                    ? { ...s, type: 'photo', imageUrl: c.imageUrl, credit: c.credit, sourceUrl: c.sourceUrl }
                                    : s
                                )
                              )
                            }
                            title={c.title}
                            className={`aspect-video rounded overflow-hidden border cursor-pointer ${
                              activeShot.imageUrl === c.imageUrl ? 'border-[var(--accent)]' : 'border-[#2a2a31]'
                            }`}
                          >
                            <img src={c.imageUrl} alt={c.title} className="w-full h-full object-cover" />
                          </button>
                        ))}
                      </div>
                    )}
                    <label className="w-full py-1.5 px-2 rounded border border-dashed border-[#34343f] hover:border-[var(--accent)] text-[11px] text-[#b7b6b0] flex items-center justify-center gap-1.5 cursor-pointer">
                      <Upload className="w-3 h-3" /> replace with local image
                      <input type="file" accept="image/*" onChange={handleCustomImageUpload} className="hidden" />
                    </label>
                  </div>
                </div>
              )
            )}
          </div>
        </aside>
      </main>

      {/* Bottom Multi-Track Nonlinear Timeline (toggled by Studio / Editor switch) */}
      {editorMode && (
        <Timeline
          shots={shots}
          selectedIdx={selectedIdx}
          onSelectShot={setSelectedIdx}
          playTime={playTime}
          totalDuration={totalDuration}
          isPlaying={isPlaying}
          onTogglePlay={() => setIsPlaying((p) => !p)}
          onSeek={seekTo}
          onSplit={handleSplitAtPlayhead}
          onAddShot={handleAddShot}
          onDuplicateShot={handleDuplicateShot}
          onDeleteShot={handleDeleteShot}
          onReorderShot={handleReorderShot}
          onTrimShot={handleTrimShot}
          preset={preset}
          audioUrl={audioUrl}
          audioMuted={audioMuted}
          onToggleAudioMute={() => setAudioMuted((m) => !m)}
          audioVolume={audioVolume}
          onAudioVolumeChange={setAudioVolume}
          musicEnabled={musicEnabled}
          onToggleMusic={() => setMusicEnabled((m) => !m)}
          musicVolume={musicVolume}
          onMusicVolumeChange={setMusicVolume}
          markers={markers}
          onAddMarker={handleAddMarker}
          onRemoveMarker={handleRemoveMarker}
        />
      )}

      {/* Export Modal */}
      {showExportModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#141417] border border-[#2a2a31] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-sm">Export Documentary</h3>
              {!exporting && (
                <button onClick={() => setShowExportModal(false)} className="text-[#8b8b93] hover:text-[#eceae4] cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="p-3.5 rounded-xl bg-[#0b0b0c] border border-[#24242b] space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-medium">
                  <Video className="w-4 h-4" style={{ color: preset.accent }} /> Render Video (.webm)
                </div>
                <select
                  value={exportRes}
                  disabled={exporting}
                  onChange={(e) => setExportRes(e.target.value)}
                  className="rounded bg-[#141417] border border-[#2a2a31] px-2 py-1 text-[11px] outline-none"
                >
                  <option value="720p">720p ({aspectRatio})</option>
                  <option value="1080p">1080p ({aspectRatio})</option>
                </select>
              </div>
              <p className="text-[11px] text-[#8b8b93] leading-relaxed">
                Renders Ken Burns motion, vector maps, transitions, color grading, captions, and{' '}
                {audioUrl && !audioMuted ? 'your uploaded voice-over' : 'silent track'} ({totalDuration.toFixed(1)}s).
              </p>

              {exporting ? (
                <div className="space-y-2">
                  <div className="w-full h-2 rounded-full bg-[#1c1c21] overflow-hidden">
                    <div
                      className="h-full transition-all duration-150"
                      style={{ width: `${exportProgress.percent}%`, backgroundColor: preset.accent }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono-tech text-[#8b8b93]">
                    <span>{exportProgress.status}</span>
                    <span>{exportProgress.percent}%</span>
                  </div>
                  <button
                    onClick={() => exportAbortRef.current?.abort()}
                    className="w-full py-1.5 rounded-lg border border-red-500/40 text-red-300 text-xs hover:bg-red-500/10 cursor-pointer"
                  >
                    Cancel render
                  </button>
                </div>
              ) : (
                <button
                  onClick={handleExportVideo}
                  className="w-full py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  style={{ backgroundColor: preset.accent, color: '#0b0b0c' }}
                >
                  <Video className="w-3.5 h-3.5" /> Start Video Render
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  downloadFile(buildCreditsText({ title, shots }), 'credits.txt', 'text/plain');
                  notify('Downloaded credits.txt');
                }}
                className="py-2 rounded-lg border border-[#2a2a31] bg-[#141417] hover:bg-[#1c1c21] text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" /> credits.txt
              </button>
              <button
                onClick={() => {
                  downloadFile(
                    JSON.stringify({ title, style: styleId, aspectRatio, script, shots }, null, 2),
                    'project.json',
                    'application/json'
                  );
                  notify('Exported project.json');
                }}
                className="py-2 rounded-lg border border-[#2a2a31] bg-[#141417] hover:bg-[#1c1c21] text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> project.json
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal (BYO API Key) */}
      {showSettings && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#141417] border border-[#2a2a31] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-sm">AI Storyboard &amp; Agent Engine (BYO Key)</h3>
              <button onClick={() => setShowSettings(false)} className="text-[#8b8b93] hover:text-[#eceae4] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#8b8b93] leading-relaxed">
              Your API key stays strictly in your browser&apos;s <code className="text-[#eceae4]">localStorage</code>. Use{' '}
              <strong>Local</strong> for instant zero-key planning and editing commands.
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
                    className="w-full rounded-lg bg-[#0b0b0c] border border-[#2a2a31] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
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
        <div
          className="fixed top-14 left-1/2 -translate-x-1/2 z-50 px-3.5 py-1.5 rounded-full bg-[#1c1c21] border text-xs flex items-center gap-1.5 shadow-xl"
          style={{ borderColor: `${preset.accent}99` }}
        >
          <Check className="w-3.5 h-3.5" style={{ color: preset.accent }} /> {toast}
        </div>
      )}
    </div>
  );
}
