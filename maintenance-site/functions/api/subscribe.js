// Cloudflare Pages Function — Email subscription endpoint
// Stores submissions in KV namespace bound as DATA

export async function onRequestPost({ request, env }) {
  try {
    const ct = request.headers.get('content-type') || '';
    if (!ct.includes('application/json')) {
      return json({ success: false, message: 'Invalid content type' }, 400);
    }
    const data = await request.json().catch(() => ({}));
    const email = String(data.email || '').trim().toLowerCase();
    const name = String(data.name || '').trim().slice(0, 120);

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) {
      return json({ success: false, message: 'Invalid email address' }, 400);
    }

    const ip = request.headers.get('cf-connecting-ip') || '';
    const ua = (request.headers.get('user-agent') || '').slice(0, 300);
    const country = request.cf?.country || '';
    const ts = new Date().toISOString();

    // Rate limit per IP: max 5 / hour
    if (ip) {
      const rlKey = `rl:sub:${ip}`;
      const count = parseInt((await env.DATA.get(rlKey)) || '0', 10);
      if (count >= 5) {
        return json({ success: false, message: 'Too many requests. Please try again later.' }, 429);
      }
      await env.DATA.put(rlKey, String(count + 1), { expirationTtl: 3600 });
    }

    const key = `subscriber:${email}`;
    const existing = await env.DATA.get(key);
    if (existing) {
      return json({ success: true, message: 'Already subscribed' });
    }

    const record = { email, name, ip, ua, country, ts };
    await env.DATA.put(key, JSON.stringify(record));
    // Also append to a chronological log
    await env.DATA.put(`log:sub:${ts}:${email}`, JSON.stringify(record));

    // Best-effort forward to support inbox (does not block response)
    forwardToSupport({
      _subject: `[One Last AI] New subscriber: ${email}`,
      type: 'subscriber',
      email,
      name: name || '(not provided)',
      country,
      ip,
      ua,
      timestamp: ts,
    }).catch(() => {});

    return json({ success: true, message: 'Subscribed' });
  } catch (err) {
    return json({ success: false, message: 'Server error' }, 500);
  }
}

async function forwardToSupport(payload) {
  // FormSubmit AJAX endpoint — free, no signup. First submission triggers a
  // one-time confirmation link delivered to support@onelastai.co; clicking it
  // activates forwarding for all subsequent submissions.
  const url = 'https://formsubmit.co/ajax/support@onelastai.co';
  return fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(payload),
  });
}

export const onRequest = ({ request }) => {
  return new Response('Method not allowed', { status: 405 });
};

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
}
