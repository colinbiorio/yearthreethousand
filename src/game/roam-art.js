// roam-art.js — HOW IT ARRIVES, DRAWN (roam.js has the throw). The light it was, standing beside them, comes loose from its
// feet up into motes. Each is thrown by itself, from where it was in the one body to where it will be in the other, so what
// flies is a figure that opens and closes again. All of them fall freely, under the pull of whatever world this is, and all
// arrive in one moment (roam.js tossed): a short arc on the Earth, a long drift on the Moon, and nothing here has a curve
// drawn for it. A few do not stay: they go on down, bounce, lose half their speed at each bounce, and go out.
import * as THREE from 'three';
import { tossed, along } from './roam.js';

const VERT = `attribute float aSize; attribute float aLit; attribute float aHue; uniform float uPx; varying float vLit; varying float vHue;
void main() { vec4 v = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * v; vLit = aLit; vHue = aHue; gl_PointSize = clamp(aSize * uPx / max(0.2, -v.z), 1.5, 64.0); }`;
const FRAG = `uniform vec3 inner; uniform vec3 rim; varying float vLit; varying float vHue;
void main() { float r = length(gl_PointCoord - 0.5) * 2.0, core = 1.0 - smoothstep(0.1, 0.42, r), air = pow(max(0.0, 1.0 - r), 2.2);
  gl_FragColor = vec4(mix(rim, inner, core * 0.8 + 0.2 * vHue), vLit * clamp(core + 0.55 * air, 0.0, 1.0));
#include <colorspace_fragment>
}`;
/** a point of the body it stands in, feet at the origin: [across, up, through] (its robe is wide at the hem and its head small) */
function ofBody(rnd) {
  const up = 0.06 + 1.62 * rnd(), a = rnd() * 2 * Math.PI, w = up > 1.42 ? 0.11 : up > 1.28 ? 0.08 : 0.17 + 0.16 * (1 - up / 1.28), r = Math.sqrt(rnd()) * w;
  return [Math.cos(a) * r, up, Math.sin(a) * r * 0.7];
}

export function createRoamArt(scene, { lite = false, rnd = Math.random } = {}) {
  const N = lite ? 90 : 220, geo = new THREE.BufferGeometry(), pos = new Float32Array(3 * N), lit = new Float32Array(N), size = new Float32Array(N), hue = new Float32Array(N);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aLit', new THREE.BufferAttribute(lit, 1)); geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1)); geo.setAttribute('aHue', new THREE.BufferAttribute(hue, 1));
  const mat = new THREE.ShaderMaterial({ uniforms: { inner: { value: new THREE.Color('#fff') }, rim: { value: new THREE.Color('#ccd') }, uPx: { value: 700 } }, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.visible = false; pts.renderOrder = 3; scene.add(pts);
  let of = null, ms = [], after = 0; const out = [0, 0, 0];
  function begin(c, stood) {
    of = c; after = 0;
    const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw);
    ms = Array.from({ length: N }, (_, i) => {
      const b = ofBody(rnd), e = ofBody(rnd), late = stood ? c.T * (0.06 + 0.2 * b[1] / 1.7 + 0.08 * rnd()) : c.T * 0.2 * rnd();
      // (nobody stood there: it comes from round the person, a handful thrown up)
      const from = stood ? [c.from[0] + b[0], c.from[1] + b[1], c.from[2] + b[2]] : [c.from[0] + (rnd() - 0.5) * 0.3, c.from[1] + (rnd() - 0.5) * 0.3, c.from[2] + (rnd() - 0.5) * 0.3];
      const to = [c.to[0] + e[0] * cs + e[2] * sn, c.to[1] + e[1], c.to[2] - e[0] * sn + e[2] * cs], T = c.T - late, v = tossed(from, to, T, c.g);
      size[i] = 0.06 + 0.13 * rnd() ** 2; hue[i] = rnd();
      return { from, to, late, T, v, stays: rnd() > 0.24, p: null, u: null, life: 0.7 + 0.9 * rnd() };
    });
  }
  return {
    scene, get busy() { return !!of; },
    /** `c`: the throw while it lasts (roam.js coming), or null; `stood`: there was a body of it to come from; `floor`: the ground under a place; `px`: pixels a metre is at a metre */
    update(c, dt, { stood = true, floor = () => 0, tints = null, px = 700 } = {}) {
      if (c && c !== of) begin(c, stood);
      if (!of) return;
      if (tints) { mat.uniforms.inner.value.set(tints[0]); mat.uniforms.rim.value.set(tints[1]); } mat.uniforms.uPx.value = px;
      if (!c) after += dt;
      const t = c ? c.t : of.T, base = of; let any = !!c;
      // the numbers of the world began again under it (view.js): the throw was moved (roam.js shift), and its motes go by as much
      if (!base.at0) base.at0 = [...base.to]; const mx = base.to[0] - base.at0[0], my = base.to[1] - base.at0[1], mz = base.to[2] - base.at0[2];
      ms.forEach((m, i) => {
        if (c) {
          const s = t - m.late; along(m.from, m.v, Math.max(0, Math.min(m.T, s)), base.g, out);
          lit[i] = stood || s > 0 ? Math.min(1, 0.15 + t * 5) * (0.75 + 0.25 * Math.sin(9 * t + 40 * hue[i])) : 0;
        } else {
          if (!m.p) { m.p = [...m.to]; m.u = [m.v[0], m.v[1] - base.g * m.T, m.v[2]]; if (!m.stays) { m.u[0] += (rnd() - 0.5) * 2.2; m.u[2] += (rnd() - 0.5) * 2.2; } }
          if (m.stays) { lit[i] = Math.max(0, 1 - after * 3.4); out[0] = m.p[0] + m.u[0] * after; out[1] = m.p[1] + m.u[1] * after - 0.5 * base.g * after * after; out[2] = m.p[2] + m.u[2] * after; const f = floor(out[0], out[2]) + 0.03; if (out[1] < f) { out[1] = f; } }
          else {
            m.u[1] -= base.g * dt; for (const k of [0, 1, 2]) m.p[k] += m.u[k] * dt;
            const f = floor(m.p[0], m.p[2]) + 0.03; if (m.p[1] < f) { m.p[1] = f; m.u[1] = Math.abs(m.u[1]) * 0.5; m.u[0] *= 0.7; m.u[2] *= 0.7; }
            lit[i] = Math.max(0, 1 - after / m.life); out[0] = m.p[0]; out[1] = m.p[1]; out[2] = m.p[2];
          }
          if (lit[i] > 0) any = true;
        }
        pos[3 * i] = out[0] + mx; pos[3 * i + 1] = out[1] + my; pos[3 * i + 2] = out[2] + mz;
      });
      pts.visible = any; if (!any) { of = null; ms = []; return; }
      for (const k of ['position', 'aLit', 'aSize', 'aHue']) geo.attributes[k].needsUpdate = true;
    },
    dispose() { scene.remove(pts); geo.dispose(); mat.dispose(); },
  };
}
