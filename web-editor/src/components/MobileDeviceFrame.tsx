import React from 'react';
import { Wifi, BatteryMedium, Signal } from 'lucide-react';

interface MobileDeviceFrameProps {
  children: React.ReactNode;
  className?: string;
  currentTime?: string;
}

export const MobileDeviceFrame: React.FC<MobileDeviceFrameProps> = ({
  children,
  className = '',
  currentTime = '9:41',
}) => {
  return (
    <div className={`phone-mockup-frame select-none ${className}`}>
      {/* Top Status Bar with Dynamic Island */}
      <div className="pt-3 px-6 pb-1 flex items-center justify-between text-[13px] font-semibold text-slate-800 z-30 shrink-0">
        <span className="w-10 text-left font-medium">{currentTime}</span>

        {/* Dynamic Island Notch */}
        <div className="phone-dynamic-island shadow-sm">
          <div className="w-2.5 h-2.5 rounded-full bg-[#111827] border border-slate-700/60" />
          <div className="w-2 h-2 rounded-full bg-[#052e16] border border-emerald-500/80" />
        </div>

        {/* Cellular, Wifi & Battery icons */}
        <div className="w-12 flex items-center justify-end gap-1.5 text-slate-800">
          <Signal className="w-3.5 h-3.5" />
          <Wifi className="w-3.5 h-3.5" />
          <BatteryMedium className="w-4 h-4" />
        </div>
      </div>

      {/* Screen Body */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden flex flex-col relative">
        {children}
      </div>

      {/* Bottom Home Indicator Bar */}
      <div className="shrink-0 pb-1 z-30 bg-transparent pointer-events-none">
        <div className="phone-home-indicator" />
      </div>
    </div>
  );
};
