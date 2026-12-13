// POST /api/creators — creator / influencer applications from sink-that-roll.com.
// 1) Saves the application in the D1 database "sink-that-roll-creators" (binding DB).
// 2) Emails Philippe through the sink-that-roll-mailer Worker (binding MAILER), if it is connected.
// Saving never depends on the email: if the email fails, the row is kept with emailed = 0.

const LIMITS = {
  name: 80, email: 120, platform: 20, handle: 60, profile_url: 200, followers: 20,
  other_handles: 200, collab: 20, rate: 60, idea: 800, location: 80,
};
const PLATFORMS = ['Instagram', 'TikTok', 'YouTube', 'Other'];
const FOLLOWERS = ['Under 5K', '5K–20K', '20K–100K', '100K–500K', '500K+'];
const COLLABS = { 'free-game': 'Free game for a post', paid: 'Paid collab', either: 'Open to either' };

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export async function onRequestPost({ request, env }) {
  let d;
  try {
    const type = request.headers.get('content-type') || '';
    d = type.includes('application/json') ? await request.json() : Object.fromEntries(await request.formData());
  } catch {
    return json({ ok: false, error: 'We couldn’t read the form. Refresh the page and try again.' }, 400);
  }
  if (!d || typeof d !== 'object') return json({ ok: false, error: 'We couldn’t read the form.' }, 400);

  // Bot checks: hidden field filled in, or sent faster than a person could type. Pretend it worked.
  if (String(d.website || '').trim()) return json({ ok: true });
  const started = Number(d.t || 0);
  if (started && Date.now() - started < 3000) return json({ ok: true });

  const v = {};
  for (const k of Object.keys(LIMITS)) v[k] = String(d[k] ?? '').replace(/\s+/g, ' ').trim().slice(0, LIMITS[k]);
  v.idea = String(d.idea ?? '').trim().slice(0, LIMITS.idea);

  if (!v.name) return json({ ok: false, error: 'Add your name.' }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) return json({ ok: false, error: 'That email address doesn’t look right. Check it and try again.' }, 400);
  if (!PLATFORMS.includes(v.platform)) return json({ ok: false, error: 'Choose your main platform.' }, 400);
  if (!v.handle) return json({ ok: false, error: 'Add your handle on that platform.' }, 400);
  if (!FOLLOWERS.includes(v.followers)) return json({ ok: false, error: 'Choose your follower range.' }, 400);
  if (!COLLABS[v.collab]) return json({ ok: false, error: 'Choose the kind of collab you’re interested in.' }, 400);
  if (!v.location) return json({ ok: false, error: 'Tell us where you’re based.' }, 400);
  if (String(d.consent || '') !== 'yes') return json({ ok: false, error: 'Tick the box so we’re allowed to email you back.' }, 400);
  if (v.profile_url && !/^https?:\/\//i.test(v.profile_url)) v.profile_url = 'https://' + v.profile_url;
  if (v.collab === 'free-game') v.rate = '';
  v.email = v.email.toLowerCase();

  if (!env.DB) return json({ ok: false, error: 'Applications are paused for a moment. Please try again later.' }, 503);

  // Same person sending twice within 10 minutes: keep the first one.
  const dup = await env.DB.prepare(
    "SELECT id FROM creators WHERE email = ? AND created_at > datetime('now', '-10 minutes') LIMIT 1"
  ).bind(v.email).first();
  if (dup) return json({ ok: true });

  const country = (request.cf && request.cf.country) || '';
  const res = await env.DB.prepare(
    `INSERT INTO creators (name, email, platform, handle, profile_url, followers, other_handles, collab, rate, idea, location, visitor_country)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(v.name, v.email, v.platform, v.handle, v.profile_url, v.followers, v.other_handles, v.collab, v.rate, v.idea, v.location, country).run();
  const id = res.meta && res.meta.last_row_id;

  // Email Philippe (best effort).
  if (env.MAILER) {
    const rows = [
      ['Name', v.name], ['Email', v.email], ['Platform', v.platform], ['Handle', v.handle],
      ['Profile', v.profile_url], ['Followers', v.followers], ['Other accounts', v.other_handles],
      ['Collab', COLLABS[v.collab]], ['Rate', v.rate], ['Based in', v.location], ['Idea', v.idea],
      ['Visit from', country],
    ].filter((r) => r[1]);
    const subject = `New creator application: ${v.handle} (${v.platform}, ${v.followers})`;
    const text = rows.map(([k, val]) => `${k}: ${val}`).join('\n') + `\n\nReply to this email to answer ${v.name} directly.\nApplication #${id}`;
    const html =
      `<div style="font-family:Helvetica,Arial,sans-serif;max-width:560px;color:#0e2b3d">` +
      `<h2 style="margin:0 0 12px">New creator application</h2><table style="border-collapse:collapse;width:100%">` +
      rows.map(([k, val]) => `<tr><td style="padding:6px 10px 6px 0;color:#5b7180;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:6px 0">${esc(val).replace(/\n/g, '<br>')}</td></tr>`).join('') +
      `</table><p style="color:#5b7180;font-size:13px">Reply to this email to answer ${esc(v.name)} directly. Application #${id}.</p></div>`;
    try {
      const r = await env.MAILER.fetch('https://mailer/notify', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ subject, text, html, replyTo: v.email, replyName: v.name }),
      });
      if (r.ok && id) await env.DB.prepare('UPDATE creators SET emailed = 1 WHERE id = ?').bind(id).run();
    } catch (e) {
      // Saved in the list; email can be retried later.
    }
  }

  return json({ ok: true });
}

export function onRequest() {
  return json({ ok: false, error: 'Send the form with POST.' }, 405);
}
