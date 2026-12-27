// roads.js: THE ROADS OF THE WANDERERS, DRAWN (what they are: roads.mjs). Nothing shows till somebody rests their eye on a planet or the
// Moon: then its road comes out among the stars, from tonight backward, a bead for each night on a thin thread, and goes again when they look away.
// The Moon's beads are small moons, each lit as it was, or will be, that night; the nights to come are fainter.
import * as THREE from 'three';
import { hiddenWords, inviteTo, road, roadNews, roadWords, ROADS } from './roads.mjs';

const TINT = { moon: [1, 0.97, 0.9], mercury: [1, 0.88, 0.76], venus: [1, 0.97, 0.86], mars: [1, 0.42, 0.2], jupiter: [1, 0.86, 0.62], saturn: [1, 0.74, 0.4] }, THIN = { jupiter: 0.34, saturn: 0.2, mars: 0.85 };          // (where the nights stand close, each is fainter, or they run into one white line)
const NEAR = 9, HELD = 0.9, AWAY = 14, REST = 5;          // degrees off that still count; s it is looked at; degrees and s till it is let go
let invited = false; const hidden = new Set();          // (those of which it was said that cloud hides them)
const TURN = 'vec3 d = uTurn * position; float a = clamp(uGrow * uBack - abs(aN), 0.0, 1.0) * uAmt * smoothstep(0.0, 0.06, d.y);';

