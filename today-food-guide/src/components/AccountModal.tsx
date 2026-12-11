import React, { useState } from 'react';
import { X, LogIn, UserPlus, Loader2 } from 'lucide-react';

interface AccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (mode: 'login' | 'register', id: string, password: string) => Promise<void>;
}

/** 登入／註冊：使用者自己設定代碼和密碼，之後在任何裝置登入都看得到自己的飲食紀錄 */
export const AccountModal: React.FC<AccountModalProps> = ({ isOpen, onClose, onSubmit }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [id, setId] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!isOpen) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!/^[A-Za-z0-9_]{3,20}$/.test(id)) return setError('代碼請用 3–20 個英文字母、數字或底線。');
    if (password.length < 6) return setError('密碼至少 6 個字。');
    if (mode === 'register' && password !== confirm) return setError('兩次輸入的密碼不一樣。');
    setBusy(true);
    try {
      await onSubmit(mode, id, password);
      setPassword('');
      setConfirm('');
    } catch (err: any) {
      setError(err?.message || '發生錯誤，請再試一次。');
    } finally {
      setBusy(false);
    }
  };

  const input =
    'mt-1 w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400';

  return (
    <div className="fixed inset-0 z-[60] bg-black/70 flex items-center justify-center p-4">
      <form
        onSubmit={submit}
        className="bg-[#fffaf2] border border-slate-700 rounded-3xl p-5 w-full max-w-sm space-y-3 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-black text-white">{mode === 'login' ? '登入' : '建立帳號'}</h3>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white" title="關閉">
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="text-[11px] text-slate-400 leading-relaxed">
          登入後，飲食紀錄會存到雲端，下次在任何裝置登入都看得到。照片只會留在這台裝置。
        </p>

        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-900/70 border border-slate-800">
          {(['login', 'register'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                setError('');
              }}
              className={`py-1.5 rounded-lg text-xs font-bold ${
                mode === m ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/60' : 'text-slate-400 border border-transparent'
              }`}
            >
              {m === 'login' ? '我有帳號' : '第一次使用'}
            </button>
          ))}
        </div>

        <label className="block">
          <span className="text-[11px] text-slate-400">代碼（英文字母、數字或底線，3–20 個字）</span>
          <input value={id} onChange={(e) => setId(e.target.value.trim())} autoComplete="username" className={input} />
        </label>
        <label className="block">
          <span className="text-[11px] text-slate-400">密碼（至少 6 個字）</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            className={input}
          />
        </label>
        {mode === 'register' && (
          <label className="block">
            <span className="text-[11px] text-slate-400">再輸入一次密碼</span>
            <input
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              autoComplete="new-password"
              className={input}
            />
          </label>
        )}

        {error && <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3 py-2">{error}</p>}
        {mode === 'register' && (
          <p className="text-[11px] text-slate-500">請記好密碼，忘記的話沒辦法找回。</p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-black flex items-center justify-center gap-1.5 disabled:opacity-60"
        >
          {busy ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : mode === 'login' ? (
            <LogIn className="w-4 h-4" />
          ) : (
            <UserPlus className="w-4 h-4" />
          )}
          {mode === 'login' ? '登入' : '建立帳號並登入'}
        </button>
      </form>
    </div>
  );
};
