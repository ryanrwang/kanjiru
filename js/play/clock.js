/*
 * The guess timer's clock on the game screen (step 10.4c): counts a row's
 * seconds down while it runs, and stands still while `paused()` says so (a
 * hint's card or a modal open, the page hidden). It keeps wall time, not
 * frames: animation frames draw it, and a plain timer keeps it going where
 * a browser holds frames back. A gap longer than a beat (the phone slept,
 * the tab was frozen) isn't counted.
 *
 *   const clock = startClock({ seconds, used, paused, onTick, onOut });
 *   onTick(left, seconds)   on every frame: seconds left, and the row's
 *   onOut()                 once, when no time is left
 *   clock.used()            seconds used so far
 *   clock.stop()
 */
const BEAT = 1000;   // the most one step counts, in ms
const TICK = 250;    // the plain timer's step, in ms

export function startClock({ seconds, used = 0, paused = () => false, onTick = () => {}, onOut = () => {} }) {
  let spent = used * 1000;
  let last = performance.now();
  let done = false;
  let frame = 0;
  const step = () => {
    if (done) return;
    const now = performance.now();
    if (!paused()) spent += Math.min(BEAT, Math.max(0, now - last));
    last = now;
    const left = Math.max(0, seconds * 1000 - spent) / 1000;
    onTick(left, seconds);
    if (left <= 0) {
      stop();
      onOut();
    }
  };
  const loop = () => {
    step();
    if (!done) frame = requestAnimationFrame(loop);
  };
  // Back from a hidden page: the time away isn't the row's.
  const onVisible = () => { last = performance.now(); };
  document.addEventListener('visibilitychange', onVisible);
  const interval = setInterval(step, TICK);
  frame = requestAnimationFrame(loop);
  function stop() {
    done = true;
    cancelAnimationFrame(frame);
    clearInterval(interval);
    document.removeEventListener('visibilitychange', onVisible);
  }
  step();
  return { used: () => spent / 1000, stop };
}
