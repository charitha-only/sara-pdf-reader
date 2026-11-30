import React from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { MobileDeviceFrame } from './MobileDeviceFrame';
import { OnboardingScreen } from './OnboardingScreen';
import { MobileDocumentsDashboard } from './MobileDocumentsDashboard';
import { MobileEditDocumentScreen } from './MobileEditDocumentScreen';
import { DocumentMetadata, AppTab } from '../types';
import { Sparkles, Smartphone, Layers, CheckCircle2 } from 'lucide-react';

interface ShowcaseViewProps {
  onOpenFile: () => void;
  onLoadSample: () => void;
  onSwitchTab: (tab: AppTab) => void;
  onOpenConverter: () => void;
  activeDoc: DocumentMetadata | null;
  pdfDoc: pdfjsLib.PDFDocumentProxy | null;
  onSaveCompleted: (buffer: ArrayBuffer) => void;
}

export const ShowcaseView: React.FC<ShowcaseViewProps> = ({
  onOpenFile,
  onLoadSample,
  onSwitchTab,
  onOpenConverter,
  activeDoc,
  pdfDoc,
  onSaveCompleted,
}) => {
  return (
    <div className="py-6 px-2 sm:px-6 max-w-7xl mx-auto animate-fade-in">
      {/* Top Banner / Feature Callout */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-xs font-semibold uppercase tracking-wider mb-2">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Interactive 3-Screen Mobile UI Studio</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-extrabold font-display text-slate-100 tracking-tight">
          Next-Gen <span className="text-gradient">PDF Reader & Document Studio</span>
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-2 max-w-xl mx-auto">
          Explore all 3 core mobile views inspired by your reference design. Every screen is live and interactive!
        </p>
      </div>

      {/* 3 Mobile Mockups Side-by-Side Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start justify-center">
        {/* ========================================================
            SCREEN 1: Onboarding / Welcome Screen
            ======================================================== */}
        <div className="flex flex-col items-center">
          <div className="flex items-center gap-2 mb-3 text-xs font-bold text-cyan-400 uppercase tracking-wider">
            <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-300 flex items-center justify-center text-[10px]">1</span>
            <span>Welcome & Onboarding</span>
          </div>

          <MobileDeviceFrame currentTime="9:41" className="shadow-2xl shadow-cyan-950/30 hover:scale-[1.01] transition-transform">
            <OnboardingScreen
              onGetStarted={() => {
                onLoadSample();
                onSwitchTab('reader');
              }}
            />
          </MobileDeviceFrame>
        </div>

        {/* ========================================================
            SCREEN 2: Documents Dashboard & Explorer
            ======================================================== */}
        <div className="flex flex-col items-center">
          <div className="flex items-center gap-2 mb-3 text-xs font-bold text-amber-400 uppercase tracking-wider">
            <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-300 flex items-center justify-center text-[10px]">2</span>
            <span>Document Hub & Explorer</span>
          </div>

          <MobileDeviceFrame currentTime="9:41" className="shadow-2xl shadow-cyan-950/30 hover:scale-[1.01] transition-transform">
            <MobileDocumentsDashboard
              onOpenFile={onOpenFile}
              onLoadSample={onLoadSample}
              onSelectDoc={onSwitchTab}
              onOpenConverterModal={onOpenConverter}
              activeDoc={activeDoc}
            />
          </MobileDeviceFrame>
        </div>

        {/* ========================================================
            SCREEN 3: Document Reader & Editor
            ======================================================== */}
        <div className="flex flex-col items-center">
          <div className="flex items-center gap-2 mb-3 text-xs font-bold text-emerald-400 uppercase tracking-wider">
            <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center text-[10px]">3</span>
            <span>Document Reader & Editor</span>
          </div>

          <MobileDeviceFrame currentTime="9:41" className="shadow-2xl shadow-cyan-950/30 hover:scale-[1.01] transition-transform">
            <MobileEditDocumentScreen
              document={activeDoc}
              pdfDoc={pdfDoc}
              onClose={() => onSwitchTab('home')}
              onSaveCompleted={onSaveCompleted}
            />
          </MobileDeviceFrame>
        </div>
      </div>

      {/* Feature Highlights Footer Badges */}
      <div className="mt-12 p-4 rounded-2xl glass-panel border border-slate-800 flex flex-wrap items-center justify-around gap-4 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-cyan-400" />
          <span>Interactive Canvas Drawing & Text Annotations</span>
        </div>
        <div className="flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>Multi-Format Converter (Word, Excel, PPTX, Images)</span>
        </div>
        <div className="flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-pink-400" />
          <span>Touch & Pen Electronic Signatures</span>
        </div>
      </div>
    </div>
  );
};
