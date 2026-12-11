import React, { useEffect, useState } from 'react';
import { X, Loader2, BarChart3 } from 'lucide-react';

interface Report {
  count: number;
  averages: { usefulness: number; easeOfUse: number; reducesOverload: number };
  distribution: number[][];
  comments: { time: number; text: string; scores: number[] }[];
}

interface FeedbackReportProps {
  isOpen: boolean;
  token?: string;
  onClose: () => void;
}

const QUESTIONS = ['有幫上忙嗎？', '用起來順手嗎？', '選餐變輕鬆了嗎？'];

/** 管理者用：所有使用者的意見回饋統計（總筆數、平均、1–5 分分布、留言） */
export const FeedbackReport: React.FC<FeedbackReportProps> = ({ isOpen, token, onClose }) => {
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setReport(null);
    setError('');
    if (!token) {
      setError('請先登入管理者帳號。');
      return;
    }
    setLoading(true);
    fetch('/api/feedback', { headers: { Authorization: `Bearer ${token}` } })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data?.error || `讀取失敗（${res.status}）`);
        setReport(data);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [isOpen, token]);

  if (!isOpen) return null;
  const avgs = report ? [report.averages.usefulness, report.averages.easeOfUse, report.averages.reducesOverload] : [];

  return (
    <div className="fixed inset-0 z-[60] bg-black/70 flex items-center justify-center p-4">
      <div className="bg-[#fffaf2] border border-slate-700 rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <h3 className="text-sm font-black text-white flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-cyan-400" /> 所有人的意見回饋
          </h3>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white" title="關閉">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {loading && (
            <p className="text-xs text-slate-400 flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" /> 讀取中…
            </p>
          )}
          {error && (
            <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3 py-2">{error}</p>
          )}

          {report && (
            <>
              <p className="text-xs text-slate-300">
                共收到 <strong className="text-white text-base">{report.count}</strong> 份回饋（滿分 5 分）
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {QUESTIONS.map((q, i) => {
                  const dist = report.distribution[i] || [];
                  const max = Math.max(1, ...dist);
                  return (
                    <div key={q} className="bg-slate-900/80 border border-slate-800 rounded-2xl p-3.5">
                      <p className="text-[11px] text-slate-400">{q}</p>
                      <p className="text-2xl font-black text-white mt-0.5">
                        {avgs[i] || '--'}
                        <span className="text-xs font-normal text-slate-400"> / 5</span>
                      </p>
                      <div className="mt-2 space-y-1">
                        {[5, 4, 3, 2, 1].map((n) => (
                          <div key={n} className="flex items-center gap-1.5 text-[10px] text-slate-400" title={`${n} 分：${dist[n - 1] || 0} 人`}>
                            <span className="w-3 font-mono">{n}</span>
                            <div className="flex-1 h-2 bg-slate-950 rounded-full overflow-hidden">
                              <div className="h-full rounded-full bg-cyan-400" style={{ width: `${((dist[n - 1] || 0) / max) * 100}%` }} />
                            </div>
                            <span className="w-6 text-right font-mono">{dist[n - 1] || 0}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div>
                <h4 className="text-xs font-black text-white mb-2">留言（{report.comments.length}）</h4>
                {report.comments.length === 0 ? (
                  <p className="text-xs text-slate-500">還沒有人留言。</p>
                ) : (
                  <ul className="space-y-2">
                    {report.comments.map((c, i) => (
                      <li key={i} className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 text-xs text-slate-200">
                        <p className="leading-relaxed">{c.text}</p>
                        <p className="text-[10px] text-slate-500 mt-1 font-mono">
                          {new Date(c.time).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          {' · '}分數 {c.scores.join(' / ')}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
