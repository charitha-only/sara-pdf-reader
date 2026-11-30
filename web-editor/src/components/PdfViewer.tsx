import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { 
  ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Maximize2, Minimize2, 
  Moon, Sun, Search, RotateCw, Eye, BookOpen, Layers
} from 'lucide-react';
import { PdfService } from '../services/pdfService';
import { DocumentMetadata } from '../types';

interface PdfViewerProps {
  document: DocumentMetadata;
  pdfDoc: pdfjsLib.PDFDocumentProxy | null;
  onSwitchToEditor: () => void;
  onOpenConverter: () => void;
}

export const PdfViewer: React.FC<PdfViewerProps> = ({
  document: docMeta,
  pdfDoc,
  onSwitchToEditor,
  onOpenConverter,
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [scale, setScale] = useState(1.25);
  const [rotation, setRotation] = useState(0);
  const [readingMode, setReadingMode] = useState<'normal' | 'dark' | 'sepia'>('normal');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchMatches, setSearchMatches] = useState<number[]>([]);
  const [currentMatchIndex, setCurrentMatchIndex] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const numPages = pdfDoc ? pdfDoc.numPages : 1;

  // Render Page
  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;
    let isCancelled = false;

    PdfService.renderPageToCanvas(
      pdfDoc,
      currentPage,
      canvasRef.current,
      scale,
      rotation
    ).catch((err) => {
      if (!isCancelled) console.error('Render error:', err);
    });

    return () => {
      isCancelled = true;
    };
  }, [pdfDoc, currentPage, scale, rotation]);

  // Handle Search
  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    if (!query.trim() || !pdfDoc) {
      setSearchMatches([]);
      return;
    }

    const pagesData = await PdfService.extractTextFromPdf(pdfDoc);
    const matches: number[] = [];
    pagesData.forEach((p) => {
      if (p.text.toLowerCase().includes(query.toLowerCase())) {
        matches.push(p.page);
      }
    });

    setSearchMatches(matches);
    if (matches.length > 0) {
      setCurrentPage(matches[0]);
      setCurrentMatchIndex(0);
    }
  };

  const nextMatch = () => {
    if (searchMatches.length === 0) return;
    const nextIdx = (currentMatchIndex + 1) % searchMatches.length;
    setCurrentMatchIndex(nextIdx);
    setCurrentPage(searchMatches[nextIdx]);
  };

  const prevMatch = () => {
    if (searchMatches.length === 0) return;
    const prevIdx = (currentMatchIndex - 1 + searchMatches.length) % searchMatches.length;
    setCurrentMatchIndex(prevIdx);
    setCurrentPage(searchMatches[prevIdx]);
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  };

  return (
    <div
      ref={containerRef}
      className="glass-card flex flex-col h-[calc(100vh-140px)] min-h-[550px] border border-slate-700/80 overflow-hidden relative"
    >
      {/* Top Toolbar */}
      <div className="glass-panel border-x-0 border-t-0 rounded-none px-3 py-2 flex flex-wrap items-center justify-between gap-2 z-20 bg-slate-900/90 backdrop-blur-md">
        {/* Page Navigation */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage <= 1}
            className="btn btn-secondary btn-icon h-8 w-8 text-xs disabled:opacity-30"
            title="Previous Page"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-1 px-2 text-xs font-medium text-slate-300">
            <input
              type="number"
              min={1}
              max={numPages}
              value={currentPage}
              onChange={(e) => {
                const p = parseInt(e.target.value);
                if (p >= 1 && p <= numPages) setCurrentPage(p);
              }}
              className="w-10 text-center py-1 rounded bg-slate-950 border border-slate-700 text-slate-100 font-mono text-xs focus:border-indigo-500 outline-none"
            />
            <span className="text-slate-500">/ {numPages}</span>
          </div>

          <button
            onClick={() => setCurrentPage((p) => Math.min(numPages, p + 1))}
            disabled={currentPage >= numPages}
            className="btn btn-secondary btn-icon h-8 w-8 text-xs disabled:opacity-30"
            title="Next Page"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Search Box */}
        <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 max-w-[200px] md:max-w-xs">
          <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <input
            type="text"
            placeholder="Search text..."
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            className="bg-transparent border-none text-xs text-slate-200 outline-none w-full"
          />
          {searchMatches.length > 0 && (
            <div className="flex items-center gap-1 shrink-0 text-[10px] text-indigo-400 font-mono">
              <span>{currentMatchIndex + 1}/{searchMatches.length}</span>
              <button onClick={prevMatch} className="hover:text-indigo-200">▲</button>
              <button onClick={nextMatch} className="hover:text-indigo-200">▼</button>
            </div>
          )}
        </div>

        {/* Zoom & View Controls */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => setScale((s) => Math.max(0.6, s - 0.2))}
            className="btn btn-secondary btn-icon h-8 w-8 text-xs"
            title="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>

          <span className="text-xs font-mono text-slate-300 w-12 text-center">
            {Math.round(scale * 100)}%
          </span>

          <button
            onClick={() => setScale((s) => Math.min(2.5, s + 0.2))}
            className="btn btn-secondary btn-icon h-8 w-8 text-xs"
            title="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>

          {/* Reading Mode Filters */}
          <div className="hidden md:flex items-center gap-0.5 ml-2 p-0.5 rounded-lg bg-slate-950 border border-slate-800">
            <button
              onClick={() => setReadingMode('normal')}
              className={`px-2 py-1 rounded text-[11px] font-medium transition-all ${
                readingMode === 'normal' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Default
            </button>
            <button
              onClick={() => setReadingMode('sepia')}
              className={`px-2 py-1 rounded text-[11px] font-medium transition-all ${
                readingMode === 'sepia' ? 'bg-amber-800 text-amber-100' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Sepia
            </button>
            <button
              onClick={() => setReadingMode('dark')}
              className={`px-2 py-1 rounded text-[11px] font-medium transition-all ${
                readingMode === 'dark' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Night
            </button>
          </div>

          <button
            onClick={() => setRotation((r) => (r + 90) % 360)}
            className="btn btn-secondary btn-icon h-8 w-8 text-xs ml-1"
            title="Rotate Page"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={toggleFullscreen}
            className="btn btn-secondary btn-icon h-8 w-8 text-xs"
            title="Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Main Canvas Scroll Viewport */}
      <div className="flex-1 overflow-auto bg-slate-950/60 p-4 flex items-center justify-center relative">
        <div
          className={`transition-all duration-300 shadow-2xl rounded-lg overflow-hidden ${
            readingMode === 'dark'
              ? 'invert hue-rotate-180 brightness-95 contrast-125'
              : readingMode === 'sepia'
              ? 'sepia-[0.35] brightness-95'
              : ''
          }`}
        >
          <canvas ref={canvasRef} className="block mx-auto max-w-full" />
        </div>
      </div>

      {/* Bottom Floating Quick-Bar */}
      <div className="glass-panel border-x-0 border-b-0 rounded-none px-4 py-2 flex items-center justify-between bg-slate-900/90 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-indigo-400" />
          <span>Viewing Page <strong className="text-slate-200">{currentPage}</strong> of {numPages}</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onSwitchToEditor}
            className="btn btn-secondary py-1 px-2.5 text-xs text-indigo-300 hover:text-indigo-200"
          >
            ✍️ Open In Editor
          </button>
          <button
            onClick={onOpenConverter}
            className="btn btn-primary py-1 px-3 text-xs"
          >
            🔄 Export Document
          </button>
        </div>
      </div>
    </div>
  );
};
