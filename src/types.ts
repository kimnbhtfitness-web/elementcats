export type PhysicalState = 'solid' | 'liquid' | 'gas';

export type EmotionType = 'happy' | 'sad' | 'angry' | 'scared';

export type EnvironmentType = 'air' | 'water' | 'acid' | 'vacuum';

export type LabMode = 'observe' | 'react';

export type RarityTier = 'common' | 'uncommon' | 'rare' | 'precious';

export type DifficultyLevel = 'easy' | 'medium' | 'hard';

export type InnateAccessory = 'none' | 'glasses' | 'sunglasses' | 'crown';

export type PurchasableAccessoryId =
  | 'bow_red'
  | 'scarf_lab'
  | 'beanie_blue'
  | 'lab_goggles'
  | 'top_hat'
  | 'cape_hero'
  | 'flower_pin';

export type ElementCategory =
  | 'Phi kim'
  | 'Khí hiếm'
  | 'Kim loại kiềm'
  | 'Kim loại kiềm thổ'
  | 'Kim loại chuyển tiếp'
  | 'Kim loại yếu'
  | 'Á kim'
  | 'Halogen'
  | 'Họ Actini';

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
  hasEyelashes: boolean;
  innateAccessory: InnateAccessory;
  isCarbonSplit?: boolean;
  heightScale?: number;
  easygoing: boolean;
  bonusHearts: number;
  rarity: RarityTier;
  waterHazard: 'safe' | 'danger';
  acidHazard: 'safe' | 'danger';
  avoidsWater: boolean;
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
  description: string;
  dailyUse: string;
  reactionSummary: string;
}

export interface AccessoryItemDef {
  id: PurchasableAccessoryId;
  name: string;
  cost: number;
  desc: string;
  accentColor: string;
}

export interface FoodItemDef {
  id: string;
  name: string;
  cost: number;
  amount: number;
  color: string;
  desc: string;
}

export interface LabFoodDrop {
  dropId: string;
  foodId: string;
  name: string;
  amount: number;
  color: string;
  x: number;
  y: number;
}

export interface CatCareState {
  hunger: number; // 0 = rất đói, 100 = no căng
  injury: number; // 0 = khỏe, 1 = xây xát nhẹ (vẫn chơi được), >= 2 = không được đi nhiệm vụ
  emotion: EmotionType;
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
  meowUntil: number;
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
  foodInventory: Record<string, number>;
  ownedAccessories: PurchasableAccessoryId[];
  equippedAccessories: Record<string, PurchasableAccessoryId | null>;
  missionsCompleted: number;
  quizzesAnswered: number;
  quizzesCorrect: number;
}
