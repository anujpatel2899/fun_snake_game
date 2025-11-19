import React from 'react';
import { Direction } from '../types';

interface VirtualControlsProps {
  onMove: (dir: Direction) => void;
}

const VirtualControls: React.FC<VirtualControlsProps> = ({ onMove }) => {
  const btnClass = "w-16 h-16 bg-green-600 active:bg-green-800 rounded-xl shadow-lg flex items-center justify-center text-white text-3xl select-none transition-transform active:scale-95 border-b-4 border-green-800 active:border-b-0 active:mt-1";

  return (
    <div className="grid grid-cols-3 gap-2 w-full max-w-[250px] mx-auto mt-6">
      <div className="col-start-2">
        <button 
          className={btnClass} 
          onClick={() => onMove(Direction.UP)}
          aria-label="Up"
        >
          ⬆️
        </button>
      </div>
      <div className="col-start-1 row-start-2">
        <button 
          className={btnClass} 
          onClick={() => onMove(Direction.LEFT)}
          aria-label="Left"
        >
          ⬅️
        </button>
      </div>
      <div className="col-start-2 row-start-2">
        <button 
          className={btnClass} 
          onClick={() => onMove(Direction.DOWN)}
          aria-label="Down"
        >
          ⬇️
        </button>
      </div>
      <div className="col-start-3 row-start-2">
        <button 
          className={btnClass} 
          onClick={() => onMove(Direction.RIGHT)}
          aria-label="Right"
        >
          ➡️
        </button>
      </div>
    </div>
  );
};

export default VirtualControls;
