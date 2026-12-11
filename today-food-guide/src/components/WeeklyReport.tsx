import React, { useMemo } from 'react';
import { CalendarDays } from 'lucide-react';
import { DietLogEntry } from '../types';
import { DAILY_TARGET, startOfWeek } from '../utils/skills';

interface WeeklyReportProps {
  logs: DietLogEntry[];
  /** 每天的餐費預算（單餐預算上限） */
  dailyBudget: number;
}

const DAY_LABELS = ['一', '二', '三', '四', '五', '六', '日'];

interface MiniChartProps {
  title: string;
  unit: string;
  values: number[];
  target: number;
  targetLabel: string;
  barClass: string;
  /** true：超過目標線是好事（蔬菜）；false：超過是警訊（熱量、花費） */
  higherIsBetter: boolean;
  todayIndex: number;
}

/** 一個量一張小圖（不共用雙 Y 軸）：週一到週日的長條，加一條目標虛線 */
const MiniChart: React.FC<MiniChartProps> = ({ title, unit, values, target, targetLabel, barClass, higherIsBetter, todayIndex }) => {
  const max = Math.max(target * 1.25, ...values);
  const H = 96;
  const targetY = H - (target / max) * H;
  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-3.5">
      <div className="flex items-baseline justify-between mb-2">
        <h4 className="text-xs font-black text-white">{title}</h4>
        <span className="text-[10px] text-slate-400">虛線：{targetLabel}</span>
      </div>
      <div className="relative" style={{ height: H }}>
        <div
          className="absolute left-0 right-0 border-t border-dashed border-slate-500/70"
          style={{ top: targetY }}
          aria-hidden
        />
        <div className="absolute inset-0 flex items-end gap-1.5">
          {values.map((v, i) => {
            const h = v > 0 ? Math.max(4, (v / max) * H) : 0;
            const over = v > target;
            const future = i > todayIndex;
            return (
              <div
                key={i}
                className="flex-1 h-full flex items-end justify-center group relative cursor-default"
                title={`週${DAY_LABELS[i]}：${v} ${unit}`}
              >
                {v > 0 && (
                  <div
                    className={`w-full max-w-[22px] rounded-t ${barClass} ${
                      over && !higherIsBetter ? 'opacity-100 ring-2 ring-rose-400/60' : ''
                    }`}
                    style={{ height: h }}
                  />
                )}
                {v === 0 && !future && <div className="w-full max-w-[22px] h-[2px] bg-slate-700 rounded" />}
                <span className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-950 text-white border border-slate-700 opacity-0 group-hover:opacity-100 transition">
                  {v} {unit}
                </span>
              </div>
            );
          })}
        </div>
      </div>
      <div className="flex gap-1.5 mt-1.5">
        {DAY_LABELS.map((d, i) => (
          <span
            key={d}
            className={`flex-1 text-center text-[10px] ${i === todayIndex ? 'font-black text-cyan-300' : 'text-slate-500'}`}
          >
            {i === todayIndex ? '今天' : d}
          </span>
        ))}
      </div>
    </div>
  );
};

