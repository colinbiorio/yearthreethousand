// byhand.js — BUILDING WITH ONE'S OWN HANDS, ON THE PAGE (GAME.md "With your own hands"). Where a piece goes and what it joins is
// things/hand.js; this is what is seen of it (the piece as light where it would go, its length said), what is pressed, and the small panel.
// Fetched the first time somebody builds so. One press does everything: the click, Enter, or the wide button under a thumb.
import * as THREE from 'three';
import { holoMaterial, TINTS } from './blueprint.js';
import { glyphSvg } from './glyphs.js';
import { MATTER } from '../build.mjs';
import { alongTo, brush, drawn, madeOf, setWhole, sideOf, stretch, wayOut, whole } from './things/change.js';
import { SHAPES, SIZES, STUFF, ahead, frameFor, frameOf, hold, look, pick, pieceOf, place, release, snap, solidIn, touched } from './things/hand.js';

// what is done to what stands (things/change.js): `two`: a press takes hold, a press sets it down
const TOOLS = { take: 'take this piece up', move: 'move the whole of it', copy: 'one more like it', stretch: 'draw a side out', paint: 'make it of something else', undo: 'take the last change back', care: 'brush it clean' };
const LIST = Object.keys(SHAPES), DOES = Object.keys(TOOLS), SWATCH = { pine: '#c79a62', oak: '#94683c', bamboo: '#c9b45e', thatch: '#bf9c4a', limestone: '#cfc6ae', granite: '#8d8f94', brick: '#a5553d', glass: '#a9d6de', iron: '#5d6168' };
const ICONS = {
  post: '<path d="M10 3h4v18h-4zM6 21h12"/>', beam: '<path d="M3 9h18v5H3zM6 14v6M18 14v6"/>', wall: '<path d="M4 5h16v14H4zM4 9.7h16M4 14.3h16M10 5v4.7M15 9.7v4.6M9 14.3V19"/>',
  floor: '<path d="M2.5 14L9 8h12.5L15 14zM2.5 14v3H15v-3M15 17l6.5-6V8"/>', slope: '<path d="M3 19L20 6M3 19h17V6"/>', block: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.500M12 12L4 7.500M12 12v9"/>',
  move: '<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>', copy: '<path d="M8 8h12v12H8zM4 16V4h12"/>', stretch: '<path d="M4 6v12M8 12h12M16 8l4 4-4 4"/>', paint: '<path d="M4 4h13v6H4zM17 7h3v6h-9v3M9 16h4v5H9z"/>',
  undo: '<path d="M9 7L4 12l5 5M4 12h10a6 6 0 0 1 0 8"/>', care: '<path d="M15 3l6 6-6 6-6-6zM9 9l-6 9 3 3 9-6M6 15l3 3"/>', tools: '<path d="M14 6a4 4 0 0 0 5 5l-9 9-3-3 9-9M4 4l5 5"/>',
  take: '<path d="M12 14V3M8 7l4-4 4 4M5 13v7h14v-7"/>', finish: '<path d="M12 3l1.900 5.600L19.500 10.500l-5.600 1.900L12 18l-1.900-5.600L4.500 10.500l5.600-1.900zM19 16v4M17 18h4"/>',
};
const icon = (id, px = 20) => (ICONS[id] ? `<svg viewBox="0 0 24 24" width="${px}" height="${px}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONS[id]}</svg>` : glyphSvg(id, px));

