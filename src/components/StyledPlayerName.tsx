import React from 'react';
import { getPlayerActiveNameColor, type NameColorId } from '../core/tofuShop';
import type { Player } from '../core/types';

interface StyledPlayerNameProps {
  player?: Player;
  playerId?: string;
  players?: Player[];
  name: string;
  overrideColorId?: NameColorId;
  className?: string;
  as?: 'span' | 'strong';
}

export const StyledPlayerName: React.FC<StyledPlayerNameProps> = ({
  player,
  playerId,
  players,
  name,
  overrideColorId,
  className = '',
  as = 'span',
}) => {
  const resolvedPlayer =
    player ??
    (playerId && players ? players.find((p) => p.id === playerId) : undefined);
  const colorId = overrideColorId ?? getPlayerActiveNameColor(resolvedPlayer);
  const fullClass = `${colorId ? `tofu-name tofu-name-${colorId}` : ''} ${className}`.trim();

  if (as === 'strong') {
    return <strong className={fullClass || undefined}>{name}</strong>;
  }
  return <span className={fullClass || undefined}>{name}</span>;
};
