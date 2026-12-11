export type GuideTone = 'dietitian' | 'partner' | 'frank';

export type BudgetRangeId = 'under100' | '100-150' | '150-200' | 'over200';
export type TimeConstraintId = 'quick10' | 'normal20' | 'relaxed';

export interface ContextInput {
  budget: BudgetRangeId;
  timeConstraint: TimeConstraintId;
  motives: string[];
  restrictions: string[];
  notes: string;
}

export interface NutritionDecisionScores {
  balance: number;
  vegetable: number;
  calorieControl: number;
  satiety: number;
  value: number;
}

export interface MacrosEstimate {
  protein: number;
  carbs: number;
  fat: number;
  fiberGrams: number;
  vegServings: number;
  fruitServings: number;
}

export interface MyPlateCheck {
  wholeGrains: boolean;
  protein: boolean;
  vegetables: boolean;
  fruit: boolean;
  dairyOrNuts: boolean;
}

export interface RecommendedOption {
  id: string;
  badge: string;
  title: string;
  estimatedPrice: number;
  calories: number;
  macros: {
    protein: number;
    carbs: number;
    fat: number;
  };
  reason: string;
  nutritionTip: string;
  actionHint: string;
  matchScore: number;
}

export interface AnalysisResult {
  inputKind: 'meal' | 'menu';
  detectedName: string;
  category: string;
  summary: string;
  scores: NutritionDecisionScores;
  overallScore: number;
  verdict: string;
  estimatedPrice: number;
  calories: number;
  macros: MacrosEstimate;
  myPlateCheck: MyPlateCheck;
  recommendations: RecommendedOption[];
  voiceScripts: Record<GuideTone, string>;
  myPlateLesson: string;
  disclaimer?: string;
  _offlineNotice?: string;
}

export interface GuideToneProfile {
  id: GuideTone;
  shortLabel: string;
  name: string;
  avatar: string;
  subtitle: string;
  badgeText: string;
  themeHex: string;
  glowClass: string;
  manifesto: string;
}

/** 早餐、午餐、晚餐、點心、宵夜，或使用者在「其他」自己填的名稱 */
export type MealType = string;

export interface DietLogEntry {
  id: string;
  timestamp: number;
  /** 哪一餐：早餐、午餐、晚餐、點心、宵夜 */
  mealType?: MealType;
  selectedOptionTitle: string;
  detectedName: string;
  category: string;
  price: number;
  calories: number;
  macros: {
    protein: number;
    carbs: number;
    fat: number;
  };
  vegServings: number;
  fruitServings: number;
  /** 舊版「今天吃什麼」採納推薦時留下的決策秒數；飲食紀錄的新資料沒有這個欄位 */
  decisionSeconds?: number;
  tone?: GuideTone;
  imageUrl?: string;
  analysisResult?: AnalysisResult;
  isDemo?: boolean;
}

export interface TamSurveyEntry {
  id: string;
  timestamp: number;
  usefulnessScore: number;
  easeOfUseScore: number;
  reducesOverloadScore: number;
  comment: string;
}

/** Skill 07：在「今天吃什麼」選定一個推薦時，記下花了多久做決定（不算進飲食日記） */
export interface DecisionEntry {
  id: string;
  timestamp: number;
  title: string;
  price: number;
  seconds: number;
}

/** 今天已記錄的飲食總和，以及離每日建議量還差多少 */
export interface TodaySummary {
  meals: number;
  foods: string[];
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  vegServings: number;
  fruitServings: number;
  gaps: string[];
}
