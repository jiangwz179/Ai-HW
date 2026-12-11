import { addFeedback, bearer, listFeedback, toErrorResponse } from '../lib/accountService.js';

export default async function handler(
  req: { method?: string; body?: any; headers?: any },
  res: { status: (code: number) => { json: (data: any) => void } }
) {
  try {
    if (req.method === 'POST') return res.status(200).json(await addFeedback(req.body, bearer(req.headers)));
    if (req.method === 'GET') return res.status(200).json(await listFeedback(bearer(req.headers)));
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    const { status, body } = toErrorResponse(err);
    return res.status(status).json(body);
  }
}
