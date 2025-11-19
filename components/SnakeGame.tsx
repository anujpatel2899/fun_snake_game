import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Direction, GameState, FoodItem, FoodType, Position, SageFeedback } from '../types';
import { 
  GRID_SIZE, 
  INITIAL_SPEED, 
  INITIAL_SNAKE, 
  CANVAS_HEIGHT, 
  CANVAS_WIDTH, 
  COLORS, 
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
    
    // Trigger AI
    setLoadingAi(true);
    setAiFeedback(null);
    const feedback = await getSageFeedback(score, gameStateRef.current.harvestLog);
    setAiFeedback(feedback);
    setLoadingAi(false);
  };

  const resetGame = () => {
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
  }, [handleDirection]);

  // --- Canvas Rendering ---
  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;

    // Clear
    ctx.fillStyle = COLORS.GRID_LIGHT;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Draw Grid Pattern
    ctx.fillStyle = COLORS.GRID_DARK;
    for (let x = 0; x < CANVAS_WIDTH; x += GRID_SIZE) {
      for (let y = 0; y < CANVAS_HEIGHT; y += GRID_SIZE) {
        if ((x / GRID_SIZE + y / GRID_SIZE) % 2 === 1) {
          ctx.fillRect(x, y, GRID_SIZE, GRID_SIZE);
        }
      }
    }

    // Draw Snake
    gameState.snake.forEach((seg, index) => {
      ctx.fillStyle = index === 0 ? COLORS.SNAKE_HEAD : COLORS.SNAKE_BODY;
      
      // Rounded corners for snake segments
      const r = index === 0 ? 6 : 4;
      const segX = seg.x * GRID_SIZE;
      const segY = seg.y * GRID_SIZE;
      
      ctx.beginPath();
      ctx.roundRect(segX + 1, segY + 1, GRID_SIZE - 2, GRID_SIZE - 2, r);
      ctx.fill();

      // Eyes for head
      if (index === 0) {
        ctx.fillStyle = 'white';
        const eyeOffset = 4;
        const eyeSize = 4;
        
        let eye1x = segX + eyeOffset, eye1y = segY + eyeOffset;
        let eye2x = segX + GRID_SIZE - eyeOffset - eyeSize, eye2y = segY + eyeOffset;

        // Adjust eye position based on direction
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
    // Offset slightly to center in grid cell
    ctx.fillText(FOOD_EMOJIS[gameState.food.type], foodX + GRID_SIZE/2, foodY + GRID_SIZE/2 + 2);

  }, [gameState]);

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-md mx-auto p-4">
      
      {/* Score HUD */}
      <div className="w-full flex justify-between items-center mb-2 bg-green-900 text-green-100 p-3 rounded-lg shadow-md font-retro text-sm">
        <div className="flex flex-col">
          <span className="text-xs text-green-400">SCORE</span>
          <span className="text-xl">{gameState.score}</span>
        </div>
        <div className="flex flex-col text-right">
          <span className="text-xs text-green-400">HIGH</span>
          <span className="text-xl">{gameState.highScore}</span>
        </div>
      </div>

      {/* Game Area */}
      <div className="relative p-2 bg-green-800 rounded-xl shadow-xl border-b-8 border-green-950">
        <canvas 
          ref={canvasRef} 
          width={CANVAS_WIDTH} 
          height={CANVAS_HEIGHT} 
          className="rounded shadow-inner bg-green-100 cursor-pointer"
          onClick={() => {
             if (gameState.status === 'IDLE' || gameState.status === 'GAME_OVER') resetGame();
          }}
        />
        
        {/* Overlay: Start / Game Over */}
        {(gameState.status === 'IDLE' || gameState.status === 'GAME_OVER') && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 rounded backdrop-blur-sm z-10">
            <div className="text-white text-center font-retro space-y-4 p-6">
              <h2 className="text-3xl text-green-400 drop-shadow-md">
                {gameState.status === 'IDLE' ? 'HARVEST SNAKE' : 'GAME OVER'}
              </h2>
              {gameState.status === 'GAME_OVER' && (
                 <p className="text-yellow-300 text-lg">Harvested: {Math.floor(gameState.score / 10)} items</p>
              )}
              <button 
                onClick={resetGame}
                className="px-6 py-3 bg-green-500 hover:bg-green-400 text-white text-sm font-bold rounded border-b-4 border-green-700 active:border-b-0 active:mt-1"
              >
                {gameState.status === 'IDLE' ? 'START FARMING' : 'PLANT AGAIN'}
              </button>
              <p className="text-xs text-gray-400 mt-4">Use Arrows or Tap Buttons</p>
            </div>
          </div>
        )}

        {/* Overlay: Paused */}
        {gameState.status === 'PAUSED' && (
           <div className="absolute inset-0 flex items-center justify-center bg-black/30 rounded z-10">
             <h2 className="text-4xl font-retro text-white drop-shadow-lg animate-pulse">PAUSED</h2>
           </div>
        )}

        {/* AI Feedback Overlay Component */}
        <AIFarmer 
          feedback={aiFeedback} 
          loading={loadingAi} 
          visible={gameState.status === 'GAME_OVER'}
        />
      </div>

      {/* Controls */}
      <VirtualControls onMove={handleDirection} />

    </div>
  );
};

export default SnakeGame;
