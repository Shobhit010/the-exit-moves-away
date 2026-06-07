/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum EscapePattern {
  NEAREST_SAFE = 'NEAREST_SAFE',
  FURTHEST_VISIBLE = 'FURTHEST_VISIBLE',
  OPPOSITE_SIDE = 'OPPOSITE_SIDE',
  SPIRAL = 'SPIRAL',
  TELEPORT = 'TELEPORT',
  SLIDING = 'SLIDING',
  PREDICTIVE = 'PREDICTIVE',
  MIND_READER = 'MIND_READER',
  PANIC = 'PANIC'
}

export enum GameStage {
  MENU = 'MENU',
  ONBOARDING = 'ONBOARDING',
  PLAYING = 'PLAYING',
  LEVEL_COMPLETE = 'LEVEL_COMPLETE',
  GAME_OVER = 'GAME_OVER'
}

export interface Position {
  x: number;
  y: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
  glowing: boolean;
}

export interface TrailPoint {
  x: number;
  y: number;
  alpha: number;
  timestamp: number;
}

export interface DecoyExit {
  id: string;
  x: number;
  y: number;
  isActive: boolean;
}

export interface ControlPreset {
  inputType: 'KEYBOARD' | 'MOUSE' | 'TOUCH';
  accessibilityMode: 'DEFAULT' | 'HIGH_CONTRAST' | 'COLOR_BLIND';
  reducedMotion: boolean;
}

export interface LevelConfig {
  id: number;
  name: string;
  phase: number;
  phaseTitle: string;
  gridSize: number; // e.g. 12 means 12x12 nodes
  exitEscapePattern: EscapePattern;
  detectionRadius: number; // in grid cells
  speedMultiplier: number;
  exitResponseRate: number; // 0 to 1 (responsiveness to player approach)
  decoyCount: number;
  isPredictive: boolean;
  trapCooldown: number; // in seconds
  description: string;
}

export interface GameMetrics {
  stepsTaken: number;
  dashCount: number;
  nearCatchCount: number;
  timeElapsed: number; // in ms
  optimalSteps: number;
  relocationCount: number;
  frustrationScore: number; // calculated psychological score
}
