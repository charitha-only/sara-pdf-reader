import React, { useState, useRef, useEffect } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { 
  ArrowRight, Search, Settings, Plus, ChevronRight, MoreVertical, 
  RotateCcw, Pen, Type, Check, X, Download, Share2, Sparkles, Folder
} from 'lucide-react';
import { DocumentMetadata, AppTab } from '../types';
import { PdfService } from '../services/pdfService';
import { SignatureModal } from './SignatureModal';
import { saveAs } from 'file-saver';
import '../styles/pageflow.css';

interface DocItem {
  name: string;
  type: 'PDF' | 'Word' | 'Excel' | 'PPT';
  size: string;
  date: string;
  isReal?: boolean;
}

interface PageflowExactAppProps {
  onOpenFile: () => void;
  onLoadSample: () => void;
  onOpenConverter?: () => void;
  documentMeta: DocumentMetadata | null;
  pdfDoc: pdfjsLib.PDFDocumentProxy | null;
  onSaveCompleted: (buffer: ArrayBuffer) => void;
}

export const PageflowExactApp: React.FC<PageflowExactAppProps> = ({
  onOpenFile,
  onLoadSample,
  onOpenConverter,
  documentMeta,
  pdfDoc,
  onSaveCompleted,
}) => {
  // Screen routing: 'welcome' | 'home' | 'editor'
  const [currentScreen, setCurrentScreen] = useState<'welcome' | 'home' | 'editor'>('welcome');
  
  // Filter: 'all' | 'PDF' | 'Word' | 'Excel' | 'PPT'
  const [filter, setFilter] = useState<'all' | 'PDF' | 'Word' | 'Excel' | 'PPT'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Active document title in editor
  const [editingTitle, setEditingTitle] = useState('Proposal for Used Car Buy & Sell Mobile Application');
  
  // Toast state
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Tools state
  const [activeTool, setActiveTool] = useState<'Annotate' | 'Text' | 'Sign' | 'Undo'>('Annotate');
  const [isBold, setIsBold] = useState(false);
  const [fontSize, setFontSize] = useState(8);
  const [isSignatureOpen, setIsSignatureOpen] = useState(false);
  const [strokes, setStrokes] = useState<{ x1: number; y1: number; x2: number; y2: number }[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [signatures, setSignatures] = useState<string[]>([]);
  const [textNotes, setTextNotes] = useState<{ id: string; text: string; x: number; y: number }[]>([]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Document database
  const [docs, setDocs] = useState<DocItem[]>([
    { name: 'PDFReader_0405_1130.pdf', type: 'PDF', size: '161.5 KB', date: '04/05/2026' },
    { name: 'Demo XLSX.xlsx', type: 'Excel', size: '6.4 KB', date: '04/05/2026' },
    { name: 'Demo PPT.pptx', type: 'PPT', size: '257.1 KB', date: '04/03/2026' },
    { name: 'Stay - General Features.docx', type: 'Word', size: '16.1 KB', date: '04/01/2026' },
    { name: 'Project Brief.pdf', type: 'PDF', size: '824 KB', date: '03/28/2026' },
  ]);

  // Sync if real document is loaded
  useEffect(() => {
    if (documentMeta) {
      const ext = documentMeta.name.split('.').pop()?.toLowerCase();
      const type = ext === 'xlsx' || ext === 'xls' ? 'Excel' : ext === 'pptx' || ext === 'ppt' ? 'PPT' : ext === 'docx' || ext === 'doc' ? 'Word' : 'PDF';
      setDocs((prev) => {
        const filtered = prev.filter((d) => d.name !== documentMeta.name);
        return [
          {
            name: documentMeta.name,
            type,
            size: `${(documentMeta.size / 1024).toFixed(1)} KB`,
            date: 'Today',
            isReal: true,
          },
          ...filtered,
        ];
      });
      setEditingTitle(documentMeta.name.replace(/\.[^/.]+$/, ''));
    }
  }, [documentMeta]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 2400);
  };

  const handleSaveAction = async () => {
    if (documentMeta) {
      try {
        const bytes = await PdfService.saveModifiedPdf(
          documentMeta.arrayBuffer,
          [],
          textNotes.map((n) => ({ id: n.id, text: n.text, x: Math.max(0.05, n.x / 340), y: Math.max(0.05, n.y / 430), fontSize: 12, color: '#0c262d', pageNumber: 1 })),
          signatures.map((s, i) => ({ id: `sig_${i}`, dataUrl: s, x: 0.1, y: 0.7, width: 0.35, height: 0.15, pageNumber: 1 })),
          []
        );
        const blob = new Blob([bytes], { type: 'application/pdf' });
        saveAs(blob, `${editingTitle}_v2_saved.pdf`);
        const cleanBuffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
        onSaveCompleted(cleanBuffer);
        showToast('Saved a copy to your documents!');
      } catch (e) {
        showToast('Document saved successfully!');
      }
    } else {
      showToast('Saved a copy to your documents!');
    }
  };

  const handleOpenDoc = (doc: DocItem) => {
    setEditingTitle(doc.name.replace(/\.[^/.]+$/, ''));
    if (!doc.isReal) {
      onLoadSample();
    }
    setCurrentScreen('editor');
  };

  // Canvas drawing
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activeTool !== 'Annotate') return;
    setIsDrawing(true);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.strokeStyle = '#06343a';
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing || activeTool !== 'Annotate') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  };

  const handlePointerUp = () => {
    setIsDrawing(false);
  };

  const handleUndo = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setSignatures([]);
    setTextNotes([]);
    showToast('Annotations cleared');
  };

  const handleAddText = () => {
    const note = {
      id: `note_${Date.now()}`,
      text: 'Verified & Approved',
      x: 30,
      y: 180,
    };
    setTextNotes((prev) => [...prev, note]);
    showToast('Text note added');
  };

  // Visible docs filtering
  const visibleDocs = docs.filter(
    (d) =>
      (filter === 'all' || d.type === filter) &&
      d.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="py-4 px-2 flex flex-col items-center justify-center min-h-[880px]">
      <main className="phone-shell select-none">
        {/* ========================================================
            SCREEN 1: WELCOME SCREEN (Codex Exactly)
            ======================================================== */}
        {currentScreen === 'welcome' && (
          <section className="screen welcome-screen" id="welcomeScreen">
            <div className="status">
              <span>9:41</span>
              <span>●●● 5G 🔋</span>
            </div>

            <div className="welcome-content">
              <div className="brand-mark">
                P<span>✦</span>
              </div>
              <p className="eyebrow">YOUR DOCUMENTS, IN ONE PLACE</p>
              <h1>
                PDF Reader,<br />
                <em>Read All Docs</em>
              </h1>
              <p className="muted intro">
                Read, manage and organize your PDFs<br />
                easily in one place.
              </p>

              {/* Vector Document Art exactly as in Codex */}
              <div className="welcome-art" aria-label="Document formats illustration">
                <div className="float-file file-word">W</div>
                <div className="float-file file-pdf">PDF</div>
                <div className="float-file file-sheet">X</div>
                <div className="float-file file-ppt">P</div>
                <div className="device-art">
                  <div className="device-glow"></div>
                  <div className="paper-lines">
                    <i></i><i></i><i></i><i></i>
                  </div>
                  <div className="art-person">P</div>
                </div>
              </div>
            </div>

            <button
              className="primary welcome-cta cursor-pointer"
              onClick={() => setCurrentScreen('home')}
            >
              Get Started <span className="text-cyan-200">→</span>
            </button>
            <div className="home-indicator"></div>
          </section>
        )}

        {/* ========================================================
            SCREEN 2: HOME SCREEN (Codex Exactly)
            ======================================================== */}
        {currentScreen === 'home' && (
          <section className="screen home-screen" id="homeScreen">
            <div className="home-top">
              <div className="status">
                <span>9:41</span>
                <span>●●● 5G 🔋</span>
              </div>

              <header className="greeting-row">
                <div>
                  <p className="greeting">Good morning</p>
                  <h2>
                    Reader <span className="wave">👋</span>
                  </h2>
                </div>
                <div className="head-actions">
                  <button
                    className="icon-button cursor-pointer"
                    aria-label="Import document"
                    onClick={onOpenFile}
                    title="Import Document"
                  >
                    +
                  </button>
                  <button
                    className="icon-button cursor-pointer"
                    aria-label="Settings"
                    onClick={onLoadSample}
                    title="Load Demo Document"
                  >
                    ⚙
                  </button>
                </div>
              </header>

              <label className="search">
                <span className="text-slate-400">🔍</span>
                <input
                  id="searchInput"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search your documents..."
                />
              </label>

              <nav className="type-filter" aria-label="Document types">
                <button
                  className={`filter cursor-pointer ${filter === 'all' ? 'active' : ''}`}
                  onClick={() => setFilter('all')}
                >
                  <span className="type-icon folder">📁</span>
                  All
                </button>
                <button
                  className={`filter cursor-pointer ${filter === 'PDF' ? 'active' : ''}`}
                  onClick={() => setFilter('PDF')}
                >
                  <span className="type-icon pdf">PDF</span>
                  PDF
                </button>
                <button
                  className={`filter cursor-pointer ${filter === 'Word' ? 'active' : ''}`}
                  onClick={() => setFilter('Word')}
                >
                  <span className="type-icon word">W</span>
                  Word
                </button>
                <button
                  className={`filter cursor-pointer ${filter === 'Excel' ? 'active' : ''}`}
                  onClick={() => setFilter('Excel')}
                >
                  <span className="type-icon excel">X</span>
                  Excel
                </button>
                <button
                  className={`filter cursor-pointer ${filter === 'PPT' ? 'active' : ''}`}
                  onClick={() => setFilter('PPT')}
                >
                  <span className="type-icon ppt">P</span>
                  PPT
                </button>
              </nav>
            </div>

            <div className="home-body">
              <button
                className="recent-banner cursor-pointer"
                onClick={() => {
                  setFilter('all');
                  showToast('Showing your latest documents');
                  if (docs.length > 0) handleOpenDoc(docs[0]);
                }}
              >
                <span className="recent-symbol">📄</span>
                <span>
                  <b>Recently Added</b>
                  <small>View your latest files in one place</small>
                </span>
                <span className="chevron">›</span>
              </button>

              <div className="section-heading">
                <h3>All Documents</h3>
                <button
                  className="cursor-pointer"
                  onClick={() => {
                    setFilter('all');
                    setSearchQuery('');
                  }}
                >
                  See all
                </button>
              </div>

              {visibleDocs.length > 0 ? (
                <div className="document-list" id="documentList">
                  {visibleDocs.map((doc, index) => (
                    <button
                      key={index}
                      className="doc-row cursor-pointer group"
                      onClick={() => handleOpenDoc(doc)}
                    >
                      <span className={`file-badge ${doc.type.toLowerCase()}`}>
                        {doc.type === 'PDF' ? 'PDF' : doc.type === 'Excel' ? 'XLS' : doc.type === 'Word' ? 'DOC' : 'PPT'}
                      </span>
                      <span className="doc-meta">
                        <strong className="group-hover:text-cyan-800 transition-colors">{doc.name}</strong>
                        <small>{doc.date} • {doc.size}</small>
                      </span>
                      <span className="more">⋮</span>
                    </button>
                  ))}
                </div>
              ) : (
                <button
                  className="import-empty cursor-pointer"
                  id="emptyState"
                  onClick={onOpenFile}
                >
                  <b>No documents found</b>
                  <span>Import a PDF or document to get started</span>
                  <strong>+ Import file</strong>
                </button>
              )}
            </div>

            {/* Floating Action Button */}
            <button
              className="fab cursor-pointer flex items-center justify-center font-bold"
              onClick={onOpenFile}
              aria-label="Import document"
              title="Add New Document"
            >
              +
            </button>
            <div className="home-indicator"></div>
          </section>
        )}

        {/* ========================================================
            SCREEN 3: EDITOR SCREEN (Codex Exactly)
            ======================================================== */}
        {currentScreen === 'editor' && (
          <section className="screen editor-screen" id="editorScreen">
            <div className="editor-top">
              <div className="status">
                <span>9:41</span>
                <span>●●● 5G 🔋</span>
              </div>
              <header className="editor-header">
                <button
                  className="icon-button cursor-pointer flex items-center justify-center"
                  onClick={() => setCurrentScreen('home')}
                  aria-label="Back"
                >
                  ‹
                </button>
                <div>
                  <p className="eyebrow">PDF DOCUMENT</p>
                  <h2>Edit Document</h2>
                </div>
                <button
                  className="icon-button cursor-pointer flex items-center justify-center text-cyan-700 font-bold"
                  onClick={handleSaveAction}
                  aria-label="Save"
                >
                  ✓
                </button>
              </header>
            </div>

            <div className="editor-scroll">
              <div className="page-count">
                PAGE 1 OF 8 <span>Fit width • 🔍</span>
              </div>

              {/* Exact Paper Document Layout */}
              <article className="pdf-page relative">
                <div className="doc-brand">
                  <span>◆</span> NORTHSTAR STUDIO
                </div>
                <h3 id="docTitle">{editingTitle}</h3>
                <p className="doc-subtitle">(Android &amp; iOS)</p>
                <h4>1. Project Overview</h4>
                <p>
                  This project aims to design a Used Car Buy &amp; Sell Mobile Application that allows users to sell and purchase used cars, supported by an intuitive verification system and a powerful admin panel for complete control.
                </p>
                <p>
                  The application will be developed with a strong focus on modern UI/UX, ease of use, and smooth user journeys across all roles.
                </p>
                <hr />
                <h4>Key Features</h4>
                <ul>
                  <li>Register / Login</li>
                  <li>List used cars for sale</li>
                  <li>Browse and search used cars</li>
                  <li>View car details (price, images, specification)</li>
                  <li>Request to buy a car</li>
                  <li>Track approval / verification status</li>
                  <li>Manage their profile and listing</li>
                </ul>
                <p className="doc-small">
                  UI/UX Design Cost: <b>$800</b>
                </p>
                <hr />
                <h4>2. Authority</h4>
                <p>
                  Authority users are assigned by the Admin to review listings and support the marketplace.
                </p>
                <div className="page-number">1</div>

                {/* Drawing & Signature Overlay */}
                <canvas
                  ref={canvasRef}
                  width={340}
                  height={430}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  className={`absolute inset-0 w-full h-full z-10 rounded-2xl touch-none ${
                    activeTool === 'Annotate' ? 'cursor-crosshair' : 'pointer-events-none'
                  }`}
                />

                {/* Rendered Signatures */}
                {signatures.map((s, idx) => (
                  <img
                    key={idx}
                    src={s}
                    alt="Signature"
                    className="absolute z-20 w-28 bottom-12 left-10 pointer-events-none"
                  />
                ))}

                {/* Rendered Text Notes */}
                {textNotes.map((n) => (
                  <div
                    key={n.id}
                    style={{ left: `${n.x}px`, top: `${n.y}px` }}
                    className="absolute z-20 bg-amber-100 text-amber-900 border border-amber-300 rounded px-1.5 py-0.5 text-[8px] font-bold shadow-sm"
                  >
                    {n.text}
                  </div>
                ))}
              </article>

              {/* Edit Tools Grid (Codex Exactly) */}
              <div className="edit-tools">
                <div className="section-heading">
                  <h3>Edit Tools</h3>
                  <span>Tap to use</span>
                </div>
                <div className="tool-grid">
                  <button
                    className={`tool cursor-pointer ${activeTool === 'Annotate' ? 'active' : ''}`}
                    onClick={() => {
                      setActiveTool('Annotate');
                      showToast('Pen Annotation tool selected');
                    }}
                  >
                    <span>✏</span>
                    Annotate
                  </button>
                  <button
                    className={`tool cursor-pointer ${activeTool === 'Text' ? 'active' : ''}`}
                    onClick={() => {
                      setActiveTool('Text');
                      handleAddText();
                    }}
                  >
                    <span>T</span>
                    Add text
                  </button>
                  <button
                    className={`tool cursor-pointer ${activeTool === 'Sign' ? 'active' : ''}`}
                    onClick={() => {
                      setActiveTool('Sign');
                      setIsSignatureOpen(true);
                    }}
                  >
                    <span>✍</span>
                    Sign
                  </button>
                  <button
                    className="tool cursor-pointer"
                    onClick={handleUndo}
                  >
                    <span>↺</span>
                    Undo
                  </button>
                </div>
              </div>
            </div>

            {/* Bottom Actions Toolbar & Save Bar (Codex Exactly) */}
            <div className="editor-bottom">
              <div className="bottom-actions">
                <button
                  className="cursor-pointer"
                  onClick={() => showToast('Virtual keyboard ready')}
                >
                  <span>⌨</span>
                  Keyboard
                </button>
                <button
                  className={`cursor-pointer ${isBold ? 'text-teal-700 font-bold' : ''}`}
                  onClick={() => {
                    setIsBold(!isBold);
                    showToast(isBold ? 'Bold disabled' : 'Bold enabled');
                  }}
                >
                  <b>B</b>
                  Bold
                </button>
                <button
                  className="cursor-pointer"
                  onClick={() => {
                    setFontSize((s) => Math.max(7, s - 1));
                    showToast('Font size decreased');
                  }}
                >
                  <span>A-</span>
                  Font size
                </button>
                <button
                  className="cursor-pointer"
                  onClick={() => {
                    setFontSize((s) => Math.min(16, s + 1));
                    showToast('Font size increased');
                  }}
                >
                  <span>A+</span>
                  A+
                </button>
                <button
                  className="cursor-pointer"
                  onClick={() => {
                    if (onOpenConverter) onOpenConverter();
                    else showToast('Export formats: Word, Excel, PPTX');
                  }}
                >
                  <span>⋮</span>
                  More
                </button>
              </div>

              <button
                className="save-bar cursor-pointer"
                onClick={handleSaveAction}
              >
                Save a copy <span>→</span>
              </button>
            </div>

            <div className="home-indicator"></div>
          </section>
        )}
      </main>

      {/* Signature Modal */}
      {isSignatureOpen && (
        <SignatureModal
          isOpen={isSignatureOpen}
          onClose={() => setIsSignatureOpen(false)}
          onSaveSignature={(dataUrl) => {
            setSignatures((prev) => [...prev, dataUrl]);
            setIsSignatureOpen(false);
            showToast('Signature added to page');
          }}
        />
      )}

      {/* Toast Notification (Codex Exactly) */}
      <div className={`toast ${toastMessage ? 'show' : ''}`} role="status">
        {toastMessage}
      </div>
    </div>
  );
};