/** own(geometry, material, order, Kind): hung with the rest of the sky; SU: its turn and pixel size (heavens.js); base, deep, end: how it is drawn there */
export function createRoads({ own, SU, base, DEEP, END }) {
  const U = { uTurn: SU.uTurn, uPx: SU.uPx, uKeen: SU.uKeen, uGrow: { value: 0 }, uBack: { value: 1 }, uAmt: { value: 0 }, uCol: { value: new THREE.Vector3(1, 1, 1) }, uMoon: { value: 0 }, uThin: { value: 1 } }, MOST = 260, A = { position: new Float32Array(3 * MOST), aSun: new Float32Array(3 * MOST), aN: new Float32Array(MOST) }, g = new THREE.BufferGeometry();
  for (const [k, a] of Object.entries(A)) g.setAttribute(k, new THREE.BufferAttribute(a, a.length / MOST));
  const mat = (vertexShader, fragmentShader) => new THREE.ShaderMaterial({ ...base, blending: THREE.AdditiveBlending, uniforms: U, vertexShader: `attribute vec3 aSun; attribute float aN; uniform mat3 uTurn; uniform float uPx, uGrow, uBack, uAmt, uMoon, uThin; uniform vec3 uKeen; varying float vA; varying vec3 vL; varying float vK, vM;\nvoid main() { vM = uMoon; ${TURN} ${vertexShader} gl_Position = projectionMatrix * modelViewMatrix * vec4(d, 1.0); ${DEEP} }`, fragmentShader: `uniform vec3 uCol; varying float vA; varying vec3 vL; varying float vK, vM;\nvoid main() { ${fragmentShader}\n${END}\n}` });
  // a bead: small, the older the fainter, every tenth larger; tomorrow's is a ring. A moon: lit from where the Sun stood
  const beads = own(g, mat('float old = abs(aN) / uBack; bool ten = mod(abs(aN) + 0.25, 10.0) < 0.5; vK = aN > -0.5 ? 1.0 : 0.0; vL = normalize(mat3(viewMatrix) * (uTurn * aSun)); vA = a * (uMoon > 0.5 ? (aN > 0.5 ? 0.4 : 0.85) * (1.0 - 0.35 * old) : (ten ? mix(1.0, uThin, 0.25) : 0.72 * uThin) * (1.0 - 0.72 * old)); if (abs(aN) < 0.5) vA = uMoon > 0.5 ? 0.0 : 0.55 * a; if (aN > 0.5 && uMoon < 0.5) vA *= 0.6; gl_PointSize = uPx * (uMoon > 0.5 ? 20.0 : (vK > 0.5 ? (aN > 0.5 ? 7.0 : 17.0) : (ten ? 5.6 : 3.6)) * uKeen.x);',
    'vec2 q = (gl_PointCoord - 0.5) * vec2(2.0, -2.0); float r = length(q), c; if (vM > 0.5) { if (r > 1.0) discard; vec3 n = vec3(q, sqrt(1.0 - r * r)); float mu = max(dot(n, vL), 0.0); c = (smoothstep(0.0, 0.25, mu) * 0.8 + 0.045) * smoothstep(1.0, 0.86, r); } else c = vK > 0.5 ? smoothstep(0.16, 0.0, abs(r - 0.78)) * 0.8 : exp(-r * r * 3.2) * smoothstep(1.0, 0.7, r) * 0.95; gl_FragColor = vec4(uCol * c * vA, 1.0);'), -9.5, THREE.Points);
  const thread = own(g, mat('vK = 0.0; vL = vec3(0.0); vA = a * (uMoon > 0.5 ? 0.06 : 0.22 * uThin) * (1.0 - 0.8 * abs(aN) / uBack) * (aN > 0.5 && uMoon < 0.5 ? 0.0 : 1.0);', 'gl_FragColor = vec4(uCol * vA, 1.0);'), -9.55, THREE.Line);
  g.setDrawRange(0, 0); let id = '', cand = '', held = 0, off = 0, dark = 0, upward = 0, primed = 0, under = false, list = [], words = '', at = 0, ways = {}; const v = new THREE.Vector3(), f = new THREE.Vector3();
  const lay = (k, lat, lon, ms) => { list = road(k, lat, lon, ms); at = ms; list.forEach((b, i) => { A.position.set(b.way, 3 * i); A.aSun.set(b.sun, 3 * i); A.aN[i] = b.n; }); for (const x of Object.keys(A)) g.attributes[x].needsUpdate = true; g.setDrawRange(0, list.length); };
  const api = {
    /** where each stands now over this place: { mars: [east, up, south] … }, or null while there is no night to see them in */
    stand(w) { ways = w || {}; if (!w) { cand = ''; if (id) off = 1e9; } },
    /** a frame: the eye, and for which place and instant. Answers what is to be said, once, when a road has come */
    step(camera, dt, lat, lon, ms, over = false) {          // over: under heavy cloud. No road is laid there, one that shows goes, and nobody is told to look
      camera.getWorldDirection(f); let best = '', b0 = Math.cos(NEAR * Math.PI / 180); for (const [k, w] of Object.entries(ways)) if (w[1] > 0.03) { const c = f.x * w[0] + f.y * w[1] + f.z * w[2]; if (c > b0) { b0 = c; best = k; } }
      if (best && best === cand) held += dt; else { cand = best; held = 0; } let said = '';
      under = over; if (over && cand && !id && held > HELD && !hidden.has(cand)) { hidden.add(cand); said = hiddenWords(cand); }          // (once for each of them)
      if (!over && cand && cand !== id && held > HELD && U.uAmt.value < 0.02) { id = cand; off = 0; lay(id, lat, lon, ms); U.uGrow.value = 0; U.uBack.value = ROADS[id].back + 1; U.uMoon.value = id === 'moon' ? 1 : 0; U.uCol.value.set(...TINT[id]); U.uThin.value = THIN[id] || 1; words = roadWords(id, ms); said = words; }
      // once in a visit, to somebody who looks up, or has stood a while in the night: that there is something to see
      if (Object.keys(ways).length && !invited && !over) { dark += dt; upward = f.y > 0.2 ? upward + dt : 0; if (id) invited = true; else if (upward > 2 || dark > 14) { said = inviteTo(ways, [f.x, f.y, f.z]); if (said) invited = true; dark = 0; upward = 0; } }
      if (!id && primed < 3 && Object.keys(ways).length) { primed += 1; beads.visible = thread.visible = primed < 3; }          // (drawn empty once as night comes, so that its programs are made before it is asked for)
      if (!id) return said; if (Math.abs(ms - at) > 600000) lay(id, lat, lon, ms);
      // looked away from all of it for a while, or to another one: it goes, sooner in the second case
      let near = -1; for (const b of list) { v.fromArray(b.way).applyMatrix3(U.uTurn.value); near = Math.max(near, f.dot(v)); } off = near > Math.cos(AWAY * Math.PI / 180) ? (off < 1e8 ? 0 : off) : off + dt;
      const on = !over && off < REST && !(cand && cand !== id && held > HELD * 0.6); U.uAmt.value += ((on ? 1 : 0) - U.uAmt.value) * (1 - Math.exp(-(on ? 2.5 : 4) * dt)); U.uGrow.value = Math.min(1, U.uGrow.value + dt / 2.2); beads.visible = thread.visible = U.uAmt.value > 0.01;
      if (!on && !beads.visible) { id = ''; words = ''; off = 0; U.uAmt.value = 0; } return said;
    },
    get news() { return id && !under ? roadNews(id, at) : null; }, get id() { return id; }, get words() { return words; }, get list() { return list; }, get ways() { return ways; },
  };
  return api;
}
