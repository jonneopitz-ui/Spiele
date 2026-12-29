import React from 'react';
import type { AnyChessPieceColor, ChessPieceType } from './types';

interface ChessPieceSvgProps {
  type: ChessPieceType;
  color: AnyChessPieceColor;
  dead?: boolean;
  size?: number | string;
  className?: string;
}

function getPiecePalette(
  color: AnyChessPieceColor,
  dead: boolean
): { fill: string; shade: string; stroke: string; detail: string } {
  if (dead) {
    return {
      fill: '#94a3b8',
      shade: '#64748b',
      stroke: '#334155',
      detail: '#e2e8f0',
    };
  }
  switch (color) {
    case 'w':
      return {
        fill: '#fffdf5',
        shade: '#e8dfc9',
        stroke: '#231f1a',
        detail: '#3a332a',
      };
    case 'b':
      return {
        fill: '#1e2430',
        shade: '#333d4f',
        stroke: '#0b0e14',
        detail: '#e2e8f0',
      };
    case 'r': // Rot (Chess.com Red)
      return {
        fill: '#ef4444',
        shade: '#b91c1c',
        stroke: '#450a0a',
        detail: '#fee2e2',
      };
    case 'u': // Blau (Chess.com Blue)
      return {
        fill: '#3b82f6',
        shade: '#1d4ed8',
        stroke: '#172554',
        detail: '#dbeafe',
      };
    case 'y': // Gelb (Chess.com Yellow)
      return {
        fill: '#facc15',
        shade: '#ca8a04',
        stroke: '#422006',
        detail: '#fef9c3',
      };
    case 'g': // Grün (Chess.com Green)
      return {
        fill: '#22c55e',
        shade: '#15803d',
        stroke: '#052e16',
        detail: '#dcfce7',
      };
  }
}

