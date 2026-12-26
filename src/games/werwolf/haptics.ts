const WW_VIBRATION_PREF_KEY = 'spieleblock_ww_vibration_v1';

export type WerwolfHapticEvent =
  | 'wake_turn'
  | 'amor_lover'
  | 'goethe_enchanted'
  | 'urwolf_infected'
  | 'hunter_shot'
  | 'mayor_event'
  | 'blinzel_wolf';

const HAPTIC_PATTERNS: Record<WerwolfHapticEvent, number[]> = {
  // Clear double pulse: wake up, it's your turn!
  wake_turn: [200, 90, 200],
  // Distinct heartbeat double-thump: Amor linked you!
  amor_lover: [120, 75, 120, 260, 120, 75, 120],
  // Rhythmic triple chime: Goethe enchanted you (rhymes!)
  goethe_enchanted: [90, 70, 90, 70, 220],
  // Deep long double buzz: Urwolf infected you!
  urwolf_infected: [320, 120, 320],
  // Urgent triple pulse: Jäger:in last shot!
  hunter_shot: [240, 80, 240, 80, 240],
  // Ceremonial pulse: Bürgermeister:in elected / succession
  mayor_event: [140, 75, 220],
  // Subtle single tap: Werwölfe are awake -> Blinzelmädchen may peek!
  blinzel_wolf: [110],
};

export function isVibrationSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.vibrate === 'function'
  );
}

export function loadWerwolfVibrationEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  const saved = localStorage.getItem(WW_VIBRATION_PREF_KEY);
  return saved === 'off' ? false : true;
}

export function saveWerwolfVibrationEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(WW_VIBRATION_PREF_KEY, enabled ? 'on' : 'off');
}

export function triggerWerwolfVibration(
  event: WerwolfHapticEvent,
  enabled: boolean
): void {
  if (!enabled || !isVibrationSupported()) return;
  try {
    navigator.vibrate(HAPTIC_PATTERNS[event]);
  } catch {
    // Ignore browser gesture/permission restrictions
  }
}
