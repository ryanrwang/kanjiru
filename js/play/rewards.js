/*
 * What a finished game pays into the ledger (js/ledger.js) besides its
 * points: streak rewards, a bonus hint, achievements. And how a reward reads
 * on a toast or the result card.
 *
 * Works on a save object (inside store.update), so the whole payout is one
 * write, and tests can run it on a plain object.
 *
 *   const entries = payGame(save, { engine, state, game, date, points, streakBefore });
 *   earnAchievements(save, { date })    // at start-up and after a merge
 *   describe(entry)                     // { icon, title, body } for the card
 *   describeAll(entries)                // the same for several: one toast
 */
import { ACHIEVEMENT, LOOKS, POWER, POWERS, ECONOMY } from '../registry.js';
import { t } from '../i18n.js';
import { stats, newAchievements, streakRewards } from '../engine/stats.js';
import * as ledger from '../ledger.js';
import { textIcon } from './hint-art.js';
import { coin } from '../coin.js';

const oneOf = (power) => (power ? { [power]: 1 } : null);

// The stats achievements count: games since their last reset (Settings).
export const achievementStats = (save) => stats(save.history, { since: (save.resets || {}).achievements || null });

// Whether an achievement's reward has been paid before (before a reset).
const paidBefore = (save, id) => Object.values(save.ledger || {})
  .some((e) => e && e.why === 'achievement' && e.what === id && (e.pts > 0 || e.hints));

// Marks every achievement the history has earned and the save hasn't, pays
// its reward, and returns the new ledger entries (one per achievement, so
// the result card can show them, reward or not). A reward pays once ever:
// earned again after a reset, it's an entry with nothing in it.
export function earnAchievements(save, { date = ledger.today(), game = null } = {}) {
  const values = achievementStats(save);
  return newAchievements(values, save.achievements).map((a) => {
    const reward = paidBefore(save, a.id) ? {} : a.reward || {};
    save.achievements[a.id] = date;
    return ledger.add(save.ledger, 'achievement', { pts: reward.points || 0, hints: oneOf(reward.power), game, what: a.id, at: date });
  });
}

// A game just went into history (save.history): pays its points, then the
// streak rewards it reached, a bonus hint and any achievements. Returns the
// new entries besides the game's own points.
//   game          "modeId/historyKey", so the result card can find them again
//   streakBefore  wins in a row before this game went into history
export function payGame(save, { engine, state, game, date, points, streakBefore = 0, rng = Math.random }) {
  const out = [];
  ledger.add(save.ledger, 'game', { pts: points, game, at: date });
  if (state.status === 'won') {
    const after = stats(save.history).currentStreak;
    streakRewards(streakBefore, after).forEach((r) => {
      out.push(ledger.add(save.ledger, 'streak', { pts: r.points || 0, hints: oneOf(r.power), game, what: r.wins, at: date }));
    });
  }
  const drop = engine.rollDrop(state, ledger.balance(save.ledger, ledger.becomesOf(POWERS)).hints, rng);
  if (drop) out.push(ledger.add(save.ledger, 'drop', { hints: oneOf(drop), game, at: date }));
  out.push(...earnAchievements(save, { date, game }));
  return out;
}

// What an entry gives, as text: "+50 pts · Reveal a part", with the hint's
// emoji in front in the Emoji icons look ("🧩 Reveal a part").
export function amounts(entry) {
  const parts = [];
  if (entry.pts > 0) parts.push(t('reward.points', { n: entry.pts }));
  Object.entries(entry.hints || {}).forEach(([id, n]) => {
    if (!POWER[id] || n <= 0) return;
    const name = t(`power.${id}.name`);
    const icon = textIcon(POWER[id]);
    parts.push((n > 1 ? t('reward.hints', { icon, name, n }) : t('reward.hint', { icon, name })).trim());
  });
  return parts;
}

// The skins an achievement unlocks, as [{ slot, item }].
export function skinsFor(achievementId) {
  return Object.entries(LOOKS).flatMap(([slot, list]) => list
    .filter((item) => item.unlock.type === 'achievement' && item.unlock.id === achievementId)
    .map((item) => ({ slot, item })));
}

// What several rewards read as together, for one toast (step 9.2): one alone
// as itself; more, how many, then a line naming them and one with what they
// give in all. null for none.
export function describeAll(entries) {
  if (entries.length < 2) return entries.length ? describe(entries[0]) : null;
  const icons = ECONOMY.rewardIcons;
  const sep = t('reward.sep');
  const n = entries.length;
  const earned = entries.every((e) => e.why === 'achievement');
  const names = entries.map((e) => (e.why === 'achievement' && ACHIEVEMENT[e.what] ? t(`achievement.${e.what}.name`) : describe(e).title));
  const all = { pts: 0, hints: {} };
  entries.forEach((e) => {
    all.pts += e.pts || 0;
    Object.entries(e.hints || {}).forEach(([id, held]) => { all.hints[id] = (all.hints[id] || 0) + held; });
  });
  const looks = entries.filter((e) => e.why === 'achievement').flatMap((e) => looksOf(e.what));
  const gives = [...amounts(all), ...(looks.length ? [t('reward.unlocks', { name: looks.join(t('reward.and')) })] : [])];
  return {
    icon: earned ? icons.achievement : icons.drop,
    title: t(earned ? 'reward.achievements' : 'reward.several', { n }),
    body: [names.join(t('reward.names')), gives.join(sep)].filter(Boolean)
  };
}

// The names of the looks an achievement unlocks.
const looksOf = (id) => skinsFor(id).map(({ slot, item }) => t(`skin.${slot}.${item.id}`));

// A reward entry for a toast or the result card: { icon, title, body }.
export function describe(entry) {
  const icons = ECONOMY.rewardIcons;
  const sep = t('reward.sep');
  if (entry.why === 'streak') {
    return { icon: icons.streak, title: t('reward.streak', { n: entry.what }), body: amounts(entry).join(sep) };
  }
  if (entry.why === 'drop') {
    return { icon: icons.drop, title: t('reward.drop'), body: amounts(entry).join(sep) };
  }
  if (entry.why === 'achievement') {
    const a = ACHIEVEMENT[entry.what];
    const body = [...amounts(entry), ...looksOf(entry.what).map((name) => t('reward.unlocks', { name }))];
    return {
      icon: icons.achievement,
      title: t('reward.achievement', { name: a ? t(`achievement.${a.id}.name`) : entry.what }),
      body: body.length ? body.join(sep) : (a ? t(`achievement.${a.id}.desc`) : '')
    };
  }
  return { icon: coin(), title: amounts(entry).join(sep), body: '' };
}
