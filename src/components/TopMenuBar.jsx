import React, { useState, useRef, useEffect } from 'react';
import {
  Download,
  Undo2,
  Redo2,
  Settings,
  BookOpen,
  Compass,
  SlidersHorizontal,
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
  workspaceStep,
  onWorkspaceStepChange,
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

  const steps = [
    { id: 'story', label: 'Story', Icon: BookOpen },
    { id: 'explore', label: 'Explore', Icon: Compass },
    { id: 'edit', label: 'Edit', Icon: SlidersHorizontal },
  ];

  return (
    <header className="h-12 px-3 sm:px-4 border-b border-[#26262e] bg-[#151518] text-[#f4f4f5] flex items-center justify-between gap-2 shrink-0 select-none z-40">
      {/* Left: Brand + File/Edit/View */}
      <div className="flex items-center gap-1.5 min-w-0" ref={menuRef}>
        <button
          onClick={() => onWorkspaceStepChange('story')}
          className="flex items-center gap-2 pr-2.5 mr-1 border-r border-[#2c2c34] shrink-0 cursor-pointer"
        >
          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: preset.accent }} />
          <span className="font-semibold tracking-tight text-sm text-[#f4f4f5]">Aether</span>
        </button>

        {/* File */}
        <div className="relative hidden sm:block">
          <button
            onClick={() => setOpenMenu(openMenu === 'file' ? null : 'file')}
            className="px-2 py-1 rounded-md text-xs text-[#a1a1aa] hover:bg-[#1e1e23] hover:text-[#f4f4f5] cursor-pointer"
          >
            File
          </button>
          {openMenu === 'file' && (
            <div className="absolute left-0 top-full mt-1 w-44 rounded-lg bg-[#18181c] border border-[#2c2c34] shadow-xl py-1 z-50 text-xs">
              <button
                onClick={() => { onResetDemo(); setOpenMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-[#24242b] text-[#f4f4f5] cursor-pointer"
              >
                Reset demo
              </button>
              <label className="block w-full text-left px-3 py-1.5 hover:bg-[#24242b] text-[#f4f4f5] cursor-pointer">
                Import project...
                <input
                  type="file"
                  accept="application/json,.json"
                  onChange={(e) => { onImportProject(e); setOpenMenu(null); }}
                  className="hidden"
                />
              </label>
              <div className="my-1 border-t border-[#26262e]" />
              <button
                onClick={() => { onExportJson(); setOpenMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-[#24242b] text-[#f4f4f5] cursor-pointer"
              >
                Save project.json
              </button>
              <button
                onClick={() => { onExportCredits(); setOpenMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-[#24242b] text-[#f4f4f5] cursor-pointer"
              >
                Export credits.txt
              </button>
            </div>
          )}
        </div>

        {/* Edit */}
        <div className="relative hidden sm:block">
          <button
            onClick={() => setOpenMenu(openMenu === 'edit' ? null : 'edit')}
            className="px-2 py-1 rounded-md text-xs text-[#a1a1aa] hover:bg-[#1e1e23] hover:text-[#f4f4f5] cursor-pointer"
          >
            Edit
          </button>
          {openMenu === 'edit' && (
            <div className="absolute left-0 top-full mt-1 w-48 rounded-lg bg-[#18181c] border border-[#2c2c34] shadow-xl py-1 z-50 text-xs">
              <button
                onClick={() => { onUndo(); setOpenMenu(null); }}
                disabled={!canUndo}
                className="w-full flex justify-between px-3 py-1.5 hover:bg-[#24242b] text-[#f4f4f5] disabled:opacity-35 cursor-pointer"
              >
                <span>Undo</span><span className="text-[#71717a]">Ctrl+Z</span>
              </button>
              <button
                onClick={() => { onRedo(); setOpenMenu(null); }}
                disabled={!canRedo}
                className="w-full flex justify-between px-3 py-1.5 hover:bg-[#24242b] text-[#f4f4f5] disabled:opacity-35 cursor-pointer"
              >
                <span>Redo</span><span className="text-[#71717a]">Ctrl+Y</span>
              </button>
              <div className="my-1 border-t border-[#26262e]" />
              <button
                onClick={() => { onSplit(); setOpenMenu(null); }}
                className="w-full flex justify-between px-3 py-1.5 hover:bg-[#24242b] text-[#f4f4f5] cursor-pointer"
              >
                <span>Split clip</span><span className="text-[#71717a]">S</span>
              </button>
              <button
                onClick={() => { onDuplicate(); setOpenMenu(null); }}
                className="w-full flex justify-between px-3 py-1.5 hover:bg-[#24242b] text-[#f4f4f5] cursor-pointer"
              >
                <span>Duplicate</span><span className="text-[#71717a]">+</span>
              </button>
              <button
                onClick={() => { onDelete(); setOpenMenu(null); }}
                className="w-full flex justify-between px-3 py-1.5 hover:bg-[#24242b] text-rose-400 cursor-pointer"
              >
                <span>Delete clip</span><span className="text-[#71717a]">Del</span>
              </button>
            </div>
          )}
        </div>

        {/* Style */}
        <div className="relative hidden md:block">
          <button
            onClick={() => setOpenMenu(openMenu === 'style' ? null : 'style')}
            className="px-2 py-1 rounded-md text-xs text-[#a1a1aa] hover:bg-[#1e1e23] hover:text-[#f4f4f5] cursor-pointer"
          >
            Style
          </button>
          {openMenu === 'style' && (
            <div className="absolute left-0 top-full mt-1 w-44 rounded-lg bg-[#18181c] border border-[#2c2c34] shadow-xl py-1 z-50 text-xs">
              {Object.values(STYLE_PRESETS).map((st) => (
                <button
                  key={st.id}
                  onClick={() => { onStyleChange(st.id); setOpenMenu(null); }}
                  className="w-full flex justify-between px-3 py-1.5 hover:bg-[#24242b] text-[#f4f4f5] cursor-pointer"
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
          className="hidden lg:block ml-2 pl-2.5 border-l border-[#2c2c34] bg-transparent outline-none text-xs text-[#8e8e98] focus:text-[#f4f4f5] max-w-[180px] truncate"
        />
      </div>

      {/* Center: Clean 3-Step Workflow Switcher */}
      <nav className="flex items-center gap-0.5 p-0.5 rounded-lg bg-[#0d0d0f] border border-[#26262e]">
        {steps.map(({ id, label, Icon }) => {
          const active = workspaceStep === id;
          return (
            <button
              key={id}
              onClick={() => onWorkspaceStepChange(id)}
              className="px-2.5 sm:px-3 py-1 rounded-md text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              style={{
                backgroundColor: active ? '#26262d' : 'transparent',
                color: active ? '#f4f4f5' : '#8e8e98',
              }}
            >
              <Icon className="w-3.5 h-3.5" style={active ? { color: preset.accent } : undefined} />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Right: Aspect + Tools + Export */}
      <div className="flex items-center gap-1 shrink-0">
        {workspaceStep !== 'story' && (
          <div className="hidden xl:flex items-center bg-[#0d0d0f] border border-[#26262e] rounded-lg p-0.5 mr-1">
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
                  backgroundColor: aspectRatio === id ? '#26262d' : 'transparent',
                  color: aspectRatio === id ? '#f4f4f5' : '#8e8e98',
                }}
              >
                <Icon className="w-3 h-3" /> {id}
              </button>
            ))}
          </div>
        )}

        <button
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo (Ctrl+Z)"
          className="p-1.5 rounded-md hover:bg-[#1e1e23] text-[#8e8e98] hover:text-[#f4f4f5] disabled:opacity-30 cursor-pointer"
        >
          <Undo2 className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={onRedo}
          disabled={!canRedo}
          title="Redo (Ctrl+Y)"
          className="p-1.5 rounded-md hover:bg-[#1e1e23] text-[#8e8e98] hover:text-[#f4f4f5] disabled:opacity-30 cursor-pointer"
        >
          <Redo2 className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={onOpenSettings}
          title="AI settings"
          className="p-1.5 rounded-md hover:bg-[#1e1e23] text-[#8e8e98] hover:text-[#f4f4f5] cursor-pointer"
        >
          <Settings className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={onOpenExport}
          className="ml-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer bg-[#f4f4f5] text-[#0d0d0f] hover:bg-white transition-colors"
        >
          <Download className="w-3.5 h-3.5" /> Export
        </button>
      </div>
    </header>
  );
}
