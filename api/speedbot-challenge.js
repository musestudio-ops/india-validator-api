export default async function handler(req, res) {
  if (req.method !== 'POST') { res.status(405).json({ error: 'method not allowed' }); return; }
  const address = req.body && req.body.address;
  if (!address || !/^0x[0-9a-fA-F]{40}$/.test(address)) { res.status(400).json({ error: 'valid address required' }); return; }
  const r = await fetch('https://speedbot.dev/api/payment-setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'challenge', network: 'eip155:8453', address })
  });
  const body = await r.text();
  res.status(r.status).setHeader('content-type', 'application/json').send(body);
}
