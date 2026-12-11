import React, { useEffect, useRef, useState } from 'react';
import { ZoomIn, ZoomOut, Check, X, Maximize } from 'lucide-react';
import { resizeImage } from '../utils/image';

interface ImageCropperProps {
  src: string | null;
  /** 框的寬高比，例如 4/3 或 1 */
  aspect?: number;
  onConfirm: (dataUrl: string) => void;
  onCancel: () => void;
}

/** 上傳照片後調整看得到的範圍：拖曳移動、滑桿或滾輪縮放，再裁成框內的畫面 */
export const ImageCropper: React.FC<ImageCropperProps> = ({ src, aspect = 4 / 3, onConfirm, onCancel }) => {
  const frameRef = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState({ w: 0, h: 0 });
  const [natural, setNatural] = useState({ w: 0, h: 0 });
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ px: number; py: number; x: number; y: number } | null>(null);

  useEffect(() => {
    if (!src) return;
    setZoom(1);
    const img = new Image();
    img.onload = () => setNatural({ w: img.naturalWidth, h: img.naturalHeight });
    img.src = src;
  }, [src]);

  useEffect(() => {
    if (!src) return;
    const measure = () => {
      const w = frameRef.current?.clientWidth || 0;
      setFrame({ w, h: w / aspect });
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [src, aspect]);

  const base = natural.w && frame.w ? Math.max(frame.w / natural.w, frame.h / natural.h) : 1;
  const scale = base * zoom;
  const dw = natural.w * scale;
  const dh = natural.h * scale;

  const clamp = (x: number, y: number) => ({
    x: Math.min(0, Math.max(frame.w - dw, x)),
    y: Math.min(0, Math.max(frame.h - dh, y)),
  });

  // 第一次載入或框大小改變時置中
  useEffect(() => {
    if (!natural.w || !frame.w) return;
    setPos({ x: (frame.w - natural.w * base) / 2, y: (frame.h - natural.h * base) / 2 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [natural.w, natural.h, frame.w, frame.h]);

  const changeZoom = (next: number) => {
    const z = Math.min(4, Math.max(1, next));
    // 以框的中心為基準縮放
    const cx = frame.w / 2;
    const cy = frame.h / 2;
    const ratio = z / zoom;
    const nx = cx - (cx - pos.x) * ratio;
    const ny = cy - (cy - pos.y) * ratio;
    const ndw = natural.w * base * z;
    const ndh = natural.h * base * z;
    setZoom(z);
    setPos({
      x: Math.min(0, Math.max(frame.w - ndw, nx)),
      y: Math.min(0, Math.max(frame.h - ndh, ny)),
    });
  };

  const onPointerDown = (e: React.PointerEvent) => {
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    dragRef.current = { px: e.clientX, py: e.clientY, x: pos.x, y: pos.y };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d) return;
    setPos(clamp(d.x + e.clientX - d.px, d.y + e.clientY - d.py));
  };
  const onPointerUp = () => {
    dragRef.current = null;
  };

  const confirm = () => {
    if (!src || !natural.w) return;
    const sx = -pos.x / scale;
    const sy = -pos.y / scale;
    const sw = frame.w / scale;
    const sh = frame.h / scale;
    const outW = Math.round(Math.min(1280, sw));
    const outH = Math.round(outW / aspect);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return onConfirm(src);
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
      onConfirm(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.src = src;
  };

  const useWhole = async () => {
    if (!src) return;
    onConfirm(await resizeImage(src, 1280));
  };

  if (!src) return null;

  return (
    <div className="fixed inset-0 z-[60] bg-black/70 flex items-center justify-center p-4">
      <div className="bg-[#fffaf2] border border-slate-700 rounded-3xl p-4 sm:p-5 w-full max-w-lg space-y-3 shadow-2xl">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-black text-white">調整照片範圍</h3>
          <button type="button" onClick={onCancel} className="text-slate-400 hover:text-white" title="取消">
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="text-[11px] text-slate-400">拖曳照片移動位置，用下方滑桿放大縮小，只留下想讓 AI 看的部分。</p>

        <div
          ref={frameRef}
          className="relative w-full overflow-hidden rounded-2xl bg-slate-950 border border-slate-700 touch-none select-none cursor-grab active:cursor-grabbing"
          style={{ height: frame.h || undefined, aspectRatio: frame.h ? undefined : String(aspect) }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onWheel={(e) => changeZoom(zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1))}
        >
          {natural.w > 0 && (
            <img
              src={src}
              alt="調整範圍"
              draggable={false}
              className="absolute max-w-none pointer-events-none"
              style={{ left: pos.x, top: pos.y, width: dw, height: dh }}
            />
          )}
          <div className="absolute inset-0 pointer-events-none border-2 border-white/70 rounded-2xl" />
        </div>

        <div className="flex items-center gap-2">
          <button type="button" onClick={() => changeZoom(zoom - 0.25)} className="p-1.5 rounded-lg bg-slate-800 text-slate-300" title="縮小">
            <ZoomOut className="w-4 h-4" />
          </button>
          <input
            type="range"
            min={1}
            max={4}
            step={0.01}
            value={zoom}
            onChange={(e) => changeZoom(Number(e.target.value))}
            className="flex-1 accent-cyan-500"
            aria-label="縮放"
          />
          <button type="button" onClick={() => changeZoom(zoom + 0.25)} className="p-1.5 rounded-lg bg-slate-800 text-slate-300" title="放大">
            <ZoomIn className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <button
            type="button"
            onClick={useWhole}
            className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <Maximize className="w-3.5 h-3.5" /> 使用整張照片
          </button>
          <button
            type="button"
            onClick={confirm}
            className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5"
          >
            <Check className="w-3.5 h-3.5" /> 確定範圍
          </button>
        </div>
      </div>
    </div>
  );
};
