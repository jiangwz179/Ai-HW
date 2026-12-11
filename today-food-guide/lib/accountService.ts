import { randomBytes, scrypt as scryptCb, timingSafeEqual } from 'crypto';
import { promisify } from 'util';

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

/**
 * 帳號與雲端飲食紀錄。
 * 資料放在 Upstash Redis（Vercel Marketplace 一鍵安裝的免費版：250MB、每月 50 萬次指令）。
 * 為了永遠不超過免費額度：
 * - 只存文字，照片和 AI 完整報告都只留在使用者自己的瀏覽器
 * - 每個帳號最多 200 筆紀錄、最多 120KB
 * - 整個網站最多 1000 個帳號（1000 × 120KB ≈ 120MB，不到免費額度的一半）
 */
export const LIMITS = {
  maxUsers: 1000,
  maxEntriesPerUser: 200,
  maxBytesPerUser: 120 * 1024,
  sessionDays: 30,
  maxFailedLogins: 10,
  lockMinutes: 15,
};

export class AccountError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

// ---- Redis（REST）----
type Cmd = (string | number)[];

const memory = new Map<string, { v: string; exp?: number }>();
const useMemory = () => !!process.env.LOCAL_MEMORY_STORE;

function redisConfig() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ''), token } : null;
}

export const isStorageConfigured = () => useMemory() || !!redisConfig();

// 只給本機測試用的記憶體版本（設定 LOCAL_MEMORY_STORE=1）
function runMemory(cmd: Cmd): any {
  const [op, key, ...rest] = cmd.map(String);
  const now = Date.now();
  const cur = memory.get(key);
  const alive = cur && (!cur.exp || cur.exp > now) ? cur : undefined;
  switch (op.toUpperCase()) {
    case 'GET':
      return alive ? alive.v : null;
    case 'SET': {
      const nx = rest.includes('NX');
      if (nx && alive) return null;
      const exIdx = rest.indexOf('EX');
      memory.set(key, { v: rest[0], exp: exIdx >= 0 ? now + Number(rest[exIdx + 1]) * 1000 : undefined });
      return 'OK';
    }
    case 'DEL':
      memory.delete(key);
      return 1;
    case 'INCR': {
      const n = Number(alive?.v || 0) + 1;
      memory.set(key, { v: String(n), exp: alive?.exp });
      return n;
    }
    case 'DECR': {
      const n = Number(alive?.v || 0) - 1;
      memory.set(key, { v: String(n), exp: alive?.exp });
      return n;
    }
    case 'EXPIRE':
      if (alive) alive.exp = now + Number(rest[0]) * 1000;
      return 1;
    default:
      throw new Error('unsupported ' + op);
  }
}

async function redis(cmd: Cmd): Promise<any> {
  if (useMemory()) return runMemory(cmd);
  const cfg = redisConfig();
  if (!cfg) throw new AccountError('雲端儲存還沒設定好，目前只能把紀錄存在這台裝置。', 503);
  const res = await fetch(cfg.url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${cfg.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmd),
  });
  const data: any = await res.json().catch(() => ({}));
  if (!res.ok || data.error) {
    console.error('[redis]', res.status, data.error);
    throw new AccountError('雲端儲存暫時連不上，請稍後再試。', 503);
  }
  return data.result;
}

// ---- 帳號 ----
const ID_RE = /^[A-Za-z0-9_]{3,20}$/;

function checkCredentials(id: unknown, password: unknown) {
  if (typeof id !== 'string' || !ID_RE.test(id)) {
    throw new AccountError('代碼請用 3–20 個英文字母、數字或底線。');
  }
  if (typeof password !== 'string' || password.length < 6 || password.length > 64) {
    throw new AccountError('密碼請設定 6–64 個字。');
  }
  return { id: id.toLowerCase(), password };
}

async function hashPassword(password: string, salt: Buffer) {
  return scrypt(password, salt, 64);
}

async function newSession(id: string) {
  const token = randomBytes(32).toString('hex');
  await redis(['SET', `sess:${token}`, id, 'EX', LIMITS.sessionDays * 86400]);
  return token;
}

