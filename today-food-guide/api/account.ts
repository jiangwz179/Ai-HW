import { bearer, login, logout, register, toErrorResponse } from '../lib/accountService.js';

export default async function handler(
  req: { method?: string; body?: any; headers?: any },
  res: { status: (code: number) => { json: (data: any) => void } }
) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const action = req.body?.action;
    const result =
      action === 'register'
        ? await register(req.body)
        : action === 'login'
        ? await login(req.body)
        : action === 'logout'
        ? await logout(bearer(req.headers))
        : null;
    if (!result) return res.status(400).json({ error: '未知的操作' });
    return res.status(200).json(result);
  } catch (err) {
    const { status, body } = toErrorResponse(err);
    return res.status(status).json(body);
  }
}
