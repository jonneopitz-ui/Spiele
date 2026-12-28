import React from 'react';
import { Bomb, Crown } from 'lucide-react';
import { PlayingCard } from './PlayingCard';
import type { TableEdge, TrickPlayEntry } from './trickEngine';
import type { CardSize, PlayingCardSpec } from './types';

interface TrickArenaProps<TCard extends PlayingCardSpec = PlayingCardSpec> {
  entries: TrickPlayEntry<TCard>[];
  nameOf: (playerId: string) => string;
  seatEdges?: Record<string, TableEdge>;
  winnerPlayerId?: string | null;
  nullified?: boolean;
  emptyPrompt?: string;
  cardSize?: CardSize;
  /** Optional click handler on trick cards (e.g., Wizard Anniversary Hexe card swap!) */
  selectableCardIds?: string[];
  onSelectCard?: (cardId: string) => void;
}

export function TrickArena<TCard extends PlayingCardSpec = PlayingCardSpec>({
  entries,
  nameOf,
  seatEdges = {},
  winnerPlayerId = null,
  nullified = false,
  emptyPrompt = 'Erste Karte ausspielen…',
  cardSize = 'sm',
  selectableCardIds,
  onSelectCard,
}: TrickArenaProps<TCard>) {
  const selectableSet = selectableCardIds ? new Set(selectableCardIds) : null;

  if (entries.length === 0) {
    return (
      <div className="sb-trick-empty-pill">
        <span>{emptyPrompt}</span>
      </div>
    );
  }

  return (
    <div
      className={`sb-trick-arena ${nullified ? 'is-nullified' : ''}`}
      aria-label="Aktueller Stich"
    >
      <div className="sb-trick-cards-row">
        {entries.map((entry, idx) => {
          const edge = seatEdges[entry.playerId] ?? 'top';
          const isWinner = !nullified && winnerPlayerId === entry.playerId;
          const isSelectable = Boolean(
            onSelectCard && selectableSet?.has(entry.card.id)
          );
          const mid = (entries.length - 1) / 2;
          const rot = entries.length <= 2 ? 0 : (idx - mid) * 3.4;

          return (
            <div
              key={`${entry.playerId}-${entry.card.id}`}
              className={`sb-trick-slot from-${edge} ${
                isWinner ? 'is-winner' : ''
              }`}
              style={{
                zIndex: isWinner ? 25 : idx + 1,
              }}
            >
              <div
                className="sb-trick-card-tilt"
                style={{ transform: `rotate(${rot.toFixed(1)}deg)` }}
              >
                <PlayingCard
                  card={entry.card}
                  size={cardSize}
                  highlighted={isWinner || isSelectable}
                  playable={isSelectable}
                  disabled={Boolean(selectableSet && !isSelectable)}
                  onClick={
                    isSelectable && onSelectCard
                      ? () => onSelectCard(entry.card.id)
                      : undefined
                  }
                />
              </div>
              <div className="sb-trick-owner-tag">
                {isWinner && <Crown size={11} className="gold-icon" />}
                <span>{nameOf(entry.playerId)}</span>
              </div>
              {entry.declaredLabel && (
                <span className="sb-trick-declared-chip">
                  {entry.declaredLabel}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {nullified && (
        <div className="sb-trick-nullified-banner">
          <Bomb size={13} />
          <span>Bombe! Stich vernichtet</span>
        </div>
      )}
    </div>
  );
}
