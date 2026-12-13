export interface DokoSpecialPointRule {
  id: string;
  label: string;
  shortLabel: string;
  description: string;
  pointsPerCount: number;
  maxCount: number;
  /** Set to true to activate in calculator & statistics */
  enabled: boolean;
  color: string;
}

/**
 * Central extensible registry for Doppelkopf special points (Sonderpunkte).
 * To add or enable new house rules later (e.g., "Dulle gefangen", "Herz-Stich"),
 * simply add an entry here or flip `enabled: true` — calculator & statistics adapt automatically.
 */
export const DOKO_SPECIAL_POINT_RULES: DokoSpecialPointRule[] = [
  {
    id: 'fuchs',
    label: 'Fuchs gefangen',
    shortLabel: 'Fuchs',
    description: 'Karo-Ass der Gegenpartei im Stich gefangen (+1 Pkt.)',
    pointsPerCount: 1,
    maxCount: 2,
    enabled: true,
    color: '#f97316',
  },
  {
    id: 'doppelkopf',
    label: 'Doppelkopf (≥ 40)',
    shortLabel: 'Doko',
    description: 'Stich mit 40 oder mehr Augen gewonnen (+1 Pkt.)',
    pointsPerCount: 1,
    maxCount: 4,
    enabled: true,
    color: '#0ea5e9',
  },
  {
    id: 'karlchen',
    label: 'Karlchen',
    shortLabel: 'Karlchen',
    description: 'Kreuz-Bube macht den letzten Stich (+1 Pkt.)',
    pointsPerCount: 1,
    maxCount: 1,
    enabled: true,
    color: '#10b981',
  },
  // Prepared for future activation (currently hidden via enabled: false):
  {
    id: 'dulle_gefangen',
    label: 'Dulle gefangen',
    shortLabel: 'Dulle',
    description: 'Herz-10 der Gegenpartei mit der zweiten Herz-10 gefangen (+1 Pkt.)',
    pointsPerCount: 1,
    maxCount: 1,
    enabled: false,
    color: '#8b5cf6',
  },
];

export function getActiveSpecialPointRules(): DokoSpecialPointRule[] {
  return DOKO_SPECIAL_POINT_RULES.filter((r) => r.enabled);
}