/** 本週週報：週一到今天，每天的熱量、蔬菜和花費，以及一段白話總結 */
export const WeeklyReport: React.FC<WeeklyReportProps> = ({ logs, dailyBudget }) => {
  const report = useMemo(() => {
    const from = startOfWeek();
    const todayIndex = (new Date().getDay() + 6) % 7;
    const days = Array.from({ length: 7 }, () => ({ cal: 0, veg: 0, spend: 0, meals: 0 }));
    logs.forEach((l) => {
      const idx = Math.floor((l.timestamp - from) / 86400000);
      if (idx < 0 || idx > 6) return;
      days[idx].cal += l.calories;
      days[idx].veg += l.vegServings;
      days[idx].spend += l.price;
      days[idx].meals += 1;
    });
    const r1 = (n: number) => Math.round(n * 10) / 10;
    const recorded = days.filter((d) => d.meals > 0);
    const vegOkDays = recorded.filter((d) => d.veg >= DAILY_TARGET.vegServings).length;
    const calOverDays = recorded.filter((d) => d.cal > DAILY_TARGET.calories).length;
    const spendOverDays = recorded.filter((d) => d.spend > dailyBudget).length;
    const totalSpend = days.reduce((a, d) => a + d.spend, 0);
    const avgCal = recorded.length ? Math.round(recorded.reduce((a, d) => a + d.cal, 0) / recorded.length) : 0;
    const avgVeg = recorded.length ? r1(recorded.reduce((a, d) => a + d.veg, 0) / recorded.length) : 0;

    const notes: string[] = [];
    if (recorded.length === 0) {
      notes.push('這週還沒有紀錄，記下第一餐後就會開始產生週報。');
    } else {
      notes.push(`這週有 ${recorded.length} 天有紀錄，共 ${recorded.reduce((a, d) => a + d.meals, 0)} 餐，花了 ${totalSpend} 元。`);
      notes.push(
        vegOkDays === recorded.length
          ? `每天蔬菜都吃到 ${DAILY_TARGET.vegServings} 份，很棒！`
          : `蔬菜達標 ${vegOkDays} / ${recorded.length} 天，平均每天 ${avgVeg} 份，下一餐可以多加一份燙青菜。`
      );
      notes.push(
        calOverDays === 0
          ? `熱量都在建議的 ${DAILY_TARGET.calories} kcal 以內，平均每天約 ${avgCal} kcal。`
          : `有 ${calOverDays} 天熱量超過 ${DAILY_TARGET.calories} kcal，隔天可以選清淡一點的。`
      );
      if (spendOverDays > 0) notes.push(`有 ${spendOverDays} 天花費超過每日預算 ${dailyBudget} 元。`);
    }

    return {
      todayIndex,
      cal: days.map((d) => Math.round(d.cal)),
      veg: days.map((d) => r1(d.veg)),
      spend: days.map((d) => Math.round(d.spend)),
      notes,
    };
  }, [logs, dailyBudget]);

  const rangeLabel = (() => {
    const from = new Date(startOfWeek());
    const to = new Date(startOfWeek() + 6 * 86400000);
    return `${from.getMonth() + 1}/${from.getDate()} – ${to.getMonth() + 1}/${to.getDate()}`;
  })();

  return (
    <section className="bg-[#fffaf2]/90 border border-white/10 rounded-3xl p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
        <h3 className="text-sm font-black text-white flex items-center gap-2">
          <CalendarDays className="w-4 h-4 text-cyan-400" /> 本週週報
        </h3>
        <span className="text-[11px] text-slate-400 font-mono">{rangeLabel}</span>
      </div>

      <ul className="space-y-1 text-xs text-slate-300 leading-relaxed list-disc pl-4">
        {report.notes.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ul>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <MiniChart
          title="每天熱量"
          unit="kcal"
          values={report.cal}
          target={DAILY_TARGET.calories}
          targetLabel={`建議 ${DAILY_TARGET.calories} kcal`}
          barClass="bg-pink-400"
          higherIsBetter={false}
          todayIndex={report.todayIndex}
        />
        <MiniChart
          title="每天蔬菜"
          unit="份"
          values={report.veg}
          target={DAILY_TARGET.vegServings}
          targetLabel={`目標 ${DAILY_TARGET.vegServings} 份`}
          barClass="bg-emerald-400"
          higherIsBetter
          todayIndex={report.todayIndex}
        />
        <MiniChart
          title="每天花費"
          unit="元"
          values={report.spend}
          target={dailyBudget}
          targetLabel={`預算 ${dailyBudget} 元`}
          barClass="bg-amber-400"
          higherIsBetter={false}
          todayIndex={report.todayIndex}
        />
      </div>
    </section>
  );
};
