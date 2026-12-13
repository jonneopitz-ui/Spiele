import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, QrCode, Share2 } from 'lucide-react';
import { generateQrMatrix } from '../core/qrcode';

const FALLBACK_APP_URL = 'https://jonneopitz-ui.github.io/Spiele/';

function getShareableAppUrl(): string {
  if (typeof window === 'undefined') return FALLBACK_APP_URL;
  const { origin, pathname, hostname } = window.location;
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return FALLBACK_APP_URL;
  }
  return `${origin}${pathname}`;
}

export const ShareAppCard: React.FC = () => {
  const [copied, setCopied] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);

  const appUrl = useMemo(() => getShareableAppUrl(), []);
  const qrMatrix = useMemo(() => generateQrMatrix(appUrl), [appUrl]);

  const moduleCount = qrMatrix.length;
  const quietZone = 4;
  const totalDim = moduleCount + quietZone * 2;

  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(appUrl);
      } else {
        const input = document.createElement('input');
        input.value = appUrl;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }
      setCopied(true);
      setShareNote('Link in die Zwischenablage kopiert.');
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setShareNote('Link konnte nicht automatisch kopiert werden – bitte manuell markieren.');
    }
  };

  const handleNativeShare = async () => {
    if (!canNativeShare) {
      await handleCopyLink();
      return;
    }
    try {
      await navigator.share({
        title: 'Spieleblock',
        text: 'Punkte-App für Flip 7, Der/Die Große Dalmuti, Skat & Doppelkopf:',
        url: appUrl,
      });
    } catch (err) {
      // Ignore user-cancelled share sheet
      if (err instanceof Error && err.name === 'AbortError') return;
      await handleCopyLink();
    }
  };

  const handleDownloadQrPng = () => {
    const scale = 12;
    const canvasSize = totalDim * scale;
    const canvas = document.createElement('canvas');
    canvas.width = canvasSize;
    canvas.height = canvasSize;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvasSize, canvasSize);

    ctx.fillStyle = '#0f172a';
    for (let r = 0; r < moduleCount; r++) {
      for (let c = 0; c < moduleCount; c++) {
        if (qrMatrix[r][c]) {
          ctx.fillRect(
            (c + quietZone) * scale,
            (r + quietZone) * scale,
            scale,
            scale
          );
        }
      }
    }

    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'spieleblock-qr.png';
      a.click();
      URL.revokeObjectURL(url);
    }, 'image/png');
  };

  return (
    <div className="surface-card stack-sm">
      <div className="section-row-head">
        <div className="player-ident">
          <QrCode size={18} />
          <h3 className="card-title">App teilen</h3>
        </div>
        <span className="muted-xs">Offline-QR-Code</span>
      </div>

      <p className="muted-xs">
        Einfach den QR-Code mit der Handykamera scannen oder den Link verschicken – andere können Spieleblock sofort im Browser öffnen und auf dem Startbildschirm installieren.
      </p>

      {/* High-contrast white QR card for reliable camera scanning in both Light & Dark Mode */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 10,
          padding: '14px 12px',
          borderRadius: 14,
          background: '#ffffff',
          border: '1px solid var(--border-strong)',
        }}
      >
        <svg
          viewBox={`0 0 ${totalDim} ${totalDim}`}
          width="196"
          height="196"
          shapeRendering="crispEdges"
          role="img"
          aria-label={`QR-Code für ${appUrl}`}
          style={{ display: 'block', maxWidth: '100%', height: 'auto' }}
        >
          <rect width={totalDim} height={totalDim} fill="#ffffff" />
          {qrMatrix.map((row, r) =>
            row.map((dark, c) =>
              dark ? (
                <rect
                  key={`${r}-${c}`}
                  x={c + quietZone}
                  y={r + quietZone}
                  width={1}
                  height={1}
                  fill="#0f172a"
                />
              ) : null
            )
          )}
        </svg>
        <span
          style={{
            fontSize: '0.74rem',
            fontWeight: 600,
            color: '#334155',
            wordBreak: 'break-all',
            textAlign: 'center',
          }}
        >
          {appUrl}
        </span>
      </div>

      {/* Share & Copy Actions */}
      <div className="inline-form">
        {canNativeShare && (
          <button
            type="button"
            className="btn btn-primary"
            style={{ flex: 1 }}
            onClick={handleNativeShare}
          >
            <Share2 size={17} />
            <span>Link teilen</span>
          </button>
        )}

        <button
          type="button"
          className={canNativeShare ? 'btn btn-secondary' : 'btn btn-primary'}
          style={{ flex: 1 }}
          onClick={handleCopyLink}
        >
          {copied ? <Check size={17} /> : <Copy size={17} />}
          <span>{copied ? 'Kopiert!' : 'Link kopieren'}</span>
        </button>
      </div>

      <button
        type="button"
        className="btn btn-secondary btn-sm btn-full"
        onClick={handleDownloadQrPng}
      >
        <Download size={15} />
        <span>QR-Code als Bild (PNG) speichern</span>
      </button>

      {shareNote && <p className="muted-xs">{shareNote}</p>}
    </div>
  );
};
