export type PhysicalState = 'solid' | 'liquid' | 'gas';

export type EmotionType = 'happy' | 'sad' | 'angry' | 'scared';

export type EnvironmentType = 'air' | 'water' | 'acid' | 'vacuum';

export type LabMode = 'observe' | 'react';

export type RarityTier = 'common' | 'uncommon' | 'rare' | 'precious';

export type ElementCategory =
  | 'Phi kim'
  | 'Khí hiếm'
  | 'Kim loại kiềm'
  | 'Kim loại kiềm thổ'
  | 'Kim loại chuyển tiếp'
  | 'Kim loại yếu'
  | 'Á kim'
  | 'Halogen';

export interface ElementCatDef {
  symbol: string;
  atomicNumber: number;
  nameVi: string;
  nameEn: string;
  category: ElementCategory;
  period: number;
  group: number;
  meltingPoint: number; // °C
  boilingPoint: number; // °C
  color: string;
  secondaryColor: string;
  bellyColor: string;
  eyeColor: string;
  hasFangs: boolean;
  easygoing: boolean;
  bonusHearts: number;
  rarity: RarityTier;
  waterHazard: 'safe' | 'danger';
  acidHazard: 'safe' | 'danger';
  attractedTo: string[];
  fearsEnv: EnvironmentType[];
  personality: string;
  grade68Fact: string;
  dailyUse: string;
  missionTip: string;
}

export interface CompoundDef {
  id: string;
  formula: string;
  nameVi: string;
  reactants: [string, string];
  equation: string;
  minTemp?: number;
  maxTemp?: number;
  minPressure?: number;
  requiredEnv?: EnvironmentType;
  meltingPoint: number;
  boilingPoint: number;
  color: string;
  secondaryColor: string;
  bellyColor: string;
  hasFangs: boolean;
  description: string;
  dailyUse: string;
  reactionSummary: string;
}

export interface CatCareState {
  hunger: number; // 0 = rất đói, 100 = no căng
  injury: number; // 0 = khỏe mạnh, 1..3 = đang dưỡng thương
  emotion: EmotionType;
  emotionNote?: string;
}

export interface LabInstance {
  instanceId: string;
  kind: 'element' | 'compound';
  key: string; // element symbol or compound id
  x: number;
  y: number;
  vx: number;
  vy: number;
  emotion: EmotionType;
  emotionUntil: number;
  bubbleText: string;
  bubbleUntil: number;
  dragTimestamps: number[];
  bondedWithId: string | null;
  facing: 1 | -1;
  walkPhase: number;
}

export interface LabEventLog {
  id: string;
  time: string;
  text: string;
  type: 'reaction' | 'emotion' | 'state' | 'care' | 'reward';
}

export interface QuizQuestion {
  id: string;
  grade: 6 | 7 | 8;
  topic: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export interface PlayerProgress {
  coins: number;
  unlockedElements: string[];
  discoveredCompounds: string[];
  catCare: Record<string, CatCareState>;
  missionsCompleted: number;
  quizzesAnswered: number;
  quizzesCorrect: number;
}
