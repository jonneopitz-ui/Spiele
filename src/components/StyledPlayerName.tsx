import React from 'react';
import { getPlayerActiveNameColor, type NameColorId } from '../core/tofuShop';
import type { Player } from '../core/types';

interface StyledPlayerNameProps {
  player?: Player;
  playerId?: string;
  players?: Player[];
  name: string;
  overrideColorId?: NameColorId;
  fallbackColor?: string;
  className?: string;
  as?: 'span' | 'strong';
}

export const StyledPlayerName: React.FC<StyledPlayerNameProps> = ({
  player,
  playerId,
  players,
  name,
  overrideColorId,
  fallbackColor,
  className = '',
  as = 'span',
}) => {
  const resolvedPlayer =
    player ??
    (playerId && players ? players.find((p) => p.id === playerId) : undefined);
  const colorId = overrideColorId ?? getPlayerActiveNameColor(resolvedPlayer);
  const baseHex = !colorId ? resolvedPlayer?.color ?? fallbackColor : undefined;

  const fullClass = [
    colorId ? `tofu-name tofu-name-${colorId}` : baseHex ? 'tofu-name tofu-name-base' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const inlineStyle = baseHex ? { color: baseHex } : undefined;

  if (as === 'strong') {
    return (
      <strong className={fullClass || undefined} style={inlineStyle}>
        {name}
      </strong>
    );
  }
  return (
    <span className={fullClass || undefined} style={inlineStyle}>
      {name}
    </span>
  );
};
