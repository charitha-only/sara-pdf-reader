import React, { useState } from 'react';
import { 
  Search, Settings, Plus, ChevronRight, MoreVertical, 
  FileText, Folder, Table, Presentation, FileCode,
  Sparkles, Upload, Eye, Edit3, RefreshCw, Trash2, Download
} from 'lucide-react';
import { DocumentMetadata, AppTab, ExportFormat } from '../types';

interface MobileDocumentsDashboardProps {
  onOpenFile: () => void;
  onLoadSample: () => void;
  onSelectDoc: (tab: AppTab) => void;
  onOpenConverterModal?: () => void;
  activeDoc: DocumentMetadata | null;
}

interface MockDocItem {
  id: string;
  name: string;
  type: 'pdf' | 'docx' | 'xlsx' | 'pptx';
  date: string;
  size: string;
  isReal?: boolean;
}

export const MobileDocumentsDashboard: React.FC<MobileDocumentsDashboardProps> = ({
  onOpenFile,
  onLoadSample,
  onSelectDoc,
  onOpenConverterModal,
  activeDoc,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'pdf' | 'docx' | 'xlsx' | 'pptx'>('all');
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);

  // Default document list reflecting the user's reference mockup
  const defaultDocs: MockDocItem[] = [
    {
      id: 'doc-1',
      name: 'PDFReader_0405_1130.pdf',
      type: 'pdf',
      date: '04/05/2026',
      size: '161.5 KB',
    },
    {
      id: 'doc-2',
      name: 'Demo XLSX.xlsx',
      type: 'xlsx',
      date: '04/05/2026',
      size: '6.4 KB',
    },
    {
      id: 'doc-3',
      name: 'Demo PPT.pptx',
      type: 'pptx',
      date: '04/05/2026',
      size: '257.1 KB',
    },
    {
      id: 'doc-4',
      name: 'Stay - General Features.docx',
      type: 'docx',
      date: '04/01/2026',
      size: '16.1 KB',
    },
  ];

  // If there is an active loaded document, prepend it
  const allDocs: MockDocItem[] = [
    ...(activeDoc
      ? [
          {
            id: 'doc-active',
            name: activeDoc.name,
            type: 'pdf' as const,
            date: 'Today',
            size: `${(activeDoc.size / 1024).toFixed(1)} KB`,
            isReal: true,
          },
        ]
      : []),
    ...defaultDocs,
  ];

  // Filtering
  const filteredDocs = allDocs.filter((doc) => {
    const matchesFilter = selectedFilter === 'all' || doc.type === selectedFilter;
    const matchesSearch = doc.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const handleDocClick = (doc: MockDocItem) => {
    if (doc.isReal) {
      onSelectDoc('reader');
    } else {
      // Auto-load demo document for seamless instant experience
      onLoadSample();
    }
  };

  return (
    <div className="flex-1 flex flex-col p-4 bg-mint-subtle text-slate-900 overflow-y-auto">
      {/* Top Header: Greeting & Quick Action Buttons */}
      <div className="flex items-center justify-between pt-1 mb-4">
        <div>
          <p className="text-xs font-medium text-slate-500">{getGreeting()}</p>
          <h2 className="text-xl font-bold font-display text-slate-900 tracking-tight flex items-center gap-1.5">
            <span>Reader</span>
            <span>👋</span>
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {/* Quick Add / Open Button */}
          <button
            onClick={onOpenFile}
            className="w-10 h-10 rounded-full bg-white shadow-md shadow-cyan-900/10 border border-slate-100 flex items-center justify-center text-slate-700 hover:text-cyan-700 hover:scale-105 active:scale-95 transition-all"
            title="Open Document File"
          >
            <Plus className="w-5 h-5" />
          </button>

          {/* Quick Settings / Sample Button */}
          <button
            onClick={onLoadSample}
            className="w-10 h-10 rounded-full bg-white shadow-md shadow-cyan-900/10 border border-slate-100 flex items-center justify-center text-slate-700 hover:text-cyan-700 hover:scale-105 active:scale-95 transition-all"
            title="Load Demo Invoice & Contract"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Search Input Bar */}
      <div className="relative mb-5">
        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
          <Search className="w-4 h-4" />
        </div>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search your documents..."
          className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white border border-slate-100 shadow-sm text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/30"
        />
      </div>

      {/* Horizontal Document Filter Icons (Matching UI) */}
      <div className="flex items-center justify-between gap-1 mb-5 px-1">
        {/* ALL */}
        <div
          onClick={() => setSelectedFilter('all')}
          className="doc-filter-badge"
        >
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm transition-all ${
            selectedFilter === 'all'
              ? 'bg-amber-400 text-white ring-2 ring-amber-400/50 scale-105 shadow-md shadow-amber-500/20'
              : 'bg-white text-amber-500 border border-slate-100'
          }`}>
            <Folder className="w-6 h-6 fill-current" />
          </div>
          <span className={`text-[11px] font-semibold ${selectedFilter === 'all' ? 'text-amber-600' : 'text-slate-500'}`}>
            All
          </span>
        </div>

        {/* PDF */}
        <div
          onClick={() => setSelectedFilter('pdf')}
          className="doc-filter-badge"
        >
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm transition-all ${
            selectedFilter === 'pdf'
              ? 'bg-red-500 text-white ring-2 ring-red-400/50 scale-105 shadow-md shadow-red-500/20'
              : 'bg-white text-red-500 border border-slate-100'
          }`}>
            <span className="font-bold text-xs tracking-tighter">PDF</span>
          </div>
          <span className={`text-[11px] font-semibold ${selectedFilter === 'pdf' ? 'text-red-600' : 'text-slate-500'}`}>
            PDF
          </span>
        </div>

        {/* WORD */}
        <div
          onClick={() => setSelectedFilter('docx')}
          className="doc-filter-badge"
        >
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm transition-all ${
            selectedFilter === 'docx'
              ? 'bg-blue-600 text-white ring-2 ring-blue-400/50 scale-105 shadow-md shadow-blue-500/20'
              : 'bg-white text-blue-600 border border-slate-100'
          }`}>
            <span className="font-bold text-xs">W</span>
          </div>
          <span className={`text-[11px] font-semibold ${selectedFilter === 'docx' ? 'text-blue-600' : 'text-slate-500'}`}>
            Word
          </span>
        </div>

        {/* EXCEL */}
        <div
          onClick={() => setSelectedFilter('xlsx')}
          className="doc-filter-badge"
        >
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm transition-all ${
            selectedFilter === 'xlsx'
              ? 'bg-emerald-600 text-white ring-2 ring-emerald-400/50 scale-105 shadow-md shadow-emerald-500/20'
              : 'bg-white text-emerald-600 border border-slate-100'
          }`}>
            <span className="font-bold text-xs">X</span>
          </div>
          <span className={`text-[11px] font-semibold ${selectedFilter === 'xlsx' ? 'text-emerald-600' : 'text-slate-500'}`}>
            Excel
          </span>
        </div>

        {/* PPT */}
        <div
          onClick={() => setSelectedFilter('pptx')}
          className="doc-filter-badge"
        >
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm transition-all ${
            selectedFilter === 'pptx'
              ? 'bg-orange-500 text-white ring-2 ring-orange-400/50 scale-105 shadow-md shadow-orange-500/20'
              : 'bg-white text-orange-500 border border-slate-100'
          }`}>
            <span className="font-bold text-xs">P</span>
          </div>
          <span className={`text-[11px] font-semibold ${selectedFilter === 'pptx' ? 'text-orange-600' : 'text-slate-500'}`}>
            PPT
          </span>
        </div>
      </div>

      {/* Dark "Recently Added" Feature Card */}
      <div
        onClick={() => {
          if (activeDoc) {
            onSelectDoc('reader');
          } else {
            onLoadSample();
          }
        }}
        className="mb-5 p-4 rounded-2xl bg-[#0c262d] text-white flex items-center justify-between shadow-lg shadow-cyan-950/20 cursor-pointer hover:bg-[#12363f] transition-all group"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-cyan-300">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-bold text-sm tracking-tight text-white group-hover:text-cyan-200 transition-colors">
              Recently Added
            </h4>
            <p className="text-[11px] text-cyan-200/60 mt-0.5">
              {activeDoc ? `Loaded: ${activeDoc.name}` : 'View your latest files in one place'}
            </p>
          </div>
        </div>

        <ChevronRight className="w-5 h-5 text-cyan-300/80 group-hover:translate-x-1 transition-transform" />
      </div>

      {/* All Documents Section Header */}
      <div className="flex items-center justify-between mb-3 px-1">
        <h3 className="text-sm font-bold text-slate-800">All Documents</h3>
        <button
          onClick={onOpenFile}
          className="text-xs font-semibold text-slate-500 hover:text-cyan-700"
        >
          See all
        </button>
      </div>

      {/* Document Items List */}
      <div className="space-y-2.5 flex-1 pb-4">
        {filteredDocs.map((doc) => {
          const isMenuOpen = activeMenuId === doc.id;

          return (
            <div
              key={doc.id}
              className="p-3 bg-white rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between gap-3 hover:shadow-md hover:border-cyan-200 transition-all relative group"
            >
              <div
                onClick={() => handleDocClick(doc)}
                className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer"
              >
                {/* Type Icon Badge */}
                {doc.type === 'pdf' && (
                  <div className="w-10 h-10 rounded-xl bg-red-500 text-white flex items-center justify-center font-bold text-[11px] shadow-sm shadow-red-500/30 shrink-0">
                    PDF
                  </div>
                )}
                {doc.type === 'xlsx' && (
                  <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-[11px] shadow-sm shadow-emerald-600/30 shrink-0">
                    XLS
                  </div>
                )}
                {doc.type === 'pptx' && (
                  <div className="w-10 h-10 rounded-xl bg-orange-500 text-white flex items-center justify-center font-bold text-[11px] shadow-sm shadow-orange-500/30 shrink-0">
                    P
                  </div>
                )}
                {doc.type === 'docx' && (
                  <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-[11px] shadow-sm shadow-blue-600/30 shrink-0">
                    W
                  </div>
                )}

                {/* File Details */}
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-800 truncate group-hover:text-cyan-700 transition-colors">
                    {doc.name}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {doc.date} • {doc.size}
                  </p>
                </div>
              </div>

              {/* Three Dots Menu Button */}
              <div className="relative shrink-0">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveMenuId(isMenuOpen ? null : doc.id);
                  }}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  <MoreVertical className="w-4 h-4" />
                </button>

                {/* Context Dropdown Menu */}
                {isMenuOpen && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="absolute right-0 top-9 w-44 bg-white rounded-xl shadow-xl border border-slate-100 py-1.5 z-40 animate-fade-in text-xs text-slate-700"
                  >
                    <button
                      onClick={() => {
                        setActiveMenuId(null);
                        handleDocClick(doc);
                        onSelectDoc('reader');
                      }}
                      className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-cyan-50 hover:text-cyan-700"
                    >
                      <Eye className="w-3.5 h-3.5 text-cyan-600" />
                      <span>Open in Viewer</span>
                    </button>

                    <button
                      onClick={() => {
                        setActiveMenuId(null);
                        handleDocClick(doc);
                        onSelectDoc('editor');
                      }}
                      className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-emerald-50 hover:text-emerald-700"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Edit & Sign</span>
                    </button>

                    <button
                      onClick={() => {
                        setActiveMenuId(null);
                        handleDocClick(doc);
                        if (onOpenConverterModal) onOpenConverterModal();
                        else onSelectDoc('converter');
                      }}
                      className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-pink-50 hover:text-pink-700"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-pink-600" />
                      <span>Convert to Office</span>
                    </button>

                    <div className="my-1 border-t border-slate-100" />

                    <button
                      onClick={() => {
                        setActiveMenuId(null);
                        alert(`Sharing "${doc.name}"...`);
                      }}
                      className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-slate-50 text-slate-500"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Share / Save</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
