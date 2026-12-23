/*
 * The guess timer's clock on the game screen (step 10.4c): counts a row's
 * seconds down while it runs, and stands still while `paused()` says so (a
 * hint's card or a modal open). It keeps wall time, not frames: animation
 * frames draw it, and a plain timer keeps it going where a browser holds
 * frames back. Time away (another app, the phone asleep) counts, like a
 * chess clock (2026-12-19, the user asked).
 *
 *   const clock = startClock({ seconds, used, paused, onTick, onOut });
 *   onTick(left, seconds)   on every frame: seconds left, and the row's
 *   onOut()                 once, when no time is left
 *   clock.used()            seconds used so far
 *   clock.stop()
 */
const TICK = 250;    // the plain timer's step, in ms

export function startClock({ seconds, used = 0, paused = () => false, onTick = () => {}, onOut = () => {} }) {
  let spent = used * 1000;
  let last = performance.now();
  let done = false;
  let frame = 0;
  const step = () => {
    if (done) return;
    const now = performance.now();
    if (!paused()) spent += Math.max(0, now - last);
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
  const interval = setInterval(step, TICK);
  frame = requestAnimationFrame(loop);
  function stop() {
    done = true;
    cancelAnimationFrame(frame);
    clearInterval(interval);
  }
  // The first step waits until the caller has the clock: a row already out
  // of time ends at once, and its onOut() may start the next row's clock.
  queueMicrotask(step);
  return { used: () => spent / 1000, stop };
}
