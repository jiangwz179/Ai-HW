// Skill 06 (budget-cp-evaluator) and Skill 07 (decision-time-tracker) helpers.
// See skills/06-budget-cp-evaluator/SKILL.md and skills/07-decision-time-tracker/SKILL.md.
import type { BudgetRangeId, DietLogEntry, MealType, TodaySummary } from '../types';

export const BUDGET_MAX: Record<BudgetRangeId, number> = {
  under100: 100,
  '100-150': 150,
  '150-200': 200,
  over200: 250,
};

// Skill 07: survey median decision time (15 minutes).
export const BASELINE_DECISION_SECONDS = 900;

export const timeSavedMinutes = (decisionSeconds: number) =>
  Math.max(0, Math.round(((BASELINE_DECISION_SECONDS - decisionSeconds) / 60) * 10) / 10);

const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));

// Skill 06: 0–100 CP score from price vs budget, portion (calories) and protein density.
export const cpScore = (
  price: number,
  budgetMax: number,
  calories: number,
  proteinGrams: number
) => {
  const priceScore =
    price <= budgetMax ? 60 + (40 * (budgetMax - price)) / budgetMax : 60 - (price - budgetMax);
  const satietyScore =
    calories >= 500 && calories <= 800 ? 100 : calories < 500 ? (calories / 500) * 100 : 100 - (calories - 800) / 8;
  const proteinScore = (proteinGrams / 30) * 100;
  return Math.round(0.5 * clamp(priceScore) + 0.25 * clamp(satietyScore) + 0.25 * clamp(proteinScore));
};

export type BudgetLight = '綠燈安全' | '黃燈提醒' | '紅燈超支';

export const startOfWeek = (now = new Date()) => {
  const d = new Date(now);
  const day = (d.getDay() + 6) % 7; // Monday = 0
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - day);
  return d.getTime();
};

export const weeklySpent = (logs: DietLogEntry[]) => {
  const from = startOfWeek();
  return logs.filter((l) => l.timestamp >= from).reduce((acc, l) => acc + l.price, 0);
};

// Skill 06: weekly budget = single-meal budget max × 7.
export const weeklyBudgetStatus = (spent: number, budgetMax: number) => {
  const weeklyBudget = budgetMax * 7;
  const ratio = spent / weeklyBudget;
  const light: BudgetLight = ratio <= 0.7 ? '綠燈安全' : ratio <= 1 ? '黃燈提醒' : '紅燈超支';
  return { light, weeklyBudget, spent };
};

export const lightClass = (light: BudgetLight) =>
  light === '綠燈安全'
    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
    : light === '黃燈提醒'
      ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
      : 'bg-rose-500/15 text-rose-300 border-rose-500/40';

export const lightEmoji = (light: BudgetLight) =>
  light === '綠燈安全' ? '🟢' : light === '黃燈提醒' ? '🟡' : '🔴';

// 每日建議量（成人外食族的簡化版，參考國健署每日飲食指南）
export const DAILY_TARGET = {
  calories: 1800,
  protein: 60,
  vegServings: 3,
  fruitServings: 2,
};

const isToday = (ts: number) => {
  const d = new Date(ts);
  const now = new Date();
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
};

/** 把今天記錄的餐點加總，算出還缺哪些營養，讓「今天吃什麼」推薦下一餐時可以補上 */
export function todaySummary(logs: DietLogEntry[]): TodaySummary {
  const today = logs.filter((l) => isToday(l.timestamp));
  const sum = (f: (l: DietLogEntry) => number) =>
    Math.round(today.reduce((a, l) => a + (f(l) || 0), 0) * 10) / 10;
  const s = {
    meals: today.length,
    foods: today.map((l) => l.detectedName),
    calories: Math.round(sum((l) => l.calories)),
    protein: Math.round(sum((l) => l.macros.protein)),
    carbs: Math.round(sum((l) => l.macros.carbs)),
    fat: Math.round(sum((l) => l.macros.fat)),
    vegServings: sum((l) => l.vegServings),
    fruitServings: sum((l) => l.fruitServings),
  };
  const gaps: string[] = [];
  const vegLeft = Math.round((DAILY_TARGET.vegServings - s.vegServings) * 10) / 10;
  const fruitLeft = Math.round((DAILY_TARGET.fruitServings - s.fruitServings) * 10) / 10;
  const proteinLeft = DAILY_TARGET.protein - s.protein;
  const calLeft = DAILY_TARGET.calories - s.calories;
  if (vegLeft > 0) gaps.push(`蔬菜還差 ${vegLeft} 份`);
  if (fruitLeft > 0) gaps.push(`水果還差 ${fruitLeft} 份`);
  if (proteinLeft > 0) gaps.push(`蛋白質還差約 ${proteinLeft} g`);
  if (calLeft > 0) gaps.push(`熱量還有約 ${calLeft} kcal 的空間`);
  else gaps.push(`熱量已超過建議 ${-calLeft} kcal，下一餐吃清淡一點`);
  if (s.meals > 0 && s.fat * 9 > s.calories * 0.35) gaps.push('今天油脂偏多，下一餐少油');
  return { ...s, gaps };
}

export const MEAL_TYPES: MealType[] = ['早餐', '午餐', '晚餐', '點心', '宵夜'];

/** 依照現在時間猜是哪一餐，使用者可以再改 */
export function guessMealType(ts = Date.now()): MealType {
  const d = new Date(ts);
  const h = d.getHours() + d.getMinutes() / 60;
  if (h >= 4 && h < 10.5) return '早餐';
  if (h < 14) return h >= 4 ? '午餐' : '宵夜';
  if (h < 17) return '點心';
  if (h < 21) return '晚餐';
  return '宵夜';
}
