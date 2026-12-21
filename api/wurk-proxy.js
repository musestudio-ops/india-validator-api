export default async function handler(req, res) {
  const API = 'https://api.wurk.fun/base/siwx/account-create';
  if (req.method === 'GET') {
    const r = await fetch(API, { method: 'POST' });
    const body = await r.text();
    res.status(r.status).setHeader('content-type', 'application/json').send(body);
    return;
  }
  if (req.method === 'POST') {
    const proof = req.body && req.body.proof;
    if (!proof) { res.status(400).json({ error: 'missing proof' }); return; }
    const r = await fetch(API, { method: 'POST', headers: { 'SIGN-IN-WITH-X': proof } });
    const body = await r.text();
    res.status(r.status).setHeader('content-type', 'application/json').send(body);
    return;
  }
  res.status(405).json({ error: 'method not allowed' });
}
