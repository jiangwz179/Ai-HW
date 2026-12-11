import React, { useEffect, useState } from 'react';
import { X, Check } from 'lucide-react';
import { DietLogEntry, MealType } from '../types';
import { MEAL_TYPES, guessMealType } from '../utils/skills';

interface EntryEditorProps {
  entry: DietLogEntry | null;
  onSave: (entry: DietLogEntry) => void;
  onCancel: () => void;
}

const toLocalInput = (ts: number) => {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const MealTypePicker: React.FC<{ value: MealType; onChange: (m: MealType) => void }> = ({ value, onChange }) => {
  const isPreset = MEAL_TYPES.includes(value);
  const [isOther, setIsOther] = useState(!isPreset);
  const showOther = isOther || !isPreset;
  const chip = (active: boolean) =>
    `px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
      active
        ? 'bg-cyan-500/20 text-cyan-300 border-cyan-400/60'
        : 'bg-slate-900/70 text-slate-400 border-slate-700 hover:text-white'
    }`;
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {MEAL_TYPES.map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => {
              setIsOther(false);
              onChange(m);
            }}
            className={chip(!showOther && value === m)}
          >
            {m}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            setIsOther(true);
            if (isPreset) onChange('');
          }}
          className={chip(showOther)}
        >
          其他
        </button>
      </div>
      {showOther && (
        <input
          autoFocus
          value={value}
          maxLength={12}
          placeholder="自己填，例如：下午茶、運動後、早午餐"
          onChange={(e) => onChange(e.target.value)}
          className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
        />
      )}
    </div>
  );
};

/** 修改一筆飲食紀錄：哪一餐、菜名、時間、價格、熱量與營養 */
export const EntryEditor: React.FC<EntryEditorProps> = ({ entry, onSave, onCancel }) => {
  const [draft, setDraft] = useState<DietLogEntry | null>(entry);
  useEffect(() => setDraft(entry), [entry]);
  if (!draft) return null;

  const num = (v: string) => Math.max(0, Number(v) || 0);
  const field = (label: string, value: number, set: (n: number) => void, step = 1) => (
    <label className="block">
      <span className="text-[11px] text-slate-400">{label}</span>
      <input
        type="number"
        step={step}
        value={value}
        onChange={(e) => set(num(e.target.value))}
        className="mt-1 w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm font-mono text-white focus:outline-none focus:border-cyan-400"
      />
    </label>
  );

  return (
    <div className="fixed inset-0 z-[60] bg-black/70 flex items-center justify-center p-4">
      <div className="bg-[#fffaf2] border border-slate-700 rounded-3xl p-5 w-full max-w-lg space-y-3 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-black text-white">修改飲食紀錄</h3>
          <button type="button" onClick={onCancel} className="text-slate-400 hover:text-white" title="取消">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div>
          <span className="text-[11px] text-slate-400">哪一餐</span>
          <div className="mt-1">
            <MealTypePicker
              value={draft.mealType ?? guessMealType(draft.timestamp)}
              onChange={(m) => setDraft({ ...draft, mealType: m })}
            />
          </div>
        </div>

        <label className="block">
          <span className="text-[11px] text-slate-400">吃了什麼</span>
          <input
            value={draft.selectedOptionTitle}
            onChange={(e) => setDraft({ ...draft, selectedOptionTitle: e.target.value, detectedName: e.target.value })}
            className="mt-1 w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm font-bold text-white focus:outline-none focus:border-cyan-400"
          />
        </label>

        <label className="block">
          <span className="text-[11px] text-slate-400">時間</span>
          <input
            type="datetime-local"
            value={toLocalInput(draft.timestamp)}
            onChange={(e) => {
              const t = new Date(e.target.value).getTime();
              if (!Number.isNaN(t)) setDraft({ ...draft, timestamp: t });
            }}
            className="mt-1 w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          {field('價格（元）', draft.price, (n) => setDraft({ ...draft, price: n }))}
          {field('熱量（kcal）', draft.calories, (n) => setDraft({ ...draft, calories: n }))}
          {field('蛋白質（g）', draft.macros.protein, (n) => setDraft({ ...draft, macros: { ...draft.macros, protein: n } }))}
          {field('碳水（g）', draft.macros.carbs, (n) => setDraft({ ...draft, macros: { ...draft.macros, carbs: n } }))}
          {field('脂肪（g）', draft.macros.fat, (n) => setDraft({ ...draft, macros: { ...draft.macros, fat: n } }))}
          {field('蔬菜（份）', draft.vegServings, (n) => setDraft({ ...draft, vegServings: n }), 0.5)}
          {field('水果（份）', draft.fruitServings, (n) => setDraft({ ...draft, fruitServings: n }), 0.5)}
        </div>

        <button
          type="button"
          onClick={() =>
            onSave({ ...draft, mealType: draft.mealType === undefined ? guessMealType(draft.timestamp) : draft.mealType.trim() || '其他' })
          }
          className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-black flex items-center justify-center gap-1.5"
        >
          <Check className="w-4 h-4" /> 儲存修改
        </button>
      </div>
    </div>
  );
};
