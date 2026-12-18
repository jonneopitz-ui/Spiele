import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Eraser, Trash2, Undo2 } from 'lucide-react';
import type { ActivityStroke } from './types';

const LOGICAL_W = 360;
const LOGICAL_H = 240;
const CANVAS_BG = '#fffdf7';
const MAX_POINTS_PER_STROKE = 140;
const LIVE_THROTTLE_MS = 480;

const PALETTE_COLORS = [
  { hex: '#1e293b', label: 'Schwarz' },
  { hex: '#dc2626', label: 'Rot' },
  { hex: '#2563eb', label: 'Blau' },
  { hex: '#16a34a', label: 'Grün' },
  { hex: '#ea580c', label: 'Orange' },
  { hex: '#9333ea', label: 'Violett' },
];

const BRUSH_WIDTHS = [
  { size: 3, label: 'Fein' },
  { size: 6, label: 'Mittel' },
  { size: 11, label: 'Dick' },
];

interface ActivityCanvasProps {
  strokes: ActivityStroke[];
  canDraw: boolean;
  liveSyncEnabled: boolean;
  onSyncStrokes: (nextStrokes: ActivityStroke[]) => void;
}

function drawStrokeOnCtx(ctx: CanvasRenderingContext2D, stroke: ActivityStroke) {
  const pts = stroke.points;
  if (pts.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = stroke.isEraser ? CANVAS_BG : stroke.color;
  ctx.fillStyle = stroke.isEraser ? CANVAS_BG : stroke.color;
  ctx.lineWidth = stroke.isEraser ? stroke.width * 2.1 : stroke.width;

  if (pts.length === 2) {
    ctx.beginPath();
    ctx.arc(pts[0], pts[1], ctx.lineWidth / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) {
    ctx.lineTo(pts[i], pts[i + 1]);
  }
  ctx.stroke();
  ctx.restore();
}

export const ActivityCanvas: React.FC<ActivityCanvasProps> = ({
  strokes,
  canDraw,
  liveSyncEnabled,
  onSyncStrokes,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [brushColor, setBrushColor] = useState('#1e293b');
  const [brushWidth, setBrushWidth] = useState(5);
  const [isEraser, setIsEraser] = useState(false);

  // Local mirror keeps drawing 60fps smooth even while Firestore syncs asynchronously
  const [localStrokes, setLocalStrokes] = useState<ActivityStroke[]>(strokes);
  const activeStrokeRef = useRef<ActivityStroke | null>(null);
  const isDrawingRef = useRef(false);
  const lastSyncTimeRef = useRef(0);

  // Accept incoming remote strokes when not actively mid-stroke
  useEffect(() => {
    if (!isDrawingRef.current) {
      setLocalStrokes(strokes);
    }
  }, [strokes]);

  const redrawCanvas = useCallback(
    (list: ActivityStroke[], inProgress?: ActivityStroke | null) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = LOGICAL_W * dpr;
      const targetH = LOGICAL_H * dpr;
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = CANVAS_BG;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      for (const s of list) {
        drawStrokeOnCtx(ctx, s);
      }
      if (inProgress) {
        drawStrokeOnCtx(ctx, inProgress);
      }
    },
    []
  );

  useEffect(() => {
    redrawCanvas(localStrokes, activeStrokeRef.current);
  }, [localStrokes, redrawCanvas]);

  const getLogicalPoint = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const canvas = canvasRef.current;
    if (!canvas) return [0, 0];
    const rect = canvas.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / Math.max(1, rect.width)) * LOGICAL_W);
    const y = Math.round(((e.clientY - rect.top) / Math.max(1, rect.height)) * LOGICAL_H);
    return [
      Math.max(0, Math.min(LOGICAL_W, x)),
      Math.max(0, Math.min(LOGICAL_H, y)),
    ];
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canDraw) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const [x, y] = getLogicalPoint(e);
    isDrawingRef.current = true;
    const stroke: ActivityStroke = {
      color: brushColor,
      width: brushWidth,
      ...(isEraser ? { isEraser: true } : {}),
      points: [x, y],
    };
    activeStrokeRef.current = stroke;
    redrawCanvas(localStrokes, stroke);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canDraw || !isDrawingRef.current || !activeStrokeRef.current) return;
    e.preventDefault();
    const [x, y] = getLogicalPoint(e);
    const pts = activeStrokeRef.current.points;
    const prevX = pts[pts.length - 2];
    const prevY = pts[pts.length - 1];
    const distSq = (x - prevX) * (x - prevX) + (y - prevY) * (y - prevY);
    // Skip micro-jitter points (< 3px) to keep Firestore payloads super compact
    if (distSq < 9) return;

    if (pts.length < MAX_POINTS_PER_STROKE * 2) {
      pts.push(x, y);
    }
    redrawCanvas(localStrokes, activeStrokeRef.current);

    // Optional live mid-stroke snapshot throttled to ~480ms (Spark-plan-safe!)
    const now = Date.now();
    if (liveSyncEnabled && now - lastSyncTimeRef.current >= LIVE_THROTTLE_MS) {
      lastSyncTimeRef.current = now;
      const previewSnapshot: ActivityStroke = {
        ...activeStrokeRef.current,
        points: [...activeStrokeRef.current.points],
      };
      onSyncStrokes([...localStrokes, previewSnapshot]);
    }
  };

  const finishStroke = () => {
    if (!isDrawingRef.current || !activeStrokeRef.current) return;
    const finished: ActivityStroke = {
      ...activeStrokeRef.current,
      points: [...activeStrokeRef.current.points],
    };
    activeStrokeRef.current = null;
    isDrawingRef.current = false;

    const next = [...localStrokes, finished].slice(-65);
    setLocalStrokes(next);
    lastSyncTimeRef.current = Date.now();
    if (liveSyncEnabled) {
      onSyncStrokes(next);
    }
  };

  const handleUndo = () => {
    if (!canDraw || localStrokes.length === 0) return;
    const next = localStrokes.slice(0, -1);
    setLocalStrokes(next);
    if (liveSyncEnabled) {
      onSyncStrokes(next);
    }
  };

  const handleClear = () => {
    if (!canDraw || localStrokes.length === 0) return;
    setLocalStrokes([]);
    if (liveSyncEnabled) {
      onSyncStrokes([]);
    }
  };

  return (
    <div className="act-canvas-shell stack-xs">
      <div className="act-canvas-frame">
        <canvas
          ref={canvasRef}
          className={`act-canvas-el ${canDraw ? 'drawable' : 'readonly'}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
        />
        {!canDraw && localStrokes.length === 0 && (
          <div className="act-canvas-empty-hint">
            {liveSyncEnabled
              ? 'Live-Zeichenbrett wartet auf den ersten Strich…'
              : 'Live-Zeichenbrett ist deaktiviert (lokal / Papier).'}
          </div>
        )}
      </div>

      {canDraw && (
        <div className="act-canvas-toolbar">
          <div className="act-swatch-row">
            {PALETTE_COLORS.map((c) => (
              <button
                key={c.hex}
                type="button"
                className={`act-color-swatch ${
                  !isEraser && brushColor === c.hex ? 'active' : ''
                }`}
                style={{ backgroundColor: c.hex }}
                onClick={() => {
                  setIsEraser(false);
                  setBrushColor(c.hex);
                }}
                aria-label={`Farbe ${c.label}`}
                title={c.label}
              />
            ))}
            <button
              type="button"
              className={`mini-icon-btn ${isEraser ? 'act-tool-active' : ''}`}
              onClick={() => setIsEraser((e) => !e)}
              aria-label="Radierer"
              title="Radierer"
            >
              <Eraser size={15} />
            </button>
          </div>

          <div className="row-actions" style={{ gap: 5 }}>
            {BRUSH_WIDTHS.map((b) => (
              <button
                key={b.size}
                type="button"
                className={`act-width-btn ${brushWidth === b.size ? 'active' : ''}`}
                onClick={() => setBrushWidth(b.size)}
                aria-label={`Stiftstärke ${b.label}`}
                title={b.label}
              >
                <span
                  style={{
                    width: b.size + 2,
                    height: b.size + 2,
                    borderRadius: '50%',
                    backgroundColor: 'currentColor',
                  }}
                />
              </button>
            ))}

            <button
              type="button"
              className="mini-icon-btn"
              disabled={localStrokes.length === 0}
              onClick={handleUndo}
              aria-label="Letzten Strich rückgängig"
              title="Rückgängig"
            >
              <Undo2 size={15} />
            </button>

            <button
              type="button"
              className="mini-icon-btn danger"
              disabled={localStrokes.length === 0}
              onClick={handleClear}
              aria-label="Leinwand leeren"
              title="Alles löschen"
            >
              <Trash2 size={15} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
