import React from 'react';
import { getPlayerCozyAvatarId } from '../core/cozyAvatars';
import { useDesign } from '../core/designContext';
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

  if (designStyle === 'cozy') {
    const resolvedPlayer =
      player ?? (playerId && players ? players.find((p) => p.id === playerId) : undefined);
    return (
      <CozyAvatar
        avatarId={getPlayerCozyAvatarId(resolvedPlayer)}
        fallbackName={name}
        fallbackColor={resolvedPlayer?.color ?? color}
        resolvedTheme={resolvedTheme}
        size={size}
        className={className}
      />
    );
  }

  if (minimalVariant === 'avatar-dot') {
    const initial = name.trim().slice(0, 1).toUpperCase() || '?';
    return (
      <span
        className={`avatar-dot ${className}`.trim()}
        style={{ backgroundColor: color }}
      >
        {initial}
      </span>
    );
  }

  return (
    <span
      className={`dot ${className}`.trim()}
      style={{ backgroundColor: color }}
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
  if (designStyle !== 'cozy') return null;

  const resolvedPlayer =
    player ?? (playerId && players ? players.find((p) => p.id === playerId) : undefined);

  return (
    <CozyAvatar
      avatarId={getPlayerCozyAvatarId(resolvedPlayer)}
      fallbackName={name}
      fallbackColor={resolvedPlayer?.color ?? color}
      resolvedTheme={resolvedTheme}
      size={size}
      className={className}
    />
  );
};
