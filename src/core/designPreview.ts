import type { TofuDesignId } from './tofuShop';

export const DESIGN_PREVIEW_DURATION_MS = 10_000;
export const DESIGN_PREVIEW_MAX_USES = 3;
export const DESIGN_PREVIEW_COOLDOWN_MS = 20 * 60 * 1000;

const PREVIEW_QUOTA_STORAGE_KEY = 'spieleblock_design_preview_quota_v1';

export interface DesignPreviewQuotaState {
  /** Number of previews started in the current 3-preview window (0..3) */
  usedCount: number;
  /** Timestamp (ms) until which previews are locked after 3 uses */
  cooldownUntil: number | null;
}

export interface ActiveDesignPreview {
  designId: TofuDesignId;
  startedAt: number;
  endsAt: number;
  previewTheme: 'dark' | 'light';
}

export function loadPreviewQuota(now: number = Date.now()): DesignPreviewQuotaState {
  if (typeof window === 'undefined') {
    return { usedCount: 0, cooldownUntil: null };
  }
  try {
    const raw = localStorage.getItem(PREVIEW_QUOTA_STORAGE_KEY);
    if (!raw) return { usedCount: 0, cooldownUntil: null };
    const parsed = JSON.parse(raw) as Partial<DesignPreviewQuotaState>;
    const usedCount =
      typeof parsed.usedCount === 'number' && Number.isFinite(parsed.usedCount)
        ? Math.max(0, Math.min(DESIGN_PREVIEW_MAX_USES, Math.floor(parsed.usedCount)))
        : 0;
    const cooldownUntil =
      typeof parsed.cooldownUntil === 'number' && Number.isFinite(parsed.cooldownUntil)
        ? parsed.cooldownUntil
        : null;

    // Auto-reset quota once the 20-minute cooldown has elapsed
    if (cooldownUntil !== null && now >= cooldownUntil) {
      const fresh: DesignPreviewQuotaState = { usedCount: 0, cooldownUntil: null };
      savePreviewQuota(fresh);
      return fresh;
    }

    return { usedCount, cooldownUntil };
  } catch {
    return { usedCount: 0, cooldownUntil: null };
  }
}

export function savePreviewQuota(state: DesignPreviewQuotaState): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(PREVIEW_QUOTA_STORAGE_KEY, JSON.stringify(state));
}

export function getPreviewCooldownRemainingMs(
  quota: DesignPreviewQuotaState,
  now: number = Date.now()
): number {
  if (!quota.cooldownUntil) return 0;
  return Math.max(0, quota.cooldownUntil - now);
}

export function getPreviewRemainingUses(
  quota: DesignPreviewQuotaState,
  now: number = Date.now()
): number {
  if (quota.cooldownUntil !== null && now >= quota.cooldownUntil) {
    return DESIGN_PREVIEW_MAX_USES;
  }
  if (quota.cooldownUntil !== null && now < quota.cooldownUntil) {
    return 0;
  }
  return Math.max(0, DESIGN_PREVIEW_MAX_USES - quota.usedCount);
}

/**
 * Consumes 1 preview attempt on this device.
 * On the 3rd attempt, schedules the 20-minute cooldown starting right when the 10-second preview ends.
 */
export function consumePreviewAttempt(
  now: number = Date.now()
): { allowed: boolean; nextQuota: DesignPreviewQuotaState; endsAt: number } {
  const current = loadPreviewQuota(now);
  if (current.cooldownUntil !== null && now < current.cooldownUntil) {
    return { allowed: false, nextQuota: current, endsAt: now };
  }

  const nextUsed = current.usedCount + 1;
  const endsAt = now + DESIGN_PREVIEW_DURATION_MS;
  const nextQuota: DesignPreviewQuotaState =
    nextUsed >= DESIGN_PREVIEW_MAX_USES
      ? {
          usedCount: DESIGN_PREVIEW_MAX_USES,
          cooldownUntil: endsAt + DESIGN_PREVIEW_COOLDOWN_MS,
        }
      : {
          usedCount: nextUsed,
          cooldownUntil: null,
        };

  savePreviewQuota(nextQuota);
  return { allowed: true, nextQuota, endsAt };
}

export function formatCooldownMmSs(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
