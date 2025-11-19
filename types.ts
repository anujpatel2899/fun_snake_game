export enum Direction {
  UP = 'UP',
  DOWN = 'DOWN',
  LEFT = 'LEFT',
  RIGHT = 'RIGHT',
}

export enum FoodType {
  APPLE = 'APPLE',
  CARROT = 'CARROT',
  CORN = 'CORN',
  STRAWBERRY = 'STRAWBERRY',
  PUMPKIN = 'PUMPKIN'
}

export interface Position {
  x: number;
  y: number;
}

export interface FoodItem extends Position {
  type: FoodType;
}

export interface GameState {
  snake: Position[];
  food: FoodItem;
  direction: Direction;
  score: number;
  status: 'IDLE' | 'PLAYING' | 'GAME_OVER' | 'PAUSED';
  highScore: number;
  harvestLog: Record<FoodType, number>;
}

export interface SageFeedback {
  message: string;
  mood: 'happy' | 'grumpy' | 'wise' | 'surprised';
}
