import React from 'react';
import { EmotionType, PhysicalState } from '../types';

interface CatAvatarSvgProps {
  symbol: string;
  color: string;
  secondaryColor: string;
  bellyColor?: string;
  hasFangs?: boolean;
  physicalState?: PhysicalState;
  emotion?: EmotionType;
  injured?: boolean;
  locked?: boolean;
  size?: number;
  className?: string;
}

export const CatAvatarSvg: React.FC<CatAvatarSvgProps> = ({
  symbol,
  color,
  secondaryColor,
  bellyColor = '#F8FAFC',
  hasFangs = false,
  physicalState = 'solid',
  emotion = 'happy',
  injured = false,
  locked = false,
  size = 64,
  className = ''
}) => {
  if (locked) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        className={className}
        aria-label="Nguyên tố chưa mở khóa"
      >
        <path
          d="M24 38 L22 14 L42 26 Q50 24 58 26 L78 14 L76 38 Q84 48 82 64 Q80 86 50 86 Q20 86 18 64 Q16 48 24 38 Z"
          fill="#CBD5E1"
          stroke="#94A3B8"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <text
          x="50"
          y="63"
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

  const isGas = physicalState === 'gas';
  const isLiquid = physicalState === 'liquid';
  const symbolFontSize = symbol.length >= 4 ? 13 : symbol.length === 3 ? 15 : 18;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={className}
      aria-label={`Mèo nguyên tố ${symbol}`}
    >
      {/* Gas floating aura */}
      {isGas && (
        <g opacity="0.45">
          <circle
            cx="50"
            cy="52"
            r="43"
            fill={color}
            opacity="0.22"
          />
          <circle
            cx="20"
            cy="24"
            r="5"
            fill={color}
            opacity="0.55"
          />
          <circle
            cx="84"
            cy="30"
            r="4"
            fill={color}
            opacity="0.45"
          />
          <circle
            cx="78"
            cy="82"
            r="5.5"
            fill={color}
            opacity="0.4"
          />
        </g>
      )}

      {/* Liquid puddle base */}
      {isLiquid && (
        <ellipse
          cx="50"
          cy="86"
          rx="36"
          ry="7.5"
          fill={color}
          opacity="0.45"
        />
      )}

      {/* Tail */}
      <path
        d={
          emotion === 'angry'
            ? 'M78 72 Q94 64 90 42'
            : isGas
            ? 'M76 70 Q92 60 85 44 Q80 34 90 28'
            : 'M76 74 Q92 72 88 54'
        }
        fill="none"
        stroke={secondaryColor}
        strokeWidth="6.5"
        strokeLinecap="round"
      />

      {/* Main Cat Silhouette */}
      {isLiquid ? (
        <path
          d="M25 36 L22 14 L41 26 Q50 24 59 26 L78 14 L75 36 Q84 48 84 68 Q84 85 68 85 Q58 88 50 85 Q42 88 32 85 Q16 85 16 68 Q16 48 25 36 Z"
          fill={color}
          stroke={secondaryColor}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M25 37 L22 14 L42 26 Q50 24 58 26 L78 14 L75 37 Q83 48 81 66 Q79 86 50 86 Q21 86 19 66 Q17 48 25 37 Z"
          fill={color}
          stroke={secondaryColor}
          strokeWidth="2.8"
          strokeLinejoin="round"
          opacity={isGas ? 0.92 : 1}
        />
      )}

      {/* Inner ears */}
      <polygon points="27,21 37,27 28,34" fill={bellyColor} opacity="0.85" />
      <polygon points="73,21 63,27 72,34" fill={bellyColor} opacity="0.85" />

      {/* Glossy sheen for liquid / solid metallic glint */}
      {isLiquid && (
        <ellipse
          cx="34"
          cy="44"
          rx="5"
          ry="8"
          transform="rotate(-18 34 44)"
          fill="#FFFFFF"
          opacity="0.55"
        />
      )}

      {/* Belly patch with chemical symbol */}
      <ellipse
        cx="50"
        cy="70"
        rx="20"
        ry="13"
        fill={bellyColor}
        stroke={secondaryColor}
        strokeWidth="1.5"
      />
      <text
        x="50"
        y="75"
        textAnchor="middle"
        fill="#0F172A"
        fontSize={symbolFontSize}
        fontWeight="700"
        fontFamily="IBM Plex Mono, monospace"
      >
        {symbol}
      </text>

      {/* Cheek blush */}
      {emotion === 'happy' && (
        <>
          <ellipse cx="31" cy="52" rx="4.5" ry="2.6" fill="#FB7185" opacity="0.45" />
          <ellipse cx="69" cy="52" rx="4.5" ry="2.6" fill="#FB7185" opacity="0.45" />
        </>
      )}

      {/* Whiskers */}
      <g stroke={secondaryColor} strokeWidth="1.5" strokeLinecap="round" opacity="0.7">
        <line x1="14" y1="48" x2="24" y2="50" />
        <line x1="14" y1="54" x2="24" y2="54" />
        <line x1="86" y1="48" x2="76" y2="50" />
        <line x1="86" y1="54" x2="76" y2="54" />
      </g>

      {/* Eyes by emotion */}
      {emotion === 'happy' && (
        <g stroke="#0F172A" strokeWidth="2.6" strokeLinecap="round" fill="none">
          <path d="M33 46 Q38 40 43 46" />
          <path d="M57 46 Q62 40 67 46" />
        </g>
      )}

      {emotion === 'sad' && (
        <g>
          <circle cx="38" cy="46" r="3.4" fill="#0F172A" />
          <circle cx="62" cy="46" r="3.4" fill="#0F172A" />
          <circle cx="36.8" cy="44.8" r="1.2" fill="#FFFFFF" />
          <circle cx="60.8" cy="44.8" r="1.2" fill="#FFFFFF" />
          <path d="M32 41 L42 43" stroke="#0F172A" strokeWidth="2" strokeLinecap="round" />
          <path d="M68 41 L58 43" stroke="#0F172A" strokeWidth="2" strokeLinecap="round" />
          {/* Tear drop */}
          <path d="M34 51 Q32 56 35 56 Q38 56 36 51 Z" fill="#38BDF8" />
        </g>
      )}

      {emotion === 'angry' && (
        <g>
          <circle cx="38" cy="47" r="3.2" fill="#0F172A" />
          <circle cx="62" cy="47" r="3.2" fill="#0F172A" />
          <path d="M32 40 L44 44" stroke="#0F172A" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M68 40 L56 44" stroke="#0F172A" strokeWidth="2.6" strokeLinecap="round" />
          {/* Little anger mark */}
          <path d="M77 24 L82 29 M82 24 L77 29" stroke="#DC2626" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}

      {emotion === 'scared' && (
        <g>
          <circle cx="38" cy="46" r="5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.8" />
          <circle cx="62" cy="46" r="5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.8" />
          <circle cx="38" cy="46" r="1.8" fill="#0F172A" />
          <circle cx="62" cy="46" r="1.8" fill="#0F172A" />
          {/* Sweat drop */}
          <path d="M74 34 Q71 41 75 41 Q79 41 76 34 Z" fill="#38BDF8" />
        </g>
      )}

      {/* Nose & Mouth (with cute mischievous fangs for toxic/reactive elements!) */}
      <polygon points="48,50 52,50 50,52.5" fill="#0F172A" />

      {emotion === 'sad' ? (
        <path d="M45 56 Q50 52.5 55 56" fill="none" stroke="#0F172A" strokeWidth="2" strokeLinecap="round" />
      ) : emotion === 'scared' ? (
        <ellipse cx="50" cy="56" rx="3.4" ry="2.6" fill="#0F172A" />
      ) : hasFangs ? (
        <g>
          <path
            d="M42 53 Q50 58 58 53"
            fill="none"
            stroke="#0F172A"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          {/* Cute twin fangs */}
          <polygon points="44.5,54.5 47.2,54.8 45.8,59" fill="#FFFFFF" stroke="#0F172A" strokeWidth="0.9" />
          <polygon points="55.5,54.5 52.8,54.8 54.2,59" fill="#FFFFFF" stroke="#0F172A" strokeWidth="0.9" />
        </g>
      ) : emotion === 'angry' ? (
        <path d="M45 56 Q50 53 55 56" fill="none" stroke="#0F172A" strokeWidth="2.2" strokeLinecap="round" />
      ) : (
        <path
          d="M44 53 Q47 56.5 50 53.5 Q53 56.5 56 53"
          fill="none"
          stroke="#0F172A"
          strokeWidth="2"
          strokeLinecap="round"
        />
      )}

      {/* Injured bandage plaster */}
      {injured && (
        <g transform="translate(59 27) rotate(22)">
          <rect
            x="0"
            y="0"
            width="17"
            height="7"
            rx="3.2"
            fill="#FEF3C7"
            stroke="#D97706"
            strokeWidth="1.2"
          />
          <rect x="6" y="1" width="5" height="5" fill="#FDE68A" />
          <circle cx="3" cy="3.5" r="0.8" fill="#B45309" />
          <circle cx="14" cy="3.5" r="0.8" fill="#B45309" />
        </g>
      )}
    </svg>
  );
};
