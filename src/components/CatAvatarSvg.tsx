import React, { useId } from 'react';
import {
  EmotionType,
  InnateAccessory,
  PhysicalState,
  PurchasableAccessoryId
} from '../types';

interface CatAvatarSvgProps {
  color: string;
  secondaryColor: string;
  bellyColor?: string;
  hasEyelashes?: boolean;
  innateAccessory?: InnateAccessory;
  equippedAccessory?: PurchasableAccessoryId | null;
  isCarbonSplit?: boolean;
  heightScale?: number;
  physicalState?: PhysicalState;
  emotion?: EmotionType;
  injured?: boolean;
  locked?: boolean;
  size?: number;
  className?: string;
}

export const CatAvatarSvg: React.FC<CatAvatarSvgProps> = ({
  color,
  secondaryColor,
  bellyColor = '#F8FAFC',
  hasEyelashes = false,
  innateAccessory = 'none',
  equippedAccessory = null,
  isCarbonSplit = false,
  heightScale = 1,
  physicalState = 'solid',
  emotion = 'happy',
  injured = false,
  locked = false,
  size = 64,
  className = ''
}) => {
  const uid = useId().replace(/:/g, '');

  if (locked) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 110 120"
        className={className}
        aria-label="Nguyên tố chưa mở khóa"
      >
        <path
          d="M32 40 L29 18 L46 29 Q55 27 64 29 L81 18 L78 40 Q86 48 84 62 Q82 72 72 75 L74 98 Q74 106 66 106 L62 106 L60 95 L50 95 L48 106 L44 106 Q36 106 36 98 L38 75 Q28 72 26 62 Q24 48 32 40 Z"
          fill="#CBD5E1"
          stroke="#94A3B8"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <text
          x="55"
          y="69"
          textAnchor="middle"
          fill="#475569"
          fontSize="30"
          fontWeight="800"
          fontFamily="Bricolage Grotesque, sans-serif"
        >
          ?
        </text>
      </svg>
    );
  }

  // If injured, force sad face (NO bandage!)
  const activeEmotion: EmotionType = injured ? 'sad' : emotion;
  const isGas = physicalState === 'gas';
  const isLiquid = physicalState === 'liquid';
  const earDrop = activeEmotion === 'sad' || activeEmotion === 'scared' ? 5 : 0;
  const extraH = heightScale > 1 ? 8 : 0; // Taller torso/legs for Calcium

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 110 122"
      className={className}
      aria-label="Mèo nguyên tố"
    >
      <defs>
        {isCarbonSplit && (
          <clipPath id={`carbon-diamond-${uid}`}>
            {/* Diamond occupies ~36% on the right; graphite occupies ~64% on the left */}
            <rect x="64" y="0" width="50" height="122" />
          </clipPath>
        )}
      </defs>

      {/* Gas wispy aura */}
      {isGas && (
        <g opacity="0.55">
          <ellipse cx="55" cy="64" rx="44" ry="44" fill={color} stroke={secondaryColor} strokeWidth="1" strokeDasharray="4 4" opacity="0.45" />
          <circle cx="18" cy="34" r="4.5" fill={secondaryColor} opacity="0.28" />
          <circle cx="92" cy="40" r="3.8" fill={secondaryColor} opacity="0.25" />
          <circle cx="88" cy="96" r="4.8" fill={secondaryColor} opacity="0.22" />
        </g>
      )}

      {/* Liquid soft puddle beneath feet */}
      {isLiquid && (
        <ellipse
          cx="55"
          cy={109 + extraH * 0.4}
          rx="34"
          ry="7"
          fill={color}
          stroke={secondaryColor}
          strokeWidth="1.2"
          opacity="0.55"
        />
      )}

      {/* Hero Cape behind body */}
      {equippedAccessory === 'cape_hero' && (
        <path
          d={`M35 ${68 - extraH * 0.3} L20 ${106 + extraH * 0.4} Q55 ${112 + extraH * 0.4} 90 ${106 + extraH * 0.4} L75 ${68 - extraH * 0.3} Z`}
          fill="#DC2626"
          stroke="#991B1B"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      )}

      {/* Calm, stationary curved tail */}
      <path
        d={`M72 ${86 + extraH * 0.3} Q91 ${84 + extraH * 0.3} 89 ${66 + extraH * 0.2}`}
        fill="none"
        stroke={secondaryColor}
        strokeWidth="6"
        strokeLinecap="round"
      />

      {/* === BODY + 4 LIMBS + HEAD (Base Graphite/Main Color) === */}
      <g>
        {/* Back/Bottom Legs (Feet) */}
        <rect
          x="39"
          y={91 + extraH * 0.3}
          width="11"
          height={17 + extraH * 0.5}
          rx="5.5"
          fill={color}
          stroke={secondaryColor}
          strokeWidth="2.4"
        />
        <rect
          x="60"
          y={91 + extraH * 0.3}
          width="11"
          height={17 + extraH * 0.5}
          rx="5.5"
          fill={color}
          stroke={secondaryColor}
          strokeWidth="2.4"
        />

        {/* Torso / Body */}
        <rect
          x="34"
          y={64 - extraH * 0.3}
          width="42"
          height={35 + extraH * 0.8}
          rx="16"
          fill={color}
          stroke={secondaryColor}
          strokeWidth="2.6"
          opacity={isGas ? 0.9 : 1}
        />

        {/* Clean plain belly oval (NO formula text!) */}
        <ellipse
          cx="55"
          cy={83 + extraH * 0.1}
          rx="13"
          ry={11 + extraH * 0.25}
          fill={bellyColor}
          opacity="0.72"
        />

        {/* Arms / Front Paws */}
        <rect
          x="24"
          y={68 - extraH * 0.2}
          width="11"
          height={20 + extraH * 0.2}
          rx="5.5"
          transform={`rotate(16 29 ${76 - extraH * 0.2})`}
          fill={color}
          stroke={secondaryColor}
          strokeWidth="2.4"
        />
        <rect
          x="75"
          y={68 - extraH * 0.2}
          width="11"
          height={20 + extraH * 0.2}
          rx="5.5"
          transform={`rotate(-16 81 ${76 - extraH * 0.2})`}
          fill={color}
          stroke={secondaryColor}
          strokeWidth="2.4"
        />

        {/* Cat Head + Ears */}
        <path
          d={`M30 ${42 - extraH * 0.4} L${27 - earDrop * 0.4} ${19 + earDrop - extraH * 0.4} L46 ${29 - extraH * 0.4} Q55 ${27 - extraH * 0.4} 64 ${29 - extraH * 0.4} L${83 + earDrop * 0.4} ${19 + earDrop - extraH * 0.4} L80 ${42 - extraH * 0.4} Q86 ${52 - extraH * 0.4} 82 ${62 - extraH * 0.4} Q75 ${72 - extraH * 0.4} 55 ${72 - extraH * 0.4} Q35 ${72 - extraH * 0.4} 28 ${62 - extraH * 0.4} Q24 ${52 - extraH * 0.4} 30 ${42 - extraH * 0.4} Z`}
          fill={color}
          stroke={secondaryColor}
          strokeWidth="2.6"
          strokeLinejoin="round"
          opacity={isGas ? 0.92 : 1}
        />

        {/* Inner ears */}
        <polygon
          points={`32,${25 + earDrop - extraH * 0.4} 42,${30 - extraH * 0.4} 33,${38 - extraH * 0.4}`}
          fill={bellyColor}
          opacity="0.82"
        />
        <polygon
          points={`78,${25 + earDrop - extraH * 0.4} 68,${30 - extraH * 0.4} 77,${38 - extraH * 0.4}`}
          fill={bellyColor}
          opacity="0.82"
        />
      </g>

      {/* CARBON SPECIAL: ~36% Diamond Crystal right half (graphite >50% on left!) */}
      {isCarbonSplit && (
        <g clipPath={`url(#carbon-diamond-${uid})`}>
          <rect
            x="60"
            y={91 + extraH * 0.3}
            width="11"
            height={17 + extraH * 0.5}
            rx="5.5"
            fill="#E0F2FE"
            stroke="#0284C7"
            strokeWidth="2.2"
          />
          <rect
            x="34"
            y={64 - extraH * 0.3}
            width="42"
            height={35 + extraH * 0.8}
            rx="16"
            fill="#E0F2FE"
            stroke="#0284C7"
            strokeWidth="2.4"
          />
          <rect
            x="75"
            y={68 - extraH * 0.2}
            width="11"
            height={20 + extraH * 0.2}
            rx="5.5"
            transform={`rotate(-16 81 ${76 - extraH * 0.2})`}
            fill="#E0F2FE"
            stroke="#0284C7"
            strokeWidth="2.2"
          />
          <path
            d={`M30 ${42 - extraH * 0.4} L${27 - earDrop * 0.4} ${19 + earDrop - extraH * 0.4} L46 ${29 - extraH * 0.4} Q55 ${27 - extraH * 0.4} 64 ${29 - extraH * 0.4} L${83 + earDrop * 0.4} ${19 + earDrop - extraH * 0.4} L80 ${42 - extraH * 0.4} Q86 ${52 - extraH * 0.4} 82 ${62 - extraH * 0.4} Q75 ${72 - extraH * 0.4} 55 ${72 - extraH * 0.4} Q35 ${72 - extraH * 0.4} 28 ${62 - extraH * 0.4} Q24 ${52 - extraH * 0.4} 30 ${42 - extraH * 0.4} Z`}
            fill="#F0F9FF"
            stroke="#0284C7"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Crystal diamond facets */}
          <path
            d="M64 28 L76 42 L65 55 L82 60 M64 70 L75 84 L64 96"
            fill="none"
            stroke="#7DD3FC"
            strokeWidth="1.4"
          />
          <polygon points="72,34 79,43 72,50 66,43" fill="#FFFFFF" opacity="0.8" />
        </g>
      )}

      {/* Liquid highlight glint */}
      {isLiquid && (
        <ellipse
          cx="38"
          cy={46 - extraH * 0.4}
          rx="4"
          ry="6.5"
          transform={`rotate(-18 38 ${46 - extraH * 0.4})`}
          fill="#FFFFFF"
          opacity="0.6"
        />
      )}

      {/* Lab Scarf (Neck) */}
      {equippedAccessory === 'scarf_lab' && (
        <g>
          <rect
            x="34"
            y={65 - extraH * 0.3}
            width="42"
            height="9"
            rx="4.5"
            fill="#0284C7"
            stroke="#0369A1"
            strokeWidth="1.5"
          />
          <path
            d={`M64 ${72 - extraH * 0.3} L72 ${72 - extraH * 0.3} L74 ${89 - extraH * 0.3} L66 ${89 - extraH * 0.3} Z`}
            fill="#0EA5E9"
            stroke="#0369A1"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </g>
      )}

      {/* === BEAN EYES ONLY (NO MOUTH! OPEN BY DEFAULT!) === */}
      <g transform={`translate(0 ${-extraH * 0.4})`}>
        {/* Soft cheek blush on happy */}
        {activeEmotion === 'happy' && (
          <>
            <ellipse cx="34" cy="57" rx="4" ry="2.2" fill="#FB7185" opacity="0.35" />
            <ellipse cx="76" cy="57" rx="4" ry="2.2" fill="#FB7185" opacity="0.35" />
          </>
        )}

        {/* Eyelashes (nữ: Li, Be, O, F, Cl, Br, Cu, As, Ag, Ra) */}
        {hasEyelashes && (
          <g stroke="#0F172A" strokeWidth="1.9" strokeLinecap="round">
            <line x1="39" y1="47" x2="34.5" y2="44.5" />
            <line x1="38.5" y1="50" x2="34" y2="49" />
            <line x1="71" y1="47" x2="75.5" y2="44.5" />
            <line x1="71.5" y1="50" x2="76" y2="49" />
          </g>
        )}

        {/* Bean eyes — always open vertical oval beans! */}
        <ellipse cx="43" cy="51" rx="3.8" ry="5.5" fill="#0F172A" />
        <ellipse cx="67" cy="51" rx="3.8" ry="5.5" fill="#0F172A" />
        {/* Tiny eye shine */}
        <circle cx="41.8" cy="49" r="1.35" fill="#FFFFFF" />
        <circle cx="65.8" cy="49" r="1.35" fill="#FFFFFF" />

        {/* Expression eyebrows / markers */}
        {activeEmotion === 'sad' && (
          <g>
            <path d="M36 44 L47 41.5" stroke="#0F172A" strokeWidth="2.1" strokeLinecap="round" />
            <path d="M74 44 L63 41.5" stroke="#0F172A" strokeWidth="2.1" strokeLinecap="round" />
            <path d="M39 58 Q37 63 40 63 Q43 63 41 58 Z" fill="#38BDF8" />
          </g>
        )}

        {activeEmotion === 'scared' && (
          /* Fixed scared: resembles sad, keeps same bean eyes (NOT wide!), subtle worried brow + sweat drop */
          <g>
            <path d="M36 43.5 Q42 41 47 40" fill="none" stroke="#0F172A" strokeWidth="2.1" strokeLinecap="round" />
            <path d="M74 43.5 Q68 41 63 40" fill="none" stroke="#0F172A" strokeWidth="2.1" strokeLinecap="round" />
            <path d="M78 39 Q75.5 45 78.5 45 Q81.5 45 79 39 Z" fill="#38BDF8" />
          </g>
        )}

        {activeEmotion === 'angry' && (
          <g>
            <path d="M36 41 L48 45" stroke="#0F172A" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M74 41 L62 45" stroke="#0F172A" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M79 34 L84 39 M84 34 L79 39" stroke="#DC2626" strokeWidth="2" strokeLinecap="round" />
          </g>
        )}
      </g>

      {/* === INNATE ACCESSORIES === */}
      {/* Prescription Glasses (Si, Al) */}
      {innateAccessory === 'glasses' && (
        <g transform={`translate(0 ${-extraH * 0.4})`} stroke="#1E293B" strokeWidth="2.1" fill="rgba(255,255,255,0.28)">
          <circle cx="43" cy="51" r="8.2" />
          <circle cx="67" cy="51" r="8.2" />
          <line x1="51.2" y1="51" x2="58.8" y2="51" />
          <line x1="34.8" y1="50" x2="29" y2="48" />
          <line x1="75.2" y1="50" x2="81" y2="48" />
        </g>
      )}

      {/* Cool Sunglasses (He, Ne) */}
      {innateAccessory === 'sunglasses' && (
        <g transform={`translate(0 ${-extraH * 0.4})`}>
          <rect x="33" y="44" width="19" height="12.5" rx="4" fill="#0F172A" stroke="#334155" strokeWidth="1.6" />
          <rect x="58" y="44" width="19" height="12.5" rx="4" fill="#0F172A" stroke="#334155" strokeWidth="1.6" />
          <line x1="52" y1="49" x2="58" y2="49" stroke="#0F172A" strokeWidth="2.4" />
          <line x1="37" y1="47" x2="43" y2="53" stroke="#FFFFFF" strokeWidth="1.5" opacity="0.45" />
          <line x1="62" y1="47" x2="68" y2="53" stroke="#FFFFFF" strokeWidth="1.5" opacity="0.45" />
        </g>
      )}

      {/* Royal Crown (Au, Ag) */}
      {innateAccessory === 'crown' && (
        <g transform={`translate(0 ${-extraH * 0.4})`}>
          <path
            d="M41 27 L43 13 L50 20 L55 10 L60 20 L67 13 L69 27 Z"
            fill="#FACC15"
            stroke="#A16207"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <circle cx="55" cy="21" r="2" fill="#DC2626" />
          <circle cx="46" cy="22" r="1.5" fill="#0284C7" />
          <circle cx="64" cy="22" r="1.5" fill="#0284C7" />
        </g>
      )}

      {/* === PURCHASABLE EQUIPPED ACCESSORIES === */}
      {equippedAccessory === 'bow_red' && (
        <g transform={`translate(33 ${23 - extraH * 0.4}) rotate(-18)`}>
          <path d="M0 0 L-9 -5 L-9 5 Z M0 0 L9 -5 L9 5 Z" fill="#E11D48" stroke="#9F1239" strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="0" cy="0" r="2.8" fill="#FB7185" stroke="#9F1239" strokeWidth="1.2" />
        </g>
      )}

      {equippedAccessory === 'flower_pin' && (
        <g transform={`translate(75 ${26 - extraH * 0.4})`}>
          <circle cx="0" cy="-4.5" r="3.4" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="0.9" />
          <circle cx="4.5" cy="0" r="3.4" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="0.9" />
          <circle cx="0" cy="4.5" r="3.4" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="0.9" />
          <circle cx="-4.5" cy="0" r="3.4" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="0.9" />
          <circle cx="0" cy="0" r="2.8" fill="#FACC15" />
        </g>
      )}

      {equippedAccessory === 'beanie_blue' && (
        <g transform={`translate(0 ${-extraH * 0.4})`}>
          <path d="M40 29 Q55 11 70 29 Z" fill="#2563EB" stroke="#1E40AF" strokeWidth="1.8" />
          <rect x="39" y="26" width="32" height="5.5" rx="2.5" fill="#3B82F6" stroke="#1E40AF" strokeWidth="1.4" />
          <circle cx="55" cy="14" r="3.6" fill="#93C5FD" stroke="#1E40AF" strokeWidth="1.3" />
        </g>
      )}

      {equippedAccessory === 'lab_goggles' && (
        <g transform={`translate(0 ${-extraH * 0.4})`}>
          <line x1="31" y1="35" x2="79" y2="35" stroke="#334155" strokeWidth="3.2" />
          <rect x="36" y="29" width="16" height="11" rx="4" fill="#BAE6FD" stroke="#0284C7" strokeWidth="2" />
          <rect x="58" y="29" width="16" height="11" rx="4" fill="#BAE6FD" stroke="#0284C7" strokeWidth="2" />
        </g>
      )}

      {equippedAccessory === 'top_hat' && (
        <g transform={`translate(0 ${-extraH * 0.4})`}>
          <rect x="44" y="8" width="22" height="18" rx="2" fill="#1E293B" stroke="#0F172A" strokeWidth="1.6" />
          <rect x="44" y="21" width="22" height="3.5" fill="#0284C7" />
          <rect x="37" y="24.5" width="36" height="4" rx="2" fill="#1E293B" stroke="#0F172A" strokeWidth="1.5" />
        </g>
      )}
    </svg>
  );
};
