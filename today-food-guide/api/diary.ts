import { bearer, getDiary, saveDiary, toErrorResponse } from '../lib/accountService.js';

export default async function handler(
  req: { method?: string; body?: any; headers?: any },
  res: { status: (code: number) => { json: (data: any) => void } }
) {
  try {
    if (req.method === 'GET') return res.status(200).json(await getDiary(bearer(req.headers)));
    if (req.method === 'PUT') return res.status(200).json(await saveDiary(bearer(req.headers), req.body));
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    const { status, body } = toErrorResponse(err);
    return res.status(status).json(body);
  }
}
