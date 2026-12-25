// patience.mjs: NOTHING IS WAITED FOR WITHOUT END. A request that is never answered neither fails nor finishes, and whoever waits on it
// stands where they are for good. So whatever a way to a place waits for has its time. Pure. test/patience.test.mjs.
/** the promise, or after `ms` an error that says what did not come */
export function within(promise, ms, what = 'it') {
  let t; const late = new Promise((_, no) => { t = setTimeout(() => no(Object.assign(new Error(`${what} did not come`), { late: true })), ms); });
  return Promise.race([promise, late]).finally(() => clearTimeout(t));
}
/** what it gives, or `other` where it has not come by then or fails: for what is good to have and not needed */
export const orElse = (promise, ms, other = null) => within(promise, ms).catch(() => other);
/** a way that may be given up: { done: the answer, or null once stopped; stop(), stopped }. An answer that comes after that goes to `spare` */
export function givenUp(go, spare = () => {}) {
  const w = { stopped: false, stop() {} }, halt = new Promise((ok) => { w.stop = () => { w.stopped = true; ok(null); }; });
  const run = Promise.resolve().then(() => go(() => !w.stopped)); run.then((x) => { if (w.stopped && x) spare(x); }, () => {});
  w.done = Promise.race([run, halt]); return w;
}
/** a piece of the page itself could not be fetched or no longer fits the rest: it was opened before the last change, and only opening it again helps */
export const outOfDate = (e) => e instanceof SyntaxError || /dynamically imported module|importing a module|module script/i.test(String(e?.message || e));