/** `view`: what the page lends it: { scene, camera, eye(), body, floor, sea, T(), el, touch, key(id), say, sound, kept, ask(words) or null, esc, who() } */
export function createByHand(view) {
  const S = { shape: 'post', size: 1, of: 'pine', turn: 0, own: null, tool: '', all: false, carry: null, side: null, a: null, F: null, piece: null, on: [], hit: null }, ids = new Set(); let mine = null, open = true, line = '', lineT = 0, key = '';
  const mat = holoMaterial(0.5, 0.9), edge = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, depthTest: false }), mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat), rim = new THREE.LineSegments(new THREE.BufferGeometry(), edge), dot = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthTest: false }));
  const taken = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.8, depthTest: false })); for (const m of [mesh, rim, dot, taken]) { m.frustumCulled = false; m.renderOrder = 6; m.visible = false; view.scene.add(m); }
  const dir = new THREE.Vector3(), T = () => view.T(), tell = (s, ms = 3500) => { line = s; lineT = performance.now() + ms; key = ''; };
  const edges = (o) => { const v = [], seen = new Set(); for (const f of o.hull.faces) f.i.forEach((a, k) => { const b = f.i[(k + 1) % f.i.length], q = Math.min(a, b) + ',' + Math.max(a, b); if (seen.has(q)) return; seen.add(q); v.push(...o.v[a], ...o.v[b]); }); return v; };
  const setLines = (m, v) => { m.geometry.dispose(); m.geometry = new THREE.BufferGeometry(); m.geometry.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); };
  function draw(piece, F, tint) {
    const { o } = solidIn(F, piece), p = [], n = [];
    if (o.hull.ball) { mesh.geometry.dispose(); mesh.geometry = new THREE.SphereGeometry(o.r, 20, 14).translate(...o.p); setLines(rim, []); }
    else { o.hull.faces.forEach((f, i) => { for (let k = 1; k + 1 < f.i.length; k++) for (const q of [f.i[0], f.i[k], f.i[k + 1]]) { p.push(...o.v[q]); n.push(...o.n[i]); } }); mesh.geometry.dispose(); mesh.geometry = new THREE.BufferGeometry(); mesh.geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); mesh.geometry.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); setLines(rim, edges(o)); }
    tinted(F, tint);
  }
  function tinted(F, tint) {
    mat.uniforms.uCol.value.setRGB(...TINTS[tint]); mat.uniforms.uCentre.value.set(F.o[0], F.o[2]); mat.uniforms.uYaw.value = F.yaw; mat.uniforms.uBase.value = F.o[1]; mesh.visible = rim.visible = true;
  }
  /** the same place, drawn plainer (view.js plain): what is seen of this goes with it */
  function move(scene) { for (const m of [mesh, rim, dot, taken]) { view.scene.remove(m); scene.add(m); } view.scene = scene; }
  const two = () => !S.own && SHAPES[S.shape].two;
  // where the eye rests: from beside their head on, so that nothing behind them is meant
  function ray0() {
    const c = view.camera.position, h = view.eye(); view.camera.getWorldDirection(dir); const d = [dir.x, dir.y, dir.z], k = Math.max(0, (h[0] - c.x) * d[0] + (h[1] - c.y) * d[1] + (h[2] - c.z) * d[2]) + 0.25, from = [c.x + d[0] * k, c.y + d[1] * k, c.z + d[2] * k]; return [from, d];
  }
  function sight() {
    const [from, d] = ray0();
    return look(T(), from, d, view.floor, 9, view.sea) || ahead(from, d, view.floor, 5, view.sea);
  }
  // ---- what stands, changed. `carry`: a whole thing on its way; `side`: a side of a piece on its way out
  const solids = (list, F) => { const p = [], n = [], e = []; for (const piece of list) { const { o } = solidIn(F, piece); if (o.hull.ball) continue; o.hull.faces.forEach((f, i) => { for (let k = 1; k + 1 < f.i.length; k++) for (const q of [f.i[0], f.i[k], f.i[k + 1]]) { p.push(...o.v[q]); n.push(...o.n[i]); } }); e.push(...edges(o)); } mesh.geometry.dispose(); mesh.geometry = new THREE.BufferGeometry(); mesh.geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); mesh.geometry.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); setLines(rim, e); tinted(F, 'up'); };
  const marked = (hit, all) => { const bs = all ? T().bodies(hit.t).flatMap((b) => b.at) : [hit.b.at[hit.b.parts.indexOf(hit.part)]]; setLines(taken, bs.flatMap((o) => (o.hull.ball ? [] : edges(o)))); taken.visible = true; };
  function toolStep(W) {
    const line0 = ray0(), c = S.carry, hit = S.hit = c ? look(W, line0[0], line0[1], view.floor, 30, view.sea, c.copy ? null : c.t.id) || ahead(line0[0], line0[1], view.floor, 6 + c.w.reach, view.sea) : look(W, line0[0], line0[1], view.floor, 14, view.sea); S.piece = null; mesh.visible = rim.visible = taken.visible = false; dot.visible = !c; if (hit) dot.position.set(...hit.p);
    if (c) { const yaw = c.w.F.yaw + S.turn * Math.PI / 4, F = { id: null, yaw, R: [Math.cos(yaw), 0, Math.sin(yaw), 0, 1, 0, -Math.sin(yaw), 0, Math.cos(yaw)], o: [0, 0, 0] }, f = place0(F, c.w.foot); F.o = hit.p.map((v, k) => v - f[k]); c.at = hit.p; c.yaw = yaw; solids(c.t.design.pieces, F); return; }
    if (S.side) { const s = S.side, t = W.at(s.t.id); if (!t || t.design !== s.design) { S.side = null; return; } s.by = Math.round(alongTo(s.p, s.way, line0[0], line0[1]) * 10) / 10; const q = drawn(s.piece, s, s.by); if (q) solids([q], frameOf(W, t)); dot.position.set(...s.p.map((v, k) => v + s.way[k] * s.by)); return; }
    if (hit?.t && !['undo'].includes(S.tool)) marked(hit, S.tool === 'move' || S.tool === 'copy' || (S.tool === 'paint' && S.all));
  }
  const after = (r, t) => { if (r?.did !== 'up') { tell(r?.did === 'nothing' ? 'that stays as it is' : NO[r?.did] || NO.nothing); return false; } if (t && ids.has(t.id)) { ids.add(r.t.id); if (mine === t.id) mine = r.t.id; } hold(T(), ids); view.sound('wood', 0.5); view.kept(); return true; };
  function toolPress() {
    const W = T(), h = S.hit, t = h?.t; if (S.tool === 'undo') { back(); return; } if (S.tool === 'take') { take(); return; }
    if (S.carry) { const c = S.carry; if (after(view.past.of(W, c.copy ? `${c.t.name}, copied` : `${c.t.name}, moved`, () => setWhole(W, c.t, c.at, c.yaw, c.copy)), c.t) && c.copy) return; S.carry = null; S.turn = 0; return; }
    if (S.side) { const s = S.side; S.side = null; after(view.past.of(W, `${s.t.name}, changed`, () => stretch(W, s.t, s.i, s, s.by)), s.t); return; }
    if (!t) { tell('look at something that stands'); return; }
    if (S.tool === 'move' || S.tool === 'copy') { const w = whole(W, t); if (!w) { tell('that one has fallen over'); return; } S.carry = { t, w, copy: S.tool === 'copy' }; S.turn = 0; }
    else if (S.tool === 'stretch') { const s = sideOf(h), p = t.design.pieces[h.i]; if (!s || !p || !drawn(p, s, 0.1)) { tell('that piece has no side to draw out'); return; } S.side = { ...s, t, i: h.i, piece: p, design: t.design, p: [...h.p], way: wayOut(s), by: 0 }; }
    else if (S.tool === 'care') { let n = 0; view.past.of(W, `${t.name}, brushed`, () => (n = brush(W, t, h.p)) > 0); if (n) { view.sound('sand', 0.4); view.kept(); } }
    else if (S.tool === 'paint') after(view.past.of(W, `${t.name}, changed`, () => madeOf(W, t, S.all ? null : h.i, S.of)), t);
    key = '';
  }
  function back() { S.own = S.a = S.carry = S.side = null; view.undo(); const W = T(); hold(W, ids); if (!W.at(mine)) mine = [...ids].reverse().find((id) => W.at(id)) ?? null; tell('taken back', 1500); }
  function step(dt) {
    if (!open) return; const W = T(); if (!W) return; W.ground = view.floor; hold(W, ids); mat.uniforms.uTime.value += dt; if (S.tool && !S.own) { toolStep(W); panel(); return; } const hit = S.hit = sight();
    // the piece the eye rests on, that could be taken up
    const can = !S.own && !S.a && hit.t && !hit.part.d.turn && !hit.part.d.wheel && !hit.part.d.cog; taken.visible = !!can; if (can) setLines(taken, edges(hit.b.at[hit.b.parts.indexOf(hit.part)]));
    const F = S.a ? S.F : frameFor(W, hit, view.yaw() + Math.PI, mine); if (S.a && S.F.id !== null) { const t = W.at(S.F.id); if (!t) { S.a = null; return; } }
    const at = snap(W, hit, F, S.own ? false : S.shape !== 'post'); at.on = !!hit.part; const p = pieceOf(S, S.a || at, S.a ? at : null); S.at = at; S.F = F; S.piece = p;
    dot.position.set(...place0(F, at.p)); dot.visible = !p || two();
    if (p) { S.on = touched(W, F, p); draw(p, F, S.on.length || !S.a || hit.part || at.n[1] > 0.7 ? 'up' : 'steep'); } else { S.on = []; mesh.visible = rim.visible = false; }
    panel();
  }
  const place0 = (F, l) => { const R = F.R; return [F.o[0] + R[0] * l[0] + R[1] * l[1] + R[2] * l[2], F.o[1] + R[3] * l[0] + R[4] * l[1] + R[5] * l[2], F.o[2] + R[6] * l[0] + R[7] * l[1] + R[8] * l[2]]; };
  const NO = { full: 'something stands in the way there', heavy: 'there is no more room for things here', much: 'that is as much as one build can hold · this one can stand beside it', tree: 'a tree stands there, or the ground will not take it', fallen: 'that one has fallen over · take it down, or ask for it to be steadied', nothing: 'that cannot go there' };
  function press() {
    if (!open) return; if (S.tool && !S.own) { toolPress(); return; } if (!S.at) return; const W = T(); if (two() && !S.a) { S.a = S.at; view.sound('wood', 0.15); return; }
    if (!S.piece) { tell('a little further off'); return; }
    const r = view.past.of(W, 'the last piece', () => place(W, S.F, S.piece)); if (r.did !== 'up') { tell(NO[r.did] || NO.nothing); S.a = null; return; }
    mine = r.t.id; ids.add(mine); hold(W, ids); const stone = ['stone', 'brick', 'marble', 'metal'].includes(MATTER[S.piece.of].look); view.sound(stone ? 'stone' : 'wood', 0.6);
    S.a = null; if (S.own) S.own = null; view.kept();
  }
  const turn = () => { S.turn = (S.turn + 1) % 8; key = ''; };
  function take() {
    if (S.carry || S.side) { S.carry = S.side = null; key = ''; return; } if (S.a) { S.a = null; return; } if (S.own) { S.own = null; tell('put away'); view.kept(); return; } const h = S.hit, t = h?.t; if (!t) { tell('look at a piece that stands, and take it up'); return; }
    ids.add(t.id); hold(T(), ids); let p = null; view.past.of(T(), 'a piece, taken up', () => (p = pick(T(), h)) !== null); if (!p) { tell('that one turns, and is held by what turns it'); return; } S.own = p; S.turn = 0; view.sound('wood', 0.4); view.kept();
  }
  const choose = (k) => { if (!SHAPES[k]) return; S.shape = k; S.tool = ''; S.own = S.a = S.carry = S.side = null; key = ''; };
  const wield = (k) => { if (k === 'undo') { back(); key = ''; return; } S.tool = k; S.own = S.a = S.carry = S.side = null; S.turn = 0; key = ''; };
  /** done: it is let go, and is the world's. Answers the thing, so that the page can see how it does */
  function done() { if (!open) return null; open = false; const W = T(), t = mine !== null && W?.at(mine); if (W) release(W, ids); for (const m of [mesh, rim, dot, taken]) { view.scene.remove(m); m.geometry.dispose(); m.material.dispose(); } view.el.hidden = true; view.el.classList.remove('by-hand'); view.thumb?.(''); return t || null; }
  function finish() { const t = mine !== null && T().at(mine); if (!t) { tell('put something up first, and it can go on with it'); return; } const ok = view.ask?.(`finish what I started building here with my own hands: ${t.name}`); if (ok) tell(`${view.who()} looks at it`, 6000); }
  const measure = () => { if (!S.a || !S.piece) return ''; const n = S.piece.n; if (S.shape === 'floor') return ` · ${n[3].toFixed(1)} by ${n[5].toFixed(1)} m`; const l = S.shape === 'wall' ? n[3] : Math.hypot(n[3] - n[0], n[4] - n[1], n[5] - n[2]); return ` · ${l.toFixed(1)} m`; };
  function panel() {
    const el = view.el, t = view.touch(), W = S.tool && !S.own, name = S.hit?.t?.name, held = S.own || S.a || S.carry || S.side;
    const said = !W ? (S.own ? 'in your hand · put it where it belongs' : S.a ? `and to where${measure()}` : two() ? `a ${S.shape} · from where?` : `a ${S.shape} · look where it goes`) : S.carry ? `${S.carry.t.name} · look where it goes` : S.side ? `${S.side.by >= 0 ? 'out' : 'in'} by ${Math.abs(S.side.by).toFixed(1)} m` : `${TOOLS[S.tool]}${name ? ` · ${name}` : ''}`;
    const say = performance.now() < lineT ? line : said, main = !W ? (S.own || !two() ? 'put it here' : S.a ? 'to here' : 'from here') : S.carry ? 'put it here' : S.side ? 'to here' : { take: 'take it up', move: 'move this', copy: 'copy this', stretch: 'this side', paint: S.all ? `all of ${S.of}` : `this, of ${S.of}`, care: 'brush here' }[S.tool], can = taken.visible || held;
    const k = [say, main, S.shape, S.size, S.of, can, !!S.own, !!S.a, !!S.carry, !!S.side, S.tool, S.all, t].join('|'); if (k === key && !el.hidden) return; key = k; el.hidden = false; el.dataset.did = 'up'; el.classList.add('by-hand'); view.thumb?.(t ? main : ''); const cap = (s) => (s && !t ? `<kbd>${view.esc(s)}</kbd>` : ''), kn = view.key;
    const b = (act, body, extra = '', label = '') => `<button type="button" class="game-plan-btn${extra}" data-hand="${act}"${label ? ` aria-label="${label}" title="${label}"` : ''}>${body}</button>`, focus = el.contains(document.activeElement) ? document.activeElement.dataset.hand : '';
    const kind = `${b('of', `<i class="hand-of" style="background:${SWATCH[S.of]}"></i><span>${S.of}</span>`, '', `made of ${S.of}: another`)}${b('size', `<span>${SIZES[S.size]}</span>`, '', `${SIZES[S.size]}: another size`)}`;
    const row = W ? DOES.map((q, i) => b('tool:' + q, icon(q, 22) + cap(String(i + 1)), q === S.tool ? ' pick' : '', TOOLS[q])) : LIST.map((q, i) => b('shape:' + q, icon(q, 22) + cap(String(i + 1)), !S.own && q === S.shape ? ' pick' : '', q)), sorts = W ? (S.tool === 'paint' ? kind.slice(0, kind.indexOf('</button>') + 9) + b('all', `<span>${S.all ? 'all of it' : 'one piece'}</span>`) : '') : kind;
    const other = b('other', icon(W ? 'block' : 'tools', 18) + `<span>${W ? 'build' : 'change'}</span>` + cap(W ? '8' : '7'), '', W ? 'put up something new' : 'change what stands');
    el.innerHTML = `<p class="game-plan-say" role="status">${view.esc(say)}</p>
      <div class="game-plan-row hand-shapes"><span role="group" aria-label="${W ? 'what is done to it' : 'shape'}">${row.join('')}</span>${t ? '' : sorts}</div>
      <div class="game-plan-row hand-does">${other}${t ? sorts : ''}${(W ? S.carry : !two() || S.own) ? b('turn', icon('turn', 18) + cap(kn('board')), '', 'turn it') : ''}${held ? b('take', icon('cancel', 18) + `<span>${S.own ? 'put away' : 'start again'}</span>` + cap(kn('whirl')), '', S.own ? 'put away' : 'start again') : ''}${t ? '' : b('press', `<span>${main}</span>` + cap('enter'), ' main')}${view.ask && !held ? b('finish', icon('finish', 18) + `<span>${view.esc(view.who())}, finish it</span>`, mine === null ? ' off' : '', `${view.esc(view.who())}, finish it`) : ''}${b('done', '<span>done</span>' + cap(kn('menu')))}</div>`;
    if (focus) el.querySelector(`[data-hand="${CSS.escape(focus)}"]`)?.focus({ preventScroll: true });
  }
  function act(a) { if (a === 'press') press(); else if (a === 'turn') turn(); else if (a === 'take') take(); else if (a === 'finish') finish(); else if (a === 'of') { S.of = STUFF[(STUFF.indexOf(S.of) + 1) % STUFF.length]; if (S.own) S.own = { ...S.own, of: S.of }; } else if (a === 'size') S.size = (S.size + 1) % 3; else if (a.startsWith('shape:')) choose(a.slice(6)); else if (a.startsWith('tool:')) wield(a.slice(5)); else if (a === 'undo') back(); else if (a === 'all') S.all = !S.all; else if (a === 'other') { if (S.tool) choose(S.shape); else wield('move'); } key = ''; }
  return { step, act, /** its keys: 1 to 6 what is in the row, 7 the other row (with tools in hand 7 is the brush, and 8 goes back) */ nth: (n) => act(n === 8 || (n === 7 && !S.tool) ? 'other' : S.tool ? `tool:${DOES[n - 1]}` : `shape:${LIST[n - 1]}`), done, move, held: () => ids, mine: () => mine, /** what its AI has made of it since is held as well */ also: (t) => { ids.add(t.id); hold(T(), ids); }, read: () => ({ shape: S.shape, size: S.size, of: S.of, turn: S.turn, own: S.own, from: S.a && S.a.p, at: S.at?.p, piece: S.piece, tool: S.tool, carry: S.carry && { name: S.carry.t.name, at: S.carry.at }, side: S.side && { by: S.side.by, k: S.side.k }, on: S.on.map((t) => t.name), hit: S.hit && { t: S.hit.t?.name || null, i: S.hit.i, m: S.hit.m }, mine, held: [...ids], line }), LIST };
}
