// WHAT IS RUNNING FROM A FOLDER (0.3.76, 27 Dec 2026; the page's Preview panel). A coder at work on something with a face
// starts it on this computer, and the person had to be told an address and type it. This lists the programs of the
// person's own that listen on this computer and were started inside a trusted folder: the port, the program's name, and,
// where it answers as a web page, its title. The page opens one in a window of its own: nothing here is framed, fetched
// for the page, or sent anywhere, and no address of the site's changes for it.
//   - Asked of `lsof` (macOS has it, most Linuxes do); where it is not there, that is said.
//   - Only what stands in the folder (its working folder is inside it), only this user's, never y3kode itself or its ports.
//   - A page is asked for once (GET /, this computer only, HEAD_BYTES of it, ASK_MS), and again only if it had not
//     answered or its program is another: a list looked at every few seconds must not fill a server's own log.
import { request } from 'node:http';
import { realpathSync } from 'node:fs';
import { sep } from 'node:path';
import { resolveBin, run } from './proc.mjs';

export const SERVING_MOST = 12, ASK_MS = 1500, HEAD_BYTES = 32768;

// lsof -F: a line for each field, `p` beginning a program and `f` a file of it → [{ pid, name, at: [address] }]
export function readLsof(text) {
  const out = []; let p = null;
  for (const l of String(text || '').split('\n')) {
    const v = l.slice(1);
    if (l[0] === 'p') { p = { pid: Number(v), name: '', at: [] }; out.push(p); }
    else if (p && l[0] === 'c') p.name = v;
    else if (p && l[0] === 'n') p.at.push(v);
  }
  return out;
}
// '127.0.0.1:5173', '*:3000', '[::1]:8080' → the port and the host to ask, or null for one that is not this computer's own
// name for itself (a server bound to one address of the network alone is not at localhost)
export function portOf(addr) {
  const m = /^(\*|127\.0\.0\.1|\[::1?\]|localhost):(\d{1,5})$/.exec(String(addr || ''));
  return m && +m[2] > 0 && +m[2] < 65536 ? { port: +m[2], host: m[1] === '[::1]' ? '::1' : '127.0.0.1' } : null;
}
const plain = (s) => s.replace(/&(amp|lt|gt|quot|#39);/g, (_, k) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" })[k]).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 100);
export function askPage({ port, host }, { ms = ASK_MS } = {}) {
  return new Promise((done) => {
    let text = '', over = false, web = false, t = null, req = null;
    const end = () => { if (over) return; over = true; clearTimeout(t); req?.destroy(); const m = /<title[^>]*>([^<]*)/i.exec(text); done({ web, title: m ? plain(m[1]) : '' }); };
    t = setTimeout(end, ms);
    try {
      req = request({ host, port, path: '/', method: 'GET', agent: false, headers: { host: `localhost:${port}`, accept: 'text/html', connection: 'close' } }, (res) => {
        // (a page, or a way to one; anything else that speaks http is said to be no page)
        web = /html/i.test(String(res.headers['content-type'] || '')) || (res.statusCode >= 300 && res.statusCode < 400);
        if (!web) { end(); return; }
        res.setEncoding('utf8'); res.on('data', (d) => { text += d; if (text.length > HEAD_BYTES || /<\/title>/i.test(text)) end(); }); res.on('end', end); res.on('error', end);
      });
      req.on('error', end); req.end();
    } catch { end(); }
  });
}

export function createServing({ env = process.env, not = () => false, bin = () => resolveBin('lsof', { env }) || resolveBin('/usr/sbin/lsof', { env }), exec = run, ask = askPage, uid = process.getuid?.() } = {}) {
  const known = new Map();   // pid:port → what its page said
  return async function serving(root) {
    const lsof = uid == null ? null : bin();
    if (!lsof) return { able: false, list: [] };
    const heard = readLsof((await exec(lsof, ['-nP', '-a', '-u', String(uid), '-iTCP', '-sTCP:LISTEN', '-Fpcn'], { env, timeout: 6000 })).stdout);
    const up = heard.map((p) => ({ ...p, ports: [...new Map(p.at.map(portOf).filter((x) => x && !not(x.port)).map((x) => [x.port, x])).values()] })).filter((p) => p.pid !== process.pid && p.ports.length);
    if (!up.length) { known.clear(); return { able: true, list: [] }; }
    let base = root; try { base = realpathSync(root); } catch { /* as given */ }
    const where = new Map(readLsof((await exec(lsof, ['-nP', '-a', '-p', up.map((p) => p.pid).join(','), '-d', 'cwd', '-Fpn'], { env, timeout: 6000 })).stdout).map((p) => [p.pid, p.at[0] || '']));
    const list = [];
    for (const p of up) {
      const at = where.get(p.pid) || '';
      if (at !== base && !at.startsWith(base.endsWith(sep) ? base : base + sep)) continue;
      for (const x of p.ports) list.push({ ...x, pid: p.pid, name: plain(p.name), dir: at === base ? '' : at.slice(base.length).replace(/^[\\/]/, '') });
    }
    list.sort((a, b) => a.port - b.port); list.length = Math.min(list.length, SERVING_MOST);
    const got = await Promise.all(list.map(async (x) => {
      const k = `${x.pid}:${x.port}`; let page = known.get(k);
      if (!page?.web) { page = await ask(x); known.set(k, page); if (known.size > 200) known.delete(known.keys().next().value); }
      return { port: x.port, name: x.name, dir: x.dir, web: page.web, title: page.title };
    }));
    return { able: true, list: got };
  };
}
