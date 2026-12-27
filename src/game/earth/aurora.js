// aurora.js: THE NORTHERN LIGHTS, DRAWN: curtains a hundred kilometres up, hung where aurora.mjs says, each a sheet of light with a
// sharp foot and a long soft top. Green is oxygen, from 100 km; red is oxygen too, over 200, where the air is thin; the pink at the foot
// comes only on a strong night, from nitrogen. They are seen in their true places, so from under one it closes overhead like a crown.
// They sway and stream, and never flicker. Fetched on a dark night where they can be seen (land.js), never before.
import * as THREE from 'three';
import { arcsOver, magnetic, restless } from './aurora.mjs';
const LONG = 1900, TALL = 190, MOST = 5, END = '#include <tonemapping_fragment>\n#include <colorspace_fragment>';
export function createAurora({ scene, lite = false }) {
  const N = lite ? 200 : 420, M = 7, group = new THREE.Group(), g = new THREE.BufferGeometry(), p = [], ix = []; group.visible = false; scene.add(group);
  // closer together straight above, where a kilometre is widest
  for (let i = 0; i <= N; i++) { const u = 2 * i / N - 1; for (let j = 0; j <= M; j++) p.push(LONG * Math.sign(u) * Math.abs(u) ** 1.7, (j / M) ** 1.5, 0); }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9);
  const share = { uT: { value: 0 }, uAll: { value: 0 }, uRest: { value: 0 }, uPole: { value: new THREE.Vector2(0, -1) } }, arcs = [];
  for (let k = 0; k < MOST; k++) {
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { ...share, uArc: { value: new THREE.Vector4(0, 100, 0, k * 17.3) } },
      vertexShader: `uniform float uT, uRest; uniform vec2 uPole; uniform vec4 uArc; varying vec3 vP; varying vec2 vU; varying float vFold;
        float way(float x) { float t = uT, s = uArc.w; return 90.0 * sin(x * 0.0031 + s + t * 0.011) + 34.0 * sin(x * 0.0113 + s * 2.0 - t * 0.021) + (6.0 + 13.0 * uRest) * sin(x * 0.043 + s * 3.0 + t * 0.05 + 1.6 * sin(x * 0.012 - t * 0.017)) + (1.5 + 4.5 * uRest) * sin(x * 0.151 + s + t * 0.12 + 1.2 * sin(x * 0.05 + t * 0.04)); }
        void main() { float x = position.x, y = uArc.x + way(x), h = uArc.y + 7.0 * sin(x * 0.007 + uArc.w) + ${TALL.toFixed(1)} * position.y; vFold = (way(x + 1.0) - way(x - 1.0)) * 0.5; vU = vec2(x, position.y);
          // up there: x along the ring, y toward the pole, and the Earth curving away under it
          vec3 q = vec3(uPole.y * -x + uPole.x * y, h - (x * x + y * y) / 12742.0, uPole.x * x + uPole.y * y); vP = q; vec4 c = projectionMatrix * vec4(mat3(viewMatrix) * normalize(q) * 800.0, 1.0); c.z = c.w * 0.99999; gl_Position = c; }`,
      fragmentShader: `uniform float uT, uAll, uRest; uniform vec4 uArc; varying vec3 vP; varying vec2 vU; varying float vFold;
        float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); } float n1(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h1(i), h1(i + 1.0), f); }
        void main() { float r = length(vP), s = uArc.w, x = vU.x, up = vU.y; if (vP.y < 0.0) discard; float px = fwidth(x), fine = 1.0 / (1.0 + px * 0.5), t = uT;
          float patches = smoothstep(0.18, 0.75, n1(x * 0.0085 + s + t * 0.016) * 0.65 + n1(x * 0.026 - s - t * 0.027) * 0.35), rays = mix(0.62, 0.25 + 0.9 * n1(x * 0.55 + t * 0.35) * (0.45 + n1(x * 0.13 - t * 0.12)), fine * (0.45 + 0.4 * uRest));
          float tall = 0.35 + 0.5 * n1(x * 0.09 + s + t * 0.05), foot = smoothstep(0.0, 0.03, up), body = foot * exp(-up / (0.13 * (0.6 + tall))), high = foot * smoothstep(0.12, 0.45, up) * (1.0 - smoothstep(0.5, 1.0, up)), hem = smoothstep(0.0, 0.012, up) * exp(-up * 38.0);
          vec3 c = vec3(0.10, 1.0, 0.42) * body + vec3(0.85, 0.10, 0.16) * high * (0.08 + 0.22 * uRest) + vec3(0.95, 0.25, 0.75) * hem * smoothstep(0.5, 0.95, uRest) * 0.8;
          // a sheet seen along itself is brighter; far off, the air takes some of it, and it sinks into the haze of the horizon
          vec3 v = vP / r, n = normalize(cross(dFdx(vP), dFdy(vP))); float edge = 1.0 / max(abs(dot(v, n)), 0.28); float ends = 1.0 - smoothstep(${(LONG * 0.75).toFixed(1)}, ${LONG.toFixed(1)}, abs(x));
          gl_FragColor = vec4(c * patches * rays * edge * ends * uArc.z * uAll * 0.42 * smoothstep(0.0, 0.10, v.y), 1.0);\n${END}\n}` });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = -9.5; o.visible = false; o.userData.earth = true; group.add(o); arcs.push(o);
  }
  let said = '', at = -1, shows = 0, t = Math.random() * 500;
  return {
    /** lat, lon: where one stands; pole: the way to the magnetic pole there in the game's numbers [x, z]; dark: 0..1; ms: the time there. Gives back how much of the night it lights (0..1) */
    step({ dt, lat, lon, pole, dark, ms }) {
      t += dt; const r = restless(ms); share.uT.value = t; share.uRest.value = r; if (at < 0 || t - at > 1) { at = t; const L = arcsOver(lat, lon, r); said = L ? `${L.length}` : ''; arcs.forEach((o, k) => { const a = L?.[k]; o.visible = !!a; if (a) o.material.uniforms.uArc.value.set(a.off, a.high, a.much, k * 17.3); }); }
      shows += ((said ? dark : 0) - shows) * Math.min(1, dt * 0.8); share.uAll.value = shows; group.visible = shows > 0.01; share.uPole.value.set(pole[0], pole[1]); return shows * r;
    },
    read: () => ({ shows: Math.round(shows * 100) / 100, rest: Math.round(share.uRest.value * 100) / 100, arcs: +said || 0 }),
    dispose() { scene.remove(group); g.dispose(); for (const o of arcs) o.material.dispose(); },
  };
}
/** the way to the magnetic pole (of the half of the Earth one is in), in the numbers of a country's frame */
export function poleWay(F, lat, lon) {
  const m = magnetic(lat, lon), s = m.lat < 0 ? -1 : 1, d = 0.02 * s, a = F.to(lat, lon), b = F.to(lat + d * Math.cos(m.way), lon + d * Math.sin(m.way) / Math.max(0.05, Math.cos(lat * Math.PI / 180))), x = b[0] - a[0], z = b[1] - a[1], n = Math.hypot(x, z) || 1; return [x / n, z / n];
}
