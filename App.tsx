import React from 'react';
import SnakeGame from './components/SnakeGame';

const App: React.FC = () => {
  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-200 to-green-100 flex flex-col items-center py-6">
      <header className="mb-2 text-center">
        <h1 className="text-4xl font-retro text-green-900 drop-shadow-sm tracking-tighter">
          🌾 HARVEST SNAKE 🐍
        </h1>
        <p className="text-green-800 font-bold mt-2 text-lg opacity-80">
          Eat crops, grow long, avoid walls!
        </p>
      </header>
      
      <main className="w-full flex-1 flex items-center justify-center">
        <SnakeGame />
      </main>

      <footer className="mt-6 text-center text-green-800 text-sm opacity-60">
        <p>Powered by React & Gemini AI</p>
      </footer>
    </div>
  );
};

export default App;
