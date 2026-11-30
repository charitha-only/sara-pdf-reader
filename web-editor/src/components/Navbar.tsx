import React from 'react';
import { 
  FileText, Sun, Moon, Sparkles, FolderOpen, RefreshCw, 
  Home, BookOpen, Edit3, Camera, Layers, Smartphone, LayoutGrid
} from 'lucide-react';
import { AppTab, DocumentMetadata, ViewMode } from '../types';

interface NavbarProps {
  currentTab: AppTab;
  setTab: (tab: AppTab) => void;
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  document: DocumentMetadata | null;
  onOpenFile: () => void;
  onLoadSample: () => void;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  onQuickExport: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  setTab,
  viewMode,
  setViewMode,
  document,
  onOpenFile,
  onLoadSample,
  theme,
  toggleTheme,
  onQuickExport,
}) => {
  const navTabs: { id: AppTab; label: string; icon: React.ElementType }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'reader', label: 'Reader', icon: BookOpen },
    { id: 'editor', label: 'Editor & Sign', icon: Edit3 },
    { id: 'converter', label: 'Converter', icon: RefreshCw },
    { id: 'scanner', label: 'Scanner', icon: Camera },
    { id: 'organizer', label: 'Pages', icon: Layers },
  ];

  return (
    <header className="glass-panel sticky top-0 z-40 px-3 sm:px-4 py-2.5 mb-3 mx-2 mt-2 flex items-center justify-between shadow-md border border-slate-800/80">
      {/* Brand & Logo */}
      <div 
        className="flex items-center gap-2.5 cursor-pointer select-none"
        onClick={() => setTab('home')}
      >
        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-pink-500 flex items-center justify-center shadow-lg shadow-indigo-500/30">
          <FileText className="w-5 h-5 text-white" />
        </div>
        <div>
          <div className="flex items-center gap-1.5">
            <span className="font-display font-bold text-base sm:text-lg tracking-tight text-gradient">PDF Nova</span>
            <span className="badge badge-indigo text-[10px] py-0.5 px-1.5 font-mono">PRO</span>
          </div>
          <p className="text-[11px] text-slate-400 hidden xl:block">Reader • Editor • Word/Excel/PPTX Converter</p>
        </div>
      </div>

      {/* Desktop Navigation Links */}
      <nav className="hidden md:flex items-center gap-1 bg-slate-950/70 p-1 rounded-xl border border-slate-800">
        {navTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = currentTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setTab(tab.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              {tab.id !== 'home' && tab.id !== 'scanner' && !document && (
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400/60" title="No file loaded yet" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Action Buttons & Document Indicator */}
      <div className="flex items-center gap-2">
        {/* Active Document Indicator */}
        {document && (
          <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-800/70 border border-slate-700/60 text-xs text-slate-300 max-w-[180px] truncate">
            <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0 animate-pulse"></span>
            <span className="truncate font-medium text-[11px]">{document.name}</span>
          </div>
        )}

        <button
          onClick={onOpenFile}
          className="btn btn-secondary text-xs py-1.5 px-2.5 sm:px-3 flex items-center gap-1.5"
          title="Open PDF File"
        >
          <FolderOpen className="w-3.5 h-3.5 text-indigo-400" />
          <span className="hidden sm:inline">Open PDF</span>
        </button>

        {!document ? (
          <button
            onClick={onLoadSample}
            className="btn btn-primary text-xs py-1.5 px-2.5 sm:px-3 flex items-center gap-1.5"
            title="Load Sample Interactive PDF"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Try Demo</span>
          </button>
        ) : (
          <button
            onClick={onQuickExport}
            className="btn btn-primary text-xs py-1.5 px-2.5 sm:px-3 flex items-center gap-1.5"
            title="Export to Word, Excel, PPTX"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Convert</span>
          </button>
        )}

        {/* View Mode Switcher: Pageflow UI | 3-Screen Mockup | Pro Studio */}
        <div className="flex items-center bg-slate-950/80 p-0.5 rounded-xl border border-slate-800">
          <button
            onClick={() => setViewMode('pageflow')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
              viewMode === 'pageflow'
                ? 'bg-teal-600 text-white shadow-md shadow-teal-600/30 ring-1 ring-teal-400/50'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Exact Pageflow UI Prototype from Codex"
          >
            <Smartphone className="w-3.5 h-3.5 text-teal-300" />
            <span>Pageflow UI</span>
          </button>

          <button
            onClick={() => setViewMode('showcase')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
              viewMode === 'showcase'
                ? 'bg-cyan-600 text-white shadow-md shadow-cyan-600/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="3-Screen Mockup View (side by side)"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">3-Screen Mockup</span>
          </button>

          <button
            onClick={() => setViewMode('app')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
              viewMode === 'app'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Pro Studio Full View"
          >
            <FileText className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Studio</span>
          </button>
        </div>

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="btn btn-secondary btn-icon h-8 w-8 text-slate-300 hover:text-amber-400 transition-colors"
          title="Toggle Dark / Light Theme"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
};

