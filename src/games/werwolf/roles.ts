import type {
  CustomWerwolfRoleDef,
  WerwolfFaction,
  WerwolfRoleDef,
  WerwolfRoleId,
} from './types';

const CUSTOM_ROLES_STORAGE_KEY = 'spieleblock_werwolf_custom_roles_v1';

export const BUILTIN_WERWOLF_ROLES: readonly WerwolfRoleDef[] = [
  // ---- DORF ----
  {
    id: 'dorfbewohner',
    name: 'Dorfbewohner:in',
    shortName: 'Dorf',
    faction: 'dorf',
    description:
      'Keine Sonderkraft in der Nacht – finde tagsüber durch geschicktes Diskutieren und Abstimmen die Werwölfe.',
    nightHint: 'Schläft die ganze Nacht durch.',
  },
  {
    id: 'seherin',
    name: 'Seher:in',
    shortName: 'Seher:in',
    faction: 'dorf',
    unique: true,
    description:
      'Darf jede Nacht die wahre Identität einer lebenden Person aufdecken.',
    nightHint: 'Wählt jede Nacht 1 Person und erfährt deren Rolle.',
  },
  {
    id: 'hexe',
    name: 'Hexe',
    shortName: 'Hexe',
    faction: 'dorf',
    unique: true,
    description:
      'Besitzt genau 1 Heiltrank und 1 Gifttrank für die gesamte Partie (Tränke füllen sich nicht auf!).',
    nightHint:
      'Sieht das Werwolf-Opfer; kann einmalig heilen und einmalig eine Person vergiften.',
  },
  {
    id: 'jaeger',
    name: 'Jäger:in',
    shortName: 'Jäger:in',
    faction: 'dorf',
    unique: true,
    description:
      'Stirbt diese Person (nachts oder am Tag), feuert sie einen letzten Schuss ab und nimmt sofort jemanden mit in den Tod.',
    nightHint: 'Schläft nachts; reagiert sofort bei eigenem Tod.',
  },
  {
    id: 'amor',
    name: 'Amor',
    shortName: 'Amor',
    faction: 'dorf',
    unique: true,
    description:
      'Wählt in Nacht 1 zwei Verliebte. Stirbt eine Person des Paars, stirbt die andere sofort aus Liebeskummer. Ein gemischtes Paar gewinnt gemeinsam allein!',
    nightHint: 'Wacht nur in Nacht 1 auf und bestimmt das Liebespaar.',
  },
  {
    id: 'beschuetzer',
    name: 'Beschützer:in',
    shortName: 'Beschütz.',
    faction: 'dorf',
    unique: true,
    description:
      'Schützt jede Nacht eine lebende Person vor Werwolf-Angriffen (nicht zweimal hintereinander dieselbe Person).',
    nightHint: 'Wählt jede Nacht 1 Person (nicht dieselbe wie letzte Nacht).',
  },
  {
    id: 'baum',
    name: 'Baum',
    shortName: 'Baum',
    faction: 'dorf',
    unique: true,
    description:
      'Zäh wie eine alte Eiche: Hält zwei Werwolf-Angriffe aus (der erste Angriff prallt ab, erst der zweite tötet).',
    nightHint: 'Passiv – überlebt den 1. Werwolf-Angriff automatisch.',
  },
  {
    id: 'blinzelmaedchen',
    name: 'Blinzelmädchen',
    shortName: 'Blinzeln',
    faction: 'dorf',
    unique: true,
    description:
      'Darf ausschließlich während der Werwolf-Phase vorsichtig blinzeln – lass dich nicht erwischen!',
    nightHint: 'Darf NUR während der Werwolf-Phase blinzeln!',
  },
  {
    id: 'bettmatratze',
    name: 'Bettmatratze',
    shortName: 'Matratze',
    faction: 'dorf',
    unique: true,
    description:
      'Schläft jede Nacht bei jemand anderem. Werwolf-Angriffe & Gifttrank auf sie direkt gehen ins Leere – stirbt aber die gastgebende Person, stirbt sie mit!',
    nightHint:
      'Wählt jede Nacht einen neuen Schlafplatz. Sicher vor direkten Angriffen, teilt aber das Schicksal der gastgebenden Person.',
  },

  // ---- WERWÖLFE ----
  {
    id: 'werwolf',
    name: 'Werwolf',
    shortName: 'Werwolf',
    faction: 'werwolf',
    description:
      'Wacht jede Nacht gemeinsam mit dem Rudel auf und wählt ein Opfer aus dem Dorf.',
    nightHint: 'Wählt gemeinsam mit allen Werwölfen 1 Opfer.',
  },
  {
    id: 'urwolf',
    name: 'Urwolf',
    shortName: 'Urwolf',
    faction: 'werwolf',
    unique: true,
    description:
      'Jagt mit den Werwölfen und darf einmal pro Spiel das Wolfsopfer heimlich infizieren statt es zu fressen – es wird selbst zum Werwolf!',
    nightHint: 'Einmalig pro Spiel: Wolfsopfer infizieren statt töten.',
  },
  {
    id: 'grosser_boeser_wolf',
    name: 'Großer Böser Wolf',
    shortName: 'Gr. Wolf',
    faction: 'werwolf',
    unique: true,
    description:
      'Jagt mit den Werwölfen und darf zusätzlich jede Nacht ein zweites Opfer fressen, solange noch kein Werwolf gestorben ist.',
    nightHint: 'Extra-Opfer jede Nacht, solange kein Wolf tot ist.',
  },
  {
    id: 'weisser_werwolf',
    name: 'Weißer Werwolf',
    shortName: 'Weißer W.',
    faction: 'solo',
    unique: true,
    description:
      'Wacht mit den Werwölfen auf, gewinnt aber NUR allein! Darf jede zweite Nacht (Nacht 2, 4, 6…) einen anderen Werwolf fressen.',
    nightHint: 'Wacht mit Wölfen auf + darf in geraden Nächten 1 Wolf töten.',
  },

  // ---- DRITTE PARTEI / SOLO ----
  {
    id: 'goethe',
    name: 'Goethe',
    shortName: 'Goethe',
    faction: 'solo',
    unique: true,
    description:
      'Verzaubert jede Nacht eine Person (oder zwei). Alle Verzauberten müssen für den Rest des Spiels in Reimen sprechen! Gewinnt allein, sobald alle anderen Lebenden verzaubert sind.',
    nightHint:
      'Verzaubert Spieler:innen dauerhaft (müssen für immer in Reimen sprechen!).',
  },
  {
    id: 'engel',
    name: 'Engel',
    shortName: 'Engel',
    faction: 'solo',
    unique: true,
    description:
      'Ziel: Lass dich direkt an Tag 1 vom Dorf lynchen – dann gewinnst du sofort allein! Danach spielst du normal für das Dorf weiter.',
    nightHint: 'Schläft nachts; gewinnt sofort bei Lynch an Tag 1.',
  },
];

