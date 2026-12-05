import React from 'react';
import {
  Download,
  Film,
  FolderOpen,
  HelpCircle,
  Keyboard,
  Redo2,
  Save,
  Settings,
  Undo2,
} from 'lucide-react';

interface TopBarProps {
  projectName: string;
  canUndo: boolean;
  canRedo: boolean;
  lastSavedText: string;
  previewQuality: 'full' | 'half' | 'quarter';
  onRenameProject: (name: string) => void;
  onSaveProject: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onChangePreviewQuality: (q: 'full' | 'half' | 'quarter') => void;
  onOpenProjects: () => void;
  onOpenSettings: () => void;
  onOpenHelp: () => void;
  onOpenShortcuts: () => void;
  onOpenExport: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  projectName,
  canUndo,
  canRedo,
  lastSavedText,
  previewQuality,
  onRenameProject,
  onSaveProject,
  onUndo,
  onRedo,
  onChangePreviewQuality,
  onOpenProjects,
  onOpenSettings,
  onOpenHelp,
  onOpenShortcuts,
  onOpenExport,
}) => {
  return (
    <header className="h-12 px-3 bg-[#101318] border-b border-[#222834] flex items-center justify-between gap-3 shrink-0">
      {/* Left: Brand & Project */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-7 h-7 rounded bg-sky-500 flex items-center justify-center text-slate-950">
            <Film className="w-4 h-4 stroke-[2.5]" />
          </div>
          <span className="font-display font-bold text-sm tracking-wide text-white whitespace-nowrap">
            POWER EDITOR PRO
          </span>
        </div>

        <span className="text-[#2E3645]" aria-hidden="true">|</span>

        <button
          type="button"
          onClick={onOpenProjects}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#171B22] hover:bg-[#1E242E] border border-[#28303D] text-xs text-[#D2D7E0] whitespace-nowrap shrink-0 transition-colors"
        >
          <FolderOpen className="w-3.5 h-3.5 text-sky-400" />
          <span>Projects</span>
        </button>

        <input
          type="text"
          aria-label="Project name"
          value={projectName}
          onChange={(e) => onRenameProject(e.target.value)}
          className="bg-transparent hover:bg-[#171B22] focus:bg-[#171B22] border border-transparent focus:border-sky-500 rounded px-2 py-1 text-xs font-medium text-[#E6E9EF] w-28 xl:w-40 min-w-0 shrink truncate focus:outline-none"
        />

        {lastSavedText && (
          <span className="text-[11px] text-[#7D8796] whitespace-nowrap hidden xl:inline">
            {lastSavedText}
          </span>
        )}
      </div>

      {/* Center: Edit History & Save */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo (Ctrl+Z)"
          aria-label="Undo"
          className="flex items-center gap-1 px-2.5 py-1 rounded text-xs text-[#CBD2DC] hover:bg-[#1C222D] disabled:opacity-35 disabled:pointer-events-none transition-colors whitespace-nowrap"
        >
          <Undo2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Undo</span>
        </button>
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          title="Redo (Ctrl+Y)"
          aria-label="Redo"
          className="flex items-center gap-1 px-2.5 py-1 rounded text-xs text-[#CBD2DC] hover:bg-[#1C222D] disabled:opacity-35 disabled:pointer-events-none transition-colors whitespace-nowrap"
        >
          <Redo2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Redo</span>
        </button>
        <button
          type="button"
          onClick={onSaveProject}
          title="Save Project (Ctrl+S)"
          className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#171B22] hover:bg-[#1E242E] border border-[#28303D] text-xs text-[#E6E9EF] transition-colors whitespace-nowrap"
        >
          <Save className="w-3.5 h-3.5 text-emerald-400" />
          <span>Save</span>
        </button>
      </div>

      {/* Right: Preview Quality, Settings, Help & Export */}
      <div className="flex items-center gap-1.5 shrink-0">
        <select
          aria-label="Top preview quality"
          value={previewQuality}
          onChange={(e) => onChangePreviewQuality(e.target.value as 'full' | 'half' | 'quarter')}
          title="Preview Resolution Quality"
          className="bg-[#171B22] border border-[#28303D] rounded px-2 py-1 text-xs text-[#E6E9EF] focus:outline-none focus:border-sky-500 hidden lg:block"
        >
          <option value="full">Quality: Full</option>
          <option value="half">Quality: 1/2 Proxy</option>
          <option value="quarter">Quality: 1/4 Fast</option>
        </select>

        <button
          type="button"
          onClick={onOpenShortcuts}
          title="Keyboard Shortcuts"
          aria-label="Keyboard shortcuts"
          className="flex items-center gap-1 px-2 py-1 rounded text-xs text-[#B4BDCB] hover:text-white hover:bg-[#1C222D] transition-colors whitespace-nowrap"
        >
          <Keyboard className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">Shortcuts</span>
        </button>
        <button
          type="button"
          onClick={onOpenSettings}
          title="Project & Engine Settings"
          aria-label="Settings"
          className="flex items-center gap-1 px-2 py-1 rounded text-xs text-[#B4BDCB] hover:text-white hover:bg-[#1C222D] transition-colors whitespace-nowrap"
        >
          <Settings className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Settings</span>
        </button>
        <button
          type="button"
          onClick={onOpenHelp}
          title="Help & Engine Guide"
          aria-label="Help"
          className="flex items-center gap-1 px-2 py-1 rounded text-xs text-[#B4BDCB] hover:text-white hover:bg-[#1C222D] transition-colors whitespace-nowrap"
        >
          <HelpCircle className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Help</span>
        </button>
        <button
          type="button"
          onClick={onOpenExport}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5 stroke-[2.5]" />
          <span>Export</span>
        </button>
      </div>
    </header>
  );
};
