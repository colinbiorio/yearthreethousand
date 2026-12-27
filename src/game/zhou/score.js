// score.js — THE TUNE OF THE DAYS, WHERE IT CAN BE SEEN: over the bells, while they ring it, a row of sixty small lights, one for each day, each
// as high as its note. The days that have been are lit as they are rung and today's is the brightest; those to come are only a faint row,
// at no height, for nobody knows them yet. So whoever cannot hear it has it too.
import * as THREE from 'three';

const COUNT = 60, WIDE = 9.6;
export function createScore({ root }) {
  const geo = new THREE.BufferGeometry(), P = new Float32Array(COUNT * 3), A = new Float32Array(COUNT * 2), pos = new THREE.BufferAttribute(P, 3), own = new THREE.BufferAttribute(A, 2); geo.setAttribute('position', pos); geo.setAttribute('aOwn', own);
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uScale: { value: 900 } },
    vertexShader: 'attribute vec2 aOwn; varying float vOn; uniform float uScale; void main() { vOn = aOwn.x; vec4 p = modelViewMatrix * vec4( position, 1.0 ); gl_Position = projectionMatrix * p; gl_PointSize = clamp( uScale * aOwn.y / max( 0.5, - p.z ), 2.0, 90.0 ); }',
    fragmentShader: 'varying float vOn; void main() { float r = length( gl_PointCoord - 0.5 ) * 2.0, a = smoothstep( 1.0, 0.0, r ); gl_FragColor = vec4( mix( vec3( 1.0, 0.62, 0.2 ), vec3( 1.0, 0.95, 0.8 ), smoothstep( 0.45, 0.0, r ) ) * a * a * vOn, 1.0 ); }' });
  const dots = new THREE.Points(geo, mat); dots.frustumCulled = false; dots.visible = false; dots.userData.earth = true; dots.renderOrder = 6; root.add(dots); const lit = new Float32Array(COUNT), size = new THREE.Vector2(); let T = null, all = 0, left = Infinity;
  dots.onBeforeRender = (r, _, cam) => { r.getDrawingBufferSize(size); mat.uniforms.uScale.value = size.y * cam.projectionMatrix.elements[5] / 2; };
  return {
    lit, dots, get on() { return dots.visible; },
    /** a tune is begun by the bells at `p`; the row faces whoever is at `to` */
    begin(t, p, to) { T = t; lit.fill(0); left = Infinity; const yaw = Math.atan2(to.x - p.x, to.z - p.z), c = Math.cos(yaw), s = Math.sin(yaw); for (let i = 0; i < COUNT; i++) { const k = i / (COUNT - 1) * 2 - 1, x = k * WIDE / 2, z = 1.1 * k * k, n = t.notes[i]?.[0]; P[3 * i] = p.x + x * c + z * s; P[3 * i + 1] = p.y + 3.5 + (n === undefined ? 0 : 0.2 + n * 0.24); P[3 * i + 2] = p.z - x * s + z * c; } pos.needsUpdate = true; dots.visible = true; },
    note(i) { lit[i] = 1.6; }, end(secs = 1.5) { left = secs; },
    step(dt) { if (!dots.visible) return; left -= dt; all += ((left > 1.2 ? 1 : 0) - all) * (1 - Math.exp(-dt / 0.45)); if (left < -1.5) { dots.visible = false; all = 0; T = null; return; } const n = T.notes.length; for (let i = 0; i < COUNT; i++) { const rest = !lit[i] ? (i < n ? 0.16 : 0.1) : i === n - 1 ? 1 : 0.55; if (lit[i]) lit[i] = Math.max(rest, lit[i] - dt * 1.1); A[2 * i] = all * Math.max(rest, lit[i]); A[2 * i + 1] = lit[i] ? 0.16 + 0.12 * lit[i] : 0.09; } own.needsUpdate = true; },
    dispose() { root.remove(dots); geo.dispose(); mat.dispose(); },
  };
}
