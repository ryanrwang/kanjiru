/*
 * A toast's timer (js/toast.js pausable()): it stands still while it's held
 * (a mouse over it, the keyboard in it) and then runs only what was left.
 */
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { pausable } from '../js/toast.js';

test('held, it doesn’t run out; let go, it runs what’s left', () => {
  mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  try {
    let ran = 0;
    const timer = pausable(() => { ran += 1; }, 5000);
    mock.timers.tick(3000);
    timer.hold();
    timer.hold();   // twice counts once
    mock.timers.tick(60000);
    assert.equal(ran, 0);
    timer.go();
    timer.go();
    mock.timers.tick(1999);
    assert.equal(ran, 0);
    mock.timers.tick(1);
    assert.equal(ran, 1);
    mock.timers.tick(60000);
    assert.equal(ran, 1, 'once only');
  } finally { mock.timers.reset(); }
});

test('stopped, it never runs', () => {
  mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  try {
    let ran = 0;
    pausable(() => { ran += 1; }, 5000).stop();
    mock.timers.tick(10000);
    assert.equal(ran, 0);
  } finally { mock.timers.reset(); }
});
