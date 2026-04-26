// Cloudflare Pages Function — Suggestion form endpoint
// Stores submissions in KV namespace bound as DATA

export async function onRequestPost({ request, env }) {
  try {
    const ct = request.headers.get('content-type') || '';
    if (!ct.includes('application/json')) {
      return json({ success: false, message: 'Invalid content type' }, 400);
    }
    const data = await request.json().catch(() => ({}));
    const email = String(data.email || '').trim().toLowerCase().slice(0, 200);
    const topic = String(data.topic || 'general').trim().slice(0, 40);
    const message = String(data.message || '').trim();

    if (message.length < 5 || message.length > 2000) {
      return json({ success: false, message: 'Message must be between 5 and 2000 characters' }, 400);
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return json({ success: false, message: 'Invalid email address' }, 400);
    }
    const allowedTopics = ['general', 'feature', 'bug', 'refund', 'partnership', 'other'];
    const safeTopic = allowedTopics.includes(topic) ? topic : 'general';

    const ip = request.headers.get('cf-connecting-ip') || '';
    const ua = (request.headers.get('user-agent') || '').slice(0, 300);
    const country = request.cf?.country || '';
    const ts = new Date().toISOString();

    // Rate limit per IP: max 10 / hour
    if (ip) {
      const rlKey = `rl:sug:${ip}`;
      const count = parseInt((await env.DATA.get(rlKey)) || '0', 10);
      if (count >= 10) {
        return json({ success: false, message: 'Too many requests. Please try again later.' }, 429);
      }
      await env.DATA.put(rlKey, String(count + 1), { expirationTtl: 3600 });
    }

    const record = { email, topic: safeTopic, message, ip, ua, country, ts };
    const id = `${ts}-${Math.random().toString(36).slice(2, 8)}`;
    await env.DATA.put(`suggestion:${id}`, JSON.stringify(record));

    // Best-effort forward to support inbox (does not block response)
    forwardToSupport({
      _subject: `[One Last AI] New ${safeTopic} suggestion${email ? ` from ${email}` : ''}`,
      type: 'suggestion',
      topic: safeTopic,
      email: email || '(not provided)',
      message,
      country,
      ip,
      ua,
      timestamp: ts,
    }).catch(() => {});

    return json({ success: true, message: 'Suggestion received' });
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
