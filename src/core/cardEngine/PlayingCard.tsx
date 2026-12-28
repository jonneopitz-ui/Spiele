import React, { useId } from 'react';
import type { DesignStyle } from '../cozyTheme';
import { useDesign } from '../designContext';
import { renderDalmutiBack, renderDalmutiFront } from './decks/dalmutiArt';
import { renderFlip7Back, renderFlip7Front } from './decks/flip7Art';
import { renderGermanDeckBack, renderGermanDeckFront } from './decks/germanDeckArt';
import {
  renderSevenWondersBack,
  renderSevenWondersFront,
} from './decks/sevenWondersArt';
import { renderWizardBack, renderWizardFront } from './decks/wizardArt';
import { getCardShellPalette, type CardShellPalette } from './themePalette';
import type { CardSize, PlayingCardSpec } from './types';

interface PlayingCardProps {
  card: PlayingCardSpec;
  faceDown?: boolean;
  size?: CardSize;
  selected?: boolean;
  playable?: boolean;
  disabled?: boolean;
  highlighted?: boolean;
  /** Optional override for design previews */
  designStyleOverride?: DesignStyle;
  resolvedThemeOverride?: 'dark' | 'light';
  onClick?: () => void;
  className?: string;
  ariaLabel?: string;
}

/** Option A: App-theme signature outer corner ornaments (never covers card info!) */
function renderThemeFrameOrnament(shell: CardShellPalette): React.ReactNode {
  if (shell.ornamentStyle === 'steampunk') {
    return (
      <g pointerEvents="none">
        {/* 4 Brass Corner Rivets */}
        <circle cx="8" cy="8" r="2.5" fill={shell.border} stroke="#3a2010" strokeWidth="0.9" />
        <circle cx="112" cy="8" r="2.5" fill={shell.border} stroke="#3a2010" strokeWidth="0.9" />
        <circle cx="8" cy="164" r="2.5" fill={shell.border} stroke="#3a2010" strokeWidth="0.9" />
        <circle cx="112" cy="164" r="2.5" fill={shell.border} stroke="#3a2010" strokeWidth="0.9" />
      </g>
    );
  }
  if (shell.ornamentStyle === 'hextech') {
    return (
      <g pointerEvents="none" opacity="0.92">
        {/* Piltover Arcane Cyan Corner Chevrons */}
        <path
          d="M6 17 V6 H17 M103 6 H114 V17 M6 155 V166 H17 M103 166 H114 V155"
          stroke={shell.ornament}
          strokeWidth="2.1"
          strokeLinecap="round"
        />
      </g>
    );
  }
  if (shell.ornamentStyle === 'cyberpunk') {
    return (
      <g pointerEvents="none" opacity="0.95">
        {/* Crisp Neon HUD Corner Brackets */}
        <path
          d="M5 19 V5 H19 M101 5 H115 V19 M5 153 V167 H19 M101 167 H115 V153"
          stroke={shell.ornament}
          strokeWidth="2.3"
          strokeLinecap="square"
        />
      </g>
    );
  }
  if (shell.ornamentStyle === 'cozy') {
    return (
      <rect
        x="5.5"
        y="5.5"
        width="109"
        height="161"
        rx={Math.max(6, shell.radius - 3)}
        fill="none"
        stroke={shell.ornament}
        strokeWidth="1.2"
        strokeDasharray="4 3"
        opacity="0.65"
        pointerEvents="none"
      />
    );
  }
  return null;
}

