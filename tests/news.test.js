// What's new (js/news.js): every player sees the latest entry once.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newsDue, latestNews } from '../js/news.js';
import { NEWS } from '../js/registry.js';

const save = (newsSeen = null) => ({ settings: { newsSeen }, history: {} });

test('the latest entry is the last one', () => {
  assert.equal(latestNews(), NEWS[NEWS.length - 1]);
});

test('a player who has not seen it, new or returning, is due it', () => {
  assert.equal(newsDue(save()), latestNews());
});

test('once seen, it stays away', () => {
  assert.equal(newsDue(save(latestNews().id)), null);
});

test('an older entry seen still leaves the latest due', () => {
  assert.equal(newsDue(save('an-older-entry')), latestNews());
});
