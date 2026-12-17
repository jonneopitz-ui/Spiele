import React from 'react';
import { getPlayerCozyAvatarId } from '../core/cozyAvatars';
import { isIllustratedDesignStyle } from '../core/cozyTheme';
import { useDesign } from '../core/designContext';
import {
  AVATAR_FRAME_MAP,
  getPlayerActiveFrame,
  getPlayerColorSwatch,
  getPlayerEffectiveColor,
} from '../core/tofuShop';
import type { Player } from '../core/types';
import { CozyAvatar } from './CozyAvatar';

interface PlayerAvatarDotProps {
  player?: Player;
  playerId?: string;
  players?: Player[];
  name: string;
  color: string;
  size?: number;
  minimalVariant?: 'dot' | 'avatar-dot';
  className?: string;
}

export const PlayerAvatarDot: React.FC<PlayerAvatarDotProps> = ({
  player,
  playerId,
  players,
  name,
  color,
  size = 24,
  minimalVariant = 'dot',
  className = '',
}) => {
  const { designStyle, resolvedTheme } = useDesign();
  const resolvedPlayer =
    player ??
    (playerId && players ? players.find((p) => p.id === playerId) : undefined);
  const activeFrame = getPlayerActiveFrame(resolvedPlayer);
  const effectiveHex = getPlayerEffectiveColor(resolvedPlayer, color, resolvedTheme);
  const swatch = getPlayerColorSwatch(resolvedPlayer, color, resolvedTheme);

  if (isIllustratedDesignStyle(designStyle)) {
    return (
      <CozyAvatar
        avatarId={getPlayerCozyAvatarId(resolvedPlayer)}
        frameId={activeFrame}
        fallbackName={name}
        fallbackColor={effectiveHex}
        resolvedTheme={resolvedTheme}
        size={size}
        className={className}
      />
    );
  }

  const frameAccent = activeFrame
    ? AVATAR_FRAME_MAP.get(activeFrame)?.accent
    : undefined;

  if (minimalVariant === 'avatar-dot') {
    const initial = name.trim().slice(0, 1).toUpperCase() || '?';
    return (
      <span
        className={`avatar-dot ${className}`.trim()}
        style={{
          background: swatch,
          ...(frameAccent
            ? { boxShadow: `0 0 0 2.5px ${frameAccent}` }
            : {}),
        }}
      >
        {initial}
      </span>
    );
  }

  return (
    <span
      className={`dot ${className}`.trim()}
      style={{
        background: swatch,
        ...(frameAccent ? { boxShadow: `0 0 0 2px ${frameAccent}` } : {}),
      }}
    />
  );
};

interface CozyOnlyAvatarProps {
  player?: Player;
  playerId?: string;
  players?: Player[];
  name: string;
  color?: string;
  size?: number;
  className?: string;
}

export const CozyOnlyAvatar: React.FC<CozyOnlyAvatarProps> = ({
  player,
  playerId,
  players,
  name,
  color = '#94a3b8',
  size = 18,
  className = '',
}) => {
  const { designStyle, resolvedTheme } = useDesign();
  if (!isIllustratedDesignStyle(designStyle)) return null;

  const resolvedPlayer =
    player ??
    (playerId && players ? players.find((p) => p.id === playerId) : undefined);
  const effectiveHex = getPlayerEffectiveColor(resolvedPlayer, color, resolvedTheme);

  return (
    <CozyAvatar
      avatarId={getPlayerCozyAvatarId(resolvedPlayer)}
      frameId={getPlayerActiveFrame(resolvedPlayer)}
      fallbackName={name}
      fallbackColor={effectiveHex}
      resolvedTheme={resolvedTheme}
      size={size}
      className={className}
    />
  );
};
