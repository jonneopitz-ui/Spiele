import React from 'react';
import {
  COZY_AVATAR_MAP,
  type CozyAvatarId,
} from '../core/cozyAvatars';

interface CozyAvatarProps {
  avatarId?: CozyAvatarId;
  fallbackName?: string;
  fallbackColor?: string;
  resolvedTheme?: 'dark' | 'light';
  size?: number;
  className?: string;
  title?: string;
}

const INK = '#582b27';

function renderAvatarArtwork(id: CozyAvatarId): React.ReactNode {
  switch (id) {
    case 'fliegenpilz':
      return (
        <g>
          {/* Chubby cream stem */}
          <path
            d="M17.5 26 H30.5 L32 37.5 C32 39.8 29.8 41.2 24 41.2 C18.2 41.2 16 39.8 16 37.5 Z"
            fill="#fff6e0"
            stroke={INK}
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          {/* Red domed cap */}
          <path
            d="M8.5 27 C8.5 14.5 15.5 8.5 24 8.5 C32.5 8.5 39.5 14.5 39.5 27 C34.5 29.3 13.5 29.3 8.5 27 Z"
            fill="#e05246"
            stroke={INK}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Classic white toadstool spots */}
          <circle cx="16.5" cy="18.5" r="2.9" fill="#fffaf0" />
          <circle cx="26.5" cy="14.5" r="3.2" fill="#fffaf0" />
          <circle cx="33.5" cy="21.5" r="2.4" fill="#fffaf0" />
          <circle cx="22.5" cy="23.5" r="1.8" fill="#fffaf0" />
          {/* Cute little cozy face on stem */}
          <circle cx="21" cy="33.2" r="1.35" fill={INK} />
          <circle cx="27" cy="33.2" r="1.35" fill={INK} />
          <path d="M22.7 35.4 Q24 36.8 25.3 35.4" stroke={INK} strokeWidth="1.6" strokeLinecap="round" fill="none" />
          <ellipse cx="19" cy="35.3" rx="1.6" ry="1" fill="#f49c96" opacity="0.75" />
          <ellipse cx="29" cy="35.3" rx="1.6" ry="1" fill="#f49c96" opacity="0.75" />
        </g>
      );

    case 'mango':
      return (
        <g>
          {/* Green leaf */}
          <path
            d="M25 11.5 C27 6.5 33.5 5.5 36.5 8.5 C34 12.2 29.5 13 25 11.5 Z"
            fill="#9bc961"
            stroke={INK}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path d="M24 12 L24 8.5" stroke={INK} strokeWidth="2.1" strokeLinecap="round" />
          {/* Plump sunset mango body */}
          <path
            d="M24 11.5 C32.5 11.5 37.2 18.2 36.2 26.8 C35.3 34.4 29.6 40.5 22.8 40.2 C16.2 39.9 11.4 34.6 12.2 26.2 C12.9 18 17.6 11.5 24 11.5 Z"
            fill="#f9b64e"
            stroke={INK}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Warm coral-red mango blush side */}
          <path
            d="M26 13.5 C32.8 14.5 35.2 20 34.2 26.5 C33.5 31 30.2 34.2 27 34.5 C29.5 28 30 19.5 26 13.5 Z"
            fill="#f27a54"
            opacity="0.7"
          />
          {/* Happy face */}
          <circle cx="20.5" cy="26.5" r="1.5" fill={INK} />
          <circle cx="27.5" cy="26.5" r="1.5" fill={INK} />
          <path d="M22.5 29.3 Q24 31.2 25.5 29.3" stroke={INK} strokeWidth="1.7" strokeLinecap="round" fill="none" />
          <ellipse cx="18" cy="29" rx="1.9" ry="1.1" fill="#ef7e6b" opacity="0.65" />
          <ellipse cx="30" cy="29" rx="1.9" ry="1.1" fill="#ef7e6b" opacity="0.65" />
        </g>
      );

    case 'kiwi':
      return (
        <g>
          {/* Fuzzy warm-brown kiwi skin */}
          <ellipse
            cx="24"
            cy="24.5"
            rx="15.5"
            ry="14.5"
            fill="#a77950"
            stroke={INK}
            strokeWidth="2.4"
          />
          {/* Bright green kiwi flesh */}
          <ellipse cx="24" cy="24.5" rx="12.2" ry="11.4" fill="#9fd25a" stroke={INK} strokeWidth="1.4" />
          {/* Cream center */}
          <ellipse cx="24" cy="24.5" rx="5.2" ry="4.5" fill="#f4f8c9" />
          {/* Tiny kiwi seeds around center */}
          <circle cx="24" cy="17.2" r="1" fill={INK} />
          <circle cx="29.4" cy="19.3" r="1" fill={INK} />
          <circle cx="31.3" cy="24.5" r="1" fill={INK} />
          <circle cx="29.4" cy="29.7" r="1" fill={INK} />
          <circle cx="24" cy="31.8" r="1" fill={INK} />
          <circle cx="18.6" cy="29.7" r="1" fill={INK} />
          <circle cx="16.7" cy="24.5" r="1" fill={INK} />
          <circle cx="18.6" cy="19.3" r="1" fill={INK} />
          {/* Cute tiny eyes & smile in the pale center */}
          <circle cx="22.1" cy="23.8" r="1.2" fill={INK} />
          <circle cx="25.9" cy="23.8" r="1.2" fill={INK} />
          <path d="M23 26.2 Q24 27.3 25 26.2" stroke={INK} strokeWidth="1.4" strokeLinecap="round" fill="none" />
        </g>
      );

    case 'birne':
      return (
        <g>
          {/* Stem & leaf */}
          <path d="M24 12 C24 9.2 24.8 7.5 26 6.8" stroke={INK} strokeWidth="2.3" strokeLinecap="round" />
          <path
            d="M25.5 10 C28.5 6.5 34 7 35 10.2 C32 12.5 28.5 12 25.5 10 Z"
            fill="#8fc356"
            stroke={INK}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Classic chubby pear silhouette */}
          <path
            d="M24 11.5 C28.6 11.5 30.2 15.8 31.2 19.6 C32.3 23.8 36.2 26.4 36.2 31.4 C36.2 37.2 31.2 40.6 24 40.6 C16.8 40.6 11.8 37.2 11.8 31.4 C11.8 26.4 15.7 23.8 16.8 19.6 C17.8 15.8 19.4 11.5 24 11.5 Z"
            fill="#d4df6b"
            stroke={INK}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Soft highlight */}
          <path d="M16.8 28.5 C16.2 31.2 17.2 34 19 35.2" stroke="#f5f8c8" strokeWidth="2.2" strokeLinecap="round" />
          {/* Cute face */}
          <circle cx="20.5" cy="29.5" r="1.45" fill={INK} />
          <circle cx="27.5" cy="29.5" r="1.45" fill={INK} />
          <path d="M22.6 32.1 Q24 33.7 25.4 32.1" stroke={INK} strokeWidth="1.7" strokeLinecap="round" fill="none" />
          <ellipse cx="18.2" cy="31.8" rx="1.8" ry="1.05" fill="#f29b8e" opacity="0.72" />
          <ellipse cx="29.8" cy="31.8" rx="1.8" ry="1.05" fill="#f29b8e" opacity="0.72" />
        </g>
      );

    case 'stein':
      return (
        <g>
          {/* Tiny moss sprout growing on top of the pet rock */}
          <path
            d="M28 15.5 C27 11.5 30 8.5 33 10.2 C33.2 13 31 15 28 15.5 Z"
            fill="#9ac962"
            stroke={INK}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path
            d="M27.5 15.5 C25 12 21.8 10.8 20.5 13 C22 15.2 24.8 16 27.5 15.5 Z"
            fill="#b8dc7a"
            stroke={INK}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          {/* Cozy rounded river pebble */}
          <path
            d="M10.5 31.5 C9.5 23.5 14.5 15.5 24 15 C33.2 14.5 38.8 22 38.2 30.8 C37.6 37.2 32.5 39.2 24 39.2 C15.8 39.2 11.2 36.8 10.5 31.5 Z"
            fill="#b7b3ac"
            stroke={INK}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Subtle stone highlight & pebble speckles */}
          <path d="M15 22.5 C17.5 19.2 21 18 24.5 18.2" stroke="#dedbd5" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="33" cy="25" r="1.2" fill="#928d85" />
          <circle cx="14.5" cy="33" r="1.3" fill="#928d85" />
          {/* Calm happy pet-rock face */}
          <circle cx="19.8" cy="27.5" r="1.5" fill={INK} />
          <circle cx="28.2" cy="27.5" r="1.5" fill={INK} />
          <path d="M22.4 30.2 Q24 31.9 25.6 30.2" stroke={INK} strokeWidth="1.7" strokeLinecap="round" fill="none" />
          <ellipse cx="17.2" cy="29.8" rx="1.9" ry="1.1" fill="#e9a39b" opacity="0.65" />
          <ellipse cx="30.8" cy="29.8" rx="1.9" ry="1.1" fill="#e9a39b" opacity="0.65" />
        </g>
      );

    case 'otter':
      return (
        <g>
          {/* Round otter ears */}
          <circle cx="12.5" cy="17.5" r="4.5" fill="#9c6b49" stroke={INK} strokeWidth="2.3" />
          <circle cx="35.5" cy="17.5" r="4.5" fill="#9c6b49" stroke={INK} strokeWidth="2.3" />
          <circle cx="12.5" cy="17.5" r="2" fill="#d9b493" />
          <circle cx="35.5" cy="17.5" r="2" fill="#d9b493" />
          {/* Plump round otter head */}
          <ellipse cx="24" cy="25.5" rx="14.2" ry="12.6" fill="#a97652" stroke={INK} strokeWidth="2.4" />
          {/* Lighter cream face & muzzle */}
          <ellipse cx="24" cy="28.8" rx="9.5" ry="6.8" fill="#f3dfc2" />
          {/* Little cute paws peeking up at bottom */}
          <ellipse cx="16.5" cy="37.2" rx="3.4" ry="2.4" fill="#8e5f3f" stroke={INK} strokeWidth="2" />
          <ellipse cx="31.5" cy="37.2" rx="3.4" ry="2.4" fill="#8e5f3f" stroke={INK} strokeWidth="2" />
          {/* Eyes */}
          <circle cx="18.6" cy="23.5" r="1.65" fill={INK} />
          <circle cx="29.4" cy="23.5" r="1.65" fill={INK} />
          {/* Classic triangular-oval dark otter nose */}
          <ellipse cx="24" cy="26.5" rx="2.7" ry="1.9" fill={INK} />
          {/* Happy otter 'w' mouth */}
          <path d="M21 29.8 Q22.5 31.4 24 29.6 Q25.5 31.4 27 29.8" stroke={INK} strokeWidth="1.6" strokeLinecap="round" fill="none" />
          {/* Whiskers */}
          <line x1="11.5" y1="26.5" x2="15.8" y2="27.2" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
          <line x1="11.8" y1="29.5" x2="15.8" y2="29.2" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
          <line x1="36.5" y1="26.5" x2="32.2" y2="27.2" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
          <line x1="36.2" y1="29.5" x2="32.2" y2="29.2" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
        </g>
      );

    case 'erdbeere':
      return (
        <g>
          {/* Berry body */}
          <path
            d="M24 39.5 C16 37.5 11.5 29.5 12 22 C12.4 16 17.2 13 24 13 C30.8 13 35.6 16 36 22 C36.5 29.5 32 37.5 24 39.5 Z"
            fill="#e95c63"
            stroke={INK}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Leafy crown */}
          <path
            d="M14.5 15.5 L19 13 L21.5 9.5 L24 12.5 L26.5 9.5 L29 13 L33.5 15.5 L29 18 L24 16 L19 18 Z"
            fill="#8ec356"
            stroke={INK}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Tiny yellow seeds */}
          <circle cx="17.5" cy="22.5" r="1" fill="#ffe794" />
          <circle cx="30.5" cy="22.5" r="1" fill="#ffe794" />
          <circle cx="24" cy="20.5" r="1" fill="#ffe794" />
          <circle cx="18.5" cy="31.5" r="1" fill="#ffe794" />
          <circle cx="29.5" cy="31.5" r="1" fill="#ffe794" />
          {/* Cute face */}
          <circle cx="20.5" cy="26.2" r="1.45" fill={INK} />
          <circle cx="27.5" cy="26.2" r="1.45" fill={INK} />
          <path d="M22.5 28.8 Q24 30.4 25.5 28.8" stroke={INK} strokeWidth="1.6" strokeLinecap="round" fill="none" />
        </g>
      );

    case 'avocado':
      return (
        <g>
          {/* Dark green outer rind */}
          <path
            d="M24 9.5 C29.5 9.5 32 14.5 33.4 20 C34.8 25.4 36.2 28.2 35.6 32.5 C34.8 37.5 30.2 40.5 24 40.5 C17.8 40.5 13.2 37.5 12.4 32.5 C11.8 28.2 13.2 25.4 14.6 20 C16 14.5 18.5 9.5 24 9.5 Z"
            fill="#608f45"
            stroke={INK}
            strokeWidth="2.4"
          />
          {/* Creamy light-green flesh */}
          <path
            d="M24 12.5 C28.2 12.5 30.1 16.5 31.1 21 C32.2 25.5 33.2 28.2 32.8 31.6 C32.2 35.6 28.6 37.8 24 37.8 C19.4 37.8 15.8 35.6 15.2 31.6 C14.8 28.2 15.8 25.5 16.9 21 C17.9 16.5 19.8 12.5 24 12.5 Z"
            fill="#d4e787"
          />
          {/* Smiling brown pit */}
          <circle cx="24" cy="29.5" r="6.4" fill="#a86d46" stroke={INK} strokeWidth="2.1" />
          <circle cx="22" cy="28.8" r="1.2" fill={INK} />
          <circle cx="26" cy="28.8" r="1.2" fill={INK} />
          <path d="M22.9 31.2 Q24 32.4 25.1 31.2" stroke={INK} strokeWidth="1.5" strokeLinecap="round" fill="none" />
        </g>
      );

    case 'kirschen':
      return (
        <g>
          {/* Twin stems */}
          <path d="M17.5 26 C18 17 22.5 12.5 27 10.5" stroke={INK} strokeWidth="2.3" strokeLinecap="round" fill="none" />
          <path d="M31.5 28 C31.5 20 29.5 14 27 10.5" stroke={INK} strokeWidth="2.3" strokeLinecap="round" fill="none" />
          {/* Leaf */}
          <path
            d="M27 10.5 C31.5 7.5 37 9.5 36.5 13.5 C33 15 29 13.5 27 10.5 Z"
            fill="#93c65a"
            stroke={INK}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Left cherry */}
          <circle cx="16.8" cy="31.5" r="7.5" fill="#de4d5b" stroke={INK} strokeWidth="2.3" />
          <circle cx="14.2" cy="28.8" r="1.7" fill="#ffd2d7" />
          {/* Right cherry */}
          <circle cx="31.2" cy="33" r="7.5" fill="#ea5f6b" stroke={INK} strokeWidth="2.3" />
          <circle cx="28.6" cy="30.2" r="1.7" fill="#ffd2d7" />
          {/* Tiny smiles */}
          <circle cx="15.2" cy="32.2" r="1" fill={INK} />
          <circle cx="18.6" cy="32.2" r="1" fill={INK} />
          <path d="M16.1 34.1 Q16.9 35 17.7 34.1" stroke={INK} strokeWidth="1.3" strokeLinecap="round" fill="none" />
          <circle cx="29.6" cy="33.6" r="1" fill={INK} />
          <circle cx="33" cy="33.6" r="1" fill={INK} />
          <path d="M30.5 35.5 Q31.3 36.4 32.1 35.5" stroke={INK} strokeWidth="1.3" strokeLinecap="round" fill="none" />
        </g>
      );

    case 'zitrone':
      return (
        <g>
          <path
            d="M27 13 C29.5 8 35.5 8.2 36.5 11.8 C33.5 14.2 29.8 14.2 27 13 Z"
            fill="#91c359"
            stroke={INK}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M9.5 26 C11 21 16 14 24 14 C32 14 37 21 38.5 26 C37 31 32 37.5 24 37.5 C16 37.5 11 31 9.5 26 Z"
            fill="#fae067"
            stroke={INK}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <circle cx="20.2" cy="25.5" r="1.5" fill={INK} />
          <circle cx="27.8" cy="25.5" r="1.5" fill={INK} />
          <path d="M22.2 28.5 Q24 30.5 25.8 28.5" stroke={INK} strokeWidth="1.7" strokeLinecap="round" fill="none" />
          <ellipse cx="17.5" cy="27.8" rx="1.9" ry="1.1" fill="#f3a67b" opacity="0.65" />
          <ellipse cx="30.5" cy="27.8" rx="1.9" ry="1.1" fill="#f3a67b" opacity="0.65" />
        </g>
      );

    case 'kaktus':
      return (
        <g>
          {/* Cactus arms */}
          <path
            d="M18 25 H14 C12.2 25 11 23.8 11 22 V18.5 C11 16.8 12.3 15.5 14 15.5 C15.7 15.5 17 16.8 17 18.5 V21 H18"
            fill="#8ac062"
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M30 23 H34 C35.8 23 37 21.8 37 20 V17 C37 15.3 35.7 14 34 14 C32.3 14 31 15.3 31 17 V19 H30"
            fill="#8ac062"
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Main cactus body */}
          <rect x="17.5" y="11.5" width="13" height="20" rx="6.5" fill="#9bd06f" stroke={INK} strokeWidth="2.3" />
          {/* Little pink blossom on top */}
          <circle cx="24" cy="10.5" r="3.2" fill="#f59ab0" stroke={INK} strokeWidth="1.8" />
          <circle cx="24" cy="10.5" r="1.1" fill="#ffe47a" />
          {/* Terracotta pot */}
          <path d="M15.5 31.5 H32.5 L30.6 40.2 H17.4 Z" fill="#d67d59" stroke={INK} strokeWidth="2.3" strokeLinejoin="round" />
          <rect x="14" y="29" width="20" height="4.2" rx="1.8" fill="#e5926e" stroke={INK} strokeWidth="2.2" />
          {/* Cute face */}
          <circle cx="21.5" cy="21.5" r="1.3" fill={INK} />
          <circle cx="26.5" cy="21.5" r="1.3" fill={INK} />
          <path d="M23 23.8 Q24 24.9 25 23.8" stroke={INK} strokeWidth="1.5" strokeLinecap="round" fill="none" />
        </g>
      );

    case 'eichel':
      return (
        <g>
          {/* Acorn nut */}
          <path
            d="M14 22 C14 32 18.5 38.5 24 40.5 C29.5 38.5 34 32 34 22 Z"
            fill="#d3965e"
            stroke={INK}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Stem */}
          <path d="M24 12 V8.5" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
          {/* Textured cap */}
          <path
            d="M11 22 C11 15 16.5 11.5 24 11.5 C31.5 11.5 37 15 37 22 C31 23.8 17 23.8 11 22 Z"
            fill="#8b593c"
            stroke={INK}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M18 13 L21 21.5 M24 12 L24 22 M30 13 L27 21.5" stroke="#6c4129" strokeWidth="1.4" strokeLinecap="round" />
          {/* Happy face */}
          <circle cx="20.6" cy="28.8" r="1.4" fill={INK} />
          <circle cx="27.4" cy="28.8" r="1.4" fill={INK} />
          <path d="M22.6 31.3 Q24 32.8 25.4 31.3" stroke={INK} strokeWidth="1.6" strokeLinecap="round" fill="none" />
        </g>
      );

    case 'frosch':
      return (
        <g>
          {/* Perched frog eyes */}
          <circle cx="15.5" cy="16.5" r="5.5" fill="#9dd069" stroke={INK} strokeWidth="2.3" />
          <circle cx="32.5" cy="16.5" r="5.5" fill="#9dd069" stroke={INK} strokeWidth="2.3" />
          {/* Round chubby frog head */}
          <ellipse cx="24" cy="27.5" rx="15" ry="11.2" fill="#9dd069" stroke={INK} strokeWidth="2.4" />
          {/* Cream belly/chin */}
          <ellipse cx="24" cy="32.2" rx="9.5" ry="4.5" fill="#e6f4c3" />
          {/* Pupils */}
          <circle cx="15.5" cy="16.5" r="2.2" fill={INK} />
          <circle cx="32.5" cy="16.5" r="2.2" fill={INK} />
          <circle cx="14.8" cy="15.7" r="0.8" fill="#ffffff" />
          <circle cx="31.8" cy="15.7" r="0.8" fill="#ffffff" />
          {/* Wide happy frog smile & rosy cheeks */}
          <path d="M18.5 26.8 Q24 31 29.5 26.8" stroke={INK} strokeWidth="2" strokeLinecap="round" fill="none" />
          <ellipse cx="14.5" cy="26.5" rx="2.4" ry="1.4" fill="#f39e96" opacity="0.75" />
          <ellipse cx="33.5" cy="26.5" rx="2.4" ry="1.4" fill="#f39e96" opacity="0.75" />
        </g>
      );

    case 'fuchs':
      return (
        <g>
          {/* Pointy ears */}
          <path d="M12 22 L11.5 10.5 L20.5 16.5 Z" fill="#e57d46" stroke={INK} strokeWidth="2.3" strokeLinejoin="round" />
          <path d="M36 22 L36.5 10.5 L27.5 16.5 Z" fill="#e57d46" stroke={INK} strokeWidth="2.3" strokeLinejoin="round" />
          <path d="M13.5 18.5 L13.5 13.5 L17.8 16.5 Z" fill="#fce8cf" />
          <path d="M34.5 18.5 L34.5 13.5 L30.2 16.5 Z" fill="#fce8cf" />
          {/* Fox face */}
          <path
            d="M10.5 25 C10.5 18 16.5 15 24 15 C31.5 15 37.5 18 37.5 25 C37.5 32 30 38.5 24 39.2 C18 38.5 10.5 32 10.5 25 Z"
            fill="#e9844c"
            stroke={INK}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Cream cheeks */}
          <path d="M11.5 27.5 C15 26.5 19.5 28.5 24 38.2 C17.8 37.5 12.2 32.5 11.5 27.5 Z" fill="#fff4e3" />
          <path d="M36.5 27.5 C33 26.5 28.5 28.5 24 38.2 C30.2 37.5 35.8 32.5 36.5 27.5 Z" fill="#fff4e3" />
          {/* Eyes & little button nose */}
          <circle cx="18.2" cy="25" r="1.6" fill={INK} />
          <circle cx="29.8" cy="25" r="1.6" fill={INK} />
          <ellipse cx="24" cy="30.5" rx="2.3" ry="1.7" fill={INK} />
        </g>
      );

    case 'katze':
      return (
        <g>
          {/* Cat ears */}
          <path d="M12.5 21 L13 11.5 L20.5 16.5 Z" fill="#f2bc7d" stroke={INK} strokeWidth="2.3" strokeLinejoin="round" />
          <path d="M35.5 21 L35 11.5 L27.5 16.5 Z" fill="#f2bc7d" stroke={INK} strokeWidth="2.3" strokeLinejoin="round" />
          {/* Chubby round cat face */}
          <ellipse cx="24" cy="26.5" rx="14" ry="12" fill="#f6c78c" stroke={INK} strokeWidth="2.4" />
          {/* Tabby forehead stripes */}
          <path d="M24 15.2 V18.8 M20.5 15.8 L21.4 18.8 M27.5 15.8 L26.6 18.8" stroke="#c88649" strokeWidth="1.9" strokeLinecap="round" />
          {/* Eyes, pink nose & cat smile */}
          <circle cx="18.5" cy="25.5" r="1.65" fill={INK} />
          <circle cx="29.5" cy="25.5" r="1.65" fill={INK} />
          <polygon points="24,29.3 22.3,27.5 25.7,27.5" fill="#e9848c" />
          <path d="M21 30.8 Q22.5 32.4 24 30.6 Q25.5 32.4 27 30.8" stroke={INK} strokeWidth="1.6" strokeLinecap="round" fill="none" />
          {/* Whiskers */}
          <line x1="8.5" y1="26" x2="14" y2="27" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
          <line x1="9" y1="29.5" x2="14" y2="29" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
          <line x1="39.5" y1="26" x2="34" y2="27" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
          <line x1="39" y1="29.5" x2="34" y2="29" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
        </g>
      );

    case 'ente':
      return (
        <g>
          {/* Cute tuft on head */}
          <path d="M23 12 C21.5 8.5 25.5 8 26.5 11.5" stroke={INK} strokeWidth="2.2" strokeLinecap="round" fill="none" />
          {/* Plump duckling head/body */}
          <circle cx="24" cy="25.5" r="13.5" fill="#fae06e" stroke={INK} strokeWidth="2.4" />
          {/* Eyes */}
          <circle cx="18.5" cy="23.5" r="1.7" fill={INK} />
          <circle cx="29.5" cy="23.5" r="1.7" fill={INK} />
          {/* Rosy cheeks */}
          <ellipse cx="14.8" cy="26.8" rx="2.1" ry="1.2" fill="#f39c88" opacity="0.7" />
          <ellipse cx="33.2" cy="26.8" rx="2.1" ry="1.2" fill="#f39c88" opacity="0.7" />
          {/* Orange duck bill */}
          <ellipse cx="24" cy="28.2" rx="5.2" ry="3.1" fill="#f08f43" stroke={INK} strokeWidth="2" />
          <path d="M20.5 28.4 Q24 29.8 27.5 28.4" stroke={INK} strokeWidth="1.4" strokeLinecap="round" fill="none" />
        </g>
      );

    case 'biene':
      return (
        <g>
          {/* Cute translucent wings */}
          <ellipse cx="19" cy="15.5" rx="5" ry="6.2" transform="rotate(-18 19 15.5)" fill="#eef9ff" stroke={INK} strokeWidth="2.1" />
          <ellipse cx="29" cy="15.5" rx="5" ry="6.2" transform="rotate(18 29 15.5)" fill="#eef9ff" stroke={INK} strokeWidth="2.1" />
          {/* Chubby oval bee body */}
          <ellipse cx="24" cy="27" rx="13.5" ry="10.2" fill="#f9d862" stroke={INK} strokeWidth="2.4" />
          {/* Bee stripes */}
          <path d="M22.5 17 V37 M28.5 18 V36" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
          {/* Little stinger */}
          <path d="M37.5 27 L40.5 27" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          {/* Cute face on left side */}
          <circle cx="15.5" cy="25.8" r="1.6" fill={INK} />
          <path d="M14.2 29.2 Q16 30.8 17.8 29.2" stroke={INK} strokeWidth="1.6" strokeLinecap="round" fill="none" />
          <ellipse cx="17.8" cy="27.8" rx="1.6" ry="1" fill="#f2978d" opacity="0.75" />
        </g>
      );

    case 'axolotl':
      return (
        <g>
          {/* Feathery pink gill frills on left & right */}
          <path d="M11 21 L6.5 17.5 M10 25 L5.5 24.5 M11 29 L7 31.5" stroke="#e86f99" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M37 21 L41.5 17.5 M38 25 L42.5 24.5 M37 29 L41 31.5" stroke="#e86f99" strokeWidth="3.2" strokeLinecap="round" />
          {/* Round pastel pink head */}
          <ellipse cx="24" cy="25.5" rx="13.5" ry="11.5" fill="#fbc6d8" stroke={INK} strokeWidth="2.4" />
          {/* Wide derpy-cute axolotl smile */}
          <circle cx="18.2" cy="24" r="1.75" fill={INK} />
          <circle cx="29.8" cy="24" r="1.75" fill={INK} />
          <path d="M18.5 28.5 Q24 32.2 29.5 28.5" stroke={INK} strokeWidth="1.9" strokeLinecap="round" fill="none" />
          <ellipse cx="15" cy="27.2" rx="2" ry="1.2" fill="#f082a4" opacity="0.65" />
          <ellipse cx="33" cy="27.2" rx="2" ry="1.2" fill="#f082a4" opacity="0.65" />
        </g>
      );

    case 'bohne':
      return (
        <g>
          {/* Signature Focus-Friend sprout on top */}
          <path d="M24 14 V10" stroke={INK} strokeWidth="2" strokeLinecap="round" />
          <path d="M24 11 C21.5 7 17.5 7.5 18 10.5 C19.8 12.2 22.5 12 24 11 Z" fill="#b4db75" stroke={INK} strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M24 11 C26.5 6.8 30.5 7.3 30 10.3 C28.2 12 25.5 12 24 11 Z" fill="#8ec05a" stroke={INK} strokeWidth="1.9" strokeLinejoin="round" />
          {/* Little round legs */}
          <path d="M19.5 36 V40.2 M28.5 36 V40.2" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          {/* Cozy pinto bean body */}
          <rect x="14.5" y="13.5" width="19" height="24.5" rx="9.5" fill="#b9785c" stroke={INK} strokeWidth="2.4" />
          {/* Cute tiny bean face */}
          <circle cx="20.8" cy="23" r="1.5" fill={INK} />
          <circle cx="27.2" cy="23" r="1.5" fill={INK} />
          <path d="M22.6 25.4 Q24 27 25.4 25.4" stroke={INK} strokeWidth="1.7" strokeLinecap="round" fill="none" />
          <ellipse cx="18.4" cy="25" rx="1.7" ry="1" fill="#e89a8d" opacity="0.65" />
          <ellipse cx="29.6" cy="25" rx="1.7" ry="1" fill="#e89a8d" opacity="0.65" />
        </g>
      );

    case 'wolke':
      return (
        <g>
          <path
            d="M14 34 H34 C37.8 34 40 31.4 40 28.2 C40 25 37.6 22.7 34.6 22.5 C34.2 17 29.8 13 24.2 13 C19.4 13 15.6 16.2 14.6 20.6 C10.8 21.2 8.2 24.2 8.2 27.8 C8.2 31.4 10.8 34 14 34 Z"
            fill="#ffffff"
            stroke={INK}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <circle cx="20" cy="25" r="1.5" fill={INK} />
          <circle cx="28" cy="25" r="1.5" fill={INK} />
          <path d="M22.4 27.6 Q24 29.3 25.6 27.6" stroke={INK} strokeWidth="1.6" strokeLinecap="round" fill="none" />
          <ellipse cx="17.2" cy="27.5" rx="2" ry="1.1" fill="#f7b2ba" opacity="0.8" />
          <ellipse cx="30.8" cy="27.5" rx="2" ry="1.1" fill="#f7b2ba" opacity="0.8" />
        </g>
      );

    case 'teetasse':
      return (
        <g>
          {/* Rising steam */}
          <path d="M18.5 16 C16.5 13.5 20.5 11.5 18.5 9" stroke={INK} strokeWidth="1.8" strokeLinecap="round" fill="none" />
          <path d="M25.5 16 C23.5 13.5 27.5 11.5 25.5 9" stroke={INK} strokeWidth="1.8" strokeLinecap="round" fill="none" />
          {/* Handle */}
          <path d="M32 23 C37.5 23 38 33 32 33" stroke={INK} strokeWidth="2.6" fill="none" strokeLinecap="round" />
          {/* Cozy mug */}
          <rect x="11" y="19" width="22" height="19.5" rx="5.5" fill="#9cd8e3" stroke={INK} strokeWidth="2.4" />
          {/* Little heart on mug */}
          <path
            d="M22 33 C22 33 17.5 30.2 17.5 27.3 C17.5 25.8 18.7 24.7 20 24.7 C20.9 24.7 21.6 25.2 22 25.9 C22.4 25.2 23.1 24.7 24 24.7 C25.3 24.7 26.5 25.8 26.5 27.3 C26.5 30.2 22 33 22 33 Z"
            fill="#ef8982"
            stroke={INK}
            strokeWidth="1.5"
          />
        </g>
      );

    case 'geist':
      return (
        <g>
          <path
            d="M12.5 36.5 V23 C12.5 15.8 17.6 10.5 24 10.5 C30.4 10.5 35.5 15.8 35.5 23 V36.5 L31.5 33.8 L27.8 36.8 L24 33.8 L20.2 36.8 L16.5 33.8 Z"
            fill="#fffdf8"
            stroke={INK}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <circle cx="19.8" cy="22.8" r="1.8" fill={INK} />
          <circle cx="28.2" cy="22.8" r="1.8" fill={INK} />
          <ellipse cx="24" cy="26.5" rx="1.6" ry="2" fill={INK} />
          <ellipse cx="16.8" cy="25.5" rx="2" ry="1.15" fill="#f7adb6" opacity="0.8" />
          <ellipse cx="31.2" cy="25.5" rx="2" ry="1.15" fill="#f7adb6" opacity="0.8" />
        </g>
      );

    case 'sonne':
      return (
        <g>
          {/* Stubby hand-drawn sun rays */}
          <line x1="24" y1="7" x2="24" y2="10.5" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          <line x1="24" y1="37.5" x2="24" y2="41" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          <line x1="7" y1="24" x2="10.5" y2="24" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          <line x1="37.5" y1="24" x2="41" y2="24" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          <line x1="12" y1="12" x2="14.5" y2="14.5" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          <line x1="33.5" y1="33.5" x2="36" y2="36" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          <line x1="36" y1="12" x2="33.5" y2="14.5" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          <line x1="14.5" y1="33.5" x2="12" y2="36" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          {/* Warm sun disk */}
          <circle cx="24" cy="24" r="10.5" fill="#fad85d" stroke={INK} strokeWidth="2.4" />
          <circle cx="20.6" cy="23.2" r="1.45" fill={INK} />
          <circle cx="27.4" cy="23.2" r="1.45" fill={INK} />
          <path d="M22.2 26.2 Q24 28.2 25.8 26.2" stroke={INK} strokeWidth="1.6" strokeLinecap="round" fill="none" />
        </g>
      );

    case 'croissant':
      return (
        <g>
          {/* Cozy flaky golden croissant */}
          <path
            d="M10 31.5 C9 23.5 15 15.5 24 15.5 C33 15.5 39 23.5 38 31.5 C36.5 34.5 32.5 34.5 30.5 31.5 C28.5 29 19.5 29 17.5 31.5 C15.5 34.5 11.5 34.5 10 31.5 Z"
            fill="#edb15c"
            stroke={INK}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Segment fold lines */}
          <path d="M18 16.8 C17 21 16.5 25.5 17.5 30.5" stroke={INK} strokeWidth="2" strokeLinecap="round" fill="none" />
          <path d="M30 16.8 C31 21 31.5 25.5 30.5 30.5" stroke={INK} strokeWidth="2" strokeLinecap="round" fill="none" />
          {/* Happy eyes & smile in the center puff */}
          <circle cx="21.6" cy="22.8" r="1.35" fill={INK} />
          <circle cx="26.4" cy="22.8" r="1.35" fill={INK} />
          <path d="M22.8 25.2 Q24 26.6 25.2 25.2" stroke={INK} strokeWidth="1.5" strokeLinecap="round" fill="none" />
        </g>
      );
  }
}

