import { dalmutiModule } from '../games/dalmuti';
import { flip7ClassicModule } from '../games/flip7-classic';
import { flip7VengeanceModule } from '../games/flip7-vengeance';
import { skatModule } from '../games/skat';
import type { GameModule, PlannedGamePreview } from './types';

/**
 * Central game plugin registry.
 * To add a new game (e.g., Doppelkopf):
 * 1. Create a module folder under src/games/<game-id>/ implementing GameModule
 * 2. Register it in GAME_MODULES below – home, history, players, backup & stats work automatically.
 */
export const GAME_MODULES: GameModule[] = [
  flip7ClassicModule,
  flip7VengeanceModule,
  dalmutiModule,
  skatModule,
];

export const PLANNED_GAMES: PlannedGamePreview[] = [
  {
    id: 'doppelkopf',
    name: 'Doppelkopf',
    subtitle: 'Re/Kontra, Ansagen & Sonderpunkte (später erweiterbar)',
    accentColor: '#8b5cf6',
  },
];

export function getGameModule(gameId: string): GameModule | undefined {
  return GAME_MODULES.find((g) => g.id === gameId);
}