export function customRoleToDef(custom: CustomWerwolfRoleDef): WerwolfRoleDef {
  return {
    id: custom.id,
    name: custom.name,
    shortName: custom.name.slice(0, 10),
    faction: custom.faction,
    description: custom.description || 'Eigene Sonderrolle eurer Runde.',
    nightHint:
      custom.wakePrompt ||
      (custom.wakeFrequency === 'never'
        ? 'Schläft nachts durch.'
        : custom.wakeFrequency === 'night1'
        ? 'Wacht nur in Nacht 1 auf.'
        : 'Wacht jede Nacht auf.'),
    isCustom: true,
    wakeFrequency: custom.wakeFrequency,
    actionType: custom.actionType,
  };
}

export function getAllRoles(customRoles: CustomWerwolfRoleDef[] = []): WerwolfRoleDef[] {
  return [...BUILTIN_WERWOLF_ROLES, ...customRoles.map(customRoleToDef)];
}

export function getRoleDef(
  roleId: WerwolfRoleId,
  customRoles: CustomWerwolfRoleDef[] = []
): WerwolfRoleDef {
  const builtin = BUILTIN_WERWOLF_ROLES.find((r) => r.id === roleId);
  if (builtin) return builtin;
  const custom = customRoles.find((r) => r.id === roleId);
  if (custom) return customRoleToDef(custom);
  return BUILTIN_WERWOLF_ROLES[0];
}

