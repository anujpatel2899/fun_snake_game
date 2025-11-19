import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Direction, GameState, FoodItem, FoodType, Position, SageFeedback } from '../types';
import { 
  GRID_SIZE, 
  INITIAL_SPEED, 
  INITIAL_SNAKE, 
  CANVAS_HEIGHT, 
  CANVAS_WIDTH, 
  FOOD_EMOJIS, 
  FOOD_POINTS,
  MIN_SPEED,
  SPEED_DECREMENT
} from '../constants';
import VirtualControls from './VirtualControls';
import AIFarmer from './AIFarmer';
import { getSageFeedback } from '../services/geminiService';

// Audio context for sound effects
const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
const audioCtx = new AudioContext();

const SnakeGame: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // Game State
  const [gameState, setGameState] = useState<GameState>({
    snake: INITIAL_SNAKE,
    food: { x: 5, y: 5, type: FoodType.APPLE },
    direction: Direction.UP,
    score: 0,
    status: 'IDLE',
    highScore: parseInt(localStorage.getItem('harvestSnakeHighScore') || '0'),
    harvestLog: {
      [FoodType.APPLE]: 0,
      [FoodType.CARROT]: 0,
      [FoodType.CORN]: 0,
      [FoodType.STRAWBERRY]: 0,
      [FoodType.PUMPKIN]: 0,
    }
  });

  // Settings State
  const [apiKey, setApiKey] = useState(localStorage.getItem('gemini_api_key') || '');
  const [showSettings, setShowSettings] = useState(false);
  const [tempKey, setTempKey] = useState('');

  // Refs for mutable state accessible inside game loop without re-renders
  const gameStateRef = useRef(gameState);
  const lastProcessedDirectionRef = useRef(Direction.UP);
  const loopRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  
  // AI State
  const [aiFeedback, setAiFeedback] = useState<SageFeedback | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);

  // Update ref when state changes
  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  // Initialize tempKey when settings open
  useEffect(() => {
    if (showSettings) {
      setTempKey(apiKey);
    }
  }, [showSettings, apiKey]);

  // --- Sound Effects ---
  const playSound = (type: 'eat' | 'die' | 'move') => {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    if (type === 'eat') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1000, audioCtx.currentTime + 0.1);
      gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.1);
    } else if (type === 'die') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(200, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(50, audioCtx.currentTime + 0.3);
      gainNode.gain.setValueAtTime(0.2, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.3);
    }
  };

  // --- Game Logic Helpers ---
  const getRandomPosition = (): Position => {
    return {
      x: Math.floor(Math.random() * (CANVAS_WIDTH / GRID_SIZE)),
      y: Math.floor(Math.random() * (CANVAS_HEIGHT / GRID_SIZE)),
    };
  };

  const getRandomFoodType = (): FoodType => {
    const rand = Math.random();
    if (rand > 0.95) return FoodType.PUMPKIN;
    if (rand > 0.85) return FoodType.STRAWBERRY;
    if (rand > 0.70) return FoodType.CORN;
    if (rand > 0.50) return FoodType.CARROT;
    return FoodType.APPLE;
  };

  const spawnFood = (snake: Position[]): FoodItem => {
    let newPos = getRandomPosition();
    // Ensure food doesn't spawn on snake
    while (snake.some(seg => seg.x === newPos.x && seg.y === newPos.y)) {
      newPos = getRandomPosition();
    }
    return { ...newPos, type: getRandomFoodType() };
  };

  const gameOver = async () => {
    playSound('die');
    const currentHigh = gameStateRef.current.highScore;
    const score = gameStateRef.current.score;
    const newHigh = Math.max(score, currentHigh);
    
    localStorage.setItem('harvestSnakeHighScore', newHigh.toString());
    
    setGameState(prev => ({ ...prev, status: 'GAME_OVER', highScore: newHigh }));
    
    // Always trigger feedback. 
    // The service now handles the fallback if apiKey is missing or network fails.
    setLoadingAi(true);
    setAiFeedback(null);
    const feedback = await getSageFeedback(apiKey, score, gameStateRef.current.harvestLog);
    setAiFeedback(feedback);
    setLoadingAi(false);
  };

  const resetGame = () => {
    if (showSettings) return;
    setGameState({
      snake: INITIAL_SNAKE,
      food: spawnFood(INITIAL_SNAKE),
      direction: Direction.UP,
      score: 0,
      status: 'PLAYING',
      highScore: gameState.highScore,
      harvestLog: {
        [FoodType.APPLE]: 0,
        [FoodType.CARROT]: 0,
        [FoodType.CORN]: 0,
        [FoodType.STRAWBERRY]: 0,
        [FoodType.PUMPKIN]: 0,
      }
    });
    lastProcessedDirectionRef.current = Direction.UP;
    setAiFeedback(null);
  };

  // --- The Loop ---
  const update = useCallback((time: number) => {
    const state = gameStateRef.current;
    
    if (state.status !== 'PLAYING') {
      loopRef.current = requestAnimationFrame(update);
      return;
    }

    // Calculate speed based on score to make it harder
    const currentSpeed = Math.max(MIN_SPEED, INITIAL_SPEED - (state.score / 20) * SPEED_DECREMENT);

    if (time - lastTimeRef.current < currentSpeed) {
      loopRef.current = requestAnimationFrame(update);
      return;
    }
    
    lastTimeRef.current = time;

    // Move Snake
    const head = { ...state.snake[0] };
    switch (state.direction) {
      case Direction.UP: head.y -= 1; break;
      case Direction.DOWN: head.y += 1; break;
      case Direction.LEFT: head.x -= 1; break;
      case Direction.RIGHT: head.x += 1; break;
    }

    // Store the direction we just moved in to prevent 180 turns in input handler
    lastProcessedDirectionRef.current = state.direction;

    // Collision Detection (Walls)
    const maxX = CANVAS_WIDTH / GRID_SIZE;
    const maxY = CANVAS_HEIGHT / GRID_SIZE;
    
    if (head.x < 0 || head.x >= maxX || head.y < 0 || head.y >= maxY) {
      gameOver();
      return; // Stop loop
    }

    // Collision (Self)
    if (state.snake.some(seg => seg.x === head.x && seg.y === head.y)) {
      gameOver();
      return;
    }

    const newSnake = [head, ...state.snake];
    let newFood = state.food;
    let newScore = state.score;
    let newLog = { ...state.harvestLog };
    let ate = false;

    // Eating
    if (head.x === state.food.x && head.y === state.food.y) {
      playSound('eat');
      newScore += FOOD_POINTS[state.food.type];
      newLog[state.food.type] += 1;
      newFood = spawnFood(newSnake);
      ate = true;
    } else {
      newSnake.pop(); // Remove tail if not eating
    }

    setGameState(prev => ({
      ...prev,
      snake: newSnake,
      food: newFood,
      score: newScore,
      harvestLog: newLog
    }));

    loopRef.current = requestAnimationFrame(update);
  }, []);

  // Start/Stop Loop
  useEffect(() => {
    loopRef.current = requestAnimationFrame(update);
    return () => {
      if (loopRef.current) cancelAnimationFrame(loopRef.current);
    };
  }, [update]);

  // --- Input Handling ---
  const handleDirection = useCallback((newDir: Direction) => {
    const currentDir = lastProcessedDirectionRef.current;
    
    // Prevent 180 degree turns
    const isOpposite = 
      (newDir === Direction.UP && currentDir === Direction.DOWN) ||
      (newDir === Direction.DOWN && currentDir === Direction.UP) ||
      (newDir === Direction.LEFT && currentDir === Direction.RIGHT) ||
      (newDir === Direction.RIGHT && currentDir === Direction.LEFT);

    if (!isOpposite && gameStateRef.current.status === 'PLAYING') {
      setGameState(prev => ({ ...prev, direction: newDir }));
    }
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (showSettings) return; 

      switch (e.key) {
        case 'ArrowUp': handleDirection(Direction.UP); break;
        case 'ArrowDown': handleDirection(Direction.DOWN); break;
        case 'ArrowLeft': handleDirection(Direction.LEFT); break;
        case 'ArrowRight': handleDirection(Direction.RIGHT); break;
        case ' ': 
          if (gameStateRef.current.status === 'GAME_OVER' || gameStateRef.current.status === 'IDLE') {
            resetGame();
          } else if (gameStateRef.current.status === 'PLAYING') {
            setGameState(prev => ({...prev, status: 'PAUSED'}));
          } else if (gameStateRef.current.status === 'PAUSED') {
            setGameState(prev => ({...prev, status: 'PLAYING'}));
          }
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleDirection, showSettings]);

  // --- Settings Handlers ---
  const handleSaveKey = () => {
    setApiKey(tempKey);
    localStorage.setItem('gemini_api_key', tempKey);
    setShowSettings(false);
  };

  // --- Canvas Rendering ---
  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;

    // Clear
    ctx.fillStyle = '#c4d4af'; // Nokia LCD-ish background color
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Draw subtle pixel grid
    ctx.fillStyle = '#b0c29e';
    for (let x = 0; x < CANVAS_WIDTH; x += GRID_SIZE) {
      for (let y = 0; y < CANVAS_HEIGHT; y += GRID_SIZE) {
        if ((x / GRID_SIZE + y / GRID_SIZE) % 2 === 1) {
          ctx.fillRect(x, y, GRID_SIZE, GRID_SIZE);
        }
      }
    }

    // Draw Snake
    gameState.snake.forEach((seg, index) => {
      ctx.fillStyle = '#1a2e1a'; // Dark pixel color
      
      // Square pixels for retro feel
      const segX = seg.x * GRID_SIZE;
      const segY = seg.y * GRID_SIZE;
      
      // Make slightly smaller than grid for spacing
      ctx.fillRect(segX + 1, segY + 1, GRID_SIZE - 2, GRID_SIZE - 2);

      // Eyes for head
      if (index === 0) {
        ctx.fillStyle = '#c4d4af'; // Background color for eyes
        const eyeOffset = 4;
        const eyeSize = 4;
        
        let eye1x = segX + eyeOffset, eye1y = segY + eyeOffset;
        let eye2x = segX + GRID_SIZE - eyeOffset - eyeSize, eye2y = segY + eyeOffset;

        if (gameState.direction === Direction.DOWN) {
           eye1y = segY + GRID_SIZE - eyeOffset - eyeSize;
           eye2y = segY + GRID_SIZE - eyeOffset - eyeSize;
        } else if (gameState.direction === Direction.LEFT) {
           eye2x = segX + eyeOffset;
           eye2y = segY + GRID_SIZE - eyeOffset - eyeSize;
        } else if (gameState.direction === Direction.RIGHT) {
           eye1x = segX + GRID_SIZE - eyeOffset - eyeSize;
           eye2x = segX + GRID_SIZE - eyeOffset - eyeSize;
           eye2y = segY + GRID_SIZE - eyeOffset - eyeSize;
        }

        ctx.fillRect(eye1x, eye1y, eyeSize, eyeSize);
        ctx.fillRect(eye2x, eye2y, eyeSize, eyeSize);
      }
    });

    // Draw Food
    const foodX = gameState.food.x * GRID_SIZE;
    const foodY = gameState.food.y * GRID_SIZE;
    
    ctx.font = '18px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(FOOD_EMOJIS[gameState.food.type], foodX + GRID_SIZE/2, foodY + GRID_SIZE/2 + 1);

  }, [gameState]);

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-md mx-auto relative">
      
      {/* Phone Case */}
      <div className="bg-slate-800 rounded-[3rem] p-4 pb-12 shadow-2xl border-[6px] border-slate-700 w-full relative overflow-hidden select-none">
        
        {/* Earpiece */}
        <div className="w-full flex justify-center mb-4 mt-2 gap-2">
          <div className="w-2 h-2 rounded-full bg-slate-900 opacity-50"></div>
          <div className="w-16 h-2 rounded-full bg-slate-900 opacity-50"></div>
          <div className="w-2 h-2 rounded-full bg-slate-900 opacity-50"></div>
        </div>

        {/* Screen Container */}
        <div className="bg-slate-400 p-3 rounded-xl mb-6 shadow-inner border-2 border-slate-500">
          <div className="bg-[#c4d4af] rounded border-2 border-slate-500/50 shadow-inner relative overflow-hidden h-[400px] flex flex-col">
            
            {/* Status Bar */}
            <div className="flex justify-between items-center px-2 py-1 text-[#1a2e1a] font-retro text-[10px] border-b border-[#1a2e1a]/20 opacity-80 shrink-0">
              <div className="flex items-center gap-1">
                <span>📶</span>
                <span>NATURE</span>
              </div>
              <div className="flex items-center gap-2">
                {apiKey ? 
                  <span className="text-[8px] border border-[#1a2e1a] px-1 rounded">AI: ONLINE</span> :
                  <span className="text-[8px] border border-[#1a2e1a]/50 text-[#1a2e1a]/50 px-1 rounded">AI: OFFLINE</span>
                }
                <span className="font-bold">SCORE: {gameState.score}</span>
                <span>🔋</span>
              </div>
            </div>

            {/* Game Canvas Container */}
            <div className="relative flex-1 bg-[#c4d4af] overflow-hidden">
                <canvas 
                  ref={canvasRef} 
                  width={CANVAS_WIDTH} 
                  height={CANVAS_HEIGHT} 
                  className="w-full h-full object-contain cursor-pointer"
                  onClick={() => {
                    if (!showSettings && (gameState.status === 'IDLE' || gameState.status === 'GAME_OVER')) resetGame();
                  }}
                />

                {/* Start / Game Over Overlay */}
                {!showSettings && (gameState.status === 'IDLE' || gameState.status === 'GAME_OVER') && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#c4d4af]/90 backdrop-blur-[2px] z-10 text-[#1a2e1a]">
                    <h2 className="text-2xl font-retro mb-2 tracking-tighter">
                      {gameState.status === 'IDLE' ? 'HARVEST SNAKE' : 'GAME OVER'}
                    </h2>
                    <p className="text-xs font-retro mb-4">HIGH SCORE: {gameState.highScore}</p>
                    
                    <button 
                      onClick={resetGame}
                      className="px-4 py-2 border-2 border-[#1a2e1a] rounded text-sm font-bold hover:bg-[#1a2e1a] hover:text-[#c4d4af] transition-colors font-retro animate-pulse mb-4"
                    >
                      {gameState.status === 'IDLE' ? 'PRESS START' : 'TRY AGAIN'}
                    </button>

                    <button 
                      onClick={(e) => { e.stopPropagation(); setShowSettings(true); }}
                      className="text-[10px] underline font-retro opacity-60 hover:opacity-100"
                    >
                      {apiKey ? '⚙️ CONFIGURE AI API' : '⚙️ ENABLE CLOUD AI (OPTIONAL)'}
                    </button>
                  </div>
                )}

                {/* Settings Overlay */}
                {showSettings && (
                  <div className="absolute inset-0 flex flex-col items-center p-6 bg-[#c4d4af] z-20 text-[#1a2e1a] font-retro">
                    <h2 className="text-xl font-bold mb-4 border-b-2 border-[#1a2e1a] w-full text-center pb-2">SETTINGS</h2>
                    
                    <div className="w-full mb-4">
                      <label className="text-xs block mb-1">Gemini API Key (Optional):</label>
                      <p className="text-[9px] opacity-70 mb-2 leading-tight">
                        Leave blank to use built-in offline phrases. Add a key to get unique AI comments.
                      </p>
                      <input 
                        type="password" 
                        value={tempKey}
                        onChange={(e) => setTempKey(e.target.value)}
                        placeholder="AIzaSy... (or leave empty)"
                        className="w-full bg-[#b0c29e] border-2 border-[#1a2e1a] p-2 text-xs outline-none placeholder-[#1a2e1a]/30"
                      />
                      <a 
                        href="https://aistudio.google.com/app/apikey" 
                        target="_blank" 
                        rel="noreferrer"
                        className="text-[10px] underline mt-1 block text-right opacity-70 hover:opacity-100"
                      >
                        Get Key
                      </a>
                    </div>

                    <div className="flex gap-2 mt-auto w-full">
                       <button 
                        onClick={() => setShowSettings(false)}
                        className="flex-1 py-2 border-2 border-[#1a2e1a] text-xs hover:bg-[#1a2e1a]/10"
                      >
                        CANCEL
                      </button>
                      <button 
                        onClick={handleSaveKey}
                        className="flex-1 py-2 border-2 border-[#1a2e1a] bg-[#1a2e1a] text-[#c4d4af] text-xs hover:opacity-90"
                      >
                        SAVE
                      </button>
                    </div>
                  </div>
                )}

                {gameState.status === 'PAUSED' && !showSettings && (
                   <div className="absolute inset-0 flex items-center justify-center bg-[#c4d4af]/80 z-10">
                     <h2 className="text-3xl font-retro text-[#1a2e1a] animate-pulse">PAUSED</h2>
                   </div>
                )}
                
                {/* AI Feedback Overlay */}
                <AIFarmer 
                  feedback={aiFeedback} 
                  loading={loadingAi} 
                  visible={gameState.status === 'GAME_OVER' && !showSettings}
                />
            </div>
          </div>
        </div>

        {/* Branding */}
        <div className="text-center mb-6">
          <span className="font-retro text-slate-500 text-lg font-bold tracking-widest opacity-50">NOKIA</span>
        </div>

        {/* Controls */}
        <VirtualControls onMove={handleDirection} />
        
      </div>
    </div>
  );
};

export default SnakeGame;