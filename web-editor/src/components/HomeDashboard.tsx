import React, { useRef } from 'react';
import { 
  FileText, Upload, Sparkles, BookOpen, Edit3, RefreshCw, 
  Camera, ArrowRight, CheckCircle2, ShieldCheck, Zap, Table, Presentation 
} from 'lucide-react';
import { AppTab } from '../types';

interface HomeDashboardProps {
  onOpenFile: () => void;
  onLoadSample: () => void;
  setTab: (tab: AppTab) => void;
  hasDocument: boolean;
  documentName?: string;
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  onOpenFile,
  onLoadSample,
  setTab,
  hasDocument,
  documentName,
}) => {
  const dropzoneRef = useRef<HTMLDivElement | null>(null);

  return (
    <div className="space-y-6 animate-fade-in max-w-6xl mx-auto py-2">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl p-6 sm:p-10 bg-gradient-to-br from-indigo-950/60 via-slate-900 to-purple-950/40 border border-indigo-500/20 shadow-2xl">
        {/* Glow background circles */}
        <div className="absolute -top-20 -right-20 w-80 h-80 rounded-full bg-indigo-600/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -left-20 w-80 h-80 rounded-full bg-pink-600/15 blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 text-xs font-semibold uppercase tracking-wider mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Next-Gen Mobile Document Studio</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-display font-extrabold text-slate-100 tracking-tight leading-tight">
            Read, Edit & Convert <span className="text-gradient">Any PDF Document</span>
          </h1>

          <p className="text-sm sm:text-base text-slate-300 mt-3 leading-relaxed">
            Professional PDF Viewer, Freehand Drawing & Electronic Signature Editor, and universal export engine for <strong>Microsoft Word (.docx)</strong>, <strong>Excel (.xlsx)</strong>, and <strong>PowerPoint (.pptx)</strong>.
          </p>

          {/* Quick CTAs */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              onClick={onOpenFile}
              className="btn btn-primary text-sm sm:text-base px-6 py-3 flex items-center gap-2 shadow-xl shadow-indigo-600/30"
            >
              <Upload className="w-5 h-5" />
              <span>Open PDF from Device</span>
            </button>

            <button
              onClick={onLoadSample}
              className="btn btn-secondary text-sm sm:text-base px-5 py-3 flex items-center gap-2 bg-slate-800/80 hover:bg-slate-700/80"
            >
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>Try Demo Invoice PDF</span>
            </button>
          </div>
        </div>

        {/* Active Document Quick Jump Bar */}
        {hasDocument && (
          <div className="mt-8 pt-6 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3 relative z-10 bg-slate-900/60 p-4 rounded-2xl border border-indigo-500/30">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-indigo-500/20 text-indigo-400">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-slate-400">Currently Loaded Document:</p>
                <p className="text-sm font-bold text-slate-100 truncate max-w-xs">{documentName}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setTab('reader')}
                className="btn btn-secondary text-xs py-2 px-3 flex items-center gap-1.5 text-indigo-300"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Read</span>
              </button>
              <button
                onClick={() => setTab('editor')}
                className="btn btn-secondary text-xs py-2 px-3 flex items-center gap-1.5 text-emerald-300"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit / Sign</span>
              </button>
              <button
                onClick={() => setTab('converter')}
                className="btn btn-primary text-xs py-2 px-3 flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Convert</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Feature Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* 1. PDF Reader */}
        <div
          onClick={() => setTab('reader')}
          className="glass-card p-5 border border-slate-800 rounded-2xl flex flex-col justify-between cursor-pointer hover:border-indigo-500/50 hover:bg-slate-900/60 transition-all group"
        >
          <div>
            <div className="w-12 h-12 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center mb-4 border border-indigo-500/20 group-hover:scale-110 transition-transform">
              <BookOpen className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-100 group-hover:text-indigo-300 transition-colors">1. PDF Reader & Viewer</h3>
            <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
              Continuous and single-page navigation, smooth zoom, text search & highlight, and Night/Sepia reading modes.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-indigo-400 font-semibold">
            <span>{hasDocument ? 'Launch Viewer' : 'Open / View PDF'}</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>

        {/* 2. PDF Editor & Signatures */}
        <div
          onClick={() => setTab('editor')}
          className="glass-card p-5 border border-slate-800 rounded-2xl flex flex-col justify-between cursor-pointer hover:border-emerald-500/50 hover:bg-slate-900/60 transition-all group"
        >
          <div>
            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center mb-4 border border-emerald-500/20 group-hover:scale-110 transition-transform">
              <Edit3 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-100 group-hover:text-emerald-300 transition-colors">2. Draw, Annotate & Sign</h3>
            <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
              Touch signature pad, freehand pen tool, highlighter, custom text boxes, and 1-click Flatten & Save directly into a new PDF.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-emerald-400 font-semibold">
            <span>{hasDocument ? 'Open Editor' : 'Sign & Annotate'}</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>

        {/* 3. Document Converter */}
        <div
          onClick={() => setTab('converter')}
          className="glass-card p-5 border border-slate-800 rounded-2xl flex flex-col justify-between cursor-pointer hover:border-pink-500/50 hover:bg-slate-900/60 transition-all group"
        >
          <div>
            <div className="w-12 h-12 rounded-xl bg-pink-500/10 text-pink-400 flex items-center justify-center mb-4 border border-pink-500/20 group-hover:scale-110 transition-transform">
              <RefreshCw className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-100 group-hover:text-pink-300 transition-colors">3. Word, Excel, PPTX Converter</h3>
            <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
              Export PDF to Microsoft Word (.docx), Excel spreadsheet (.xlsx), PowerPoint (.pptx), Plain Text (.txt), and High-Res PNG.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-pink-400 font-semibold">
            <span>{hasDocument ? 'Open Converter' : 'Convert Document'}</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>

        {/* 4. Scanner & OCR */}
        <div
          onClick={() => setTab('scanner')}
          className="glass-card p-5 border border-slate-800 rounded-2xl flex flex-col justify-between cursor-pointer hover:border-cyan-500/50 hover:bg-slate-900/60 transition-all group"
        >
          <div>
            <div className="w-12 h-12 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center mb-4 border border-cyan-500/20 group-hover:scale-110 transition-transform">
              <Camera className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-100 group-hover:text-cyan-300 transition-colors">4. Document Scanner & OCR</h3>
            <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
              Use camera or upload document photos, apply high-contrast B&W document filters, and compile directly to a PDF.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-cyan-400 font-semibold">
            <span>Scan with Camera</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>

        {/* 5. Page Organizer */}
        <div
          onClick={() => setTab('organizer')}
          className="glass-card p-5 border border-slate-800 rounded-2xl flex flex-col justify-between cursor-pointer hover:border-amber-500/50 hover:bg-slate-900/60 transition-all group"
        >
          <div>
            <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center mb-4 border border-amber-500/20 group-hover:scale-110 transition-transform">
              <Presentation className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-100 group-hover:text-amber-300 transition-colors">5. Page Organizer & Manager</h3>
            <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
              Reorder pages, rotate sideways pages, delete unwanted pages, and export a clean organized PDF.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-amber-400 font-semibold">
            <span>{hasDocument ? 'Organize Pages' : 'Manage PDF Pages'}</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>
      </div>

      {/* Trust & Architecture Badges */}
      <div className="glass-panel p-4 rounded-2xl flex flex-wrap items-center justify-around gap-4 text-xs text-slate-400 border border-slate-800">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>100% Private & Client-Side Processing</span>
        </div>
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-amber-400" />
          <span>Instant Real-Time Rendering & Conversion</span>
        </div>
        <div className="flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-indigo-400" />
          <span>Cross-Platform Ready for Android, iOS & Web</span>
        </div>
      </div>
    </div>
  );
};
