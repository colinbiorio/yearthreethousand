// aside.mjs — A THING'S PROGRAMS, MADE READY BEFORE IT IS SEEN. Most browsers make them beside the page (KHR_parallel_shader_compile). Where one cannot, Firefox among them, each
// is made at its first drawing and the picture waits for it, and a god has several. There each is made and waited for by itself, with a picture drawn between it and the next.
// (../ready.js does the same for a whole place; this is for what comes to one that is already walked in.) No three here: test/city-smooth.test.mjs drives it with a renderer of its own.
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), frame = () => new Promise((r) => { const t = setTimeout(r, 120); globalThis.requestAnimationFrame?.(() => { clearTimeout(t); r(); }); });
export const beside = (r) => typeof r.compileAsync === 'function' && !!r.extensions?.has?.('KHR_parallel_shader_compile');
/** `what`: a thing, or the whole scene; `gone()`: the place has been left; `most`: ms after which it is shown as it is. */
export async function aside(renderer, what, camera, scene, { gone = () => false, most = 6000 } = {}) {
  if (beside(renderer)) return void await Promise.race([renderer.compileAsync(what, camera, scene), wait(most)]).catch(() => {});
  if (typeof renderer.compile !== 'function') return;
  const end = performance.now() + 3 * most, seen = new Set(), list = []; what.traverse((o) => { if (o.material) list.push(o); });
  for (const o of list) {
    const key = [].concat(o.material).map((m) => m.uuid).join() + !!o.receiveShadow + !!o.isInstancedMesh + !!o.instanceColor + !!o.isSkinnedMesh; if (seen.has(key)) continue; seen.add(key);
    if (gone() || performance.now() > end) return;
    const all = renderer.info.programs, n = all.length;
    try { renderer.compile({ traverse: (f) => f(o), traverseVisible() {} }, camera, scene); for (const p of all.slice(n)) { p.getUniforms(); await frame(); if (gone()) return; } } catch (e) { console.warn('[city] made ready', e); return; }          // (then its first drawing does it, as it used to)
  }
}
