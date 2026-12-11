import type { DietLogEntry } from '../types';

export interface AuthState {
  id: string;
  token: string;
}

const AUTH_KEY = 'tfg_auth_v1';

export const loadAuth = (): AuthState | null => {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const saveAuth = (auth: AuthState | null) => {
  if (auth) localStorage.setItem(AUTH_KEY, JSON.stringify(auth));
  else localStorage.removeItem(AUTH_KEY);
};

async function call(path: string, init: RequestInit & { token?: string } = {}) {
  const { token, ...rest } = init;
  const res = await fetch(path, {
    ...rest,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const e: any = new Error(data?.error || `連線失敗（${res.status}）`);
    e.status = res.status;
    throw e;
  }
  return data;
}

export const accountRequest = (action: 'register' | 'login', id: string, password: string): Promise<AuthState> =>
  call('/api/account', { method: 'POST', body: JSON.stringify({ action, id, password }) });

export const logoutRequest = (token: string) =>
  call('/api/account', { method: 'POST', token, body: JSON.stringify({ action: 'logout' }) }).catch(() => null);

export const fetchCloudDiary = (token: string): Promise<{ logs: DietLogEntry[] }> =>
  call('/api/diary', { method: 'GET', token });

/** 上傳到雲端時拿掉照片和完整 AI 報告，只留文字，保持在免費空間內 */
export const pushCloudDiary = (token: string, logs: DietLogEntry[]) =>
  call('/api/diary', {
    method: 'PUT',
    token,
    body: JSON.stringify({
      logs: logs
        .filter((l) => !l.isDemo)
        .map(({ imageUrl, analysisResult, ...rest }) => rest),
    }),
  });

/** 雲端資料為主；同一筆紀錄如果這台裝置有照片縮圖就補回來 */
export const mergeWithLocalImages = (cloud: DietLogEntry[], local: DietLogEntry[]) => {
  const byId = new Map(local.map((l) => [l.id, l]));
  return cloud.map((c) => {
    const l = byId.get(c.id);
    return l ? { ...c, imageUrl: l.imageUrl, analysisResult: l.analysisResult } : c;
  });
};
