// score.js — THE TUNE OF THE DAYS, WHERE IT CAN BE SEEN: over the bells, while they ring it, a row of sixty small lights, one for each day, each
// as high as its note. The days that have been are lit as they are rung and today's is the brightest; those to come are only a faint row,
// at no height, for nobody knows them yet. So whoever cannot hear it has it too. Each has a dark rim, to stand out by day against the sky and
// the trees, and is never smaller in the picture than can be made out from where the bells greet somebody.
import * as THREE from 'three';

const COUNT = 60, WIDE = 13.5;          // (WIDE: metres from the first day to the last)
export function createScore({ root }) {
  const geo = new THREE.BufferGeometry(), P = new Float32Array(COUNT * 3), A = new Float32Array(COUNT * 2), pos = new THREE.BufferAttribute(P, 3), own = new THREE.BufferAttribute(A, 2); geo.setAttribute('position', pos); geo.setAttribute('aOwn', own);
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uScale: { value: 900 }, uHigh: { value: 900 } },
    vertexShader: 'attribute vec2 aOwn; varying float vOn; varying float vLit; uniform float uScale; uniform float uHigh; void main() { vOn = min( 1.0, aOwn.x ); vLit = step( 0.2, aOwn.y ); vec4 p = modelViewMatrix * vec4( position, 1.0 ); gl_Position = projectionMatrix * p; gl_PointSize = clamp( uScale * aOwn.y / max( 0.5, - p.z ), uHigh * mix( 0.010, 0.019, vLit ), uHigh * 0.11 ); }',
    // the light itself, a glow round it, and under both a rim that darkens what is behind
    fragmentShader: 'varying float vOn; varying float vLit; void main() { float r = length( gl_PointCoord - 0.5 ) * 2.0; if ( r > 1.0 ) discard; float core = smoothstep( mix( 0.55, 0.46, vLit ), mix( 0.3, 0.26, vLit ), r ), glow = ( 1.0 - r ) * ( 1.0 - r ) * vLit, rim = 0.62 * smoothstep( 1.0, 0.5, r ); vec3 c = mix( vec3( 0.86, 0.80, 0.66 ), mix( vec3( 1.0, 0.70, 0.22 ), vec3( 1.0, 0.96, 0.80 ), smoothstep( 0.4, 0.0, r ) ), vLit ); gl_FragColor = vec4( c * core + vec3( 0.9, 0.5, 0.12 ) * glow * 0.8, max( core, rim ) ) * vOn; }' });
  const dots = new THREE.Points(geo, mat); dots.frustumCulled = false; dots.visible = false; dots.userData.earth = true; dots.renderOrder = 6; root.add(dots); const lit = new Float32Array(COUNT), size = new THREE.Vector2(); let T = null, all = 0, left = Infinity;
  dots.onBeforeRender = (r, _, cam) => { r.getDrawingBufferSize(size); mat.uniforms.uScale.value = size.y * cam.projectionMatrix.elements[5] / 2; mat.uniforms.uHigh.value = size.y; };
  return {
    lit, dots, get on() { return dots.visible; },
    /** a tune is begun by the bells at `p`; the row faces whoever is at `to` */
    begin(t, p, to) { T = t; lit.fill(0); left = Infinity; const yaw = Math.atan2(to.x - p.x, to.z - p.z), c = Math.cos(yaw), s = Math.sin(yaw); for (let i = 0; i < COUNT; i++) { const k = i / (COUNT - 1) * 2 - 1, x = k * WIDE / 2, z = 1.1 * k * k, n = t.notes[i]?.[0]; P[3 * i] = p.x + x * c + z * s; P[3 * i + 1] = p.y + 3.75 + (n === undefined ? 0 : 0.3 + n * 0.3); P[3 * i + 2] = p.z - x * s + z * c; } pos.needsUpdate = true; dots.visible = true; },
    note(i) { lit[i] = 1.6; }, end(secs = 1.5) { left = secs; },
    step(dt) { if (!dots.visible) return; left -= dt; all += ((left > 1.2 ? 1 : 0) - all) * (1 - Math.exp(-dt / 0.45)); if (left < -1.5) { dots.visible = false; all = 0; T = null; return; } const n = T.notes.length; for (let i = 0; i < COUNT; i++) { const rest = !lit[i] ? (i < n ? 0.75 : 0.6) : i === n - 1 ? 1 : 0.9; if (lit[i]) lit[i] = Math.max(rest, lit[i] - dt * 1.1); A[2 * i] = all * Math.max(rest, lit[i]); A[2 * i + 1] = lit[i] ? (i === n - 1 ? 0.42 : 0.26) + 0.26 * Math.max(0, lit[i] - rest) : 0.13; } own.needsUpdate = true; },
    dispose() { root.remove(dots); geo.dispose(); mat.dispose(); },
  };
}
