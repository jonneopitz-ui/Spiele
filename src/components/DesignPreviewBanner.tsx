import React from 'react';
import { Eye, Sparkles, X } from 'lucide-react';
import {
  DESIGN_PREVIEW_DURATION_MS,
  type ActiveDesignPreview,
} from '../core/designPreview';

interface DesignPreviewBannerProps {
  preview: ActiveDesignPreview;
  nowMs: number;
  remainingUsesAfterThis: number;
  hasBottomNav: boolean;
  onStopPreview: () => void;
  onOpenShop: () => void;
}

export const DesignPreviewBanner: React.FC<DesignPreviewBannerProps> = ({
  preview,
  nowMs,
  remainingUsesAfterThis,
  hasBottomNav,
  onStopPreview,
  onOpenShop,
}) => {
  const remainingMs = Math.max(0, preview.endsAt - nowMs);
  const secondsLeft = Math.max(1, Math.ceil(remainingMs / 1000));
  const pct = Math.max(
    0,
    Math.min(100, (remainingMs / DESIGN_PREVIEW_DURATION_MS) * 100)
  );
  const label =
    preview.designId === 'steampunk'
      ? 'Steampunk-Design'
      : 'Cyberpunk-Design';

  return (
    <div
      className={`design-preview-banner ${hasBottomNav ? 'above-nav' : ''}`}
      role="status"
      aria-live="polite"
    >
      <div className="design-preview-banner-top">
        <div className="player-ident" style={{ minWidth: 0 }}>
          <Eye size={15} />
          <div className="design-preview-banner-text">
            <strong>
              Vorschau: {label} ({secondsLeft}s)
            </strong>
            <span className="muted-xs">
              Du kannst überall durchscrollen!{' '}
              {remainingUsesAfterThis > 0
                ? `Danach noch ${remainingUsesAfterThis}× verfügbar.`
                : 'Danach 20 Min. Pause.'}
            </span>
          </div>
        </div>

        <div className="row-actions" style={{ flexShrink: 0 }}>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onOpenShop}
          >
            <Sparkles size={13} />
            <span>Tofu-Shop</span>
          </button>
          <button
            type="button"
            className="mini-icon-btn"
            onClick={onStopPreview}
            aria-label="Vorschau beenden"
            title="Vorschau beenden"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      <div className="design-preview-progress-track" aria-hidden="true">
        <div
          className="design-preview-progress-fill"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
};
