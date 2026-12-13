// sink-that-roll-mailer — sends notification emails for the Sink That Roll website.
// It has no public address (workers_dev and preview URLs are off) and can only be called by the
// sink-that-roll Pages project through its MAILER service binding. The EMAIL binding is locked to
// one destination (Philippe), so it can never be used to email anyone else.

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method !== 'POST' || url.pathname !== '/notify') {
      return new Response('Not found', { status: 404 });
    }
    let m;
    try {
      m = await request.json();
    } catch {
      return Response.json({ ok: false, error: 'bad json' }, { status: 400 });
    }
    const subject = String(m.subject || 'Sink That Roll website').slice(0, 200);
    const text = String(m.text || '').slice(0, 20000);
    const html = String(m.html || '').slice(0, 60000);
    const replyTo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(m.replyTo || ''))
      ? { email: String(m.replyTo), name: String(m.replyName || '').slice(0, 80) || undefined }
      : undefined;
    try {
      const res = await env.EMAIL.send({
        from: { email: env.FROM_EMAIL, name: 'Sink That Roll website' },
        to: env.OWNER_EMAIL,
        replyTo,
        subject,
        text,
        html: html || undefined,
      });
      return Response.json({ ok: true, id: res && res.messageId });
    } catch (e) {
      return Response.json({ ok: false, error: String((e && e.message) || e) }, { status: 502 });
    }
  },
};
