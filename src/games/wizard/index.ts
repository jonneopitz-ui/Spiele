import type { GameModule } from '../../core/types';
import { WizardExtraStats } from './WizardExtraStats';
import { WizardMatchView } from './WizardMatchView';
import { WizardSetupForm } from './WizardSetupForm';
import { ALL_WIZARD_SPECIAL_IDS } from './scoring';
import { WIZARD_STAT_COLUMNS, computeWizardPlayerStats } from './stats';
import type { WizardConfig, WizardRoundData } from './types';

export const wizardModule: GameModule<WizardConfig, WizardRoundData> = {
  id: 'wizard',
  name: 'Wizard',
  shortName: 'Wizard',
  subtitle: 'Grundspiel & Jubiläumsausgabe · Plus/Minus Eins',
  description:
    'Wahrheitsblock für Wizard (3–6 Personen) mit „Stichzahl darf nicht aufgehen“ als Standard, verdecktem Tipp, Wizard Maximus & allen 9 Jubiläums-Sonderkarten (inkl. Bombe & Wolke).',
  accentColor: '#6366f1',
  badge: 'Neu',
  minPlayers: 3,
  maxPlayers: 6,
  defaultConfig: () => ({
    playMode: 'scoring',
    edition: 'basic',
    specialCards: [...ALL_WIZARD_SPECIAL_IDS],
    forbidEqualBids: true,
    hiddenBids: false,
    blindRound1: true,
    variant: 'standard',
  }),
  getMatchSubtitle: (config) => {
    const dig = config.playMode === 'digital' ? 'Digital · ' : '';
    const ed =
      config.edition === 'anniversary'
        ? `Jubiläum (${config.specialCards.length})`
        : 'Grundspiel';
    const rule = config.forbidEqualBids ? '≠ Stiche' : 'Frei';
    const mode = config.variant === 'maximus' ? ' · Maximus' : '';
    return `${dig}${ed} · ${rule}${mode}`;
  },
  SetupForm: WizardSetupForm,
  MatchView: WizardMatchView,
  statColumns: WIZARD_STAT_COLUMNS,
  computePlayerStats: computeWizardPlayerStats,
  ExtraStatsView: WizardExtraStats,
};
