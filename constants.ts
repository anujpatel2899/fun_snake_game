import { FoodType } from './types';

export const GRID_SIZE = 20; // 20x20 grid
export const INITIAL_SPEED = 150; // ms per frame
export const MIN_SPEED = 80;
export const SPEED_DECREMENT = 2;

export const CANVAS_WIDTH = 400;
export const CANVAS_HEIGHT = 400;

export const FOOD_EMOJIS: Record<FoodType, string> = {
  [FoodType.APPLE]: '🍎',
  [FoodType.CARROT]: '🥕',
  [FoodType.CORN]: '🌽',
  [FoodType.STRAWBERRY]: '🍓',
  [FoodType.PUMPKIN]: '🎃',
};

export const FOOD_POINTS: Record<FoodType, number> = {
  [FoodType.APPLE]: 10,
  [FoodType.CARROT]: 15,
  [FoodType.CORN]: 20,
  [FoodType.STRAWBERRY]: 25,
  [FoodType.PUMPKIN]: 50, // Rare
};

export const INITIAL_SNAKE = [
  { x: 10, y: 10 },
  { x: 10, y: 11 },
  { x: 10, y: 12 },
];

export const COLORS = {
  SNAKE_HEAD: '#166534', // green-800
  SNAKE_BODY: '#22c55e', // green-500
  GRID_LIGHT: '#dcfce7', // green-100
  GRID_DARK: '#bbf7d0',  // green-200
};
