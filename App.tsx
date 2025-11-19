import React from 'react';
import SnakeGame from './components/SnakeGame';

const App: React.FC = () => {
  return (
    <div className="min-h-screen bg-green-100 flex flex-col items-center justify-center p-4 relative overflow-hidden">
      
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-10 pointer-events-none" 
        style={{
          backgroundImage: `radial-gradient(#22c55e 2px, transparent 2px)`,
          backgroundSize: '32px 32px'
        }}>
      </div>

      <main className="w-full max-w-md z-10">
        <SnakeGame />
      </main>

      <footer className="mt-8 text-center text-green-800 text-xs font-retro opacity-60">
        <p>Harvest Snake • Nokia Edition • Powered by Gemini AI</p>
      </footer>
    </div>
  );
};

export default App;