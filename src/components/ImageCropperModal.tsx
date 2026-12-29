import { PointerEvent, useEffect, useRef, useState } from 'react';
import { Check, Move, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';

interface ImageCropperModalProps {
  open: boolean;
  file: File | null;
  title?: string;
  onCancel: () => void;
  onConfirm: (croppedDataUrl: string) => void;
}

const CROP_BOX_SIZE = 256;

export function ImageCropperModal({
  open,
  file,
  title = 'Crop & Resize Logo',
  onCancel,
  onConfirm,
}: ImageCropperModalProps) {
  const [imgSrc, setImgSrc] = useState<string | null>(null);
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number }>({ w: 1, h: 1 });
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    if (!open || !file) {
      setImgSrc(null);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImgSrc(reader.result);
        setZoom(1);
        setOffset({ x: 0, y: 0 });
      }
    };
    reader.readAsDataURL(file);
  }, [open, file]);

  if (!open || !file) return null;

  // Compute cover base dimensions so zoom = 1 fits nicely in the 256x256 square
  const baseScale = Math.max(CROP_BOX_SIZE / naturalSize.w, CROP_BOX_SIZE / naturalSize.h);
  const drawScale = baseScale * zoom;
  const renderedW = naturalSize.w * drawScale;
  const renderedH = naturalSize.h * drawScale;

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: offset.x,
      origY: offset.y,
    };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setOffset({
      x: dragRef.current.origX + dx,
      y: dragRef.current.origY + dy,
    });
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    dragRef.current.active = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleSave = () => {
    const img = imgRef.current;
    if (!img) return;
    const canvas = document.createElement('canvas');
    canvas.width = CROP_BOX_SIZE;
    canvas.height = CROP_BOX_SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, CROP_BOX_SIZE, CROP_BOX_SIZE);

    const drawX = (CROP_BOX_SIZE - renderedW) / 2 + offset.x;
    const drawY = (CROP_BOX_SIZE - renderedH) / 2 + offset.y;
    ctx.drawImage(img, drawX, drawY, renderedW, renderedH);

    // JPEG 0.88 keeps image crisp while staying well below Firestore document limits
    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    onConfirm(dataUrl);
  };

  return (
    <div
      className="fixed inset-0 z-[80] bg-black/60 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onCancel}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 px-4 py-3.5 border-b border-slate-200">
          <h2 className="font-bold text-base text-[#0f172a]">{title}</h2>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel crop"
            className="min-h-[44px] min-w-[44px] rounded-xl secondary-btn flex items-center justify-center cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Interactive Square Viewport */}
          <div className="flex flex-col items-center gap-2">
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="relative h-64 w-64 rounded-2xl overflow-hidden bg-slate-100 border-2 border-[#0284c7] touch-none select-none cursor-grab active:cursor-grabbing"
            >
              {imgSrc && (
                <img
                  ref={imgRef}
                  src={imgSrc}
                  alt="Crop preview"
                  draggable={false}
                  onLoad={(e) => {
                    const el = e.currentTarget;
                    setNaturalSize({
                      w: el.naturalWidth || 1,
                      h: el.naturalHeight || 1,
                    });
                  }}
                  style={{
                    width: `${renderedW}px`,
                    height: `${renderedH}px`,
                    left: `${(CROP_BOX_SIZE - renderedW) / 2 + offset.x}px`,
                    top: `${(CROP_BOX_SIZE - renderedH) / 2 + offset.y}px`,
                  }}
                  className="absolute max-w-none pointer-events-none select-none"
                />
              )}
              {/* Crisp alignment guide grid */}
              <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 opacity-35">
                <div className="border-r border-b border-white/80" />
                <div className="border-r border-b border-white/80" />
                <div className="border-b border-white/80" />
                <div className="border-r border-b border-white/80" />
                <div className="border-r border-b border-white/80" />
                <div className="border-b border-white/80" />
                <div className="border-r border-white/80" />
                <div className="border-r border-white/80" />
                <div />
              </div>
            </div>
            <p className="flex items-center gap-1.5 text-xs text-slate-500">
              <Move className="h-3.5 w-3.5" />
              Drag to reposition · Adjust size below
            </p>
          </div>

          {/* Zoom / Resize Slider */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))}
              aria-label="Zoom out"
              className="min-h-[44px] min-w-[44px] rounded-xl secondary-btn flex items-center justify-center cursor-pointer"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <input
              type="range"
              min="0.5"
              max="3"
              step="0.02"
              value={zoom}
              onChange={(e) => setZoom(parseFloat(e.target.value))}
              aria-label="Resize logo"
              className="flex-1 accent-[#0284c7] cursor-pointer"
            />
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(3, Number((z + 0.15).toFixed(2))))}
              aria-label="Zoom in"
              className="min-h-[44px] min-w-[44px] rounded-xl secondary-btn flex items-center justify-center cursor-pointer"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setOffset({ x: 0, y: 0 });
              }}
              className="min-h-[48px] px-4 rounded-xl secondary-btn text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="flex-1 min-h-[48px] px-4 rounded-xl autoplay-btn text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Check className="h-4 w-4" />
              Apply Logo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
