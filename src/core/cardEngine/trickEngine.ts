import { distributeOpponentSeats } from './OpponentSeatBadge';
import type { PlayingCardSpec } from './types';

export type TableEdge = 'bottom' | 'left' | 'top' | 'right';

export interface TrickPlayEntry<TCard extends PlayingCardSpec = PlayingCardSpec> {
  playerId: string;
  card: TCard;
  /** Optional short badge shown under the card (e.g. 'Blau', 'als Wizard', 'Trumpf') */
  declaredLabel?: string;
}

/**
 * Returns the next player clockwise in `seatOrder`.
 */
export function getNextClockwisePlayer(
  seatOrder: readonly string[],
  currentPlayerId: string
): string {
  if (seatOrder.length === 0) return '';
  const idx = seatOrder.indexOf(currentPlayerId);
  if (idx < 0) return seatOrder[0];
  return seatOrder[(idx + 1) % seatOrder.length];
}

/**
 * Returns `seatOrder` rotated clockwise so `startPlayerId` is at index 0.
 */
export function getClockwiseOrderFrom(
  seatOrder: readonly string[],
  startPlayerId: string
): string[] {
  const idx = seatOrder.indexOf(startPlayerId);
  if (idx < 0) return [...seatOrder];
  return [...seatOrder.slice(idx), ...seatOrder.slice(0, idx)];
}

/**
 * Maps every player in `seatOrder` to the tabletop edge where they sit relative
 * to `bottomPlayerId`, enabling directional card-play animations into the trick!
 */
export function buildSeatEdgeMap(
  seatOrder: string[],
  bottomPlayerId: string | null
): Record<string, TableEdge> {
  const map: Record<string, TableEdge> = {};
  if (bottomPlayerId) {
    map[bottomPlayerId] = 'bottom';
  }
  const dist = distributeOpponentSeats(seatOrder, bottomPlayerId);
  for (const pid of dist.left) map[pid] = 'left';
  for (const pid of dist.top) map[pid] = 'top';
  for (const pid of dist.right) map[pid] = 'right';
  return map;
}
