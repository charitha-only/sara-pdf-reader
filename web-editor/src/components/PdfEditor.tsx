import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { saveAs } from 'file-saver';
import { 
  PenTool, Highlighter, Type, Image as ImageIcon, CheckCircle, 
  Trash2, Undo2, Download, ChevronLeft, ChevronRight, Sparkles, 
  Move, Plus, X, Loader2
} from 'lucide-react';
import { PdfService } from '../services/pdfService';
import { SignatureModal } from './SignatureModal';
import { DrawStroke, TextAnnotation, SignatureAnnotation, DocumentMetadata } from '../types';

interface PdfEditorProps {
  document: DocumentMetadata;
  pdfDoc: pdfjsLib.PDFDocumentProxy | null;
  onSaveCompleted: (newArrayBuffer: ArrayBuffer) => void;
}

export const PdfEditor: React.FC<PdfEditorProps> = ({
  document: docMeta,
  pdfDoc,
  onSaveCompleted,
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [activeTool, setActiveTool] = useState<'pen' | 'highlighter' | 'text' | 'signature' | 'select'>('pen');
  const [brushColor, setBrushColor] = useState('#6366f1');
  const [brushWidth, setBrushWidth] = useState(3);
  
  // Annotation state
  const [strokes, setStrokes] = useState<DrawStroke[]>([]);
  const [textAnnotations, setTextAnnotations] = useState<TextAnnotation[]>([]);
  const [signatures, setSignatures] = useState<SignatureAnnotation[]>([]);
  const [currentStroke, setCurrentStroke] = useState<DrawStroke | null>(null);
  
  // Active selection / dragging
  const [isSignatureModalOpen, setIsSignatureModalOpen] = useState(false);
  const [selectedSigId, setSelectedSigId] = useState<string | null>(null);
  const [isDraggingSig, setIsDraggingSig] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isSaving, setIsSaving] = useState(false);

  // References
  const pdfCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const editorContainerRef = useRef<HTMLDivElement | null>(null);

  const numPages = pdfDoc ? pdfDoc.numPages : 1;

  // Render Background PDF Page
  useEffect(() => {
    if (!pdfDoc || !pdfCanvasRef.current) return;
    
    PdfService.renderPageToCanvas(
      pdfDoc,
      currentPage,
      pdfCanvasRef.current,
      1.4,
      0
    ).then(() => {
      // Sync overlay canvas size
      if (overlayCanvasRef.current && pdfCanvasRef.current) {
        overlayCanvasRef.current.width = pdfCanvasRef.current.width;
        overlayCanvasRef.current.height = pdfCanvasRef.current.height;
        overlayCanvasRef.current.style.width = pdfCanvasRef.current.style.width;
        overlayCanvasRef.current.style.height = pdfCanvasRef.current.style.height;
        redrawOverlay();
      }
    });
  }, [pdfDoc, currentPage]);

  // Redraw Drawing Overlay
  const redrawOverlay = () => {
    const canvas = overlayCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw all strokes for current page
    const pageStrokes = strokes.filter((s) => s.pageNumber === currentPage);
    pageStrokes.forEach((stroke) => {
      if (stroke.points.length < 2) return;
      ctx.beginPath();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = stroke.width;
      ctx.globalAlpha = stroke.isHighlighter ? 0.35 : 1.0;

      const p0 = stroke.points[0];
      ctx.moveTo(p0.x * canvas.width, p0.y * canvas.height);

      for (let i = 1; i < stroke.points.length; i++) {
        const pt = stroke.points[i];
        ctx.lineTo(pt.x * canvas.width, pt.y * canvas.height);
      }
      ctx.stroke();
    });

    ctx.globalAlpha = 1.0;
  };

  useEffect(() => {
    redrawOverlay();
  }, [strokes, currentPage]);

  // Touch / Mouse coordinates relative to overlay canvas (0.0 to 1.0 normalized)
  const getNormalizedCoords = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = overlayCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();

    let clientX = 0;
    let clientY = 0;

    if ('touches' in e && e.touches.length > 0) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else if ('clientX' in e) {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    const x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    return { x, y };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activeTool === 'select') return;

    const { x, y } = getNormalizedCoords(e);

    if (activeTool === 'pen' || activeTool === 'highlighter') {
      const newStroke: DrawStroke = {
        id: `stroke_${Date.now()}`,
        points: [{ x, y }],
        color: activeTool === 'highlighter' ? '#fde047' : brushColor,
        width: activeTool === 'highlighter' ? 14 : brushWidth,
        isHighlighter: activeTool === 'highlighter',
        pageNumber: currentPage,
      };
      setCurrentStroke(newStroke);
    } else if (activeTool === 'text') {
      const newText: TextAnnotation = {
        id: `text_${Date.now()}`,
        text: 'Click to edit text...',
        x,
        y,
        fontSize: 14,
        color: brushColor,
        pageNumber: currentPage,
      };
      setTextAnnotations((prev) => [...prev, newText]);
      setActiveTool('select');
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!currentStroke) return;
    const { x, y } = getNormalizedCoords(e);
    const updated = {
      ...currentStroke,
      points: [...currentStroke.points, { x, y }],
    };
    setCurrentStroke(updated);

    // Live draw on canvas
    const canvas = overlayCanvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx && updated.points.length > 1) {
        ctx.beginPath();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = updated.color;
        ctx.lineWidth = updated.width;
        ctx.globalAlpha = updated.isHighlighter ? 0.35 : 1.0;

        const pts = updated.points;
        const p1 = pts[pts.length - 2];
        const p2 = pts[pts.length - 1];
        ctx.moveTo(p1.x * canvas.width, p1.y * canvas.height);
        ctx.lineTo(p2.x * canvas.width, p2.y * canvas.height);
        ctx.stroke();
      }
    }
  };

  const handlePointerUp = () => {
    if (currentStroke) {
      setStrokes((prev) => [...prev, currentStroke]);
      setCurrentStroke(null);
    }
  };

  // Add Electronic Signature
  const handleApplySignature = (dataUrl: string) => {
    const newSig: SignatureAnnotation = {
      id: `sig_${Date.now()}`,
      dataUrl,
      x: 0.35,
      y: 0.70,
      width: 0.28,
      height: 0.12,
      pageNumber: currentPage,
    };
    setSignatures((prev) => [...prev, newSig]);
    setSelectedSigId(newSig.id);
    setActiveTool('select');
  };

  // Save modified PDF
  const handleSaveAndExportPdf = async () => {
    setIsSaving(true);
    try {
      const pdfBytes = await PdfService.saveModifiedPdf(
        docMeta.arrayBuffer,
        strokes,
        textAnnotations,
        signatures,
        []
      );

      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      const cleanName = docMeta.name.replace(/\.[^/.]+$/, '');
      saveAs(blob, `${cleanName}_edited.pdf`);

      const cleanBuffer = pdfBytes.buffer.slice(pdfBytes.byteOffset, pdfBytes.byteOffset + pdfBytes.byteLength);
      onSaveCompleted(cleanBuffer);
      setIsSaving(false);
    } catch (err: any) {
      setIsSaving(false);
      alert(`Error saving PDF: ${err?.message || 'Unknown error'}`);
    }
  };

  // Dragging Signatures on Canvas
  const handleSigMouseDown = (e: React.MouseEvent, sigId: string) => {
    e.stopPropagation();
    setSelectedSigId(sigId);
    setIsDraggingSig(true);
  };

  const handleContainerMouseMove = (e: React.MouseEvent) => {
    if (!isDraggingSig || !selectedSigId || !overlayCanvasRef.current) return;
    const rect = overlayCanvasRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(0.8, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(0.85, (e.clientY - rect.top) / rect.height));

    setSignatures((prev) =>
      prev.map((s) => (s.id === selectedSigId ? { ...s, x, y } : s))
    );
  };

  const handleContainerMouseUp = () => {
    setIsDraggingSig(false);
  };

  return (
    <div 
      ref={editorContainerRef}
      onMouseMove={handleContainerMouseMove}
      onMouseUp={handleContainerMouseUp}
      className="glass-card flex flex-col h-[calc(100vh-140px)] min-h-[550px] border border-slate-700/80 overflow-hidden relative select-none"
    >
      {/* Top Editor Toolbar */}
      <div className="glass-panel border-x-0 border-t-0 rounded-none px-3 py-2 flex flex-wrap items-center justify-between gap-2 z-20 bg-slate-900/95 backdrop-blur-md">
        {/* Tool Selector */}
        <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
          {[
            { id: 'select', label: 'Select', icon: <Move className="w-4 h-4" /> },
            { id: 'pen', label: 'Draw Pen', icon: <PenTool className="w-4 h-4" /> },
            { id: 'highlighter', label: 'Highlight', icon: <Highlighter className="w-4 h-4" /> },
            { id: 'text', label: 'Add Text', icon: <Type className="w-4 h-4" /> },
          ].map((tool) => (
            <button
              key={tool.id}
              onClick={() => setActiveTool(tool.id as any)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTool === tool.id
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tool.icon}
              <span className="hidden sm:inline">{tool.label}</span>
            </button>
          ))}

          {/* Signature Action Button */}
          <button
            onClick={() => setIsSignatureModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-400 bg-emerald-950/40 border border-emerald-500/30 hover:bg-emerald-900/50"
          >
            <Sparkles className="w-4 h-4" />
            <span>Add Signature</span>
          </button>
        </div>

        {/* Color Palette & Brush Size (When Pen/Text active) */}
        {activeTool !== 'select' && (
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
              {['#6366f1', '#ef4444', '#10b981', '#f59e0b', '#0f172a', '#ffffff'].map((c) => (
                <button
                  key={c}
                  onClick={() => setBrushColor(c)}
                  style={{ backgroundColor: c }}
                  className={`w-5 h-5 rounded-full border transition-transform ${
                    brushColor === c ? 'scale-125 border-white shadow-md' : 'border-slate-700'
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-lg border border-slate-800 text-xs text-slate-300">
              <span>Size:</span>
              {[2, 4, 8].map((s) => (
                <button
                  key={s}
                  onClick={() => setBrushWidth(s)}
                  className={`px-1.5 py-0.5 rounded text-[11px] ${
                    brushWidth === s ? 'bg-indigo-600 text-white' : 'text-slate-400'
                  }`}
                >
                  {s}px
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Actions (Undo, Clear, Save PDF) */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setStrokes((prev) => prev.slice(0, -1));
            }}
            disabled={strokes.length === 0}
            className="btn btn-secondary btn-icon h-8 w-8 text-xs disabled:opacity-30"
            title="Undo last stroke"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => {
              setStrokes((prev) => prev.filter((s) => s.pageNumber !== currentPage));
              setTextAnnotations((prev) => prev.filter((t) => t.pageNumber !== currentPage));
              setSignatures((prev) => prev.filter((s) => s.pageNumber !== currentPage));
            }}
            className="btn btn-secondary btn-icon h-8 w-8 text-xs text-rose-400 hover:text-rose-300"
            title="Clear Page Annotations"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={handleSaveAndExportPdf}
            disabled={isSaving}
            className="btn btn-primary py-1.5 px-4 text-xs font-bold flex items-center gap-2 shadow-lg shadow-indigo-500/30"
          >
            {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
            <span>Save & Flatten PDF</span>
          </button>
        </div>
      </div>

      {/* Main Interactive Canvas Viewport */}
      <div className="flex-1 overflow-auto bg-slate-950 p-4 flex items-center justify-center relative">
        <div className="relative shadow-2xl rounded-lg overflow-hidden border border-slate-700/50 bg-white">
          {/* 1. Underlying Rendered PDF Canvas */}
          <canvas ref={pdfCanvasRef} className="block" />

          {/* 2. Drawing Overlay Canvas */}
          <canvas
            ref={overlayCanvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            className={`absolute inset-0 z-10 touch-none ${
              activeTool === 'pen' || activeTool === 'highlighter'
                ? 'cursor-crosshair'
                : activeTool === 'text'
                ? 'cursor-text'
                : 'cursor-default'
            }`}
          />

          {/* 3. Text Annotations Layer */}
          {textAnnotations
            .filter((t) => t.pageNumber === currentPage)
            .map((item) => (
              <div
                key={item.id}
                style={{
                  left: `${item.x * 100}%`,
                  top: `${item.y * 100}%`,
                }}
                className="absolute z-20 group -translate-y-1/2"
              >
                <input
                  type="text"
                  value={item.text}
                  onChange={(e) => {
                    const val = e.target.value;
                    setTextAnnotations((prev) =>
                      prev.map((t) => (t.id === item.id ? { ...t, text: val } : t))
                    );
                  }}
                  style={{ color: item.color, fontSize: `${item.fontSize}px` }}
                  className="bg-slate-900/90 text-white border border-indigo-500/80 rounded px-2 py-0.5 outline-none font-medium shadow-lg"
                />
                <button
                  onClick={() =>
                    setTextAnnotations((prev) => prev.filter((t) => t.id !== item.id))
                  }
                  className="hidden group-hover:inline-block ml-1 p-0.5 rounded bg-rose-600 text-white text-[10px]"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}

          {/* 4. Electronic Signatures Layer (Draggable) */}
          {signatures
            .filter((s) => s.pageNumber === currentPage)
            .map((sig) => {
              const isSelected = selectedSigId === sig.id;
              return (
                <div
                  key={sig.id}
                  onMouseDown={(e) => handleSigMouseDown(e, sig.id)}
                  style={{
                    left: `${sig.x * 100}%`,
                    top: `${sig.y * 100}%`,
                    width: `${sig.width * 100}%`,
                    height: `${sig.height * 100}%`,
                  }}
                  className={`absolute z-20 cursor-move rounded p-1 transition-all ${
                    isSelected
                      ? 'border-2 border-indigo-500 bg-indigo-500/10 shadow-lg'
                      : 'border border-dashed border-slate-400/40 hover:border-indigo-400'
                  }`}
                >
                  <img src={sig.dataUrl} alt="Signature" className="w-full h-full object-contain pointer-events-none" />
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSignatures((prev) => prev.filter((s) => s.id !== sig.id));
                    }}
                    className="absolute -top-2 -right-2 p-1 rounded-full bg-rose-600 text-white shadow hover:bg-rose-500"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
        </div>
      </div>

      {/* Page Selector Footer */}
      <div className="glass-panel border-x-0 border-b-0 rounded-none px-4 py-2 flex items-center justify-between bg-slate-900/95 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage <= 1}
            className="btn btn-secondary btn-icon h-7 w-7 text-xs disabled:opacity-30"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <span>Page <strong className="text-slate-200">{currentPage}</strong> of {numPages}</span>
          <button
            onClick={() => setCurrentPage((p) => Math.min(numPages, p + 1))}
            disabled={currentPage >= numPages}
            className="btn btn-secondary btn-icon h-7 w-7 text-xs disabled:opacity-30"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <span className="text-[11px] text-slate-500">
          💡 Click "Add Signature" to place your signed stamp anywhere on the document
        </span>
      </div>

      {/* Signature Modal */}
      <SignatureModal
        isOpen={isSignatureModalOpen}
        onClose={() => setIsSignatureModalOpen(false)}
        onSaveSignature={handleApplySignature}
      />
    </div>
  );
};
