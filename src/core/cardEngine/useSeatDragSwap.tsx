import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeftRight, GripVertical } from 'lucide-react';

export function swapPlayerIdsInOrder(
  order: readonly string[],
  playerA: string,
  playerB: string
): string[] {
  const idxA = order.indexOf(playerA);
  const idxB = order.indexOf(playerB);
  if (idxA < 0 || idxB < 0 || idxA === idxB) return [...order];
  const next = [...order];
  next[idxA] = playerB;
  next[idxB] = playerA;
  return next;
}

export interface SeatDragController {
  enabled: boolean;
  holdingPlayerId: string | null;
  draggingPlayerId: string | null;
  draggingLabel: string;
  hoverTargetId: string | null;
  dragPos: { x: number; y: number } | null;
  recentlySwappedIds: string[];
  isTableRotating: boolean;
  beginHold: (
    playerId: string,
    label: string,
    e: React.PointerEvent<HTMLElement>
  ) => void;
  getSelfSeatProps: (
    playerId: string,
    label: string
  ) => {
    'data-seat-drop-id': string;
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => void;
    className: string;
  };
}

interface UseSeatDragSwapOptions {
  enabled: boolean;
  bottomPlayerId: string | null;
  onSwapPlayers: (playerA: string, playerB: string) => void;
  holdMs?: number;
}

function isInteractiveChild(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(
    target.closest('button, input, select, textarea, a, .sb-playing-card')
  );
}

function findDropSeatIdAtPoint(
  x: number,
  y: number,
  excludePlayerId: string
): string | null {
  if (typeof document === 'undefined' || !document.elementsFromPoint) {
    return null;
  }
  const elements = document.elementsFromPoint(x, y);
  for (const el of elements) {
    if (!(el instanceof HTMLElement)) continue;
    const target = el.closest<HTMLElement>('[data-seat-drop-id]');
    if (!target) continue;
    const pid = target.dataset.seatDropId;
    if (pid && pid !== excludePlayerId) {
      return pid;
    }
  }
  return null;
}

function triggerHaptic(pattern: number | number[]): void {
  try {
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.vibrate === 'function'
    ) {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore on devices without vibration API
  }
}

