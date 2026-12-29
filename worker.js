// Cloudflare-Worker „dackeldecke“: speichert den Spielstand. Braucht eine D1-Datenbank mit dem Bindungsnamen DB.
//   POST /sync  {"code":…,"state":…}  führt den Stand mit dem gespeicherten zusammen und liefert das Ergebnis.
const ORIGIN = 'https://d5nyyprj25-spec.github.io';
const MAX_BODY = 20000, MAX_ROWS = 500;
const HEAD = { 'Access-Control-Allow-Origin': ORIGIN, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
const reply = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: HEAD });

let ready;
const setup = db => ready ??= db.prepare('CREATE TABLE IF NOT EXISTS saves (id TEXT PRIMARY KEY, updated INTEGER, data TEXT)').run()
  .catch(e => { ready = null; throw e; });

const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o);
const num = n => Number.isFinite(n) && n > 0 ? n : 0;

// Der früheste Start, alle geöffneten Flicken und die besten Ergebnisse gewinnen. Bei angefangenen Spielen zählt das neuere.
export function merge(a, b) {
  const out = { seen: {}, t: {} }, starts = [num(a.start), num(b.start)].filter(Boolean);
  out.start = starts.length ? Math.min(...starts) : Date.now();
  for (const s of [a.seen, b.seen]) if (isObj(s)) for (const k of Object.keys(s)) if (/^[a-z0-9]{1,12}$/.test(k)) out.seen[k] = 1;
  for (const k of ['hs', 'b2', 'fg', 'hu', 'ds', 'lr', 'ar', 'be']) { const v = Math.max(num(a[k]), num(b[k])); if (v) out[k] = v; }
  for (const k of ['sa', 'bi', 'g2', 'su']) {
    const ta = num(a.t?.[k]), tb = num(b.t?.[k]), from = isObj(b[k]) && (tb >= ta || !isObj(a[k])) ? b : a;
    if (isObj(from[k])) { out[k] = from[k]; out.t[k] = num(from.t?.[k]); }
  }
  return out;
}

export default {
  async fetch(request, env) {
    if (request.method !== 'POST' || new URL(request.url).pathname !== '/sync') return reply({ error: 'Nicht gefunden' }, 404);
    const text = await request.text();
    if (text.length > MAX_BODY) return reply({ error: 'Zu groß' }, 413);
    let body;
    try { body = JSON.parse(text); } catch { return reply({ error: 'Kein JSON' }, 400); }
    if (!isObj(body) || !/^[a-z0-9]{24}$/.test(body.code) || !isObj(body.state)) return reply({ error: 'Ungültige Daten' }, 400);
    try {
      await setup(env.DB);
      // Gespeichert wird nur der Hash. Aus der Datenbank lässt sich kein Link zurückrechnen.
      const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(body.code));
      const id = [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, '0')).join('');
      const row = await env.DB.prepare('SELECT data FROM saves WHERE id = ?').bind(id).first();
      if (!row && (await env.DB.prepare('SELECT count(*) AS n FROM saves').first()).n >= MAX_ROWS) return reply({ error: 'Voll' }, 507);
      const state = merge(row ? JSON.parse(row.data) : {}, body.state), data = JSON.stringify(state);
      if (data !== row?.data) await env.DB.prepare('INSERT INTO saves (id, updated, data) VALUES (?, ?, ?) ON CONFLICT (id) DO UPDATE SET updated = excluded.updated, data = excluded.data').bind(id, Date.now(), data).run();
      return reply({ state });
    } catch (e) { console.error(e); return reply({ error: 'Speicher nicht erreichbar' }, 503); }
  },
};
