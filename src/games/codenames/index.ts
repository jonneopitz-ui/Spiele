import type { GameModule } from '../../core/types';
import { CodenamesExtraStats } from './CodenamesExtraStats';
import { CodenamesMatchView } from './CodenamesMatchView';
import { CodenamesSetupForm } from './CodenamesSetupForm';
import { generateFreshAntiRepeatSeed } from './engine';
import { CODENAMES_STAT_COLUMNS, computeCodenamesPlayerStats } from './stats';
import type { CodenamesConfig, CodenamesRoundData } from './types';
import { loadSavedCustomCodenamesWords } from './wordlist';

export const codenamesModule: GameModule<CodenamesConfig, CodenamesRoundData> = {
  id: 'codenames',
  name: 'Codenames',
  shortName: 'Codenames',
  subtitle: 'Klassisch & Duett (Koop) · Multi-Handy & Offline-Code',
  description:
    'Volles Codenames-Spielfeld für unterwegs & im Zug: Klassisch (Rot vs. Blau) und Duett (Koop ab 2), 4-Zeichen-Offline-Code, Schlüsselkarten-Sichtschutz & eigene Gruppen-Wörter.',
  accentColor: '#e11d48',
  badge: 'Neu',
  minPlayers: 2,
  maxPlayers: 20,
  defaultConfig: () => {
    const customWords = loadSavedCustomCodenamesWords();
    return {
      variant: 'classic',
      boardSize: 5,
      offlineSeedCode: generateFreshAntiRepeatSeed('classic', 5, customWords),
      timerSeconds: 0,
      duetTurnsTotal: 9,
      customWords,
    };
  },
  getMatchSubtitle: (config) => {
    const varLabel = config.variant === 'duet' ? 'Duett (Koop)' : 'Klassisch';
    const sizeLabel = `${config.boardSize}×${config.boardSize}`;
    const code = config.liveState?.seedCode || config.offlineSeedCode;
    return `${varLabel} · ${sizeLabel}${code ? ` · #${code}` : ''}`;
  },
  SetupForm: CodenamesSetupForm,
  MatchView: CodenamesMatchView,
  statColumns: CODENAMES_STAT_COLUMNS,
  computePlayerStats: computeCodenamesPlayerStats,
  ExtraStatsView: CodenamesExtraStats,
};