export const PlayingCard: React.FC<PlayingCardProps> = ({
  card,
  faceDown = false,
  size = 'md',
  selected = false,
  playable = false,
  disabled = false,
  highlighted = false,
  designStyleOverride,
  resolvedThemeOverride,
  onClick,
  className = '',
  ariaLabel,
}) => {
  const ctx = useDesign();
  const designStyle = designStyleOverride ?? ctx.designStyle;
  const resolvedTheme = resolvedThemeOverride ?? ctx.resolvedTheme;
  const shell = getCardShellPalette(designStyle, resolvedTheme);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const texId = `sb-tex-${uid}`;

  const classes = [
    'sb-playing-card',
    `sb-card-${size}`,
    `sb-card-theme-${designStyle}`,
    faceDown ? 'is-facedown' : 'is-faceup',
    selected ? 'is-selected' : '',
    playable ? 'is-playable' : '',
    disabled ? 'is-disabled' : '',
    highlighted ? 'is-highlighted' : '',
    onClick && !disabled ? 'is-interactive' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const svgContent = (
    <svg
      viewBox="0 0 120 172"
      className="sb-playing-card-svg"
      fill="none"
      aria-hidden={Boolean(ariaLabel)}
    >
      <defs>
        {/* Ultra-light tactile paper/linen/HUD structure (low opacity so legibility stays 100% crisp) */}
        <pattern
          id={texId}
          width="8"
          height="8"
          patternUnits="userSpaceOnUse"
        >
          {shell.ornamentStyle === 'cyberpunk' ? (
            <line
              x1="0"
              y1="4"
              x2="8"
              y2="4"
              stroke={shell.textureInk}
              strokeWidth="0.7"
              opacity={shell.textureOpacity}
            />
          ) : (
            <g stroke={shell.textureInk} strokeWidth="0.6" opacity={shell.textureOpacity}>
              <line x1="0" y1="0" x2="8" y2="8" />
              <line x1="8" y1="0" x2="0" y2="8" />
            </g>
          )}
        </pattern>
      </defs>

      {faceDown ? (
        <g>
          <rect
            x="2"
            y="2"
            width="116"
            height="168"
            rx={shell.radius}
            fill={shell.backBg}
            stroke={shell.border}
            strokeWidth={shell.borderWidth}
          />
          <rect
            x="8"
            y="8"
            width="104"
            height="156"
            rx={Math.max(4, shell.radius - 4)}
            fill={shell.backAccent}
            stroke={shell.backInk}
            strokeWidth="1.2"
            opacity="0.92"
          />
          {card.deck === 'flip7' && renderFlip7Back(card, shell)}
          {card.deck === 'dalmuti' && renderDalmutiBack(shell)}
          {card.deck === 'wizard' && renderWizardBack(shell)}
          {card.deck === 'german' && renderGermanDeckBack(shell)}
          {card.deck === 'seven-wonders' && renderSevenWondersBack(card, shell)}
          {renderThemeFrameOrnament(shell)}
        </g>
      ) : (
        <g>
          {/* Card Paper Stock */}
          <rect
            x="2"
            y="2"
            width="116"
            height="168"
            rx={shell.radius}
            fill={shell.paperBg}
            stroke={selected || highlighted ? shell.accent : shell.border}
            strokeWidth={
              selected || highlighted
                ? shell.borderWidth + 1
                : shell.borderWidth
            }
          />

          {/* Original-Faithful Deck Artwork */}
          {card.deck === 'flip7' && renderFlip7Front(card, shell)}
          {card.deck === 'dalmuti' && renderDalmutiFront(card, shell)}
          {card.deck === 'wizard' && renderWizardFront(card, shell)}
          {card.deck === 'german' && renderGermanDeckFront(card, shell)}
          {card.deck === 'seven-wonders' &&
            renderSevenWondersFront(card, shell)}

          {/* Subtle Tactile Paper / Linen Texture Overlay */}
          <rect
            x="3"
            y="3"
            width="114"
            height="166"
            rx={Math.max(4, shell.radius - 1)}
            fill={`url(#${texId})`}
            pointerEvents="none"
          />

          {/* Gentle Dark-Mode Paper Dimming Wash (keeps colors authentic without glare!) */}
          {shell.darkDimOpacity > 0 && (
            <rect
              x="3"
              y="3"
              width="114"
              height="166"
              rx={Math.max(4, shell.radius - 1)}
              fill="#111827"
              opacity={shell.darkDimOpacity}
              pointerEvents="none"
            />
          )}

          {/* Option A: Theme-Specific Corner Frame Ornaments */}
          {renderThemeFrameOrnament(shell)}
        </g>
      )}
    </svg>
  );

  if (onClick) {
    return (
      <button
        type="button"
        className={classes}
        disabled={disabled}
        onClick={onClick}
        aria-label={ariaLabel}
        aria-pressed={selected}
      >
        {svgContent}
      </button>
    );
  }

  return (
    <div className={classes} aria-label={ariaLabel}>
      {svgContent}
    </div>
  );
};
