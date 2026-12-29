import { dalmutiModule } from '../games/dalmuti';
import { doppelkopfModule } from '../games/doppelkopf';
import { flip7ClassicModule } from '../games/flip7-classic';
import { flip7VengeanceModule } from '../games/flip7-vengeance';
import { skatModule } from '../games/skat';
import { activityModule } from '../games/activity';
import { codenamesModule } from '../games/codenames';
import { werwolfModule } from '../games/werwolf';
import { sevenWondersModule } from '../games/seven-wonders';
import { chessModule } from '../games/chess';
import { wizardModule } from '../games/wizard';
import type { GameModule, PlannedGamePreview } from './types';

/**
 * Central game plugin registry.
 * Every registered GameModule is automatically available on Home, Matches, Players, Stats & Backup.
 */
export const GAME_MODULES: GameModule[] = [
  flip7ClassicModule,
  flip7VengeanceModule,
  dalmutiModule,
  skatModule,
  doppelkopfModule,
  wizardModule,
  sevenWondersModule,
  werwolfModule,
  codenamesModule,
  activityModule,
  chessModule,
];

export const PLANNED_GAMES: PlannedGamePreview[] = [];

export function getGameModule(gameId: string): GameModule | undefined {
  return GAME_MODULES.find((g) => g.id === gameId);
}
