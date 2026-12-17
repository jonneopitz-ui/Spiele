import React, { useId } from 'react';
import { useDesign } from '../core/designContext';
import { getPlayerName } from '../core/stats';
import {
  getNameColorGradientStops,
  getPlayerActiveNameColor,
  getPlayerColorKey,
  getPlayerEffectiveColor,
} from '../core/tofuShop';
import type { Match, Player } from '../core/types';
import { StyledPlayerName } from './StyledPlayerName';

interface ScoreLineChartProps {
  match: Match;
  players: Player[];
  targetScore?: number;
}

const DUPLICATE_LINE_PATTERNS: readonly (string | undefined)[] = [
  undefined, // 1st: solid line
  '7 4', // 2nd: dashed
  '2.5 3.5', // 3rd: dotted
  '9 3 2.5 3', // 4th: dash-dot
  '12 3 4 3', // 5th: long-short
];

const FALLBACK_PALETTE = ['#0ea5e9', '#10b981', '#f59e0b', '#e11d48', '#8b5cf6', '#ec4899'];

export const ScoreLineChart: React.FC<ScoreLineChartProps> = ({
  match,
  players,
  targetScore,
}) => {
  const { resolvedTheme } = useDesign();
  const uidPrefix = useId().replace(/[^a-zA-Z0-9_-]/g, '');

  if (match.rounds.length === 0) {
    return (
      <div className="empty-box">
        Noch keine Runden für das Diagramm vorhanden.
      </div>
    );
  }

  const width = 360;
  const height = 210;
  const padLeft = 38;
  const padRight = 14;
  const padTop = 16;
  const padBottom = 26;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const totalSteps = match.rounds.length;

  // Track duplicate effective colors so players with the same color get distinct dash patterns!
  const colorUsageCount = new Map<string, number>();

  const series = match.playerIds.map((pid, idx) => {
    const startStep = Math.max(
      0,
      Math.min(totalSteps, match.joinedAtRound?.[pid] ?? 0)
    );
    const startVal = match.initialScores?.[pid] ?? 0;
    const points: { step: number; val: number }[] = [
      { step: startStep, val: startVal },
    ];
    let acc = startVal;
    for (let rIdx = startStep; rIdx < totalSteps; rIdx++) {
      const r = match.rounds[rIdx];
      acc += r.scores[pid] ?? 0;
      points.push({ step: rIdx + 1, val: acc });
    }

    const playerObj = players.find((p) => p.id === pid);
    const fallback = FALLBACK_PALETTE[idx % FALLBACK_PALETTE.length];
    const activeColorId = getPlayerActiveNameColor(playerObj);
    const solidColor = getPlayerEffectiveColor(playerObj, fallback, resolvedTheme);
    const gradientStops = activeColorId
      ? getNameColorGradientStops(activeColorId, resolvedTheme)
      : null;

    const colorKey = getPlayerColorKey(playerObj, fallback);
    const dupIdx = colorUsageCount.get(colorKey) ?? 0;
    colorUsageCount.set(colorKey, dupIdx + 1);

    const dashArray =
      DUPLICATE_LINE_PATTERNS[dupIdx % DUPLICATE_LINE_PATTERNS.length];
    const gradId = gradientStops ? `${uidPrefix}-grad-${idx}` : null;

    return {
      playerId: pid,
      playerObj,
      name: getPlayerName(pid, players, match),
      solidColor,
      gradientStops,
      gradId,
      dashArray,
      points,
    };
  });

  const hasAnyDuplicateColor = Array.from(colorUsageCount.values()).some(
    (cnt) => cnt > 1
  );

  const allVals = series.flatMap((s) => s.points.map((pt) => pt.val));
  if (targetScore !== undefined) allVals.push(targetScore);
  allVals.push(0);

  let minVal = Math.min(...allVals);
  let maxVal = Math.max(...allVals);
  if (minVal === maxVal) {
    maxVal = minVal + 10;
  }
  const margin = Math.max(2, Math.round((maxVal - minVal) * 0.08));
  minVal = Math.min(0, minVal - (minVal < 0 ? margin : 0));
  maxVal = maxVal + margin;

  const xFor = (step: number) =>
    padLeft + (totalSteps === 0 ? 0 : (step / totalSteps) * plotW);
  const yFor = (val: number) =>
    padTop + ((maxVal - val) / (maxVal - minVal)) * plotH;

  const tickCount = 4;
  const ticks: number[] = [];
  for (let i = 0; i <= tickCount; i++) {
    const v = minVal + ((maxVal - minVal) * i) / tickCount;
    ticks.push(Math.round(v));
  }

  const xLabels: number[] = [];
  const stepStride = totalSteps <= 8 ? 1 : Math.ceil(totalSteps / 6);
  for (let s = 0; s <= totalSteps; s += stepStride) {
    xLabels.push(s);
  }
  if (!xLabels.includes(totalSteps)) xLabels.push(totalSteps);

  return (
    <div className="chart-wrap">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="score-chart-svg"
        role="img"
        aria-label="Punkteverlauf der Partie"
      >
        <defs>
          {series.map((s) =>
            s.gradId && s.gradientStops ? (
              <linearGradient
                key={s.gradId}
                id={s.gradId}
                x1="0%"
                y1="0%"
                x2="100%"
                y2="0%"
              >
                {s.gradientStops.map((stopCol, si) => (
                  <stop
                    key={si}
                    offset={`${Math.round(
                      (si / Math.max(1, s.gradientStops!.length - 1)) * 100
                    )}%`}
                    stopColor={stopCol}
                  />
                ))}
              </linearGradient>
            ) : null
          )}
        </defs>

        {ticks.map((t, i) => {
          const y = yFor(t);
          return (
            <g key={`tick-${i}`}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                className="chart-grid-line"
              />
              <text
                x={padLeft - 6}
                y={y + 4}
                textAnchor="end"
                className="chart-axis-text"
              >
                {t}
              </text>
            </g>
          );
        })}

        {minVal < 0 && (
          <line
            x1={padLeft}
            y1={yFor(0)}
            x2={width - padRight}
            y2={yFor(0)}
            className="chart-zero-line"
          />
        )}

        {targetScore !== undefined && targetScore >= minVal && targetScore <= maxVal && (
          <g>
            <line
              x1={padLeft}
              y1={yFor(targetScore)}
              x2={width - padRight}
              y2={yFor(targetScore)}
              className="chart-target-line"
            />
            <text
              x={width - padRight}
              y={yFor(targetScore) - 4}
              textAnchor="end"
              className="chart-target-label"
            >
              Ziel {targetScore}
            </text>
          </g>
        )}

        {xLabels.map((s) => (
          <text
            key={`x-${s}`}
            x={xFor(s)}
            y={height - 6}
            textAnchor="middle"
            className="chart-axis-text"
          >
            {s === 0 ? 'Start' : `R${s}`}
          </text>
        ))}

        {series.map((s) => {
          const pathD = s.points
            .map(
              (pt, idx) =>
                `${idx === 0 ? 'M' : 'L'} ${xFor(pt.step).toFixed(1)} ${yFor(pt.val).toFixed(1)}`
            )
            .join(' ');
          const strokeRef = s.gradId ? `url(#${s.gradId})` : s.solidColor;
          return (
            <g key={s.playerId}>
              {s.points.length > 1 && (
                <path
                  d={pathD}
                  fill="none"
                  stroke={strokeRef}
                  strokeWidth="2.6"
                  strokeDasharray={s.dashArray}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
              {s.points.map((pt, idx) => (
                <circle
                  key={`${s.playerId}-${pt.step}`}
                  cx={xFor(pt.step)}
                  cy={yFor(pt.val)}
                  r={idx === s.points.length - 1 ? 4 : 2.5}
                  fill={s.solidColor}
                />
              ))}
            </g>
          );
        })}
      </svg>

      <div className="chart-legend">
        {series.map((s) => (
          <div key={s.playerId} className="chart-legend-item">
            {hasAnyDuplicateColor || s.gradId ? (
              <svg
                width="22"
                height="10"
                viewBox="0 0 22 10"
                aria-hidden="true"
                style={{ flexShrink: 0 }}
              >
                <line
                  x1="1"
                  y1="5"
                  x2="21"
                  y2="5"
                  stroke={s.gradId ? `url(#${s.gradId})` : s.solidColor}
                  strokeWidth="3"
                  strokeDasharray={s.dashArray}
                  strokeLinecap="round"
                />
              </svg>
            ) : (
              <span className="dot" style={{ backgroundColor: s.solidColor }} />
            )}
            <StyledPlayerName
              player={s.playerObj}
              name={s.name}
              fallbackColor={s.solidColor}
            />
            <strong className="mono">{s.points[s.points.length - 1].val}</strong>
          </div>
        ))}
      </div>
    </div>
  );
};