export function useSeatDragSwap({
  enabled,
  bottomPlayerId,
  onSwapPlayers,
  holdMs = 380,
}: UseSeatDragSwapOptions): SeatDragController {
  const [holdingPlayerId, setHoldingPlayerId] = useState<string | null>(null);
  const [draggingPlayerId, setDraggingPlayerId] = useState<string | null>(null);
  const [draggingLabel, setDraggingLabel] = useState<string>('');
  const [hoverTargetId, setHoverTargetId] = useState<string | null>(null);
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);
  const [recentlySwappedIds, setRecentlySwappedIds] = useState<string[]>([]);
  const [isTableRotating, setIsTableRotating] = useState(false);

  const holdTimerRef = useRef<number | null>(null);
  const settleTimerRef = useRef<number | null>(null);
  const rotateDelayTimerRef = useRef<number | null>(null);
  const rotateEndTimerRef = useRef<number | null>(null);

  const activeSessionRef = useRef<{
    playerId: string;
    label: string;
    startX: number;
    startY: number;
    curX: number;
    curY: number;
    isDragging: boolean;
    hoverTarget: string | null;
  } | null>(null);

  const onSwapRef = useRef(onSwapPlayers);
  onSwapRef.current = onSwapPlayers;

  const bottomPidRef = useRef(bottomPlayerId);
  bottomPidRef.current = bottomPlayerId;

  const clearHoldTimer = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  const cleanupSession = useCallback(() => {
    clearHoldTimer();
    activeSessionRef.current = null;
    setHoldingPlayerId(null);
    setDraggingPlayerId(null);
    setDraggingLabel('');
    setHoverTargetId(null);
    setDragPos(null);
  }, []);

  useEffect(() => {
    if (!enabled) {
      cleanupSession();
    }
  }, [enabled, cleanupSession]);

  useEffect(() => {
    return () => {
      clearHoldTimer();
      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
      }
      if (rotateDelayTimerRef.current !== null) {
        window.clearTimeout(rotateDelayTimerRef.current);
      }
      if (rotateEndTimerRef.current !== null) {
        window.clearTimeout(rotateEndTimerRef.current);
      }
    };
  }, []);

  const executeSwapWithAnimation = useCallback(
    (playerA: string, playerB: string) => {
      const involvesSelf =
        bottomPidRef.current !== null &&
        (playerA === bottomPidRef.current || playerB === bottomPidRef.current);

      triggerHaptic([16, 28, 18]);
      setRecentlySwappedIds([playerA, playerB]);

      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
      }
      settleTimerRef.current = window.setTimeout(() => {
        setRecentlySwappedIds([]);
      }, 720);

      if (involvesSelf) {
        // Brief pause before rotating all seats smoothly so the user sees the swap & smooth clockwise settle!
        if (rotateDelayTimerRef.current !== null) {
          window.clearTimeout(rotateDelayTimerRef.current);
        }
        if (rotateEndTimerRef.current !== null) {
          window.clearTimeout(rotateEndTimerRef.current);
        }
        rotateDelayTimerRef.current = window.setTimeout(() => {
          onSwapRef.current(playerA, playerB);
          setIsTableRotating(true);
          rotateEndTimerRef.current = window.setTimeout(() => {
            setIsTableRotating(false);
          }, 580);
        }, 160);
      } else {
        onSwapRef.current(playerA, playerB);
      }
    },
    []
  );

  const beginHold = useCallback(
    (playerId: string, label: string, e: React.PointerEvent<HTMLElement>) => {
      if (!enabled) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (isInteractiveChild(e.target)) return;

      clearHoldTimer();
      const startX = e.clientX;
      const startY = e.clientY;

      activeSessionRef.current = {
        playerId,
        label,
        startX,
        startY,
        curX: startX,
        curY: startY,
        isDragging: false,
        hoverTarget: null,
      };
      setHoldingPlayerId(playerId);

      const handlePointerMove = (ev: PointerEvent) => {
        const sess = activeSessionRef.current;
        if (!sess) return;
        sess.curX = ev.clientX;
        sess.curY = ev.clientY;

        if (!sess.isDragging) {
          const dx = ev.clientX - sess.startX;
          const dy = ev.clientY - sess.startY;
          if (Math.hypot(dx, dy) > 11) {
            // Finger moved too early -> user was scrolling/tapping, cancel hold cleanly!
            detachListeners();
            cleanupSession();
          }
          return;
        }

        ev.preventDefault();
        setDragPos({ x: ev.clientX, y: ev.clientY });
        const hitId = findDropSeatIdAtPoint(
          ev.clientX,
          ev.clientY,
          sess.playerId
        );
        if (hitId !== sess.hoverTarget) {
          sess.hoverTarget = hitId;
          setHoverTargetId(hitId);
          if (hitId) triggerHaptic(10);
        }
      };

      const handlePointerEnd = () => {
        const sess = activeSessionRef.current;
        detachListeners();
        if (sess && sess.isDragging && sess.hoverTarget) {
          const fromId = sess.playerId;
          const toId = sess.hoverTarget;
          cleanupSession();
          executeSwapWithAnimation(fromId, toId);
          return;
        }
        cleanupSession();
      };

      const detachListeners = () => {
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('pointerup', handlePointerEnd);
        window.removeEventListener('pointercancel', handlePointerEnd);
      };

      window.addEventListener('pointermove', handlePointerMove, {
        passive: false,
      });
      window.addEventListener('pointerup', handlePointerEnd);
      window.addEventListener('pointercancel', handlePointerEnd);

      holdTimerRef.current = window.setTimeout(() => {
        const sess = activeSessionRef.current;
        if (!sess || sess.playerId !== playerId) return;
        sess.isDragging = true;
        triggerHaptic(28);
        setHoldingPlayerId(null);
        setDraggingPlayerId(playerId);
        setDraggingLabel(label);
        setDragPos({ x: sess.curX, y: sess.curY });
      }, holdMs);
    },
    [enabled, holdMs, cleanupSession, executeSwapWithAnimation]
  );

  const getSelfSeatProps = useCallback(
    (playerId: string, label: string) => {
      const isHolding = holdingPlayerId === playerId;
      const isDragging = draggingPlayerId === playerId;
      const isTarget = hoverTargetId === playerId;
      const isSwapped = recentlySwappedIds.includes(playerId);
      const classes = [
        enabled ? 'sb-self-draggable' : '',
        isHolding ? 'is-seat-holding' : '',
        isDragging ? 'is-seat-dragging-source' : '',
        isTarget ? 'is-seat-drop-target' : '',
        isSwapped ? 'is-seat-just-swapped' : '',
      ]
        .filter(Boolean)
        .join(' ');

      return {
        'data-seat-drop-id': playerId,
        onPointerDown: (e: React.PointerEvent<HTMLElement>) =>
          beginHold(playerId, label, e),
        className: classes,
      };
    },
    [
      enabled,
      holdingPlayerId,
      draggingPlayerId,
      hoverTargetId,
      recentlySwappedIds,
      beginHold,
    ]
  );

  return {
    enabled,
    holdingPlayerId,
    draggingPlayerId,
    draggingLabel,
    hoverTargetId,
    dragPos,
    recentlySwappedIds,
    isTableRotating,
    beginHold,
    getSelfSeatProps,
  };
}

interface SeatDragOverlayProps {
  controller: SeatDragController;
  nameOf: (playerId: string) => string;
}

/**
 * Floating lifted card/deck ghost that follows the finger once Long-Press unlocks!
 */
export const SeatDragOverlay: React.FC<SeatDragOverlayProps> = ({
  controller,
  nameOf,
}) => {
  if (!controller.draggingPlayerId || !controller.dragPos) return null;

  const targetName = controller.hoverTargetId
    ? nameOf(controller.hoverTargetId)
    : null;

  return (
    <div
      className="sb-drag-ghost"
      style={{
        left: controller.dragPos.x,
        top: controller.dragPos.y,
      }}
      aria-hidden="true"
    >
      <div className="sb-drag-ghost-head">
        <GripVertical size={14} />
        <strong>{controller.draggingLabel}</strong>
      </div>
      <div className="sb-drag-ghost-sub">
        <ArrowLeftRight size={12} />
        <span>
          {targetName
            ? `Mit ${targetName} tauschen`
            : 'Auf einen Platz ziehen'}
        </span>
      </div>
    </div>
  );
};
