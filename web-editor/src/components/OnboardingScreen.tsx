import React from 'react';
import { ArrowRight, CornerDownRight } from 'lucide-react';

interface OnboardingScreenProps {
  onGetStarted: () => void;
}

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({ onGetStarted }) => {
  return (
    <div className="flex-1 flex flex-col justify-between p-6 bg-mint-gradient text-slate-900 relative">
      {/* Top Header Card with Technical Corner Crop Markers */}
      <div className="pt-2">
        <div className="relative p-5 rounded-2xl border border-cyan-400/40 bg-white/40 backdrop-blur-sm shadow-sm text-center">
          {/* Technical Corner Markers */}
          <div className="absolute -top-1.5 -left-1.5 w-3 h-3 border-t-2 border-l-2 border-cyan-600" />
          <div className="absolute -top-1.5 -right-1.5 w-3 h-3 border-t-2 border-r-2 border-cyan-600" />
          <div className="absolute -bottom-1.5 -left-1.5 w-3 h-3 border-b-2 border-l-2 border-cyan-600" />
          <div className="absolute -bottom-1.5 -right-1.5 w-3 h-3 border-b-2 border-r-2 border-cyan-600" />

          <h1 className="text-2xl sm:text-[26px] font-extrabold text-[#0c262d] tracking-tight leading-tight font-display">
            PDF Reader, Read<br />All Docs
          </h1>

          <div className="flex items-center justify-center gap-1.5 mt-2.5 text-xs text-slate-600 font-medium">
            <CornerDownRight className="w-3.5 h-3.5 text-cyan-700 shrink-0" />
            <span>Read, manage & organize all your PDFs easily in one place.</span>
          </div>
        </div>
      </div>

      {/* Center 3D Illustration */}
      <div className="my-auto py-4 relative flex items-center justify-center">
        {/* Soft Radial Ambient Glow */}
        <div className="absolute w-64 h-64 rounded-full bg-cyan-300/30 blur-2xl pointer-events-none" />

        <div className="relative w-full max-w-[270px] aspect-square rounded-3xl overflow-hidden shadow-2xl shadow-cyan-900/10 border-4 border-white/80 transition-transform duration-300 hover:scale-105">
          <img
            src="/onboarding_hero.jpg"
            alt="PDF Reader & Document Studio"
            className="w-full h-full object-cover"
            onError={(e) => {
              // Fallback if image fails
              const target = e.target as HTMLElement;
              target.style.display = 'none';
            }}
          />

          {/* Floating interactive 3D Badges Overlay for extra realism */}
          <div className="absolute top-3 left-3 px-2 py-1 rounded-xl bg-red-500 text-white font-bold text-[11px] shadow-lg shadow-red-500/30 flex items-center gap-1 animate-bounce">
            <span>PDF</span>
          </div>
          <div className="absolute top-3 right-3 px-2 py-1 rounded-xl bg-blue-600 text-white font-bold text-[11px] shadow-lg shadow-blue-600/30 flex items-center gap-1">
            <span>DOCX</span>
          </div>
          <div className="absolute bottom-3 left-3 px-2 py-1 rounded-xl bg-emerald-600 text-white font-bold text-[11px] shadow-lg shadow-emerald-600/30 flex items-center gap-1">
            <span>XLSX</span>
          </div>
          <div className="absolute bottom-3 right-3 px-2 py-1 rounded-xl bg-orange-500 text-white font-bold text-[11px] shadow-lg shadow-orange-500/30 flex items-center gap-1">
            <span>PPTX</span>
          </div>
        </div>
      </div>

      {/* Bottom CTA Action Button */}
      <div className="pb-4 pt-2">
        <button
          onClick={onGetStarted}
          className="dark-pill-btn w-full py-4 px-6 text-sm flex items-center justify-center gap-2 shadow-xl cursor-pointer"
        >
          <span>Get Started</span>
          <ArrowRight className="w-4 h-4 text-cyan-300" />
        </button>
      </div>
    </div>
  );
};
