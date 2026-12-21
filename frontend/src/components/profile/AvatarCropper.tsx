import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from "react";
import { Loader2, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";

import {
  AVATAR_OUTPUT_SIZE,
  canvasToOptimizedBlob,
  formatBytes,
} from "@/lib/avatar-upload";

const VIEWPORT_SIZE = 240;

type CropResult = {
  blob: Blob;
  previewUrl: string;
  mimeType: string;
};

type AvatarCropperProps = {
  imageSrc: string;
  onConfirm: (result: CropResult) => void;
  onCancel: () => void;
};

function clampOffset(
  offset: { x: number; y: number },
  zoom: number,
  baseScale: number,
  natW: number,
  natH: number,
) {
  const scaledW = natW * baseScale * zoom;
  const scaledH = natH * baseScale * zoom;
  const maxX = Math.max(0, (scaledW - VIEWPORT_SIZE) / 2);
  const maxY = Math.max(0, (scaledH - VIEWPORT_SIZE) / 2);
  return {
    x: Math.min(maxX, Math.max(-maxX, offset.x)),
    y: Math.min(maxY, Math.max(-maxY, offset.y)),
  };
}

export function AvatarCropper({
  imageSrc,
  onConfirm,
  onCancel,
}: AvatarCropperProps) {
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);

  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [processing, setProcessing] = useState(false);
  const [estimatedSize, setEstimatedSize] = useState<string | null>(null);

  const baseScaleRef = useRef(1);

  useEffect(() => {
    setReady(false);
    setLoadError(null);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setEstimatedSize(null);

    const img = new Image();
    img.onload = () => {
      imageRef.current = img;
      // Cover the square viewport at zoom = 1.
      baseScaleRef.current = Math.max(
        VIEWPORT_SIZE / img.naturalWidth,
        VIEWPORT_SIZE / img.naturalHeight,
      );
      setReady(true);
    };
    img.onerror = () => {
      setLoadError("Could not read this image. Please choose another file.");
    };
    img.src = imageSrc;

    return () => {
      imageRef.current = null;
    };
  }, [imageSrc]);

  const drawToCanvas = useCallback(
    (canvas: HTMLCanvasElement, size: number) => {
      const img = imageRef.current;
      const ctx = canvas.getContext("2d");
      if (!img || !ctx) return;

      const ratio = size / VIEWPORT_SIZE;
      const totalScale = baseScaleRef.current * zoom * ratio;
      const drawW = img.naturalWidth * totalScale;
      const drawH = img.naturalHeight * totalScale;
      const dx = (size - drawW) / 2 + offset.x * ratio;
      const dy = (size - drawH) / 2 + offset.y * ratio;

      ctx.clearRect(0, 0, size, size);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, dx, dy, drawW, drawH);
    },
    [offset.x, offset.y, zoom],
  );

  // Render crisp preview on canvas whenever zoom or pan changes.
  useEffect(() => {
    if (!ready || !previewCanvasRef.current) return;
    drawToCanvas(previewCanvasRef.current, VIEWPORT_SIZE);
  }, [drawToCanvas, ready]);

  // Debounced output size estimate so the user sees the tiny optimized size live.
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      const out = document.createElement("canvas");
      out.width = AVATAR_OUTPUT_SIZE;
      out.height = AVATAR_OUTPUT_SIZE;
      drawToCanvas(out, AVATAR_OUTPUT_SIZE);
      void canvasToOptimizedBlob(out)
        .then(({ blob, mimeType }) => {
          if (cancelled) return;
          const label = mimeType === "image/webp" ? "WebP" : "JPEG";
          setEstimatedSize(`${AVATAR_OUTPUT_SIZE}×${AVATAR_OUTPUT_SIZE} ${label} · ${formatBytes(blob.size)}`);
        })
        .catch(() => {});
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [drawToCanvas, ready]);

  function applyZoom(nextZoom: number) {
    const img = imageRef.current;
    const clampedZoom = Math.min(3, Math.max(1, nextZoom));
    setZoom(clampedZoom);
    if (img) {
      setOffset((prev) =>
        clampOffset(
          prev,
          clampedZoom,
          baseScaleRef.current,
          img.naturalWidth,
          img.naturalHeight,
        ),
      );
    }
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (!ready) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      originX: offset.x,
      originY: offset.y,
    };
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    const img = imageRef.current;
    if (!drag || !img) return;
    const next = {
      x: drag.originX + (event.clientX - drag.startX),
      y: drag.originY + (event.clientY - drag.startY),
    };
    setOffset(
      clampOffset(next, zoom, baseScaleRef.current, img.naturalWidth, img.naturalHeight),
    );
  }

  function handlePointerUp() {
    dragRef.current = null;
  }

  function handleWheel(event: ReactWheelEvent<HTMLDivElement>) {
    if (!ready) return;
    event.preventDefault();
    applyZoom(zoom - event.deltaY * 0.0015);
  }

  async function handleConfirm() {
    if (!ready) return;
    setProcessing(true);
    try {
      const out = document.createElement("canvas");
      out.width = AVATAR_OUTPUT_SIZE;
      out.height = AVATAR_OUTPUT_SIZE;
      drawToCanvas(out, AVATAR_OUTPUT_SIZE);
      const { blob, mimeType } = await canvasToOptimizedBlob(out);
      const previewUrl = URL.createObjectURL(blob);
      onConfirm({ blob, previewUrl, mimeType });
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "Failed to crop image.",
      );
    } finally {
      setProcessing(false);
    }
  }

  if (loadError) {
    return (
      <div className="space-y-4 rounded-[20px] border-2 border-[#fecdca] bg-[#fef3f2] p-5 text-center">
        <p className="text-[13px] font-bold text-[#b42318]">{loadError}</p>
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex h-10 cursor-pointer items-center justify-center rounded-[12px] border-2 border-[#e5e7eb] bg-white px-4 text-[13px] font-extrabold text-[#1f2430]"
        >
          Choose another photo
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4 rounded-[20px] border-2 border-[#e5e7eb] bg-[#f6f7f9] p-4 dark:border-border dark:bg-secondary/40">
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        className="relative size-[240px] cursor-grab touch-none select-none overflow-hidden rounded-[16px] bg-[#1f2430] active:cursor-grabbing"
      >
        {!ready ? (
          <div className="grid size-full place-items-center text-white/80">
            <Loader2 className="size-6 animate-spin" />
          </div>
        ) : null}
        <canvas
          ref={previewCanvasRef}
          width={VIEWPORT_SIZE}
          height={VIEWPORT_SIZE}
          className="size-full"
        />
        {/* Circular crop mask overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full ring-[48px] ring-black/50"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full border-2 border-white/90 shadow-inner"
        />
      </div>

      <p className="text-[12px] font-bold text-muted-foreground">
        Drag to reposition · Scroll or slide to zoom
      </p>

      <div className="flex w-full items-center gap-2.5 px-1">
        <button
          type="button"
          onClick={() => applyZoom(zoom - 0.15)}
          aria-label="Zoom out"
          className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-[10px] border border-[#e5e7eb] bg-white text-muted-foreground hover:text-foreground dark:border-border dark:bg-card"
        >
          <ZoomOut className="size-4" />
        </button>
        <input
          type="range"
          min={1}
          max={3}
          step={0.01}
          value={zoom}
          onChange={(event) => applyZoom(Number(event.target.value))}
          aria-label="Zoom"
          className="h-2 flex-1 cursor-pointer accent-[#58cc02]"
        />
        <button
          type="button"
          onClick={() => applyZoom(zoom + 0.15)}
          aria-label="Zoom in"
          className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-[10px] border border-[#e5e7eb] bg-white text-muted-foreground hover:text-foreground dark:border-border dark:bg-card"
        >
          <ZoomIn className="size-4" />
        </button>
        <button
          type="button"
          onClick={() => {
            setZoom(1);
            setOffset({ x: 0, y: 0 });
          }}
          aria-label="Reset crop"
          className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-[10px] border border-[#e5e7eb] bg-white text-muted-foreground hover:text-foreground dark:border-border dark:bg-card"
        >
          <RotateCcw className="size-3.5" />
        </button>
      </div>

      {estimatedSize ? (
        <span className="rounded-full bg-[#eefbe3] px-3 py-1 text-[11px] font-extrabold text-[#2b6b00] dark:bg-emerald-500/20 dark:text-emerald-300">
          Optimized output: {estimatedSize}
        </span>
      ) : null}

      <div className="flex w-full gap-2">
        <button
          type="button"
          onClick={() => void handleConfirm()}
          disabled={!ready || processing}
          className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-[12px] border-b-4 border-[#46a302] bg-[#58cc02] text-[13px] font-extrabold text-[#173a00] transition-all hover:bg-[#61d800] active:translate-y-[2px] active:border-b-2 disabled:opacity-60"
        >
          {processing ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Optimizing…
            </>
          ) : (
            "Apply crop"
          )}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={processing}
          className="inline-flex h-11 cursor-pointer items-center justify-center rounded-[12px] border-2 border-[#e5e7eb] bg-white px-4 text-[13px] font-extrabold text-[#1f2430] hover:bg-[#f6f7f9] dark:border-border dark:bg-card dark:text-foreground"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
