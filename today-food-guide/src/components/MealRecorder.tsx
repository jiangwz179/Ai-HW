import React, { useRef, useState } from 'react';
import { Camera, Upload, Loader2, CheckCircle2, Pencil, X } from 'lucide-react';
import { AnalysisResult, DietLogEntry, MealType } from '../types';
import { CameraModal } from './CameraModal';
import { readFileAsDataUrl, resizeImage } from '../utils/image';
import { ImageCropper } from './ImageCropper';
import { MealTypePicker } from './EntryEditor';
import { guessMealType } from '../utils/skills';

interface MealRecorderProps {
  onSave: (entry: DietLogEntry) => void;
  onError: (message: string) => void;
}

/**
 * 飲食紀錄：拍下「已經吃的這一餐」，AI 辨識照片裡的食物，確認（可修改）後記進飲食日記。
 * 這裡和「今天吃什麼」的推薦完全分開，記下的就是照片裡的那道菜。
 */
export const MealRecorder: React.FC<MealRecorderProps> = ({ onSave, onError }) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [photo, setPhoto] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [name, setName] = useState('');
  const [price, setPrice] = useState(0);
  const [calories, setCalories] = useState(0);
  const [mealType, setMealType] = useState<MealType>(guessMealType());
  const [cropSrc, setCropSrc] = useState<string | null>(null);

  const reset = () => {
    setPhoto('');
    setResult(null);
    setName('');
    setPrice(0);
    setCalories(0);
    setMealType(guessMealType());
  };

  const analyze = async (dataUrl: string) => {
    const small = await resizeImage(dataUrl, 1280);
    setPhoto(small);
    setResult(null);
    setIsAnalyzing(true);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 60000);
    try {
      const res = await fetch('/api/analyze-food', {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'record',
          imageBase64: small.split(',')[1],
          mimeType: 'image/jpeg',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || `辨識失敗（${res.status}）`);
      const r = data as AnalysisResult;
      setResult(r);
      setName(r.detectedName);
      setPrice(r.estimatedPrice);
      setCalories(r.calories);
    } catch (err: any) {
      onError(
        err?.name === 'AbortError'
          ? 'AI 想太久了，請再試一次，或換一張清楚一點的照片。'
          : err?.message || 'AI 暫時無法辨識，請稍後再試。'
      );
      setPhoto('');
    } finally {
      clearTimeout(timer);
      setIsAnalyzing(false);
    }
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return onError('請上傳照片檔案（JPG、PNG 等）');
    setCropSrc(await readFileAsDataUrl(file));
  };

  const save = async () => {
    if (!result) return;
    const thumb = await resizeImage(photo, 240, 0.7);
    const title = name.trim() || result.detectedName;
    onSave({
      id: Date.now().toString(),
      timestamp: Date.now(),
      mealType: mealType.trim() || '其他',
      selectedOptionTitle: title,
      detectedName: title,
      category: result.category,
      price: Math.max(0, Math.round(price)),
      calories: Math.max(0, Math.round(calories)),
      macros: {
        protein: result.macros.protein,
        carbs: result.macros.carbs,
        fat: result.macros.fat,
      },
      vegServings: result.macros.vegServings,
      fruitServings: result.macros.fruitServings,
      imageUrl: thumb,
      isDemo: false,
    });
    reset();
  };

  return (
    <section className="bg-[#fffaf2]/90 border border-white/10 rounded-3xl p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-white">📸 記錄這一餐</h2>
          <p className="text-xs text-slate-400 mt-1">
            拍下你吃的食物，AI 會認出是什麼、估算熱量和營養，確認後就記進飲食日記。
          </p>
        </div>
      </div>

      {!photo && (
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setIsCameraOpen(true)}
            className="py-6 rounded-2xl border-2 border-dashed border-cyan-500/40 bg-cyan-500/5 hover:bg-cyan-500/10 text-cyan-300 text-sm font-bold flex flex-col items-center gap-2 transition"
          >
            <Camera className="w-6 h-6" /> 拍照
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="py-6 rounded-2xl border-2 border-dashed border-slate-700 bg-slate-900/60 hover:bg-slate-800 text-slate-300 text-sm font-bold flex flex-col items-center gap-2 transition"
          >
            <Upload className="w-6 h-6" /> 從相簿選照片
          </button>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
        </div>
      )}

      {photo && (
        <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-4 items-start">
          <div className="relative">
            <img src={photo} alt="這一餐" className="w-full md:w-[200px] aspect-square object-cover rounded-2xl border border-slate-700" />
            {!isAnalyzing && (
              <button
                type="button"
                onClick={reset}
                className="absolute top-2 right-2 w-7 h-7 rounded-full bg-slate-950/80 text-slate-300 flex items-center justify-center"
                title="換一張"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {isAnalyzing && (
            <div className="flex items-center gap-2 text-sm text-slate-300 py-6">
              <Loader2 className="w-5 h-5 animate-spin text-cyan-400" /> AI 正在認這是什麼食物…
            </div>
          )}

          {result && !isAnalyzing && (
            <div className="space-y-3">
              <div>
                <span className="text-[11px] text-slate-400">這是哪一餐？</span>
                <div className="mt-1">
                  <MealTypePicker value={mealType} onChange={setMealType} />
                </div>
              </div>
              <div>
                <label className="text-[11px] text-slate-400 flex items-center gap-1">
                  <Pencil className="w-3 h-3" /> 菜名（認錯了可以直接改）
                </label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm font-bold text-white focus:outline-none focus:border-cyan-400"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] text-slate-400">價格（元）</label>
                  <input
                    type="number"
                    value={price}
                    onChange={(e) => setPrice(Number(e.target.value))}
                    className="mt-1 w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm font-mono text-white focus:outline-none focus:border-cyan-400"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400">熱量（kcal）</label>
                  <input
                    type="number"
                    value={calories}
                    onChange={(e) => setCalories(Number(e.target.value))}
                    className="mt-1 w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm font-mono text-white focus:outline-none focus:border-cyan-400"
                  />
                </div>
              </div>
              <p className="text-[11px] text-slate-400">
                蛋白質 {result.macros.protein}g · 碳水 {result.macros.carbs}g · 脂肪 {result.macros.fat}g · 蔬菜 {result.macros.vegServings} 份 · 水果 {result.macros.fruitServings} 份
              </p>
              <p className="text-xs text-slate-300 leading-relaxed">{result.summary}</p>
              <button
                type="button"
                onClick={save}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-black flex items-center justify-center gap-1.5 transition"
              >
                <CheckCircle2 className="w-4 h-4" /> 記進飲食日記
              </button>
            </div>
          )}
        </div>
      )}

      <ImageCropper
        src={cropSrc}
        aspect={1}
        onCancel={() => setCropSrc(null)}
        onConfirm={(dataUrl) => {
          setCropSrc(null);
          analyze(dataUrl);
        }}
      />
      <CameraModal
        isOpen={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        onCapture={(b64, mime) => {
          setIsCameraOpen(false);
          setCropSrc(`data:${mime};base64,${b64}`);
        }}
      />
    </section>
  );
};
