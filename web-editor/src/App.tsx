import React, { useState, useRef, useEffect } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { Navbar } from './components/Navbar';
import { BottomMobileNav } from './components/BottomMobileNav';
import { HomeDashboard } from './components/HomeDashboard';
import { PdfViewer } from './components/PdfViewer';
import { PdfEditor } from './components/PdfEditor';
import { ConverterModal } from './components/ConverterModal';
import { DocumentScanner } from './components/DocumentScanner';
import { PageOrganizer } from './components/PageOrganizer';
import { ShowcaseView } from './components/ShowcaseView';
import { MobileDocumentsDashboard } from './components/MobileDocumentsDashboard';
import { MobileEditDocumentScreen } from './components/MobileEditDocumentScreen';
import { MobileDeviceFrame } from './components/MobileDeviceFrame';
import { OnboardingScreen } from './components/OnboardingScreen';
import { PageflowExactApp } from './components/PageflowExactApp';
import { PdfService } from './services/pdfService';
import { generateSampleInvoicePdf } from './services/samplePdfs';
import { AppTab, DocumentMetadata, ViewMode } from './types';

import { BookOpen, Edit3, RefreshCw, Layers, FolderOpen, Sparkles, LayoutGrid, Smartphone } from 'lucide-react';

interface EmptyTabStateProps {
  icon: React.ElementType;
  iconColor: string;
  badge: string;
  title: string;
  description: string;
  onOpenFile: () => void;
  onLoadSample: () => void;
}

const EmptyTabState: React.FC<EmptyTabStateProps> = ({
  icon: Icon,
  iconColor,
  badge,
  title,
  description,
  onOpenFile,
  onLoadSample,
}) => (
  <div className="max-w-2xl mx-auto my-8 p-6 sm:p-10 glass-card text-center rounded-3xl border border-slate-800 shadow-2xl animate-fade-in relative overflow-hidden">
    <div className="w-16 h-16 mx-auto rounded-2xl bg-indigo-500/10 flex items-center justify-center mb-4 border border-indigo-500/20 shadow-inner">
      <Icon className={`w-8 h-8 ${iconColor}`} />
    </div>
    <span className="badge badge-indigo text-xs py-1 px-3 mb-3 inline-block uppercase font-mono tracking-wider">
      {badge}
    </span>
    <h2 className="text-2xl sm:text-3xl font-bold font-display text-slate-100 mb-2">{title}</h2>
    <p className="text-xs sm:text-sm text-slate-400 max-w-lg mx-auto mb-7 leading-relaxed">
      {description}
    </p>

    <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
      <button
        onClick={onOpenFile}
        className="btn btn-primary w-full sm:w-auto px-6 py-2.5 flex items-center justify-center gap-2 shadow-xl shadow-indigo-600/30 text-xs sm:text-sm font-semibold"
      >
        <FolderOpen className="w-4 h-4" />
        <span>Open PDF File</span>
      </button>

      <button
        onClick={onLoadSample}
        className="btn btn-secondary w-full sm:w-auto px-6 py-2.5 flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold hover:border-indigo-500/50"
      >
        <Sparkles className="w-4 h-4 text-amber-400" />
        <span>Try Demo Invoice</span>
      </button>
    </div>
  </div>
);