export function isWolfPackRole(roleId: WerwolfRoleId): boolean {
  return (
    roleId === 'werwolf' ||
    roleId === 'urwolf' ||
    roleId === 'grosser_boeser_wolf' ||
    roleId === 'weisser_werwolf'
  );
}

export function getFactionLabel(faction: WerwolfFaction): string {
  switch (faction) {
    case 'werwolf':
      return 'Werwölfe';
    case 'solo':
      return 'Solo / Dritte Partei';
    default:
      return 'Dorf';
  }
}

export function getFactionBadgeClass(faction: WerwolfFaction): string {
  switch (faction) {
    case 'werwolf':
      return 'ww-faction-wolf';
    case 'solo':
      return 'ww-faction-solo';
    default:
      return 'ww-faction-dorf';
  }
}

export function buildPresetRoleCounts(
  preset: 'klassik' | 'erweitert' | 'chaos',
  playerCount: number
): Record<string, number> {
  const n = Math.max(4, playerCount);
  const counts: Record<string, number> = {};

  if (preset === 'klassik') {
    const wolves = n >= 12 ? 3 : n >= 7 ? 2 : 1;
    counts.werwolf = wolves;
    counts.seherin = 1;
    if (n >= 5) counts.hexe = 1;
    if (n >= 6) counts.amor = 1;
    if (n >= 8) counts.jaeger = 1;
    if (n >= 9) counts.blinzelmaedchen = 1;
  } else if (preset === 'erweitert') {
    const wolves = n >= 11 ? 2 : 1;
    counts.werwolf = wolves;
    if (n >= 6) counts.urwolf = 1;
    counts.seherin = 1;
    counts.hexe = 1;
    if (n >= 5) counts.bettmatratze = 1;
    if (n >= 7) counts.beschuetzer = 1;
    if (n >= 8) counts.baum = 1;
    if (n >= 9) counts.amor = 1;
    if (n >= 10) counts.jaeger = 1;
    if (n >= 11) counts.goethe = 1;
  } else {
    // chaos
    counts.werwolf = n >= 10 ? 2 : 1;
    if (n >= 6) counts.grosser_boeser_wolf = 1;
    if (n >= 8) counts.weisser_werwolf = 1;
    counts.seherin = 1;
    counts.hexe = 1;
    counts.bettmatratze = 1;
    if (n >= 5) counts.goethe = 1;
    if (n >= 7) counts.blinzelmaedchen = 1;
    if (n >= 9) counts.engel = 1;
    if (n >= 10) counts.amor = 1;
    if (n >= 11) counts.jaeger = 1;
  }

  const assigned = Object.values(counts).reduce((a, b) => a + b, 0);
  if (assigned < n) {
    counts.dorfbewohner = n - assigned;
  }
  return counts;
}

export function loadSavedCustomWerwolfRoles(): CustomWerwolfRoleDef[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CUSTOM_ROLES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (r): r is CustomWerwolfRoleDef =>
        Boolean(r && typeof r.id === 'string' && typeof r.name === 'string')
    );
  } catch {
    return [];
  }
}

export function saveCustomWerwolfRoles(roles: CustomWerwolfRoleDef[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(CUSTOM_ROLES_STORAGE_KEY, JSON.stringify(roles));
}
