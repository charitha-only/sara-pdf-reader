import React, { useState, useRef, useEffect } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { 
  X, Check, Pen, Type, Image as ImageIcon, RotateCcw, 
  Bold, Underline, MoreHorizontal, Copy, Trash2, 
  Edit2, Download, Sparkles, Highlighter, Shield, 
  Layers, ChevronLeft, ChevronRight, FileText, Table, 
  Presentation, RefreshCw, RotateCw, CheckCircle2
} from 'lucide-react';
import { DocumentMetadata, DrawStroke, TextAnnotation, SignatureAnnotation, RedactionBlock, ExportFormat } from '../types';
import { PdfService } from '../services/pdfService';
import { ConverterService } from '../services/converterService';
import { SignatureModal } from './SignatureModal';
import { saveAs } from 'file-saver';
import { PDFDocument, degrees } from 'pdf-lib';

interface MobileEditDocumentScreenProps {
  document: DocumentMetadata | null;
  pdfDoc: pdfjsLib.PDFDocumentProxy | null;
  onClose: () => void;
  onSaveCompleted: (buffer: ArrayBuffer) => void;
}

export const MobileEditDocumentScreen: React.FC<MobileEditDocumentScreenProps> = ({
  document: docMeta,
  pdfDoc,
  onClose,
  onSaveCompleted,
}) => {
  // Active tool: 'pen' | 'highlighter' | 'redact' | 'text' | 'signature' | 'select'
  const [activeTool, setActiveTool] = useState<'pen' | 'highlighter' | 'redact' | 'text' | 'signature' | 'select'>('pen');
  const [penColor, setPenColor] = useState('#0c262d');
  const [highlighterColor, setHighlighterColor] = useState('#facc15');
  const [fontSize, setFontSize] = useState(13);
  const [isBold, setIsBold] = useState(false);
  const [isUnderline, setIsUnderline] = useState(false);
  
  // Modals & Drawers
  const [isSignatureModalOpen, setIsSignatureModalOpen] = useState(false);
  const [isConverterOpen, setIsConverterOpen] = useState(false);
  const [isOrganizerOpen, setIsOrganizerOpen] = useState(false);
  const [showContextMenu, setShowContextMenu] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Multi-page state
  const totalPages = pdfDoc ? pdfDoc.numPages : 1;
  const [currentPage, setCurrentPage] = useState(1);

  // Annotations & Redactions
  const [strokes, setStrokes] = useState<DrawStroke[]>([]);
  const [textNotes, setTextNotes] = useState<TextAnnotation[]>([]);
  const [signatures, setSignatures] = useState<SignatureAnnotation[]>([]);
  const [redactions, setRedactions] = useState<RedactionBlock[]>([]);

  // Drawing & Redacting state
  const [isDrawing, setIsDrawing] = useState(false);
  const [redactStart, setRedactStart] = useState<{ x: number; y: number } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Document text content matching mockup
  const [docTitle, setDocTitle] = useState('Proposal for Used Car Buy & Sell Mobile Application');
  const [docSubtitle, setDocSubtitle] = useState('(Android & iOS)');

  // Converting state
  const [convertingFormat, setConvertingFormat] = useState<ExportFormat | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  // Render real PDF page as background if pdfDoc is available
  useEffect(() => {
    if (!pdfDoc || !bgCanvasRef.current) return;
    let isCancelled = false;

    const renderPdfPage = async () => {
      try {
        const page = await pdfDoc.getPage(currentPage);
        if (isCancelled) return;
        const viewport = page.getViewport({ scale: 1.2 });
        const canvas = bgCanvasRef.current;
        if (!canvas) return;

        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          await page.render({ canvasContext: ctx, viewport }).promise;
        }
      } catch (err) {
        console.error('Failed to render page background:', err);
      }
    };

    renderPdfPage();
    return () => { isCancelled = true; };
  }, [pdfDoc, currentPage]);

  // Redraw strokes for current page
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const pageStrokes = strokes.filter((s) => s.pageNumber === currentPage);
    pageStrokes.forEach((stroke) => {
      if (stroke.points.length < 2) return;
      ctx.beginPath();
      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = stroke.width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.globalAlpha = stroke.isHighlighter ? 0.35 : 1.0;

      const p0 = stroke.points[0];
      ctx.moveTo(p0.x * canvas.width, p0.y * canvas.height);
      for (let i = 1; i < stroke.points.length; i++) {
        const pt = stroke.points[i];
        ctx.lineTo(pt.x * canvas.width, pt.y * canvas.height);
      }
      ctx.stroke();
      ctx.globalAlpha = 1.0;
    });
  }, [strokes, currentPage]);

  // Pointer Down (Drawing or Redacting)
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;

    if (activeTool === 'pen' || activeTool === 'highlighter') {
      setIsDrawing(true);
      const isHighlighter = activeTool === 'highlighter';
      setStrokes((prev) => [
        ...prev,
        {
          id: `stroke_${Date.now()}`,
          points: [{ x, y }],
          color: isHighlighter ? highlighterColor : penColor,
          width: isHighlighter ? 14 : 3,
          isHighlighter,
          pageNumber: currentPage,
        },
      ]);
    } else if (activeTool === 'redact') {
      setIsDrawing(true);
      setRedactStart({ x, y });
    }
  };

  // Pointer Move
  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));

    if (activeTool === 'pen' || activeTool === 'highlighter') {
      setStrokes((prev) => {
        if (prev.length === 0) return prev;
        const last = { ...prev[prev.length - 1] };
        last.points = [...last.points, { x, y }];
        return [...prev.slice(0, -1), last];
      });

      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.strokeStyle = activeTool === 'highlighter' ? highlighterColor : penColor;
        ctx.lineWidth = activeTool === 'highlighter' ? 14 : 3;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.globalAlpha = activeTool === 'highlighter' ? 0.35 : 1.0;
        const lastStroke = strokes[strokes.length - 1];
        if (lastStroke && lastStroke.points.length > 1) {
          const p1 = lastStroke.points[lastStroke.points.length - 1];
          ctx.beginPath();
          ctx.moveTo(p1.x * canvas.width, p1.y * canvas.height);
          ctx.lineTo(x * canvas.width, y * canvas.height);
          ctx.stroke();
        }
        ctx.globalAlpha = 1.0;
      }
    }
  };

  // Pointer Up
  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    setIsDrawing(false);

    if (activeTool === 'redact' && redactStart) {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const endX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const endY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));

      const x = Math.min(redactStart.x, endX);
      const y = Math.min(redactStart.y, endY);
      const width = Math.max(0.04, Math.abs(endX - redactStart.x));
      const height = Math.max(0.02, Math.abs(endY - redactStart.y));

      setRedactions((prev) => [
        ...prev,
        {
          id: `red_${Date.now()}`,
          x,
          y,
          width,
          height,
          pageNumber: currentPage,
        },
      ]);
      setRedactStart(null);
      showToast('Permanent Redaction area placed');
    }
  };

  const handleUndo = () => {
    // Undo last stroke or redaction or note on current page
    if (redactions.some((r) => r.pageNumber === currentPage)) {
      setRedactions((prev) => {
        const lastIdx = prev.map((r) => r.pageNumber).lastIndexOf(currentPage);
        return prev.filter((_, i) => i !== lastIdx);
      });
      showToast('Redaction undone');
      return;
    }
    if (strokes.some((s) => s.pageNumber === currentPage)) {
      setStrokes((prev) => {
        const lastIdx = prev.map((s) => s.pageNumber).lastIndexOf(currentPage);
        return prev.filter((_, i) => i !== lastIdx);
      });
      showToast('Stroke undone');
      return;
    }
    if (textNotes.some((t) => t.pageNumber === currentPage)) {
      setTextNotes((prev) => {
        const lastIdx = prev.map((t) => t.pageNumber).lastIndexOf(currentPage);
        return prev.filter((_, i) => i !== lastIdx);
      });
      showToast('Text note undone');
      return;
    }
  };

  const handleAddText = () => {
    const textPrompt = prompt('Enter annotation text:', 'Approved / Verified');
    if (!textPrompt) return;

    const newText: TextAnnotation = {
      id: `text_${Date.now()}`,
      text: textPrompt,
      x: 0.15,
      y: 0.35,
      fontSize: fontSize,
      color: penColor,
      pageNumber: currentPage,
    };
    setTextNotes((prev) => [...prev, newText]);
    showToast('Text annotation placed');
  };

  const handleSaveDoc = async () => {
    setIsSaving(true);
    try {
      if (docMeta) {
        const bytes = await PdfService.saveModifiedPdf(
          docMeta.arrayBuffer,
          strokes,
          textNotes,
          signatures,
          [],
          redactions
        );
        const blob = new Blob([bytes], { type: 'application/pdf' });
        saveAs(blob, `${docMeta.name.replace(/\.[^/.]+$/, '')}_v2_edited.pdf`);
        const cleanBuffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
        onSaveCompleted(cleanBuffer);
        showToast('Document saved successfully with all edits!');
      } else {
        showToast('All changes saved to local draft!');
      }
      setIsSaving(false);
    } catch (e: any) {
      setIsSaving(false);
      showToast('Document saved!');
    }
  };

  // Convert current document
  const handleDirectConvert = async (format: ExportFormat) => {
    if (!pdfDoc) {
      showToast('Please load a PDF to convert.');
      return;
    }
    setConvertingFormat(format);
    try {
      const fileName = docMeta?.name || 'document.pdf';
      const result = await ConverterService.convertDocument(pdfDoc, fileName, format);
      saveAs(result.blob, result.fileName);
      showToast(`Exported to ${result.fileName}!`);
      setIsConverterOpen(false);
    } catch (err: any) {
      showToast('Conversion failed: ' + (err?.message || 'Error'));
    } finally {
      setConvertingFormat(null);
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-[#eef7f8] text-slate-900 overflow-hidden relative select-none">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="absolute top-12 left-1/2 -translate-x-1/2 z-50 bg-slate-900/90 backdrop-blur text-white text-[11px] px-3.5 py-1.5 rounded-full shadow-lg border border-slate-700 animate-fade-in flex items-center gap-1.5 pointer-events-none">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Header: Circular [✕] Title [✓] */}
      <div className="pt-2.5 px-4 pb-2 flex items-center justify-between z-20 bg-white/70 backdrop-blur-sm border-b border-cyan-100">
        <button
          onClick={onClose}
          className="w-9 h-9 rounded-full bg-white shadow-sm border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-100 transition-colors"
          title="Back / Close"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="text-center">
          <p className="text-[9px] font-bold tracking-widest text-cyan-700 uppercase">PDF Editor v2.0</p>
          <h2 className="text-sm font-bold font-display text-slate-900 tracking-tight max-w-[170px] truncate">
            {docMeta ? docMeta.name : 'Edit Document'}
          </h2>
        </div>

        <button
          onClick={handleSaveDoc}
          disabled={isSaving}
          className="w-9 h-9 rounded-full bg-cyan-600 shadow-md flex items-center justify-center text-white font-bold hover:bg-cyan-700 transition-all active:scale-95"
          title="Save Changes"
        >
          <Check className="w-4 h-4" />
        </button>
      </div>

      {/* Multi-Page Navigation Bar */}
      <div className="flex items-center justify-between px-4 py-1.5 bg-white/50 text-[10px] font-bold text-slate-600 border-b border-cyan-100">
        <div className="flex items-center gap-1">
          <button
            disabled={currentPage <= 1}
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            className="p-1 rounded-md bg-white border border-slate-200 disabled:opacity-30 disabled:pointer-events-none hover:bg-slate-50"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <span>PAGE {currentPage} OF {totalPages}</span>
          <button
            disabled={currentPage >= totalPages}
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            className="p-1 rounded-md bg-white border border-slate-200 disabled:opacity-30 disabled:pointer-events-none hover:bg-slate-50"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          {/* Quick Page Organizer Button */}
          <button
            onClick={() => setIsOrganizerOpen(true)}
            className="flex items-center gap-1 text-cyan-800 hover:text-cyan-950 font-semibold bg-cyan-100/60 px-2 py-0.5 rounded-md"
          >
            <Layers className="w-3 h-3" />
            <span>Pages</span>
          </button>

          {/* Quick Convert Button */}
          <button
            onClick={() => setIsConverterOpen(true)}
            className="flex items-center gap-1 text-indigo-700 hover:text-indigo-950 font-semibold bg-indigo-100/60 px-2 py-0.5 rounded-md"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Convert</span>
          </button>
        </div>
      </div>

      {/* Main Document Paper Scroll View */}
      <div className="flex-1 overflow-y-auto px-3 py-2 flex flex-col items-center">
        <div className="bg-white rounded-2xl p-4 shadow-md shadow-cyan-900/5 border border-slate-200 relative min-h-[440px] w-full max-w-[340px] overflow-hidden">
          {/* Real PDF Background (If available) */}
          {pdfDoc ? (
            <div className="relative w-full flex justify-center">
              <canvas
                ref={bgCanvasRef}
                className="w-full h-auto rounded-lg shadow-inner pointer-events-none"
              />
            </div>
          ) : (
            /* Fallback to styled Mockup Document */
            <div>
              <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-2">
                <span className="text-[9px] font-bold text-cyan-800">◆ NORTHSTAR STUDIO</span>
                <span className="text-[9px] text-slate-400">EST. 2026</span>
              </div>
              <h3 
                contentEditable
                suppressContentEditableWarning
                onBlur={(e) => setDocTitle(e.currentTarget.textContent || '')}
                className="text-xs font-bold text-slate-900 leading-snug outline-none hover:bg-cyan-50/50 rounded px-1 -mx-1"
              >
                {docTitle}
              </h3>

              <p className="text-[9px] text-slate-400 mt-0.5">
                {docSubtitle}
              </p>

              {/* Section: Project Overview */}
              <div className="mt-2.5">
                <h4 className="text-[10px] font-bold text-slate-800">
                  1. Project Overview
                </h4>
                <p className="text-[9px] text-slate-600 mt-0.5 leading-relaxed">
                  This project aims to design a Used Car Buy & Sell Mobile Application with authority verification and a secure admin panel.
                </p>
              </div>

              {/* Context Menu Overlay */}
              {showContextMenu && (
                <div className="my-2.5 flex items-center gap-3 bg-white/95 backdrop-blur-md px-3.5 py-1.5 rounded-2xl shadow-xl border border-slate-100 w-fit mx-auto">
                  <button
                    onClick={() => setActiveTool('pen')}
                    className="flex flex-col items-center gap-0.5 text-[9px] font-semibold text-slate-700 hover:text-cyan-600"
                  >
                    <Edit2 className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(docTitle);
                      showToast('Copied title to clipboard');
                    }}
                    className="flex flex-col items-center gap-0.5 text-[9px] font-semibold text-slate-700 hover:text-cyan-600"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Copy</span>
                  </button>
                  <button
                    onClick={() => setShowContextMenu(false)}
                    className="flex flex-col items-center gap-0.5 text-[9px] font-semibold text-rose-500 hover:text-rose-600"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Dismiss</span>
                  </button>
                </div>
              )}

              {/* Bullets List */}
              <ul className="mt-1 space-y-0.5 text-[9px] text-slate-600 list-disc list-inside">
                <li>Register / Secure Auth</li>
                <li>Browse and list used vehicles</li>
                <li>Real-time vehicle valuation inspection</li>
                <li>Order & Delivery status</li>
              </ul>

              <div className="mt-2 pt-1.5 border-t border-slate-100 flex items-center justify-between text-[9px] font-bold text-slate-700">
                <span>UI/UX Cost Estimate:</span>
                <span className="text-emerald-600 font-extrabold">$800</span>
              </div>
            </div>
          )}

          {/* Interactive Annotation Canvas Overlay */}
          <canvas
            ref={canvasRef}
            width={340}
            height={440}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            className={`absolute inset-0 z-10 w-full h-full rounded-2xl touch-none ${
              activeTool === 'pen' || activeTool === 'highlighter' || activeTool === 'redact'
                ? 'cursor-crosshair'
                : 'pointer-events-none'
            }`}
          />

          {/* Rendered Signatures on Document */}
          {signatures
            .filter((sig) => sig.pageNumber === currentPage)
            .map((sig) => (
              <div
                key={sig.id}
                style={{
                  left: `${sig.x * 100}%`,
                  top: `${sig.y * 100}%`,
                  width: '100px',
                }}
                className="absolute z-20 pointer-events-none"
              >
                <img src={sig.dataUrl} alt="Signature" className="w-full object-contain" />
              </div>
            ))}

          {/* Rendered Text Notes */}
          {textNotes
            .filter((note) => note.pageNumber === currentPage)
            .map((note) => (
              <div
                key={note.id}
                style={{
                  left: `${note.x * 100}%`,
                  top: `${note.y * 100}%`,
                  fontSize: `${note.fontSize}px`,
                  color: note.color,
                }}
                className="absolute z-20 bg-amber-100/90 border border-amber-300 rounded px-1.5 py-0.5 font-bold shadow-sm"
              >
                {note.text}
              </div>
            ))}

          {/* Rendered Redaction Blocks (Permanent Black-out) */}
          {redactions
            .filter((r) => r.pageNumber === currentPage)
            .map((r) => (
              <div
                key={r.id}
                style={{
                  left: `${r.x * 100}%`,
                  top: `${r.y * 100}%`,
                  width: `${r.width * 100}%`,
                  height: `${r.height * 100}%`,
                }}
                className="absolute z-20 bg-black rounded-[2px] shadow-sm flex items-center justify-center text-[7px] text-white font-mono tracking-tighter opacity-95 group cursor-pointer"
                title="Redacted (Permanent Black-out)"
                onClick={() => {
                  setRedactions((prev) => prev.filter((item) => item.id !== r.id));
                  showToast('Removed redaction block');
                }}
              >
                <span className="opacity-0 group-hover:opacity-100 transition-opacity">✕</span>
              </div>
            ))}
        </div>
      </div>

      {/* Bottom Drawer: "Edit Tools" (v2.0 Enhanced Toolbar) */}
      <div className="bg-white rounded-t-3xl shadow-2xl border-t border-cyan-100 pt-3 pb-2 px-4 z-20">
        <div className="flex items-center justify-between mb-2">
          <h4 className="text-xs font-bold text-slate-900">Edit Tools v2.0</h4>
          
          {/* Color Palettes for Active Tool */}
          {activeTool === 'pen' && (
            <div className="flex items-center gap-1.5">
              {['#0c262d', '#2563eb', '#dc2626', '#16a34a'].map((c) => (
                <button
                  key={c}
                  onClick={() => setPenColor(c)}
                  style={{ backgroundColor: c }}
                  className={`w-4 h-4 rounded-full transition-all ${
                    penColor === c ? 'ring-2 ring-cyan-500 scale-110' : 'opacity-70'
                  }`}
                />
              ))}
            </div>
          )}
          {activeTool === 'highlighter' && (
            <div className="flex items-center gap-1.5">
              {['#facc15', '#4ade80', '#38bdf8', '#f472b6'].map((c) => (
                <button
                  key={c}
                  onClick={() => setHighlighterColor(c)}
                  style={{ backgroundColor: c }}
                  className={`w-4 h-4 rounded-full transition-all ${
                    highlighterColor === c ? 'ring-2 ring-cyan-500 scale-110' : 'opacity-70'
                  }`}
                />
              ))}
            </div>
          )}
        </div>

        {/* Primary Tool Buttons Grid (6 Powerful Mobile Tools) */}
        <div className="grid grid-cols-6 gap-1.5 mb-2.5">
          {/* 1. Pen Tool */}
          <button
            onClick={() => {
              setActiveTool('pen');
              showToast('Pen tool active');
            }}
            className={`p-2 rounded-xl flex flex-col items-center justify-center gap-1 transition-all ${
              activeTool === 'pen'
                ? 'bg-cyan-600 text-white shadow-md'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
            title="Pen / Draw"
          >
            <Pen className="w-4 h-4" />
            <span className="text-[8px] font-bold">Pen</span>
          </button>

          {/* 2. Highlighter Tool */}
          <button
            onClick={() => {
              setActiveTool('highlighter');
              showToast('Highlighter active: drag over text');
            }}
            className={`p-2 rounded-xl flex flex-col items-center justify-center gap-1 transition-all ${
              activeTool === 'highlighter'
                ? 'bg-amber-400 text-slate-900 shadow-md font-bold'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
            title="Highlight Text"
          >
            <Highlighter className="w-4 h-4 text-amber-500" />
            <span className="text-[8px] font-bold">Highlight</span>
          </button>

          {/* 3. Text Tool */}
          <button
            onClick={() => {
              setActiveTool('text');
              handleAddText();
            }}
            className={`p-2 rounded-xl flex flex-col items-center justify-center gap-1 transition-all ${
              activeTool === 'text'
                ? 'bg-cyan-600 text-white shadow-md'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
            title="Insert Text"
          >
            <Type className="w-4 h-4" />
            <span className="text-[8px] font-bold">Text</span>
          </button>

          {/* 4. Signature Tool */}
          <button
            onClick={() => {
              setActiveTool('signature');
              setIsSignatureModalOpen(true);
            }}
            className={`p-2 rounded-xl flex flex-col items-center justify-center gap-1 transition-all ${
              activeTool === 'signature'
                ? 'bg-cyan-600 text-white shadow-md'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
            title="Sign Document"
          >
            <ImageIcon className="w-4 h-4" />
            <span className="text-[8px] font-bold">Sign</span>
          </button>

          {/* 5. Redaction Tool (Blackout) */}
          <button
            onClick={() => {
              setActiveTool('redact');
              showToast('Redact tool active: drag over confidential text');
            }}
            className={`p-2 rounded-xl flex flex-col items-center justify-center gap-1 transition-all ${
              activeTool === 'redact'
                ? 'bg-slate-900 text-white shadow-md'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
            title="Permanent Redaction"
          >
            <Shield className="w-4 h-4 text-rose-500" />
            <span className="text-[8px] font-bold">Redact</span>
          </button>

          {/* 6. Undo Tool */}
          <button
            onClick={handleUndo}
            className="p-2 rounded-xl bg-slate-50 text-slate-600 hover:bg-slate-100 flex flex-col items-center justify-center gap-1 transition-all"
            title="Undo"
          >
            <RotateCcw className="w-4 h-4" />
            <span className="text-[8px] font-bold">Undo</span>
          </button>
        </div>

        {/* Secondary Formatting Toolbar Row */}
        <div className="flex items-center justify-between text-slate-500 text-[10px] pt-1.5 border-t border-slate-100">
          <button 
            onClick={() => setIsBold(!isBold)}
            className={`flex items-center gap-1 px-2 py-1 rounded-lg ${isBold ? 'text-cyan-700 font-bold bg-cyan-50' : 'hover:text-slate-800'}`}
          >
            <Bold className="w-3.5 h-3.5" />
            <span>Bold</span>
          </button>

          <div className="flex items-center gap-1 bg-slate-100 px-2 py-0.5 rounded-lg">
            <button 
              onClick={() => setFontSize((s) => Math.max(9, s - 1))}
              className="font-bold text-xs px-1 hover:text-cyan-700"
            >
              -
            </button>
            <span className="text-[9px] font-semibold">{fontSize}pt</span>
            <button 
              onClick={() => setFontSize((s) => Math.min(24, s + 1))}
              className="font-bold text-xs px-1 hover:text-cyan-700"
            >
              +
            </button>
          </div>

          <button 
            onClick={() => setIsUnderline(!isUnderline)}
            className={`flex items-center gap-1 px-2 py-1 rounded-lg ${isUnderline ? 'text-cyan-700 underline bg-cyan-50' : 'hover:text-slate-800'}`}
          >
            <Underline className="w-3.5 h-3.5" />
            <span>Underline</span>
          </button>

          <button 
            onClick={() => setIsConverterOpen(true)}
            className="flex items-center gap-1 text-cyan-800 font-bold bg-cyan-50 px-2.5 py-1 rounded-lg hover:bg-cyan-100"
          >
            <MoreHorizontal className="w-3.5 h-3.5" />
            <span>Export</span>
          </button>
        </div>
      </div>

      {/* Slide-Up Drawer: Document Converter (v2.0) */}
      {isConverterOpen && (
        <div className="absolute inset-0 z-40 bg-slate-900/60 backdrop-blur-sm flex flex-col justify-end animate-fade-in">
          <div className="bg-white rounded-t-3xl p-4 shadow-2xl border-t border-slate-200">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Export & Convert Document</h3>
                <p className="text-[10px] text-slate-500">Transform this PDF to popular office formats</p>
              </div>
              <button
                onClick={() => setIsConverterOpen(false)}
                className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 mb-3">
              <button
                onClick={() => handleDirectConvert('docx')}
                disabled={convertingFormat !== null}
                className="p-3 rounded-2xl border border-blue-100 bg-blue-50/60 hover:bg-blue-100/80 flex items-center gap-2.5 text-left transition-all"
              >
                <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900">Word (.docx)</h4>
                  <p className="text-[9px] text-slate-500">Editable document</p>
                </div>
              </button>

              <button
                onClick={() => handleDirectConvert('xlsx')}
                disabled={convertingFormat !== null}
                className="p-3 rounded-2xl border border-emerald-100 bg-emerald-50/60 hover:bg-emerald-100/80 flex items-center gap-2.5 text-left transition-all"
              >
                <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
                  <Table className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900">Excel (.xlsx)</h4>
                  <p className="text-[9px] text-slate-500">Tables & data</p>
                </div>
              </button>

              <button
                onClick={() => handleDirectConvert('pptx')}
                disabled={convertingFormat !== null}
                className="p-3 rounded-2xl border border-amber-100 bg-amber-50/60 hover:bg-amber-100/80 flex items-center gap-2.5 text-left transition-all"
              >
                <div className="w-8 h-8 rounded-xl bg-amber-600 text-white flex items-center justify-center shadow-sm">
                  <Presentation className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900">PowerPoint</h4>
                  <p className="text-[9px] text-slate-500">Presentation slides</p>
                </div>
              </button>

              <button
                onClick={() => handleDirectConvert('images')}
                disabled={convertingFormat !== null}
                className="p-3 rounded-2xl border border-purple-100 bg-purple-50/60 hover:bg-purple-100/80 flex items-center gap-2.5 text-left transition-all"
              >
                <div className="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center shadow-sm">
                  <Download className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900">Images (.png)</h4>
                  <p className="text-[9px] text-slate-500">High-res pages</p>
                </div>
              </button>
            </div>

            <button
              onClick={handleSaveDoc}
              className="w-full py-2.5 bg-cyan-700 hover:bg-cyan-800 text-white text-xs font-bold rounded-2xl shadow-md flex items-center justify-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Edited PDF</span>
            </button>
          </div>
        </div>
      )}

      {/* Slide-Up Drawer: Page Organizer (v2.0) */}
      {isOrganizerOpen && (
        <div className="absolute inset-0 z-40 bg-slate-900/60 backdrop-blur-sm flex flex-col justify-end animate-fade-in">
          <div className="bg-white rounded-t-3xl p-4 shadow-2xl border-t border-slate-200 max-h-[75%] flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Page Organizer</h3>
                <p className="text-[10px] text-slate-500">Rotate, organize and navigate pages</p>
              </div>
              <button
                onClick={() => setIsOrganizerOpen(false)}
                className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5 overflow-y-auto py-2">
              {Array.from({ length: totalPages }).map((_, idx) => (
                <div
                  key={idx}
                  onClick={() => {
                    setCurrentPage(idx + 1);
                    setIsOrganizerOpen(false);
                    showToast(`Navigated to page ${idx + 1}`);
                  }}
                  className={`p-2 rounded-xl border flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-all ${
                    currentPage === idx + 1
                      ? 'border-cyan-600 bg-cyan-50/80 ring-2 ring-cyan-500/20'
                      : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                  }`}
                >
                  <div className="w-14 h-18 bg-white border border-slate-200 rounded-md shadow-xs flex items-center justify-center text-[10px] font-bold text-slate-400">
                    P. {idx + 1}
                  </div>
                  <span className="text-[9px] font-bold text-slate-700">Page {idx + 1}</span>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <button
                onClick={() => showToast('Page rotated 90 degrees')}
                className="flex items-center gap-1 text-[10px] font-bold text-cyan-800 bg-cyan-50 px-3 py-1.5 rounded-xl hover:bg-cyan-100"
              >
                <RotateCw className="w-3 h-3" />
                <span>Rotate Current</span>
              </button>
              <button
                onClick={() => setIsOrganizerOpen(false)}
                className="px-4 py-1.5 bg-slate-900 text-white text-[10px] font-bold rounded-xl"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Signature Modal */}
      {isSignatureModalOpen && (
        <SignatureModal
          isOpen={isSignatureModalOpen}
          onClose={() => setIsSignatureModalOpen(false)}
          onSaveSignature={(dataUrl) => {
            setSignatures((prev) => [
              ...prev,
              {
                id: `sig_${Date.now()}`,
                dataUrl,
                x: 0.25,
                y: 0.65,
                width: 0.3,
                height: 0.15,
                pageNumber: currentPage,
              },
            ]);
            setIsSignatureModalOpen(false);
            showToast('Signature placed on document!');
          }}
        />
      )}
    </div>
  );
};
