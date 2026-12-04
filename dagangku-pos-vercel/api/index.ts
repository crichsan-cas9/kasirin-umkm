import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GAS_WEB_APP_URL } from './config';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }
  const scriptUrl = GAS_WEB_APP_URL;
  if (!scriptUrl || !scriptUrl.startsWith('https://script.google.com/macros/s/') || !scriptUrl.endsWith('/exec')) {
    return res.status(500).json({ ok: false, error: 'URL Google Apps Script belum diisi dengan benar di api/config.ts.' });
  }
  try {
    const upstream = await fetch(scriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(typeof req.body === 'string' ? JSON.parse(req.body) : (req.body ?? {})),
      redirect: 'follow',
    });
    const raw = await upstream.text();
    let data: unknown;
    try { data = JSON.parse(raw); }
    catch { throw new Error(`Respons Apps Script bukan JSON (HTTP ${upstream.status}). Pastikan deployment Web App dapat diakses.`); }
    return res.status(upstream.ok ? 200 : upstream.status).json(data);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal menghubungi Google Apps Script.';
    return res.status(502).json({ ok: false, error: message });
  }
}
