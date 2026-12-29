import React, { useState, useRef, useEffect } from 'react';
import {
  Download,
  Undo2,
  Redo2,
  Settings,
  Film,
  RectangleHorizontal,
  RectangleVertical,
} from 'lucide-react';
import { STYLE_PRESETS } from '../lib/styles.js';

export default function TopMenuBar({
  title,
  onTitleChange,
  preset,
  styleId,
  onStyleChange,
  aspectRatio,
  onAspectChange,
  editorMode,
  onEditorModeChange,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onSplit,
  onDuplicate,
  onDelete,
  onResetDemo,
  onImportProject,
  onExportJson,
  onExportCredits,
  onOpenSettings,
  onOpenExport,
}) {
  const [openMenu, setOpenMenu] = useState(null);
  const menuRef = useRef(null);

  useEffect(() => {
    const close = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setOpenMenu(null);
    };
    window.addEventListener('mousedown', close);
    return () => window.removeEventListener('mousedown', close);
  }, []);

  return (
    <header className="h-10 px-2.5 border-b-2 border-[#3d3329] bg-[#1a1511] flex items-center justify-between gap-2 shrink-0 select-none z-40">
      {/* Left: Brand + Classic Editor Menu Strip */}
      <div className="flex items-center gap-2 min-w-0" ref={menuRef}>
        <div className="flex items-center gap-1.5 pr-2 border-r border-[#3d3329] shrink-0">
          <span
            className="w-2 h-2 rounded-full animate-pulse"
            style={{ backgroundColor: preset.accent, boxShadow: `0 0 8px ${preset.accent}` }}
          />
          <span className="font-mono-tech font-bold uppercase tracking-[0.2em] text-[12px] text-[#f4ebd9]">
            AETHER
          </span>
          <span className="hidden xl:inline text-[8px] font-mono-tech px-1 py-0.5 rounded-sm bg-[#302820] border border-[#4d3f31] text-[#f0a830]">
            NLE 2.0
          </span>
        </div>

        {/* File Menu */}
        <div className="relative">
          <button
            onClick={() => setOpenMenu(openMenu === 'file' ? null : 'file')}
            className="px-2 py-1 rounded-sm text-[10px] font-mono-tech uppercase text-[#d4c6b0] hover:bg-[#302820] hover:text-[#f4ebd9] cursor-pointer"
          >
            File
          </button>
          {openMenu === 'file' && (
            <div className="absolute left-0 top-full mt-1 w-44 rounded-sm bg-[#1d1814] border border-[#4d3f31] shadow-2xl py-1 z-50 text-[11px] font-mono-tech">
              <button
                onClick={() => { onResetDemo(); setOpenMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-[#302820] text-[#f4ebd9] cursor-pointer"
              >
                New / Reset Demo
              </button>
              <label className="block w-full text-left px-3 py-1.5 hover:bg-[#302820] text-[#f4ebd9] cursor-pointer">
                Import Project...
                <input
                  type="file"
                  accept="application/json,.json"
                  onChange={(e) => { onImportProject(e); setOpenMenu(null); }}
                  className="hidden"
                />
              </label>
              <div className="my-1 border-t border-[#3d3329]" />
              <button
                onClick={() => { onExportJson(); setOpenMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-[#302820] text-[#f4ebd9] cursor-pointer"
              >
                Save project.json
              </button>
              <button
                onClick={() => { onExportCredits(); setOpenMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-[#302820] text-[#f4ebd9] cursor-pointer"
              >
                Export credits.txt
              </button>
            </div>
          )}
        </div>

        {/* Edit Menu */}
        <div className="relative">
          <button
            onClick={() => setOpenMenu(openMenu === 'edit' ? null : 'edit')}
            className="px-2 py-1 rounded-sm text-[10px] font-mono-tech uppercase text-[#d4c6b0] hover:bg-[#302820] hover:text-[#f4ebd9] cursor-pointer"
          >
            Edit
          </button>
          {openMenu === 'edit' && (
            <div className="absolute left-0 top-full mt-1 w-48 rounded-sm bg-[#1d1814] border border-[#4d3f31] shadow-2xl py-1 z-50 text-[11px] font-mono-tech">
              <button
                onClick={() => { onUndo(); setOpenMenu(null); }}
                disabled={!canUndo}
                className="w-full flex justify-between px-3 py-1.5 hover:bg-[#302820] text-[#f4ebd9] disabled:opacity-35 cursor-pointer"
              >
                <span>Undo</span><span className="text-[#9c8d7a]">Ctrl+Z</span>
              </button>
              <button
                onClick={() => { onRedo(); setOpenMenu(null); }}
                disabled={!canRedo}
                className="w-full flex justify-between px-3 py-1.5 hover:bg-[#302820] text-[#f4ebd9] disabled:opacity-35 cursor-pointer"
              >
                <span>Redo</span><span className="text-[#9c8d7a]">Ctrl+Y</span>
              </button>
              <div className="my-1 border-t border-[#3d3329]" />
              <button
                onClick={() => { onSplit(); setOpenMenu(null); }}
                className="w-full flex justify-between px-3 py-1.5 hover:bg-[#302820] text-[#f4ebd9] cursor-pointer"
              >
                <span>Split Clip</span><span className="text-[#9c8d7a]">S</span>
              </button>
              <button
                onClick={() => { onDuplicate(); setOpenMenu(null); }}
                className="w-full flex justify-between px-3 py-1.5 hover:bg-[#302820] text-[#f4ebd9] cursor-pointer"
              >
                <span>Duplicate</span><span className="text-[#9c8d7a]">+</span>
              </button>
              <button
                onClick={() => { onDelete(); setOpenMenu(null); }}
                className="w-full flex justify-between px-3 py-1.5 hover:bg-[#302820] text-[#e85d2a] cursor-pointer"
              >
                <span>Delete Clip</span><span className="text-[#9c8d7a]">Del</span>
              </button>
            </div>
          )}
        </div>

        {/* View Menu */}
        <div className="relative">
          <button
            onClick={() => setOpenMenu(openMenu === 'view' ? null : 'view')}
            className="px-2 py-1 rounded-sm text-[10px] font-mono-tech uppercase text-[#d4c6b0] hover:bg-[#302820] hover:text-[#f4ebd9] cursor-pointer"
          >
            View
          </button>
          {openMenu === 'view' && (
            <div className="absolute left-0 top-full mt-1 w-48 rounded-sm bg-[#1d1814] border border-[#4d3f31] shadow-2xl py-1 z-50 text-[11px] font-mono-tech">
              <button
                onClick={() => { onEditorModeChange(!editorMode); setOpenMenu(null); }}
                className="w-full flex justify-between px-3 py-1.5 hover:bg-[#302820] text-[#f4ebd9] cursor-pointer"
              >
                <span>{editorMode ? 'Switch to Studio' : 'Switch to Editor'}</span><span className="text-[#9c8d7a]">E</span>
              </button>
              <div className="my-1 border-t border-[#3d3329]" />
              {Object.values(STYLE_PRESETS).map((st) => (
                <button
                  key={st.id}
                  onClick={() => { onStyleChange(st.id); setOpenMenu(null); }}
                  className="w-full flex justify-between px-3 py-1.5 hover:bg-[#302820] cursor-pointer"
                  style={{ color: styleId === st.id ? st.accent : '#f4ebd9' }}
                >
                  <span>Reel: {st.name}</span>
                  {styleId === st.id && <span>●</span>}
                </button>
              ))}
            </div>
          )}
        </div>

        <input
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          className="hidden md:block ml-2 pl-2 border-l border-[#3d3329] bg-transparent outline-none text-[11px] font-mono-tech text-[#c7b9a4] focus:text-[#f4ebd9] max-w-[180px] truncate"
        />
      </div>

      {/* Center: Studio / Editor Mode & Aspect Toggle */}
      <div className="hidden sm:flex items-center gap-1.5">
        <div className="flex items-center bg-[#100d0a] border border-[#3d3329] rounded-sm p-0.5">
          <button
            onClick={() => onEditorModeChange(false)}
            className="px-2 py-0.5 rounded-sm text-[9.5px] font-mono-tech uppercase cursor-pointer"
            style={{
              backgroundColor: !editorMode ? '#302820' : 'transparent',
              color: !editorMode ? '#f0a830' : '#8e7f6d',
            }}
          >
            Studio
          </button>
          <button
            onClick={() => onEditorModeChange(true)}
            className="px-2 py-0.5 rounded-sm text-[9.5px] font-mono-tech uppercase cursor-pointer inline-flex items-center gap-1"
            style={{
              backgroundColor: editorMode ? preset.accent : 'transparent',
              color: editorMode ? '#14110e' : '#8e7f6d',
            }}
          >
            <Film className="w-2.5 h-2.5" /> Editor
          </button>
        </div>

        <div className="hidden lg:flex items-center bg-[#100d0a] border border-[#3d3329] rounded-sm p-0.5">
          {[
            { id: '16:9', Icon: RectangleHorizontal },
            { id: '9:16', Icon: RectangleVertical },
          ].map(({ id, Icon }) => (
            <button
              key={id}
              onClick={() => onAspectChange(id)}
              title={id}
              className="px-1.5 py-0.5 rounded-sm text-[9.5px] font-mono-tech flex items-center gap-1 cursor-pointer"
              style={{
                backgroundColor: aspectRatio === id ? '#302820' : 'transparent',
                color: aspectRatio === id ? '#f4ebd9' : '#8e7f6d',
              }}
            >
              <Icon className="w-3 h-3" /> {id}
            </button>
          ))}
        </div>
      </div>

      {/* Right: Quick Tools & Render CTA */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo (Ctrl+Z)"
          className="p-1.5 rounded-sm bg-[#26201a] border border-[#3d3329] hover:border-[#f0a830] disabled:opacity-30 cursor-pointer"
        >
          <Undo2 className="w-3 h-3" />
        </button>
        <button
          onClick={onRedo}
          disabled={!canRedo}
          title="Redo (Ctrl+Y)"
          className="p-1.5 rounded-sm bg-[#26201a] border border-[#3d3329] hover:border-[#f0a830] disabled:opacity-30 cursor-pointer"
        >
          <Redo2 className="w-3 h-3" />
        </button>
        <button
          onClick={onOpenSettings}
          title="AI Engine Settings"
          className="p-1.5 rounded-sm bg-[#26201a] border border-[#3d3329] hover:border-[#f0a830] cursor-pointer"
        >
          <Settings className="w-3 h-3" />
        </button>
        <button
          onClick={onOpenExport}
          className="ml-1 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-[10px] font-mono-tech font-bold uppercase tracking-wider cursor-pointer bg-[#f4ebd9] text-[#14110e] hover:bg-[#f0a830] border-b-2 border-[#9c8d7a] active:translate-y-[1px]"
        >
          <Download className="w-3 h-3" /> Render
        </button>
      </div>
    </header>
  );
}
