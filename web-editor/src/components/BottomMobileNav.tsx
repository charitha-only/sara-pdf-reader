import React from 'react';
import { Home, BookOpen, Edit3, RefreshCw, Camera, Layers } from 'lucide-react';
import { AppTab } from '../types';

interface BottomMobileNavProps {
  currentTab: AppTab;
  setTab: (tab: AppTab) => void;
  hasDocument: boolean;
}

export const BottomMobileNav: React.FC<BottomMobileNavProps> = ({
  currentTab,
  setTab,
  hasDocument,
}) => {
  const navItems: { id: AppTab; label: string; icon: React.ReactNode; requiresDoc?: boolean }[] = [
    { id: 'home', label: 'Home', icon: <Home className="w-5 h-5" /> },
    { id: 'reader', label: 'Reader', icon: <BookOpen className="w-5 h-5" />, requiresDoc: true },
    { id: 'editor', label: 'Editor', icon: <Edit3 className="w-5 h-5" />, requiresDoc: true },
    { id: 'converter', label: 'Convert', icon: <RefreshCw className="w-5 h-5" />, requiresDoc: true },
    { id: 'scanner', label: 'Scanner', icon: <Camera className="w-5 h-5" /> },
    { id: 'organizer', label: 'Pages', icon: <Layers className="w-5 h-5" />, requiresDoc: true },
  ];

  return (
    <nav className="fixed bottom-2 left-2 right-2 z-40 md:hidden glass-panel px-1.5 py-1.5 shadow-2xl border border-slate-700/60 bg-slate-900/95 backdrop-blur-xl">
      <div className="flex items-center justify-around">
        {navItems.map((item) => {
          const isActive = currentTab === item.id;
          const needsDoc = item.requiresDoc && !hasDocument;

          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl transition-all duration-200 relative ${
                isActive
                  ? 'text-indigo-400 bg-indigo-500/15 font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className={`transition-transform duration-200 ${isActive ? 'scale-110' : ''}`}>
                {item.icon}
              </div>
              <span className="text-[10px] mt-0.5 tracking-tight">{item.label}</span>
              {needsDoc && (
                <span className="absolute top-1 right-2 w-1.5 h-1.5 rounded-full bg-amber-400/70" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};

