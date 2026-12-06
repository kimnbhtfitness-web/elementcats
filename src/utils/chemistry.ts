import { COMPOUNDS } from '../data/compounds';
import { ELEMENTS, RARITY_INFO } from '../data/elements';
import {
  CompoundDef,
  ElementCatDef,
  EnvironmentType,
  PhysicalState
} from '../types';

/**
 * Computes physical state (solid, liquid, gas) from temperature (°C) and pressure (atm).
 * Higher pressure slightly raises boiling point for realistic educational feedback.
 */
export function computePhysicalState(
  meltingPoint: number,
  boilingPoint: number,
  temperature: number,
  pressure: number
): PhysicalState {
  // Pressure modestly shifts boiling point (~18°C per atm away from 1 atm)
  const effectiveBoilingPoint = boilingPoint + (pressure - 1) * 18;
  if (temperature < meltingPoint) return 'solid';
  if (temperature >= effectiveBoilingPoint) return 'gas';
  return 'liquid';
}

export function getStateLabelVi(state: PhysicalState): string {
  switch (state) {
    case 'solid':
      return 'Thể Rắn';
    case 'liquid':
      return 'Thể Lỏng';
    case 'gas':
      return 'Thể Khí';
  }
}

export function getEmotionLabelVi(emotion: string): string {
  switch (emotion) {
    case 'happy':
      return 'Vui vẻ';
    case 'sad':
      return 'Buồn bã';
    case 'angry':
      return 'Tức giận';
    case 'scared':
      return 'Sợ hãi';
    default:
      return 'Bình thường';
  }
}

export function getEnvironmentLabelVi(env: EnvironmentType): string {
  switch (env) {
    case 'air':
      return 'Không khí thường';
    case 'water':
      return 'Môi trường nước / ẩm';
    case 'acid':
      return 'Môi trường axit loãng';
    case 'vacuum':
      return 'Chân không / Khí trơ';
  }
}

export interface ReactionCheckResult {
  compound: CompoundDef;
  canReact: boolean;
  missingReason?: string;
}

/**
 * Checks whether two element symbols can react under current Lab conditions.
 */
export function checkReaction(
  symbolA: string,
  symbolB: string,
  temperature: number,
  pressure: number,
  environment: EnvironmentType
): ReactionCheckResult | null {
  if (symbolA === symbolB) return null;

  const match = COMPOUNDS.find(
    (c) =>
      (c.reactants[0] === symbolA && c.reactants[1] === symbolB) ||
      (c.reactants[0] === symbolB && c.reactants[1] === symbolA)
  );

  if (!match) return null;

  if (match.minTemp !== undefined && temperature < match.minTemp) {
    return {
      compound: match,
      canReact: false,
      missingReason: `Cần tăng nhiệt độ ≥ ${match.minTemp}°C để tạo ${match.formula}!`
    };
  }

  if (match.minPressure !== undefined && pressure < match.minPressure) {
    return {
      compound: match,
      canReact: false,
      missingReason: `Cần tăng áp suất ≥ ${match.minPressure.toFixed(1)} atm để tạo ${match.formula}!`
    };
  }

  if (match.requiredEnv && environment !== match.requiredEnv) {
    return {
      compound: match,
      canReact: false,
      missingReason: `Cần môi trường ${getEnvironmentLabelVi(match.requiredEnv)} để tạo ${match.formula}!`
    };
  }

  return {
    compound: match,
    canReact: true
  };
}

/**
 * Rolls a random Element Cat weighted by real-world rarity.
 * Prioritizes unlocking new elements when possible (82% chance to pick from unowned pool if any remain).
 */
export function rollElementReward(unlockedSymbols: string[]): {
  element: ElementCatDef;
  isNew: boolean;
} {
  const locked = ELEMENTS.filter((e) => !unlockedSymbols.includes(e.symbol));
  const useLockedPool = locked.length > 0 && Math.random() < 0.85;
  const pool = useLockedPool ? locked : ELEMENTS;

  const totalWeight = pool.reduce(
    (sum, el) => sum + RARITY_INFO[el.rarity].weight,
    0
  );
  let r = Math.random() * totalWeight;
  let picked = pool[0];
  for (const el of pool) {
    r -= RARITY_INFO[el.rarity].weight;
    if (r <= 0) {
      picked = el;
      break;
    }
  }

  return {
    element: picked,
    isNew: !unlockedSymbols.includes(picked.symbol)
  };
}
