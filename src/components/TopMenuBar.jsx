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
    <header className="h-11 px-3 border-b border-[#cfc8ba] bg-[#f9f7f3] text-[#18181b] flex items-center justify-between gap-2 shrink-0 select-none z-40">
      {/* Left: Brand + Classic Editor Menu Strip */}
      <div className="flex items-center gap-1.5 min-w-0" ref={menuRef}>
        <div className="flex items-center gap-2 pr-2.5 mr-0.5 border-r border-[#cfc8ba] shrink-0">
          <span
            className="w-2.5 h-2.5 rounded-full"
            style={{ backgroundColor: preset.accent }}
          />
          <span className="font-semibold tracking-tight text-sm text-[#18181b]">
            Aether
          </span>
        </div>

        {/* File Menu */}
        <div className="relative">
          <button
            onClick={() => setOpenMenu(openMenu === 'file' ? null : 'file')}
            className="px-2 py-1 rounded text-xs font-medium text-[#524e46] hover:bg-[#e9e5dc] hover:text-[#18181b] cursor-pointer"
          >
            File
          </button>
          {openMenu === 'file' && (
            <div className="absolute left-0 top-full mt-1 w-44 rounded-lg bg-[#f9f7f3] border border-[#cfc8ba] shadow-lg py-1 z-50 text-xs">
              <button
                onClick={() => { onResetDemo(); setOpenMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-[#ece8e0] text-[#18181b] cursor-pointer"
              >
                New / Reset Demo
              </button>
              <label className="block w-full text-left px-3 py-1.5 hover:bg-[#ece8e0] text-[#18181b] cursor-pointer">
                Import Project...
                <input
                  type="file"
                  accept="application/json,.json"
                  onChange={(e) => { onImportProject(e); setOpenMenu(null); }}
                  className="hidden"
                />
              </label>
              <div className="my-1 border-t border-[#dfd9cd]" />
              <button
                onClick={() => { onExportJson(); setOpenMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-[#ece8e0] text-[#18181b] cursor-pointer"
              >
                Save project.json
              </button>
              <button
                onClick={() => { onExportCredits(); setOpenMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-[#ece8e0] text-[#18181b] cursor-pointer"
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
            className="px-2 py-1 rounded text-xs font-medium text-[#524e46] hover:bg-[#e9e5dc] hover:text-[#18181b] cursor-pointer"
          >
            Edit
          </button>
          {openMenu === 'edit' && (
            <div className="absolute left-0 top-full mt-1 w-48 rounded-lg bg-[#f9f7f3] border border-[#cfc8ba] shadow-lg py-1 z-50 text-xs">
              <button
                onClick={() => { onUndo(); setOpenMenu(null); }}
                disabled={!canUndo}
                className="w-full flex justify-between px-3 py-1.5 hover:bg-[#ece8e0] text-[#18181b] disabled:opacity-35 cursor-pointer"
              >
                <span>Undo</span><span className="text-[#8a8378]">Ctrl+Z</span>
              </button>
              <button
                onClick={() => { onRedo(); setOpenMenu(null); }}
                disabled={!canRedo}
                className="w-full flex justify-between px-3 py-1.5 hover:bg-[#ece8e0] text-[#18181b] disabled:opacity-35 cursor-pointer"
              >
                <span>Redo</span><span className="text-[#8a8378]">Ctrl+Y</span>
              </button>
              <div className="my-1 border-t border-[#dfd9cd]" />
              <button
                onClick={() => { onSplit(); setOpenMenu(null); }}
                className="w-full flex justify-between px-3 py-1.5 hover:bg-[#ece8e0] text-[#18181b] cursor-pointer"
              >
                <span>Split Clip</span><span className="text-[#8a8378]">S</span>
              </button>
              <button
                onClick={() => { onDuplicate(); setOpenMenu(null); }}
                className="w-full flex justify-between px-3 py-1.5 hover:bg-[#ece8e0] text-[#18181b] cursor-pointer"
              >
                <span>Duplicate</span><span className="text-[#8a8378]">+</span>
              </button>
              <button
                onClick={() => { onDelete(); setOpenMenu(null); }}
                className="w-full flex justify-between px-3 py-1.5 hover:bg-[#ece8e0] text-[#d9481f] cursor-pointer"
              >
                <span>Delete Clip</span><span className="text-[#8a8378]">Del</span>
              </button>
            </div>
          )}
        </div>

        {/* View Menu */}
        <div className="relative">
          <button
            onClick={() => setOpenMenu(openMenu === 'view' ? null : 'view')}
            className="px-2 py-1 rounded text-xs font-medium text-[#524e46] hover:bg-[#e9e5dc] hover:text-[#18181b] cursor-pointer"
          >
            View
          </button>
          {openMenu === 'view' && (
            <div className="absolute left-0 top-full mt-1 w-48 rounded-lg bg-[#f9f7f3] border border-[#cfc8ba] shadow-lg py-1 z-50 text-xs">
              <button
                onClick={() => { onEditorModeChange(!editorMode); setOpenMenu(null); }}
                className="w-full flex justify-between px-3 py-1.5 hover:bg-[#ece8e0] text-[#18181b] cursor-pointer"
              >
                <span>{editorMode ? 'Switch to Studio' : 'Switch to Editor'}</span><span className="text-[#8a8378]">E</span>
              </button>
              <div className="my-1 border-t border-[#dfd9cd]" />
              {Object.values(STYLE_PRESETS).map((st) => (
                <button
                  key={st.id}
                  onClick={() => { onStyleChange(st.id); setOpenMenu(null); }}
                  className="w-full flex justify-between px-3 py-1.5 hover:bg-[#ece8e0] cursor-pointer text-[#18181b]"
                >
                  <span>{st.name}</span>
                  {styleId === st.id && <span style={{ color: st.accent }}>●</span>}
                </button>
              ))}
            </div>
          )}
        </div>

        <input
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          className="hidden md:block ml-2 pl-2.5 border-l border-[#cfc8ba] bg-transparent outline-none text-xs text-[#6b665c] focus:text-[#18181b] max-w-[190px] truncate"
        />
      </div>

      {/* Center: Studio / Editor Mode & Aspect Toggle */}
      <div className="hidden sm:flex items-center gap-2">
        <div className="flex items-center bg-[#e9e5dc] border border-[#cfc8ba] rounded-md p-0.5">
          <button
            onClick={() => onEditorModeChange(false)}
            className="px-2.5 py-0.5 rounded text-xs font-medium cursor-pointer transition-colors"
            style={{
              backgroundColor: !editorMode ? '#f9f7f3' : 'transparent',
              color: !editorMode ? '#18181b' : '#6b665c',
              boxShadow: !editorMode ? '0 1px 2px rgba(0,0,0,0.08)' : 'none',
            }}
          >
            Studio
          </button>
          <button
            onClick={() => onEditorModeChange(true)}
            className="px-2.5 py-0.5 rounded text-xs font-medium cursor-pointer inline-flex items-center gap-1 transition-colors"
            style={{
              backgroundColor: editorMode ? '#18181b' : 'transparent',
              color: editorMode ? '#f9f7f3' : '#6b665c',
            }}
          >
            <Film className="w-3 h-3" /> Editor
          </button>
        </div>

        <div className="hidden lg:flex items-center bg-[#e9e5dc] border border-[#cfc8ba] rounded-md p-0.5">
          {[
            { id: '16:9', Icon: RectangleHorizontal },
            { id: '9:16', Icon: RectangleVertical },
          ].map(({ id, Icon }) => (
            <button
              key={id}
              onClick={() => onAspectChange(id)}
              title={id}
              className="px-2 py-0.5 rounded text-[11px] font-mono-tech flex items-center gap-1 cursor-pointer"
              style={{
                backgroundColor: aspectRatio === id ? '#f9f7f3' : 'transparent',
                color: aspectRatio === id ? '#18181b' : '#6b665c',
                boxShadow: aspectRatio === id ? '0 1px 2px rgba(0,0,0,0.08)' : 'none',
              }}
            >
              <Icon className="w-3 h-3" /> {id}
            </button>
          ))}
        </div>
      </div>

      {/* Right: Quick Tools & Export CTA */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo (Ctrl+Z)"
          className="p-1.5 rounded-md hover:bg-[#e9e5dc] text-[#524e46] hover:text-[#18181b] disabled:opacity-30 cursor-pointer"
        >
          <Undo2 className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={onRedo}
          disabled={!canRedo}
          title="Redo (Ctrl+Y)"
          className="p-1.5 rounded-md hover:bg-[#e9e5dc] text-[#524e46] hover:text-[#18181b] disabled:opacity-30 cursor-pointer"
        >
          <Redo2 className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={onOpenSettings}
          title="AI Settings"
          className="p-1.5 rounded-md hover:bg-[#e9e5dc] text-[#524e46] hover:text-[#18181b] cursor-pointer"
        >
          <Settings className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={onOpenExport}
          className="ml-1 inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold cursor-pointer bg-[#ff5a26] text-white hover:bg-[#e54b1b] transition-colors shadow-sm"
        >
          <Download className="w-3.5 h-3.5" /> Export
        </button>
      </div>
    </header>
  );
}
