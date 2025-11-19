import React from 'react';
import { Direction } from '../types';

interface VirtualControlsProps {
  onMove: (dir: Direction) => void;
}

const VirtualControls: React.FC<VirtualControlsProps> = ({ onMove }) => {
  const btnClass = "w-full h-14 bg-slate-700 rounded-[2rem] flex items-center justify-center text-slate-300 text-xl font-bold shadow-[0_4px_0_rgb(30,41,59)] active:shadow-none active:translate-y-[4px] transition-all border-t border-slate-600";

  return (
    <div className="w-full px-6 pb-4">
      {/* Navigation Cluster */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        {/* Top Row */}
        <div className="col-start-1">
             <div className="w-full h-4 bg-slate-700/50 rounded-full mt-4"></div>
        </div>
        <div className="col-start-2">
          <button 
            className={btnClass} 
            onClick={() => onMove(Direction.UP)}
            aria-label="Up"
          >
            ⬆
          </button>
        </div>
        <div className="col-start-3">
            <div className="w-full h-4 bg-slate-700/50 rounded-full mt-4"></div>
        </div>

        {/* Middle Row */}
        <div className="col-start-1 row-start-2">
          <button 
            className={btnClass} 
            onClick={() => onMove(Direction.LEFT)}
            aria-label="Left"
          >
            ⬅
          </button>
        </div>
        <div className="col-start-2 row-start-2 flex items-center justify-center">
           <div className="w-4 h-4 bg-slate-500 rounded-full opacity-20"></div>
        </div>
        <div className="col-start-3 row-start-2">
          <button 
            className={btnClass} 
            onClick={() => onMove(Direction.RIGHT)}
            aria-label="Right"
          >
            ➡
          </button>
        </div>

        {/* Bottom Row */}
        <div className="col-start-2 row-start-3">
          <button 
            className={btnClass} 
            onClick={() => onMove(Direction.DOWN)}
            aria-label="Down"
          >
            ⬇
          </button>
        </div>
      </div>
      
      {/* Fake Keypad Rows for Aesthetic */}
      <div className="grid grid-cols-3 gap-2 opacity-30 pointer-events-none mt-2">
         <div className="h-3 bg-slate-600 rounded-full"></div>
         <div className="h-3 bg-slate-600 rounded-full"></div>
         <div className="h-3 bg-slate-600 rounded-full"></div>
         <div className="h-3 bg-slate-600 rounded-full"></div>
         <div className="h-3 bg-slate-600 rounded-full"></div>
         <div className="h-3 bg-slate-600 rounded-full"></div>
      </div>
    </div>
  );
};

export default VirtualControls;