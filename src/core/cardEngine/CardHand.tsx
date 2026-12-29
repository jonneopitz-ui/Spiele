import React, { useState } from 'react';
import { Check, Eye, EyeOff, Hand } from 'lucide-react';
import { PlayingCard } from './PlayingCard';
import type { CardSize, PlayingCardSpec } from './types';

interface CardHandProps {
  cards: PlayingCardSpec[];
  /** Optional subset of card IDs that are currently legal to play (all playable if omitted) */
  playableIds?: string[];
  /** Currently selected card IDs (supports single-card or multi-card selection like Dalmuti sets!) */
  selectedIds?: string[];
  /** Called when a card is tapped */
  onToggleSelect?: (cardId: string) => void;
  /** Optional primary action button shown above the hand when >= 1 card is selected */
  confirmLabel?: string;
  onConfirmPlay?: (selectedIds: string[]) => void;
  disabled?: boolean;
  size?: CardSize;
  /** 'card' = boxed container (Settings showcase), 'table' = borderless floating hand docked on tabletop */
  variant?: 'card' | 'table';
  /** Forces all cards in hand to stay face-down (e.g. Wizard Round 1 "Hellsehen" forehead round) */
  forceFaceDown?: boolean;
  /** Show 1-click privacy toggle to hide all cards face-down on trains/couches */
  allowPrivacyHide?: boolean;
  label?: string;
}

export const CardHand: React.FC<CardHandProps> = ({
  cards,
  playableIds,
  selectedIds = [],
  onToggleSelect,
  confirmLabel = 'Karte spielen',
  onConfirmPlay,
  disabled = false,
  size = 'md',
  variant = 'card',
  forceFaceDown = false,
  allowPrivacyHide = true,
  label = 'Deine Handkarten',
}) => {
  const [hidden, setHidden] = useState(false);

  const playableSet = playableIds ? new Set(playableIds) : null;
  const selectedSet = new Set(selectedIds);
  const count = cards.length;
  const isTable = variant === 'table';

  // Slightly looser overlap on wide tabletop fans so every card portrait shines!
  const overlapPx = isTable
    ? count <= 6
      ? -4
      : count <= 10
      ? -14
      : count <= 14
      ? -24
      : -30
    : count <= 4
    ? -6
    : count <= 7
    ? -18
    : count <= 11
    ? -28
    : -36;

  return (
    <div className={isTable ? 'sb-hand-table-dock' : 'sb-hand-shell stack-xs'}>
      {!isTable && (
        <div className="section-row-head">
          <span className="player-ident" style={{ gap: 6, fontSize: '0.82rem' }}>
            <Hand size={14} />
            <strong>
              {label} ({count})
            </strong>
          </span>

          <div className="row-actions" style={{ gap: 6 }}>
            {selectedIds.length > 0 && onConfirmPlay && !hidden && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                style={{ minHeight: 30, padding: '4px 10px' }}
                disabled={disabled}
                onClick={() => onConfirmPlay(selectedIds)}
              >
                <Check size={14} />
                <span>{confirmLabel}</span>
              </button>
            )}

            {allowPrivacyHide && !forceFaceDown && count > 0 && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ minHeight: 30, padding: '4px 9px' }}
                onClick={() => setHidden((h) => !h)}
                aria-label={hidden ? 'Handkarten zeigen' : 'Handkarten verdecken'}
              >
                {hidden ? <Eye size={14} /> : <EyeOff size={14} />}
                <span>{hidden ? 'Zeigen' : 'Verdecken'}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {count === 0 ? (
        <div className={isTable ? 'sb-hand-table-empty' : 'empty-box'}>
          Keine Karten auf der Hand.
        </div>
      ) : (
        <div
          className={`sb-hand-fan-scroll ${isTable ? 'is-table' : ''}`}
          role="list"
          aria-label={label}
        >
          <div className="sb-hand-fan-row">
            {cards.map((card, idx) => {
              const isSelected = !hidden && selectedSet.has(card.id);
              const isPlayable =
                !disabled &&
                !hidden &&
                (!playableSet || playableSet.has(card.id));
              const mid = (count - 1) / 2;
              const angle =
                count <= 2
                  ? 0
                  : Math.max(-9, Math.min(9, (idx - mid) * (isTable ? 1.5 : 2.2)));
              const arcY = Math.abs(idx - mid) * (count > 8 ? 0.9 : 1.7);

              return (
                <div
                  key={card.id}
                  role="listitem"
                  className={`sb-hand-fan-slot ${isSelected ? 'is-lifted' : ''}`}
                  style={{
                    marginLeft: idx === 0 ? 0 : overlapPx,
                    transform: isSelected
                      ? 'translateY(-15px) rotate(0deg) scale(1.06)'
                      : `translateY(${arcY.toFixed(1)}px) rotate(${angle.toFixed(1)}deg)`,
                    zIndex: isSelected ? 40 : idx + 1,
                  }}
                >
                  <PlayingCard
                    card={card}
                    faceDown={forceFaceDown || hidden}
                    size={size}
                    selected={isSelected}
                    playable={isPlayable && Boolean(onToggleSelect)}
                    disabled={disabled || (!isPlayable && !hidden)}
                    onClick={
                      hidden && !forceFaceDown
                        ? () => setHidden(false)
                        : onToggleSelect
                        ? () => onToggleSelect(card.id)
                        : undefined
                    }
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
