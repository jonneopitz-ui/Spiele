import React from 'react';
import { PlayerAvatarDot } from '../../components/PlayerAvatarDot';
import { StyledPlayerName } from '../../components/StyledPlayerName';
import type { Player } from '../types';
import { ArrowLeftRight } from 'lucide-react';
import { PlayingCard } from './PlayingCard';
import type { SeatDragController } from './useSeatDragSwap';
import type { PlayingCardSpec } from './types';

export interface DistributedTableSeats {
  left: string[];
  top: string[];
  right: string[];
}

/**
 * Rotates `seatOrder` clockwise starting after `bottomPlayerId` (who sits at the bottom
 * of the player's own screen) and distributes all other players cleanly onto left, top & right edges.
 */
export function distributeOpponentSeats(
  seatOrder: string[],
  bottomPlayerId: string | null
): DistributedTableSeats {
  let ordered: string[];
  if (bottomPlayerId && seatOrder.includes(bottomPlayerId)) {
    const idx = seatOrder.indexOf(bottomPlayerId);
    ordered = [
      ...seatOrder.slice(idx + 1),
      ...seatOrder.slice(0, idx),
    ];
  } else {
    ordered = [...seatOrder];
  }

  const n = ordered.length;
  if (n === 0) return { left: [], top: [], right: [] };
  if (n === 1) return { left: [], top: [ordered[0]], right: [] };
  if (n === 2) return { left: [ordered[0]], top: [], right: [ordered[1]] };
  if (n === 3) {
    return {
      left: [ordered[0]],
      top: [ordered[1]],
      right: [ordered[2]],
    };
  }
  if (n === 4) {
    return {
      left: [ordered[0]],
      top: [ordered[1], ordered[2]],
      right: [ordered[3]],
    };
  }
  if (n === 5) {
    return {
      left: [ordered[0]],
      top: [ordered[1], ordered[2], ordered[3]],
      right: [ordered[4]],
    };
  }
  // 6+ opponents: 2 on left, 2 on right, rest across top
  const leftCount = Math.min(2, Math.floor(n / 4) || 1);
  const rightCount = leftCount;
  const topCount = n - leftCount - rightCount;
  return {
    left: ordered.slice(0, leftCount),
    top: ordered.slice(leftCount, leftCount + topCount),
    right: ordered.slice(leftCount + topCount),
  };
}

interface OpponentSeatBadgeProps {
  playerId: string;
  players: Player[];
  name: string;
  color: string;
  isTurn?: boolean;
  dimmed?: boolean;
  highlightTone?: 'normal' | 'gold' | 'danger' | 'success';
  /** Short badge like 'Gr. Dal.', 'Passt', 'Stopp', '3/7' */
  statusLabel?: string;
  /** Optional compact right-side value like '24 Pkt.' */
  scoreLabel?: string;
  /** Hidden hand mode (Dalmuti, Wizard, Skat, Doko): renders fanned miniature card backs */
  hiddenCardCount?: number;
  cardBackSpec?: PlayingCardSpec;
  /** Open cards mode (Flip 7): renders miniature actual cards spread at the opponent's seat */
  openCards?: PlayingCardSpec[];
  openCardsFaceDown?: boolean;
  /** Larger, crisp card display for single open cards like Wizard Round 1 forehead card */
  prominentOpenCards?: boolean;
  newestCardId?: string | null;
  compact?: boolean;
  /** Optional Long-Press & Drag seat swap controller */
  seatDrag?: SeatDragController;
}