export const CozyAvatar: React.FC<CozyAvatarProps> = ({
  avatarId,
  fallbackName = '?',
  fallbackColor = '#94a3b8',
  resolvedTheme = 'light',
  size = 36,
  className = '',
  title,
}) => {
  const def = avatarId ? COZY_AVATAR_MAP.get(avatarId) : undefined;
  const ringColor = resolvedTheme === 'dark' ? '#966b58' : '#582b27';

  if (!def) {
    const initial = fallbackName.trim().slice(0, 1).toUpperCase() || '?';
    return (
      <span
        className={`cozy-avatar-fallback ${className}`.trim()}
        title={title ?? fallbackName}
        style={{
          width: size,
          height: size,
          fontSize: Math.max(11, Math.round(size * 0.44)),
          backgroundColor: fallbackColor,
          borderColor: ringColor,
        }}
        aria-hidden={!title}
      >
        {initial}
      </span>
    );
  }

  const bg = resolvedTheme === 'dark' ? def.bgDark : def.bgLight;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      className={`cozy-avatar-svg ${className}`.trim()}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={!title}
    >
      <circle
        cx="24"
        cy="24"
        r="22"
        fill={bg}
        stroke={ringColor}
        strokeWidth="2.8"
      />
      {renderAvatarArtwork(def.id)}
    </svg>
  );
};
