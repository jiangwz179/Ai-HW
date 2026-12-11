// Skill 06 (budget-cp-evaluator) and Skill 07 (decision-time-tracker) helpers.
// See skills/06-budget-cp-evaluator/SKILL.md and skills/07-decision-time-tracker/SKILL.md.
import type { BudgetRangeId, DietLogEntry } from '../types';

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

const startOfWeek = (now = new Date()) => {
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