export function App() {
  const [viewMode, setViewMode] = useState<ViewMode>('pageflow');
  const [currentTab, setTab] = useState<AppTab>('home');
  const [homeSubView, setHomeSubView] = useState<'mint_dashboard' | 'onboarding' | 'desktop_studio'>('mint_dashboard');
  const [editorSubView, setEditorSubView] = useState<'mint_edit' | 'pro_canvas'>('mint_edit');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [documentMeta, setDocumentMeta] = useState<DocumentMetadata | null>(null);
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [isConverterOpen, setIsConverterOpen] = useState(false);
  const [isLoadingFile, setIsLoadingFile] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Apply theme to HTML tag
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  // Load PDF ArrayBuffer
  const loadPdfArrayBuffer = async (buffer: ArrayBuffer, fileName: string) => {
    setIsLoadingFile(true);
    try {
      const doc = await PdfService.loadPdfDocument(buffer, `doc_${Date.now()}`);
      setPdfDoc(doc);
      setDocumentMeta({
        name: fileName,
        size: buffer.byteLength,
        numPages: doc.numPages,
        lastModified: Date.now(),
        arrayBuffer: buffer,
      });
      setIsLoadingFile(false);
      setTab('reader');
    } catch (err: any) {
      setIsLoadingFile(false);
      alert('Error loading PDF: ' + (err?.message || 'Invalid or corrupted PDF file.'));
    }
  };

  // Trigger Local File Picker
  const handleOpenLocalFile = () => {
    fileInputRef.current?.click();
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (ev) => {
      if (ev.target?.result) {
        const buffer = ev.target.result as ArrayBuffer;
        await loadPdfArrayBuffer(buffer, file.name);
      }
    };
    reader.readAsArrayBuffer(file);
    e.target.value = ''; // Reset input
  };

  // Load Interactive Sample PDF
  const handleLoadSample = async () => {
    setIsLoadingFile(true);
    try {
      const buffer = await generateSampleInvoicePdf();
      await loadPdfArrayBuffer(buffer, 'Sample_Invoice_&_Tech_Contract.pdf');
    } catch (e: any) {
      setIsLoadingFile(false);
      alert('Error loading sample: ' + e.message);
    }
  };

  // When user saves PDF from Editor
  const handleSaveCompleted = async (newArrayBuffer: ArrayBuffer) => {
    if (!documentMeta) return;
    await loadPdfArrayBuffer(newArrayBuffer, documentMeta.name);
    setTab('reader');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100 transition-colors duration-200">
      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf"
        onChange={handleFileInputChange}
        className="hidden"
      />

      {/* Top Navbar */}
      <Navbar
        currentTab={currentTab}
        setTab={(t) => {
          setTab(t);
          if (viewMode === 'showcase') setViewMode('app');
        }}
        viewMode={viewMode}
        setViewMode={setViewMode}
        document={documentMeta}
        onOpenFile={handleOpenLocalFile}
        onLoadSample={handleLoadSample}
        theme={theme}
        toggleTheme={toggleTheme}
        onQuickExport={() => setIsConverterOpen(true)}
      />

      {/* Main Tab Content */}
      <main className="app-container flex-1 py-2">
        {isLoadingFile && (
          <div className="flex flex-col items-center justify-center py-20 text-center animate-fade-in">
            <div className="w-12 h-12 rounded-full border-4 border-indigo-500/20 border-t-indigo-500 animate-spin mb-4" />
            <p className="text-base font-bold text-slate-200">Processing & Rendering PDF Document...</p>
            <p className="text-xs text-slate-400 mt-1">Preparing high-resolution graphics and text layer</p>
          </div>
        )}

        {!isLoadingFile && (
          <>
            {/* VIEW MODE 1: EXACT PAGEFLOW UI (Matching Codex prototype index.html) */}
            {viewMode === 'pageflow' && (
              <PageflowExactApp
                onOpenFile={handleOpenLocalFile}
                onLoadSample={handleLoadSample}
                onOpenConverter={() => setIsConverterOpen(true)}
                documentMeta={documentMeta}
                pdfDoc={pdfDoc}
                onSaveCompleted={handleSaveCompleted}
              />
            )}

            {/* VIEW MODE 2: 3-SCREEN SHOWCASE MOCKUP (Side-by-side like user image) */}
            {viewMode === 'showcase' && (
              <ShowcaseView
                onOpenFile={handleOpenLocalFile}
                onLoadSample={handleLoadSample}
                onSwitchTab={(t) => {
                  setTab(t);
                  setViewMode('app');
                }}
                onOpenConverter={() => setIsConverterOpen(true)}
                activeDoc={documentMeta}
                pdfDoc={pdfDoc}
                onSaveCompleted={handleSaveCompleted}
              />
            )}

            {/* VIEW MODE 3: ACTIVE STUDIO APP VIEW */}
            {viewMode === 'app' && (
              <>
                {/* 1. HOME TAB */}
                {currentTab === 'home' && (
                  <div className="max-w-4xl mx-auto py-2">
                    {/* View Switcher Bar for Home */}
                    <div className="flex items-center justify-between mb-4 bg-slate-900/80 p-1.5 rounded-2xl border border-slate-800">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => setHomeSubView('mint_dashboard')}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                            homeSubView === 'mint_dashboard'
                              ? 'bg-cyan-600 text-white shadow-md'
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          Mint Mobile Hub (Ref UI)
                        </button>
                        <button
                          onClick={() => setHomeSubView('onboarding')}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                            homeSubView === 'onboarding'
                              ? 'bg-cyan-600 text-white shadow-md'
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          Onboarding Screen
                        </button>
                        <button
                          onClick={() => setHomeSubView('desktop_studio')}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                            homeSubView === 'desktop_studio'
                              ? 'bg-indigo-600 text-white shadow-md'
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          Studio Overview
                        </button>
                      </div>

                      <button
                        onClick={() => setViewMode('showcase')}
                        className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 flex items-center gap-1 pr-2"
                      >
                        <LayoutGrid className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">3-Screen Mockup</span>
                      </button>
                    </div>

                    {/* Subview 1: Mint Mobile Dashboard Frame */}
                    {homeSubView === 'mint_dashboard' && (
                      <div className="flex justify-center py-2">
                        <MobileDeviceFrame className="shadow-2xl shadow-cyan-950/40">
                          <MobileDocumentsDashboard
                            onOpenFile={handleOpenLocalFile}
                            onLoadSample={handleLoadSample}
                            onSelectDoc={(t) => setTab(t)}
                            onOpenConverterModal={() => setIsConverterOpen(true)}
                            activeDoc={documentMeta}
                          />
                        </MobileDeviceFrame>
                      </div>
                    )}

                    {/* Subview 2: Onboarding Screen Frame */}
                    {homeSubView === 'onboarding' && (
                      <div className="flex justify-center py-2">
                        <MobileDeviceFrame className="shadow-2xl shadow-cyan-950/40">
                          <OnboardingScreen
                            onGetStarted={() => {
                              onLoadSample();
                              setHomeSubView('mint_dashboard');
                            }}
                          />
                        </MobileDeviceFrame>
                      </div>
                    )}

                    {/* Subview 3: Full Studio Dashboard */}
                    {homeSubView === 'desktop_studio' && (
                      <HomeDashboard
                        onOpenFile={handleOpenLocalFile}
                        onLoadSample={handleLoadSample}
                        setTab={setTab}
                        hasDocument={!!documentMeta}
                        documentName={documentMeta?.name}
                      />
                    )}
                  </div>
                )}

                {/* 2. READER TAB */}
                {currentTab === 'reader' && (
                  documentMeta && pdfDoc ? (
                    <PdfViewer
                      document={documentMeta}
                      pdfDoc={pdfDoc}
                      onSwitchToEditor={() => setTab('editor')}
                      onOpenConverter={() => setIsConverterOpen(true)}
                    />
                  ) : (
                    <EmptyTabState
                      icon={BookOpen}
                      iconColor="text-indigo-400"
                      badge="PDF Viewer"
                      title="PDF Reader & Viewer"
                      description="Read any PDF with ultra-fluid navigation, zoom controls, text search, single/continuous view, and Night/Sepia reading modes."
                      onOpenFile={handleOpenLocalFile}
                      onLoadSample={handleLoadSample}
                    />
                  )
                )}

                {/* 3. EDITOR TAB */}
                {currentTab === 'editor' && (
                  <div className="max-w-4xl mx-auto py-2">
                    {/* Editor Subview Toggle */}
                    <div className="flex items-center justify-between mb-3 bg-slate-900/80 p-1.5 rounded-2xl border border-slate-800">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => setEditorSubView('mint_edit')}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                            editorSubView === 'mint_edit'
                              ? 'bg-cyan-600 text-white shadow-md'
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          Mobile Edit Screen (Ref UI)
                        </button>
                        <button
                          onClick={() => setEditorSubView('pro_canvas')}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                            editorSubView === 'pro_canvas'
                              ? 'bg-emerald-600 text-white shadow-md'
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          Pro Canvas Editor
                        </button>
                      </div>
                    </div>

                    {editorSubView === 'mint_edit' ? (
                      <div className="flex justify-center py-1">
                        <MobileDeviceFrame className="shadow-2xl shadow-cyan-950/40">
                          <MobileEditDocumentScreen
                            document={documentMeta}
                            pdfDoc={pdfDoc}
                            onClose={() => setTab('home')}
                            onSaveCompleted={handleSaveCompleted}
                          />
                        </MobileDeviceFrame>
                      </div>
                    ) : (
                      documentMeta && pdfDoc ? (
                        <PdfEditor
                          document={documentMeta}
                          pdfDoc={pdfDoc}
                          onSaveCompleted={handleSaveCompleted}
                        />
                      ) : (
                        <EmptyTabState
                          icon={Edit3}
                          iconColor="text-emerald-400"
                          badge="Annotation Studio"
                          title="Draw, Annotate & Sign PDF"
                          description="Draw freehand sketches, highlight paragraphs, insert custom font text boxes, place electronic signatures and 1-click flatten into a new PDF."
                          onOpenFile={handleOpenLocalFile}
                          onLoadSample={handleLoadSample}
                        />
                      )
                    )}
                  </div>
                )}

                {/* 4. CONVERTER TAB */}
                {currentTab === 'converter' && (
                  documentMeta && pdfDoc ? (
                    <div className="py-2">
                      <ConverterModal
                        isOpen={true}
                        onClose={() => setTab('reader')}
                        pdfDoc={pdfDoc}
                        fileName={documentMeta.name}
                      />
                    </div>
                  ) : (
                    <EmptyTabState
                      icon={RefreshCw}
                      iconColor="text-pink-400"
                      badge="Converter Hub"
                      title="Word, Excel & PowerPoint Converter"
                      description="Convert your PDF into Microsoft Word (.docx), Excel spreadsheets (.xlsx), PowerPoint (.pptx), Plain Text, and Images."
                      onOpenFile={handleOpenLocalFile}
                      onLoadSample={handleLoadSample}
                    />
                  )
                )}

                {/* 5. SCANNER TAB */}
                {currentTab === 'scanner' && (
                  <DocumentScanner
                    onLoadScannedPdf={(buffer, name) => loadPdfArrayBuffer(buffer, name)}
                    onClose={() => setTab(documentMeta ? 'reader' : 'home')}
                  />
                )}

                {/* 6. ORGANIZER TAB */}
                {currentTab === 'organizer' && (
                  documentMeta && pdfDoc ? (
                    <PageOrganizer
                      document={documentMeta}
                      pdfDoc={pdfDoc}
                      onUpdateDocument={(newBuffer) => loadPdfArrayBuffer(newBuffer, documentMeta.name)}
                    />
                  ) : (
                    <EmptyTabState
                      icon={Layers}
                      iconColor="text-amber-400"
                      badge="Page Management"
                      title="Page Organizer & Manager"
                      description="Reorder pages, rotate upside-down or sideways pages, delete unneeded pages, and export your newly structured document."
                      onOpenFile={handleOpenLocalFile}
                      onLoadSample={handleLoadSample}
                    />
                  )
                )}
              </>
            )}
          </>
        )}
      </main>

      {/* Global Quick Converter Modal */}
      {isConverterOpen && documentMeta && (
        <ConverterModal
          isOpen={isConverterOpen}
          onClose={() => setIsConverterOpen(false)}
          pdfDoc={pdfDoc}
          fileName={documentMeta.name}
        />
      )}

      {/* Bottom Mobile Navigation */}
      <BottomMobileNav
        currentTab={currentTab}
        setTab={setTab}
        hasDocument={!!documentMeta}
      />
    </div>
  );
}

export default App;