export const ChessPieceSvg: React.FC<ChessPieceSvgProps> = ({
  type,
  color,
  dead = false,
  size = '100%',
  className = '',
}) => {
  const pal = getPiecePalette(color, dead);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 45 45"
      fill="none"
      className={`chess-piece-svg ${dead ? 'is-dead' : `is-${color}`} ${className}`.trim()}
      aria-hidden="true"
    >
      {type === 'p' && (
        <g stroke={pal.stroke} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M22.5 9 C20.3 9 18.5 10.8 18.5 13 C18.5 14.4 19.2 15.6 20.3 16.3 C18.4 17.4 17 19.5 17 22 C17 24 17.9 25.8 19.3 26.9 C16.3 28 11.5 32.5 11.5 38.5 H33.5 C33.5 32.5 28.7 28 25.7 26.9 C27.1 25.8 28 24 28 22 C28 19.5 26.6 17.4 24.7 16.3 C25.8 15.6 26.5 14.4 26.5 13 C26.5 10.8 24.7 9 22.5 9 Z"
            fill={pal.fill}
          />
          <path d="M14.5 35.5 H30.5" stroke={pal.detail} strokeWidth="1.25" opacity="0.78" />
        </g>
      )}

      {type === 'r' && (
        <g stroke={pal.stroke} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 39 H36 V36 H9 V39 Z" fill={pal.fill} />
          <path d="M12 36 V32 H33 V36 H12 Z" fill={pal.shade} />
          <path d="M11 14 V9 H15 V11 H20 V9 H25 V11 H30 V9 H34 V14" fill={pal.fill} />
          <path d="M34 14 L31 17 H14 L11 14 Z" fill={pal.shade} />
          <path d="M31 17 V29.5 H14 V17 Z" fill={pal.fill} />
          <path d="M31 29.5 L32.5 32 H12.5 L14 29.5 Z" fill={pal.shade} />
          <path d="M14 29.5 H31 M14 17 H31" stroke={pal.detail} strokeWidth="1.2" opacity="0.82" />
        </g>
      )}

      {type === 'n' && (
        <g stroke={pal.stroke} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M22 10 C32.5 11 38.5 18 38 39 H15 C15 30 25 32.5 23 18"
            fill={pal.fill}
          />
          <path
            d="M24 18 C24.38 20.91 18.45 25.37 16 27 C13 29 13.18 31.34 11 31 C9.96 30.06 12.41 27.96 11 28 C10 28 11.19 29.23 10 30 C9 30 5.997 31 6 26 C6 24 12 14 12 14 C12 14 13.89 12.1 14 10.5 C13.27 9.506 13.5 8.5 13.5 7.5 C14.5 6.5 16.5 10 16.5 10 H18.5 C18.5 10 19.28 8.008 21 7 C22 7 22 10 22 10"
            fill={pal.fill}
          />
          <circle cx="15" cy="15.5" r="1.2" fill={pal.detail} stroke="none" />
          <path
            d="M24.5 11.5 C30 14.5 34.5 21 34.8 35.5"
            stroke={pal.detail}
            strokeWidth="1.25"
            opacity="0.72"
          />
          <path d="M12.5 39 H38.5" stroke={pal.stroke} strokeWidth="2" />
        </g>
      )}

      {type === 'b' && (
        <g stroke={pal.stroke} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M9 36 C12.39 35.03 19.11 36.43 22.5 34 C25.89 36.43 32.61 35.03 36 36 C36 36 37.65 36.54 39 38 C38.32 38.97 37.35 38.99 36 38.5 C32.61 37.53 25.89 38.96 22.5 37.5 C19.11 38.96 12.39 37.53 9 38.5 C7.646 38.99 6.677 38.97 6 38 C7.354 36.06 9 36 9 36 Z"
            fill={pal.shade}
          />
          <path
            d="M15 32 C17.5 34.5 27.5 34.5 30 32 C30.5 30.5 30 30 30 30 C30 27.5 27.5 26 27.5 26 C33 24.5 33.5 14.5 22.5 10.5 C11.5 14.5 12 24.5 17.5 26 C17.5 26 15 27.5 15 30 C15 30 14.5 30.5 15 32 Z"
            fill={pal.fill}
          />
          <circle cx="22.5" cy="8" r="2.5" fill={pal.fill} />
          <path d="M17.5 26 H27.5 M15 30 H30 M22.5 15.5 V20.5 M20 18 H25" stroke={pal.detail} strokeWidth="1.45" />
        </g>
      )}

      {type === 'q' && (
        <g stroke={pal.stroke} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="6" cy="12" r="2.3" fill={pal.fill} />
          <circle cx="14" cy="9" r="2.3" fill={pal.fill} />
          <circle cx="22.5" cy="8" r="2.3" fill={pal.fill} />
          <circle cx="31" cy="9" r="2.3" fill={pal.fill} />
          <circle cx="39" cy="12" r="2.3" fill={pal.fill} />
          <path
            d="M9 26 C17.5 24.5 30 24.5 36 26 L38.5 13.5 L31 25 L30.7 10.9 L25.5 24.5 L22.5 10 L19.5 24.5 L14.3 10.9 L14 25 L6.5 13.5 L9 26 Z"
            fill={pal.fill}
          />
          <path
            d="M9 26 C9 28 10.5 28 11.5 30 C12.5 31.5 12.5 31 12 33.5 C10.5 34.5 11 36 11 36 C9.5 37.5 11 38.5 11 38.5 C17.5 39.5 27.5 39.5 34 38.5 C34 38.5 35.5 37.5 34 36 C34 36 34.5 34.5 33 33.5 C32.5 31 32.5 31.5 33.5 30 C34.5 28 36 28 36 26 C27.5 24.5 17.5 24.5 9 26 Z"
            fill={pal.shade}
          />
          <path d="M11.5 30 C15 29 30 29 33.5 30 M12 33.5 C18 32.5 27 32.5 33 33.5" stroke={pal.detail} strokeWidth="1.25" opacity="0.85" />
        </g>
      )}

      {type === 'k' && (
        <g stroke={pal.stroke} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22.5 11.63 V6 M20 8 H25" stroke={pal.stroke} strokeWidth="2.2" />
          <path
            d="M22.5 25 C22.5 25 27 17.5 25.5 14.5 C25.5 14.5 24.5 12 22.5 12 C20.5 12 19.5 14.5 19.5 14.5 C18 17.5 22.5 25 22.5 25"
            fill={pal.fill}
          />
          <path
            d="M11.5 37 C17 40.5 27 40.5 32.5 37 V30 C32.5 30 41.5 25.5 38.5 19.5 C34.5 13 25 16 22.5 23.5 V27 V23.5 C19 16 9.5 13 6.5 19.5 C3.5 25.5 11.5 29.5 11.5 29.5 V37 Z"
            fill={pal.fill}
          />
          <path
            d="M11.5 30 C17 27 27 27 32.5 30 M11.5 33.5 C17 30.5 27 30.5 32.5 33.5 M11.5 37 C17 34 27 34 32.5 37"
            stroke={pal.detail}
            strokeWidth="1.3"
            opacity="0.85"
          />
        </g>
      )}
    </svg>
  );
};