export const OpponentSeatBadge: React.FC<OpponentSeatBadgeProps> = ({
  playerId,
  players,
  name,
  color,
  isTurn = false,
  dimmed = false,
  highlightTone = 'normal',
  statusLabel,
  scoreLabel,
  hiddenCardCount,
  cardBackSpec,
  openCards,
  openCardsFaceDown = false,
  prominentOpenCards = false,
  newestCardId = null,
  compact = false,
  seatDrag,
}) => {
  const visibleBacks =
    typeof hiddenCardCount === 'number'
      ? Math.min(hiddenCardCount, compact ? 6 : 8)
      : 0;

  const dragEnabled = Boolean(seatDrag?.enabled);
  const isHolding = dragEnabled && seatDrag?.holdingPlayerId === playerId;
  const isDragSource = dragEnabled && seatDrag?.draggingPlayerId === playerId;
  const isDropTarget = dragEnabled && seatDrag?.hoverTargetId === playerId;
  const isJustSwapped =
    dragEnabled && Boolean(seatDrag?.recentlySwappedIds.includes(playerId));

  return (
    <div
      data-seat-drop-id={dragEnabled ? playerId : undefined}
      onPointerDown={
        dragEnabled && seatDrag
          ? (e) => seatDrag.beginHold(playerId, name, e)
          : undefined
      }
      onContextMenu={
        dragEnabled
          ? (e) => {
              e.preventDefault();
            }
          : undefined
      }
      className={`sb-opp-seat ${isTurn ? 'is-turn' : ''} ${
        dimmed ? 'is-dimmed' : ''
      } tone-${highlightTone} ${compact ? 'is-compact' : ''} ${
        dragEnabled ? 'is-seat-draggable' : ''
      } ${isHolding ? 'is-seat-holding' : ''} ${
        isDragSource ? 'is-seat-dragging-source' : ''
      } ${isDropTarget ? 'is-seat-drop-target' : ''} ${
        isJustSwapped ? 'is-seat-just-swapped' : ''
      }`}
    >
      {isHolding && <span className="sb-seat-hold-bar" aria-hidden="true" />}
      {isDropTarget && (
        <span className="sb-seat-drop-pill" aria-hidden="true">
          <ArrowLeftRight size={11} />
          <span>Tauschen</span>
        </span>
      )}
      <div className="sb-opp-header">
        <PlayerAvatarDot
          playerId={playerId}
          players={players}
          name={name}
          color={color}
          size={compact ? 20 : 24}
        />
        <div className="sb-opp-meta">
          <StyledPlayerName
            playerId={playerId}
            players={players}
            name={name}
            as="strong"
          />
          {(statusLabel || scoreLabel) && (
            <span className="sb-opp-sub">
              {statusLabel}
              {statusLabel && scoreLabel ? ' · ' : ''}
              {scoreLabel}
            </span>
          )}
        </div>
      </div>

      {/* Mode A: Fanned miniature face-down hand cards (Multi-Handy immersion!) */}
      {typeof hiddenCardCount === 'number' && cardBackSpec && (
        <div className="sb-opp-fan-row" aria-label={`${hiddenCardCount} Handkarten`}>
          {hiddenCardCount > 0 ? (
            <>
              <div className="sb-opp-fan-cards">
                {Array.from({ length: visibleBacks }, (_, i) => {
                  const mid = (visibleBacks - 1) / 2;
                  const rot = (i - mid) * 5.2;
                  const liftY = Math.abs(i - mid) * 0.9;
                  return (
                    <span
                      key={i}
                      className="sb-opp-back-slot"
                      style={{
                        marginLeft: i === 0 ? 0 : -15,
                        transform: `translateY(${liftY.toFixed(1)}px) rotate(${rot.toFixed(1)}deg)`,
                        zIndex: i + 1,
                      }}
                    >
                      <PlayingCard
                        card={cardBackSpec}
                        faceDown
                        size="xs"
                        className="sb-mini-back-card"
                      />
                    </span>
                  );
                })}
              </div>
              <span className="sb-opp-count-pill mono">{hiddenCardCount}</span>
            </>
          ) : (
            <span className="sb-opp-empty-hand">0 Karten</span>
          )}
        </div>
      )}

      {/* Mode B: Open cards spread right on the tabletop (Flip 7) */}
      {openCards && openCards.length > 0 && (
        <div className="sb-opp-open-cards">
          {openCards.map((c, i) => {
            const isNewest = newestCardId === c.id;
            return (
              <span
                key={c.id}
                className="sb-opp-open-slot"
                style={{
                  marginLeft: i === 0 ? 0 : openCards.length > 5 ? -13 : -7,
                  zIndex: isNewest ? 20 : i + 1,
                }}
              >
                <PlayingCard
                  card={c}
                  faceDown={openCardsFaceDown}
                  size="xs"
                  highlighted={isNewest}
                  className={`${
                    prominentOpenCards ? 'sb-forehead-open-card' : 'sb-mini-open-card'
                  } ${isNewest ? 'f7d-card-land' : ''}`}
                />
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
};
