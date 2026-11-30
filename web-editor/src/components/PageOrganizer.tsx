import React, { useEffect, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { RotateCw, Trash2, Check, Download, Layers, Sparkles, FileText } from 'lucide-react';
import { PDFDocument, degrees } from 'pdf-lib';
import { saveAs } from 'file-saver';
import { DocumentMetadata } from '../types';

interface PageOrganizerProps {
  document: DocumentMetadata;
  pdfDoc: pdfjsLib.PDFDocumentProxy | null;
  onUpdateDocument: (arrayBuffer: ArrayBuffer) => void;
}

export const PageOrganizer: React.FC<PageOrganizerProps> = ({
  document: docMeta,
  pdfDoc,
  onUpdateDocument,
}) => {
  const [thumbnails, setThumbnails] = useState<{ page: number; dataUrl: string; rotation: number; isDeleted: boolean }[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    if (!pdfDoc) return;
    loadThumbnails();
  }, [pdfDoc]);

  const loadThumbnails = async () => {
    if (!pdfDoc) return;
    const thumbs: { page: number; dataUrl: string; rotation: number; isDeleted: boolean }[] = [];

    for (let i = 1; i <= pdfDoc.numPages; i++) {
      const page = await pdfDoc.getPage(i);
      const viewport = page.getViewport({ scale: 0.4 });
      const canvas = document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        await page.render({ canvasContext: ctx, viewport }).promise;
        thumbs.push({
          page: i,
          dataUrl: canvas.toDataURL(),
          rotation: 0,
          isDeleted: false,
        });
      }
    }
    setThumbnails(thumbs);
  };

  const handleRotate = (pageIndex: number) => {
    setThumbnails((prev) =>
      prev.map((t, idx) => (idx === pageIndex ? { ...t, rotation: (t.rotation + 90) % 360 } : t))
    );
  };

  const handleToggleDelete = (pageIndex: number) => {
    setThumbnails((prev) =>
      prev.map((t, idx) => (idx === pageIndex ? { ...t, isDeleted: !t.isDeleted } : t))
    );
  };

  const handleSavePageStructure = async () => {
    setIsProcessing(true);
    try {
      const pdf = await PDFDocument.load(docMeta.arrayBuffer);
      const activePages = thumbnails.filter((t) => !t.isDeleted);

      if (activePages.length === 0) {
        alert('Cannot delete all pages.');
        setIsProcessing(false);
        return;
      }

      // Create new PDF with retained & rotated pages
      const newPdf = await PDFDocument.create();
      for (const item of activePages) {
        const [copiedPage] = await newPdf.copyPages(pdf, [item.page - 1]);
        if (item.rotation !== 0) {
          copiedPage.setRotation(degrees(item.rotation));
        }
        newPdf.addPage(copiedPage);
      }

      const newBytes = await newPdf.save();
      const blob = new Blob([newBytes], { type: 'application/pdf' });
      saveAs(blob, `${docMeta.name.replace(/\.[^/.]+$/, '')}_reorganized.pdf`);

      const cleanBuffer = newBytes.buffer.slice(newBytes.byteOffset, newBytes.byteOffset + newBytes.byteLength);
      onUpdateDocument(cleanBuffer);
      setIsProcessing(false);
    } catch (e: any) {
      setIsProcessing(false);
      alert('Error saving pages: ' + e.message);
    }
  };

  return (
    <div className="glass-card p-5 sm:p-7 max-w-5xl mx-auto my-4 border border-slate-700/80">
      <div className="flex items-center justify-between pb-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xl font-display font-bold text-slate-100">Page Manager & Organizer</h3>
            <p className="text-xs text-slate-400">Rotate, delete, or rearrange pages in your PDF document</p>
          </div>
        </div>

        <button
          onClick={handleSavePageStructure}
          disabled={isProcessing}
          className="btn btn-primary text-xs sm:text-sm px-4 py-2 flex items-center gap-2 shadow-lg shadow-indigo-500/25"
        >
          <Check className="w-4 h-4" />
          <span>{isProcessing ? 'Saving...' : 'Apply Changes'}</span>
        </button>
      </div>

      {/* Grid of Page Thumbnails */}
      <div className="my-6 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
        {thumbnails.map((item, idx) => {
          return (
            <div
              key={item.page}
              className={`p-3 rounded-xl border bg-slate-900/80 transition-all text-center relative group ${
                item.isDeleted
                  ? 'border-rose-600/50 opacity-40 bg-rose-950/20'
                  : 'border-slate-700/80 hover:border-indigo-500/60 shadow-lg'
              }`}
            >
              {/* Thumbnail preview */}
              <div className="bg-slate-950 rounded-lg p-2 overflow-hidden flex items-center justify-center min-h-[160px]">
                <img
                  src={item.dataUrl}
                  alt={`Page ${item.page}`}
                  style={{ transform: `rotate(${item.rotation}deg)` }}
                  className="max-h-[140px] max-w-full object-contain rounded shadow transition-transform duration-200"
                />
              </div>

              <div className="mt-2 flex items-center justify-between px-1">
                <span className="text-xs font-semibold text-slate-300">Page {item.page}</span>
                {item.rotation !== 0 && (
                  <span className="text-[10px] font-mono text-indigo-400">{item.rotation}°</span>
                )}
              </div>

              {/* Action Buttons */}
              <div className="mt-2 flex items-center justify-center gap-2 pt-2 border-t border-slate-800">
                <button
                  onClick={() => handleRotate(idx)}
                  className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-indigo-400 hover:bg-slate-700 text-xs"
                  title="Rotate 90 deg"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleToggleDelete(idx)}
                  className={`p-1.5 rounded-lg text-xs ${
                    item.isDeleted
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-800 text-rose-400 hover:bg-rose-900/40'
                  }`}
                  title={item.isDeleted ? 'Restore Page' : 'Delete Page'}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
