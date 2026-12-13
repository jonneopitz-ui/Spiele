import React from 'react';
import { getPlayerColor, getPlayerName } from '../core/stats';
import type { Match, Player } from '../core/types';

interface ScoreLineChartProps {
  match: Match;
  players: Player[];
  targetScore?: number;
}

export const ScoreLineChart: React.FC<ScoreLineChartProps> = ({
  match,
  players,
  targetScore,
}) => {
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

  // Build cumulative series per player, respecting optional initialScores & joinedAtRound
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
    return {
      playerId: pid,
      name: getPlayerName(pid, players, match),
      color: getPlayerColor(pid, players, idx),
      points,
    };
  });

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
          return (
            <g key={s.playerId}>
              {s.points.length > 1 && (
                <path
                  d={pathD}
                  fill="none"
                  stroke={s.color}
                  strokeWidth="2.5"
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
                  fill={s.color}
                />
              ))}
            </g>
          );
        })}
      </svg>

      <div className="chart-legend">
        {series.map((s) => (
          <div key={s.playerId} className="chart-legend-item">
            <span className="dot" style={{ backgroundColor: s.color }} />
            <span>{s.name}</span>
            <strong className="mono">{s.points[s.points.length - 1].val}</strong>
          </div>
        ))}
      </div>
    </div>
  );
};
