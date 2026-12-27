// ready.js : a place got ready while the last one is still flown: its shaders compiled beside the page, its pictures sent
// to the card a few milliseconds at a time. What was done all at once in the first frame of a new ground stopped the
// picture there for seconds on a slow machine (27 December 2026: every place is got ready so, not only one come to by ship).
//
// WHERE THE SHADERS CANNOT BE MADE BESIDE THE PAGE (Firefox has no KHR_parallel_shader_compile) the first use of each waits
// for it, and a place's sixty in one frame held the page for four to seven seconds. There each is made and waited for by
// itself, with a picture drawn between it and the next.
const next = () => new Promise((r) => { const t = setTimeout(r, 120); requestAnimationFrame(() => { clearTimeout(t); r(); }); });
const SLICE = 6;                         // ms of this in one frame
const sent = new WeakMap();              // renderer -> (picture -> its version, once it is on the card)

/** every picture a scene's materials hold */
export function picturesOf(scene) {
  const out = new Set(), take = (v) => { if (v?.isTexture && !v.isRenderTargetTexture) out.add(v); };
  scene.traverse((o) => { for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) { for (const k in m) take(m[k]); for (const u of Object.values(m.uniforms || {})) { take(u?.value); if (Array.isArray(u?.value)) u.value.forEach(take); } } });
  return [...out];
}

/** scene: the new one; lights: what will light it besides its own (their number is part of every program: without it all of
 *  them would be made twice); others: what will come into it and is still drawn elsewhere; into: pictures it is drawn into
 *  besides the screen (a mirror: other programs than the screen's); most: ms after which it is opened as it is */
export async function ready(renderer, scene, camera, { lights = [], others = [], into = [], alive = () => true, most = 6000 } = {}) {
  const beside = !!renderer.extensions?.has?.('KHR_parallel_shader_compile'), t0 = performance.now(), late = () => !alive() || performance.now() - t0 > (beside ? most : 4 * most), stand = [];
  let t1 = t0; const breathe = async (now = false) => { if (!now && performance.now() - t1 < SLICE) return; await next(); t1 = performance.now(); };
  try {
    let had = sent.get(renderer); if (!had) sent.set(renderer, had = new WeakMap());
    for (const t of picturesOf(scene)) { if (late()) return; if (!t.image || had.get(t) === t.version) continue; renderer.initTexture(t); had.set(t, t.version); await breathe(); }
    for (const l of lights) { const s = l.clone(false); s.intensity = 0; stand.push(s); }
    const casts = []; scene.traverse((o) => { if (o.isLight && o.castShadow) casts.push(o); });
    // one thing after another, a few milliseconds of it in a frame. The lights that stand in, and what is asked of the lights and the
    // screen, are there only while something is compiled: in between, the scene may be drawn
    const make = (o, on, target) => {
      const was = renderer.getRenderTarget?.() ?? null, cast = casts.map((l) => l.castShadow); if (stand.length) scene.add(...stand); for (const l of casts) l.castShadow = on;
      try { if (target !== was) renderer.setRenderTarget(target); renderer.compile(o, camera, scene); } finally { if (target !== was) renderer.setRenderTarget(was); casts.forEach((l, i) => { l.castShadow = cast[i]; }); if (stand.length) scene.remove(...stand); }
    };
    // high over a ground nothing casts a shadow on it, and lower down it does: both, so that neither waits later
    for (const target of [null, ...into]) for (const on of casts.length ? [false, true] : [true]) {
      const seen = new Set();
      for (const o of [scene, ...others].flatMap((s) => { const l = []; s.traverse((x) => { if (x.material) l.push(x); }); return l; })) {
        const key = [].concat(o.material).map((m) => m.uuid).join() + o.receiveShadow + !!o.isInstancedMesh + !!o.instanceColor + !!o.isSkinnedMesh; if (seen.has(key)) continue; seen.add(key);
        const all = renderer.info.programs, n = all.length; make({ traverse: (f) => f(o), traverseVisible() {} }, on, target);
        if (!beside) for (const p of all.slice(n)) { p.getUniforms(); await breathe(true); if (late()) return; }
        await breathe(); if (late()) return;
      }
    }
    if (beside) while (!late() && !renderer.info.programs.every((p) => p.isReady())) await breathe(true);
  } catch (e) { console.warn('[ready]', e); }          // (then the first frame does it, as it used to)
}