export async function register(body: any) {
  const { id, password } = checkCredentials(body?.id, body?.password);
  const count = Number(await redis(['INCR', 'stats:users']));
  if (count > LIMITS.maxUsers) {
    await redis(['DECR', 'stats:users']);
    throw new AccountError('註冊人數已滿（為了維持免費空間），請聯絡網站管理者。', 403);
  }
  const salt = randomBytes(16);
  const hash = await hashPassword(password, salt);
  const record = JSON.stringify({ salt: salt.toString('hex'), hash: hash.toString('hex'), createdAt: Date.now() });
  const ok = await redis(['SET', `user:${id}`, record, 'NX']);
  if (ok !== 'OK') {
    await redis(['DECR', 'stats:users']);
    throw new AccountError('這個代碼已經有人用了，請換一個。', 409);
  }
  return { id, token: await newSession(id) };
}

export async function login(body: any) {
  const { id, password } = checkCredentials(body?.id, body?.password);
  const failKey = `fail:${id}`;
  const fails = Number((await redis(['GET', failKey])) || 0);
  if (fails >= LIMITS.maxFailedLogins) {
    throw new AccountError(`密碼錯太多次了，請 ${LIMITS.lockMinutes} 分鐘後再試。`, 429);
  }
  const raw = await redis(['GET', `user:${id}`]);
  let ok = false;
  if (raw) {
    const user = JSON.parse(raw);
    const hash = await hashPassword(password, Buffer.from(user.salt, 'hex'));
    const expected = Buffer.from(user.hash, 'hex');
    ok = expected.length === hash.length && timingSafeEqual(expected, hash);
  }
  if (!ok) {
    await redis(['INCR', failKey]);
    await redis(['EXPIRE', failKey, LIMITS.lockMinutes * 60]);
    throw new AccountError('代碼或密碼不對。', 401);
  }
  await redis(['DEL', failKey]);
  return { id, token: await newSession(id) };
}

export async function logout(token: string | undefined) {
  if (token) await redis(['DEL', `sess:${token}`]);
  return { ok: true };
}

async function userFromToken(token: string | undefined) {
  if (!token || !/^[a-f0-9]{64}$/.test(token)) throw new AccountError('請重新登入。', 401);
  const id = await redis(['GET', `sess:${token}`]);
  if (!id) throw new AccountError('登入已過期，請重新登入。', 401);
  return String(id);
}

// ---- 飲食紀錄 ----
const str = (v: any, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');
const num = (v: any) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(0, Math.min(100000, Math.round(n * 10) / 10)) : 0;
};

/** 只留下需要的文字欄位（不存照片），避免資料變大 */
function sanitizeEntry(e: any) {
  return {
    id: str(e?.id, 40),
    timestamp: Number.isFinite(Number(e?.timestamp)) ? Math.round(Number(e.timestamp)) : Date.now(),
    mealType: str(e?.mealType, 12) || undefined,
    selectedOptionTitle: str(e?.selectedOptionTitle, 80),
    detectedName: str(e?.detectedName, 80),
    category: str(e?.category, 30),
    price: num(e?.price),
    calories: num(e?.calories),
    macros: { protein: num(e?.macros?.protein), carbs: num(e?.macros?.carbs), fat: num(e?.macros?.fat) },
    vegServings: num(e?.vegServings),
    fruitServings: num(e?.fruitServings),
    decisionSeconds: e?.decisionSeconds === undefined ? undefined : num(e.decisionSeconds),
  };
}

export async function getDiary(token: string | undefined) {
  const id = await userFromToken(token);
  const raw = await redis(['GET', `diary:${id}`]);
  return { id, logs: raw ? JSON.parse(raw) : [] };
}

export async function saveDiary(token: string | undefined, body: any) {
  const id = await userFromToken(token);
  if (!Array.isArray(body?.logs)) throw new AccountError('資料格式不正確。');
  const logs = body.logs
    .filter((e: any) => e && !e.isDemo)
    .slice(0, LIMITS.maxEntriesPerUser)
    .map(sanitizeEntry);
  const json = JSON.stringify(logs);
  if (Buffer.byteLength(json) > LIMITS.maxBytesPerUser) {
    throw new AccountError('雲端紀錄已經滿了，請刪除一些舊紀錄。', 413);
  }
  await redis(['SET', `diary:${id}`, json]);
  return { ok: true, count: logs.length };
}

/** 給 API 路由用：把錯誤轉成狀態碼和中文訊息 */
export function toErrorResponse(err: any) {
  if (err instanceof AccountError) return { status: err.status, body: { error: err.message } };
  console.error('[account]', err);
  return { status: 500, body: { error: '伺服器出了點問題，請稍後再試。' } };
}

export function bearer(headers: any): string | undefined {
  const h = headers?.authorization || headers?.Authorization;
  return typeof h === 'string' && h.startsWith('Bearer ') ? h.slice(7) : undefined;
}
