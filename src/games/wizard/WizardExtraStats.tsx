import React, { useMemo } from 'react';
import {
  Bomb,
  Cloud,
  Flame,
  Sparkles,
  Target,
  TrendingDown,
  Trophy,
} from 'lucide-react';
import { PlayerAvatarDot } from '../../components/PlayerAvatarDot';
import { StyledPlayerName } from '../../components/StyledPlayerName';
import type { ExtraStatsViewProps } from '../../core/types';
import { computeWizardSummary, type WizardAwardEntry } from './stats';
import type { WizardConfig, WizardRoundData } from './types';

function renderAwardIcon(key: string): React.ReactNode {
  switch (key) {
    case 'oracle':
      return <Target size={16} color="#10b981" />;
    case 'streak':
      return <Flame size={16} color="#f59e0b" />;
    case 'zero':
      return <Sparkles size={16} color="#0ea5e9" />;
    case 'high':
      return <Trophy size={16} className="gold-icon" />;
    default:
      return <TrendingDown size={16} color="#ef4444" />;
  }
}

export const WizardExtraStats: React.FC<
  ExtraStatsViewProps<WizardConfig, WizardRoundData>
> = ({ matches, players }) => {
  const summary = useMemo(
    () => computeWizardSummary(matches, players),
    [matches, players]
  );

  if (summary.totalRoundsPlayed === 0) return null;

  return (
    <div className="stack-md">
      <div className="surface-card stack-sm">
        <div className="section-row-head">
          <h3 className="card-title">Wizard-Bilanz</h3>
          <span className="muted-xs">
            {summary.totalRoundsPlayed} Stichrunden · Ø{' '}
            <strong>{summary.overallHitPct}%</strong> Trefferquote
          </span>
        </div>

        {(summary.bombeCount > 0 || summary.wolkeCount > 0) && (
          <div className="chip-row">
            {summary.bombeCount > 0 && (
              <span className="tag">
                <Bomb size={12} /> Bombe gespielt: {summary.bombeCount}×
              </span>
            )}
            {summary.wolkeCount > 0 && (
              <span className="tag">
                <Cloud size={12} /> Wolke (±1): {summary.wolkeCount}×
              </span>
            )}
          </div>
        )}
      </div>

      {summary.awards.length > 0 && (
        <div className="surface-card stack-sm">
          <div className="section-row-head">
            <h3 className="card-title">Wizard Hall of Fame</h3>
            <Trophy size={16} className="gold-icon" />
          </div>

          <div className="wiz-awards-grid">
            {summary.awards.map((award: WizardAwardEntry) => (
              <div key={award.key} className="wiz-award-card">
                <div className="wiz-award-head">
                  <span className="player-ident" style={{ gap: 5 }}>
                    {renderAwardIcon(award.key)}
                    <span className="wiz-award-title">{award.title}</span>
                  </span>
                  <strong className="mono wiz-award-val">
                    {award.valueLabel}
                  </strong>
                </div>

                <div className="player-ident" style={{ gap: 7 }}>
                  <PlayerAvatarDot
                    playerId={award.playerId}
                    players={players}
                    name={award.playerName}
                    color={award.playerColor}
                    size={24}
                  />
                  <StyledPlayerName
                    playerId={award.playerId}
                    players={players}
                    name={award.playerName}
                    fallbackColor={award.playerColor}
                    as="strong"
                  />
                </div>

                <span className="muted-xs">{award.subtitle}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
