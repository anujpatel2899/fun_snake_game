import React from 'react';
import { SageFeedback } from '../types';

interface AIFarmerProps {
  feedback: SageFeedback | null;
  loading: boolean;
  visible: boolean;
}

const AIFarmer: React.FC<AIFarmerProps> = ({ feedback, loading, visible }) => {
  if (!visible) return null;

  return (
    <div className="absolute inset-x-4 bottom-20 bg-amber-100 border-4 border-amber-700 rounded-lg p-4 shadow-2xl animate-bounce-in">
      <div className="flex items-start gap-4">
        <div className="flex-shrink-0">
          <div className="w-16 h-16 bg-amber-300 rounded-full border-2 border-amber-800 flex items-center justify-center text-4xl relative overflow-hidden">
            {loading ? '🤔' : (
              feedback?.mood === 'happy' ? '😄' :
              feedback?.mood === 'grumpy' ? '😤' :
              feedback?.mood === 'surprised' ? '😲' : '🧙'
            )}
          </div>
          <div className="text-center text-xs font-bold text-amber-900 mt-1 font-retro">SAGE</div>
        </div>
        
        <div className="flex-1">
          <h3 className="text-amber-900 font-bold text-lg mb-1 font-retro">The Scarecrow Says:</h3>
          <div className="text-amber-950 text-xl leading-tight">
            {loading ? (
              <span className="animate-pulse">Consulting the spirits of the harvest...</span>
            ) : (
              feedback?.message
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIFarmer;
