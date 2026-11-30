import React, { useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { saveAs } from 'file-saver';
import confetti from 'canvas-confetti';
import { 
  X, FileText, Table, Presentation, FileCode, Image, FileCheck, 
  Download, Sparkles, CheckCircle2, ArrowRight, Loader2 
} from 'lucide-react';
import { ConverterService } from '../services/converterService';
import { ConversionResult, ExportFormat } from '../types';

interface ConverterModalProps {
  isOpen: boolean;
  onClose: () => void;
  pdfDoc: pdfjsLib.PDFDocumentProxy | null;
  fileName: string;
}

export const ConverterModal: React.FC<ConverterModalProps> = ({
  isOpen,
  onClose,
  pdfDoc,
  fileName,
}) => {
  const [selectedFormat, setSelectedFormat] = useState<ExportFormat>('docx');
  const [isConverting, setIsConverting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState('');
  const [completedResult, setCompletedResult] = useState<ConversionResult | null>(null);

  if (!isOpen) return null;

  const exportOptions: {
    id: ExportFormat;
    title: string;
    ext: string;
    description: string;
    icon: React.ReactNode;
    color: string;
    badge: string;
  }[] = [
    {
      id: 'docx',
      title: 'Microsoft Word',
      ext: '.docx',
      description: 'Converts headings, paragraphs and document structure into editable Word document.',
      icon: <FileText className="w-6 h-6 text-blue-400" />,
      color: 'from-blue-600/20 to-indigo-600/10 border-blue-500/30 hover:border-blue-500',
      badge: 'Popular',
    },
    {
      id: 'xlsx',
      title: 'Microsoft Excel',
      ext: '.xlsx',
      description: 'Parses tables, financial data, invoices and columns into structured worksheets.',
      icon: <Table className="w-6 h-6 text-emerald-400" />,
      color: 'from-emerald-600/20 to-teal-600/10 border-emerald-500/30 hover:border-emerald-500',
      badge: 'Data & Tables',
    },
    {
      id: 'pptx',
      title: 'Microsoft PowerPoint',
      ext: '.pptx',
      description: 'Transforms PDF pages into presentation slides with title and bullet outlines.',
      icon: <Presentation className="w-6 h-6 text-orange-400" />,
      color: 'from-orange-600/20 to-amber-600/10 border-orange-500/30 hover:border-orange-500',
      badge: 'Slides',
    },
    {
      id: 'txt',
      title: 'Plain Text Document',
      ext: '.txt',
      description: 'Extracts 100% clean textual content without formatting or clutter.',
      icon: <FileCode className="w-6 h-6 text-slate-300" />,
      color: 'from-slate-700/30 to-slate-800/20 border-slate-600/30 hover:border-slate-400',
      badge: 'Fast',
    },
    {
      id: 'md',
      title: 'Markdown Document',
      ext: '.md',
      description: 'Generates structured Markdown syntax ready for developer notes and wikis.',
      icon: <FileCode className="w-6 h-6 text-purple-400" />,
      color: 'from-purple-600/20 to-indigo-600/10 border-purple-500/30 hover:border-purple-500',
      badge: 'Dev Format',
    },
    {
      id: 'images',
      title: 'High-Res Image',
      ext: '.png',
      description: 'Renders crisp high-resolution 2X PNG image snapshots of PDF pages.',
      icon: <Image className="w-6 h-6 text-pink-400" />,
      color: 'from-pink-600/20 to-rose-600/10 border-pink-500/30 hover:border-pink-500',
      badge: 'Visuals',
    },
  ];

  const handleStartConversion = async () => {
    if (!pdfDoc) return;
    setIsConverting(true);
    setProgress(5);
    setStatusMessage('Initializing document extraction...');
    setCompletedResult(null);

    try {
      const result = await ConverterService.convertPdf(
        pdfDoc,
        selectedFormat,
        fileName || 'converted_document',
        (p, msg) => {
          setProgress(p);
          setStatusMessage(msg);
        }
      );

      setCompletedResult(result);
      setIsConverting(false);

      // Trigger Confetti effect
      try {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#6366f1', '#10b981', '#f59e0b', '#ec4899'],
        });
      } catch (e) {}
    } catch (err: any) {
      setIsConverting(false);
      setStatusMessage(`Conversion error: ${err?.message || 'Unknown error'}`);
    }
  };

  const handleDownload = () => {
    if (!completedResult) return;
    saveAs(completedResult.blob, completedResult.fileName);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md animate-fade-in overflow-y-auto">
      <div className="glass-card w-full max-w-2xl p-5 sm:p-7 bg-slate-900 border border-slate-700/80 shadow-2xl relative rounded-2xl my-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-600 text-white shadow-lg shadow-indigo-500/30">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-display font-bold text-slate-100">
                Universal Document Converter
              </h3>
              <p className="text-xs sm:text-sm text-slate-400">
                Export <span className="text-indigo-300 font-medium truncate inline-block max-w-[180px] align-bottom">{fileName}</span> to any desired office format
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Format Selector Grid */}
        {!completedResult && (
          <div className="my-5">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-3">
              Select Output Format:
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {exportOptions.map((opt) => {
                const isSelected = selectedFormat === opt.id;
                return (
                  <div
                    key={opt.id}
                    onClick={() => !isConverting && setSelectedFormat(opt.id)}
                    className={`p-3.5 rounded-xl border bg-gradient-to-br transition-all cursor-pointer flex items-start gap-3 ${opt.color} ${
                      isSelected
                        ? 'ring-2 ring-indigo-500 shadow-lg shadow-indigo-500/20 bg-slate-800/90'
                        : 'bg-slate-900/60 opacity-80 hover:opacity-100'
                    }`}
                  >
                    <div className="p-2 rounded-lg bg-slate-950/60 border border-slate-800 shrink-0">
                      {opt.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-semibold text-sm text-slate-100">{opt.title}</span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                          {opt.ext}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1 line-clamp-2">{opt.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Conversion Progress Bar */}
            {isConverting && (
              <div className="mt-5 p-4 rounded-xl bg-slate-950/80 border border-indigo-500/30">
                <div className="flex items-center justify-between text-xs text-slate-300 mb-2">
                  <span className="flex items-center gap-1.5 text-indigo-400 font-medium">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {statusMessage}
                  </span>
                  <span className="font-mono font-bold text-indigo-300">{progress}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 transition-all duration-300 rounded-full"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Completed Success View */}
        {completedResult && (
          <div className="my-6 p-6 rounded-2xl bg-gradient-to-b from-emerald-950/40 to-slate-950/80 border border-emerald-500/40 text-center animate-fade-in">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto mb-3 border border-emerald-500/30 shadow-lg shadow-emerald-500/20">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h4 className="text-lg font-bold text-slate-100">Document Converted Successfully!</h4>
            <p className="text-xs text-slate-400 mt-1">
              Your file is ready to download in <span className="font-semibold text-emerald-400 uppercase">.{completedResult.format}</span> format
            </p>

            <div className="mt-4 p-3 rounded-xl bg-slate-900 border border-slate-800 inline-flex items-center gap-3 text-left">
              <FileCheck className="w-6 h-6 text-emerald-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-200 truncate max-w-xs">{completedResult.fileName}</p>
                <p className="text-[10px] text-slate-500">{formatFileSize(completedResult.size)}</p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                onClick={handleDownload}
                className="btn btn-primary text-sm px-6 py-2.5 flex items-center gap-2 shadow-lg shadow-emerald-600/30 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500"
              >
                <Download className="w-4 h-4" />
                <span>Download {completedResult.fileName}</span>
              </button>
              <button
                onClick={() => setCompletedResult(null)}
                className="btn btn-secondary text-sm py-2.5"
              >
                Convert Another Format
              </button>
            </div>
          </div>
        )}

        {/* Footer Actions */}
        {!completedResult && (
          <div className="flex items-center justify-between pt-4 border-t border-slate-800">
            <span className="text-xs text-slate-500 hidden sm:inline">
              100% Client-side privacy-first conversion
            </span>
            <div className="flex items-center gap-2 ml-auto">
              <button onClick={onClose} disabled={isConverting} className="btn btn-secondary text-sm">
                Cancel
              </button>
              <button
                onClick={handleStartConversion}
                disabled={isConverting}
                className="btn btn-primary text-sm px-5 flex items-center gap-2"
              >
                {isConverting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Converting...</span>
                  </>
                ) : (
                  <>
                    <span>Convert Now</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
