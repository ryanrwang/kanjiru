/*
 * Kanjiru — the pages, and the way between them.
 *
 * The header: the brand on the left, and on the right one row of controls
 * that all look alike (bordered pills): the points, which open the Points
 * page, and the gear, which opens Settings. In a game on the go, the hints
 * held take the points' place (End game is under the keyboard). On a page of its own
 * (Points, Settings, About) the controls make way for Close, which goes back
 * where you came from. Away from the play page the brand is a breadcrumb:
 * 漢 › Points, 漢 › Settings, 漢 › Play (漢 › the answer, once a game's
 * result shows); 漢 goes home. Everything on a page
 * is built from the catalogues in js/config/ and the text in js/i18n/: add
 * an entry and it appears.
 *
 * Pages (the URL hash, so the phone's back gesture works):
 *   (none)            the play page: How to play (js/howto.js, open for a
 *                     new player, folded after a game), the mode picker (a
 *                     card per listed mode, one open, with its switches),
 *                     the album's card, the last games played
 *                     (js/history.js; the rest are in the album), then on a
 *                     phone a folded tip to add it to the home screen
 *   #points           the Points page (js/points.js): the wallet, looks,
 *                     hints and achievements, and buying
 *   #shrine           the shrine (js/shrine.js): draw an omikuji fortune;
 *                     opened from the header's ⛩️
 *   #album            the album (js/album/page.js, step 10.3): every game as
 *                     a picture scroll under the Daruma; opened from its
 *                     card on the play page
 *   #album/shop       the album's shop (js/album/shop.js): the Daruma's
 *                     clothes and the scroll's brocade
 *   #settings         Settings (js/settings.js): language, light or dark,
 *                     moving devices, starting over, debug
 *   #about            the About page (js/about.js): the game, your progress
 *                     and the credits; opened from Settings
 *   #main             a mode's daily (js/play/screen.js), or in a mode
 *                     without dailies (main, now), a random puzzle
 *   #main/practice    another puzzle after the daily ("keep playing")
 *
 * Each page opened from here is a history entry that knows how deep it is
 * (history.state.depth), so 漢 goes back to the play page's own entry and
 * Close goes back one, and the phone's Back does the same.
 */
import { MODES, MODE, LEVEL, ECONOMY, RULES, ALBUM, settingsLevel, validate, OMIKUJI, slotPage } from './js/registry.js';
import { t, tIn, setLang, setTileWords, lang, detect, LANGUAGES } from './js/i18n.js';
import { el, switchRow, motion, smoothFold, growIn, shrinkOut, crossfade } from './js/dom.js';
import * as store from './js/store.js';
import { openSettings } from './js/settings.js';
import { openPoints, closeBuy } from './js/points.js';
import { openAbout } from './js/about.js';
import { openShrine, BOX as OMIKUJI_BOX } from './js/shrine.js';
import { anyNew } from './js/shop.js';
import { tipDue, platform, canPrompt, promptInstall, onInstallChange, installSteps } from './js/install.js';
import { toast, bump } from './js/toast.js';
import { offerUndo, onUndone } from './js/undo.js';
import { coin } from './js/coin.js';
import { ask, closeAsk } from './js/confirm.js';
import { loadData, loadList, listCount, listPending } from './js/engine/data.js';
import { createEngine } from './js/engine/game.js';
import { localDate, msToNextDaily } from './js/engine/daily.js';
import { glyphMaker } from './js/play/glyph.js';
import { openGame, askEnd, forgetEnded } from './js/play/screen.js';
import { dailyStatus, practiceStatus, currentLevel, setLevel, currentTimed, setTimed, openPractice, skipPractice, finish } from './js/play/session.js';
import { earnAchievements, describeAll } from './js/play/rewards.js';
import { howTo } from './js/howto.js';
import { historyCard } from './js/history.js';
import { games, streaks, modeStreak } from './js/engine/stats.js';
import { openAlbum } from './js/album/page.js';
import { openAlbumShop } from './js/album/shop.js';
import { albumGames, chapterNow, darumaKanji } from './js/album/scroll.js';
import { darumaSvg, loadDaruma, albumLook } from './js/album/daruma.js';
import { newsDue, latestNews, openNews, closeNews, tour, endTour } from './js/news.js';

const TOKENS = window.TOKENS;
// Reassigned when a save arrives from another device (js/settings.js).
let save = store.load();
setLang(save.settings.lang);
validate();

const pts = (n) => t('currency.amount', { n });

// ── Header: the points, Settings, and Close ─────────────────────────

// The hints: a lit bulb, drawn (styles.css .bulb-*): rays in the skin's
// accent, gold glass with a glint, and its base (2026-11-10, the user asked
// for a more illustrated one).
const BULB = '<svg class="bulb" viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
  + '<path class="bulb-rays" d="M12 1.5v1.5M4.6 4.6l1.1 1.1M19.4 4.6l-1.1 1.1M2 11.5h1.5M20.5 11.5H22"/>'
  + '<path class="bulb-glass" d="M12 6a5.5 5.5 0 0 0-3.2 10c.5.35.7.9.7 1.5v1h5v-1c0-.6.2-1.15.7-1.5A5.5 5.5 0 0 0 12 6z"/>'
  + '<path class="bulb-glint" d="M9.6 11.2a2.6 2.6 0 0 1 2-2.5"/>'
  + '<path class="bulb-base" d="M9.5 21h5M10.75 23h2.5"/></svg>';
const GEAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>';
const CLOSE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
// The tooltip's arrow, drawn to its box (tokens layout.tipArrowW × H, one
// unit a pixel): a 70° point with a rounded tip, its sides curving into
// the tip's top edge. y 10 is the middle of that edge's 2 px line (its
// stroke continues it); the fill reaches below it, over the edge, so the
// two read as one shape (2026-11-11, the user asked for a tighter arrow).
const TIP_ARROW_EDGE = 'M0 10H1.1A3 3 0 0 0 3.55 8.72L8.36 1.85A2 2 0 0 1 11.64 1.85L16.45 8.72A3 3 0 0 0 18.9 10H20';
const TIP_ARROW = `<svg class="head-tip-arrow" viewBox="0 0 20 12" aria-hidden="true"><path class="tip-arrow-fill" d="${TIP_ARROW_EDGE}V12H0Z"/><path class="tip-arrow-edge" d="${TIP_ARROW_EDGE}"/></svg>`;

// The colours (tokens.js), and the looks styles.css and js/coin.js read
// from <html>: the board's paper, the keys and the coin (step 10.1).
const HTML_LOOKS = ['paper', 'keys', 'coin'];
function applyLook() {
  TOKENS.applyLook(save.settings.theme, save.settings.scheme, save.settings.colourBlind);
  setTileWords(save.settings.colourBlind);
  HTML_LOOKS.forEach((slot) => { document.documentElement.dataset[slot] = save.settings[slot]; });
}

let shownPoints = null;   // the points the header last showed on screen
// Pages other than home, and their names in the breadcrumb.
const CRUMBS = { points: 'points.title', shrine: 'omikuji.title', settings: 'settings.title', about: 'about.title', album: 'album.title', albumShop: 'album.shop.title', game: 'header.game' };
// Pages of their own: the header has Close in place of its controls.
const PAGES = new Set(['points', 'shrine', 'settings', 'about', 'album', 'albumShop']);

const byId = (id) => document.getElementById(id);
// The tab's title on the play page (index.html's); a page of its own puts
// its name before it, "Settings · Kanjiru · 漢じる", so tabs, the browser's
// history and screen readers say where you are.
const TITLE = document.title;
// The controls stay put between redraws, so the focus stays on them.
const hintsBtn = byId('hints-open');
const walletBtn = byId('wallet');
const streakBtn = byId('streak');
const shrineBtn = byId('shrine-open');
const settingsBtn = byId('settings-open');
const closeBtn = byId('page-close');
const dockBtn = byId('head-points');
let dockShown = null;   // the points the docked total last showed
settingsBtn.innerHTML = GEAR;
// The shrine's torii, as on the Points page's card (the user asked).
shrineBtn.textContent = '⛩️';
closeBtn.innerHTML = CLOSE;

function label(node, text) {
  node.title = text;
  node.setAttribute('aria-label', text);
}

function renderHeader() {
  // Home names the game; another page shows where you are: 漢 › Points.
  const brand = byId('brand');
  const p = page();
  // In a game: whether it's on, the hints held, and once it's over and its
  // result shows, the answer (js/play/screen.js head()).
  const game = p.name === 'game' && view && view.head ? view.head() : null;
  // A game over names its answer in Play's place: 漢 › 時間 (2026-11-11,
  // the user asked).
  const answer = game && game.answer ? game.answer : null;
  const crumb = answer || (CRUMBS[p.name] ? t(CRUMBS[p.name]) : null);
  document.title = crumb ? `${crumb} · ${TITLE}` : TITLE;
  brand.title = t('header.home');
  // Shown as 漢 alone, the link is named for where it goes.
  if (crumb) brand.setAttribute('aria-label', t('header.home'));
  else brand.removeAttribute('aria-label');
  brand.parentElement.querySelectorAll('.crumb').forEach((node) => node.remove());
  const head = document.querySelector('.app-header');
  head.classList.toggle('is-crumb', !!crumb);
  // A long answer is a size down on a phone (styles.css data-answer).
  if (answer) head.dataset.answer = [...answer].length;
  else delete head.dataset.answer;
  if (crumb) {
    brand.after(
      el('span', { class: 'crumb crumb-sep', 'aria-hidden': 'true' }, '›'),
      el('span', answer
        ? { class: 'crumb crumb-page kanji', id: `${p.name}-title`, lang: 'ja' }
        : { class: 'crumb crumb-page', id: `${p.name}-title` }, crumb));
  }

  // A page of its own: Close alone.
  const own = PAGES.has(p.name);
  closeBtn.hidden = !own;
  label(closeBtn, t('header.close'));
  settingsBtn.hidden = own;
  label(settingsBtn, t('settings.open'));

  // While a game is on, the hints held, which open the hints modal, take
  // the points' place. (End game is under the keyboard since 2026-11-10;
  // js/play/screen.js.)
  const hintsOn = !!(game && game.playing);
  hintsBtn.hidden = !hintsOn;
  if (hintsOn) {
    const icon = el('span', { class: 'head-icon' });
    icon.innerHTML = BULB;
    hintsBtn.replaceChildren(icon, el('span', {}, String(game.held)));
    hintsBtn.title = t('game.powers.title');
    hintsBtn.setAttribute('aria-label', t('header.hints', { n: game.held }));
  }
  renderHeadTip(hintsOn && game.tip ? 'bonus'
    : p.name === 'play' && save.settings.langAsked && !save.settings.langTipSeen ? 'lang' : null);

  // The points open the Points page. A change since they last showed rises
  // from them, once they're on screen (a game on the go shows the hints;
  // while a game loads, neither: it's about to show the hints).
  // The total alone, without "pts", to save room: the coin says what it
  // is, and the label says it in words (the user asked, 2026-12-18).
  const hidden = own || hintsOn || (p.name === 'game' && !game);
  walletBtn.hidden = hidden;
  const now = store.points(save);
  const amount = el('span', { class: 'wallet-amount' },
    el('span', { class: 'wallet-icon', 'aria-hidden': 'true' }, coin()), String(now));
  // A look owned but never put on: a dot on the points (js/shop.js isNew).
  const fresh = anyNew(save);
  walletBtn.replaceChildren(...[amount, fresh ? el('span', { class: 'head-dot', 'aria-hidden': 'true' }) : null].filter(Boolean));
  walletBtn.title = t('header.points');
  walletBtn.setAttribute('aria-label', t(fresh ? 'header.walletNew' : 'header.wallet', { amount: pts(now) }));
  // The overall streak to their left, while one is going (step 10.2, the
  // user's pick: 🔥 3, hidden at 0), where rules.js header.streak is on. It opens the Points page too, which
  // shows it beside each mode's.
  const run = streaks(save.history).current;
  streakBtn.hidden = hidden || run === 0 || !RULES.header.streak;
  streakBtn.replaceChildren(
    el('span', { class: 'head-streak-icon', 'aria-hidden': 'true' }, ECONOMY.rewardIcons.streak),
    el('span', {}, String(run)));
  streakBtn.title = t('header.streakTitle');
  streakBtn.setAttribute('aria-label', t('header.streak', { n: run }));
  // The shrine to the right of them, where the points show (the user
  // asked, 2026-12-18), unless the omikuji is off.
  shrineBtn.hidden = hidden || !OMIKUJI.on;
  label(shrineBtn, t('header.shrine'));
  if (!hidden) {
    if (shownPoints !== null && now !== shownPoints) bump(amount, now - shownPoints);
    shownPoints = now;
  }

  // On the Points page, the points dock beside Close as the wallet scrolls
  // under the header (js/points.js sets how far, --dock). The page says
  // the total itself, so screen readers skip this one.
  const docked = p.name === 'points';
  dockBtn.hidden = !docked;
  const dockAmount = el('span', { class: 'wallet-amount' },
    el('span', { class: 'wallet-icon' }, coin()), String(now));
  dockBtn.replaceChildren(dockAmount);
  if (docked && dockShown !== null && now !== dockShown) bump(dockAmount, now - dockShown);
  dockShown = docked ? now : null;
}

// The tooltip: one component for every tip (headTip(), styles.css
// .head-tip; the user asked, 2026-11-11). Glass hanging from the header,
// its arrow at one of the header's controls (aimTip()); the rest of the
// page dims but that control, which calls, a ring swelling from it
// (.is-calling). One at a time (2026-11-10, the user asked for both):
//   lang   after the first visit's language picker, on the play page: a
//          small tip at the gear, where the language changes. Closing it
//          or tapping the gear puts it away (settings.langTipSeen).
//   bonus  the first game's welcome bonus, a card at the hints: Buy a
//          hint opens them, Maybe later puts it away, and so does opening
//          the hints (settings.hintTipSeen); js/play/screen.js head()
//          says when it's due.
const TIPS = {
  lang: { anchor: () => settingsBtn, build: () => langTip() },
  bonus: { anchor: () => hintsBtn, build: () => bonusCard() }
};
let tipAnchor = null;
// A tip put away fades out, its dimming with it (styles.css .is-leaving).
function leave(node) {
  const time = motion('sheetOut');
  if (!time) { node.remove(); return; }
  node.classList.add('is-leaving');
  node.removeAttribute('id');
  setTimeout(() => node.remove(), time);
}

function renderHeadTip(which) {
  const head = document.querySelector('.app-header');
  const was = head.querySelector('.head-tip:not(.is-leaving)');
  const tip = TIPS[which] || null;
  if (tipAnchor) {
    tipAnchor.classList.remove('is-calling');
    tipAnchor.removeAttribute('aria-describedby');
  }
  tipAnchor = tip ? tip.anchor() : null;
  if (!tip) {
    if (was) leave(was);
    return;
  }
  // The same tip in the same language stays put, so it doesn't come in
  // again each time the header redraws.
  const key = `${which}:${lang()}`;
  const node = was && was.dataset.tip === key ? was : tip.build();
  node.dataset.tip = key;
  if (node !== was) {
    if (was) was.replaceWith(node);
    else head.append(node);
  }
  tipAnchor.classList.add('is-calling');
  tipAnchor.setAttribute('aria-describedby', node.id);
  aimTip();
}

// The tooltip itself. size: 'small' (an icon, a line and ×) or 'card' (a
// card the page's width, its parts stacked and centred).
function headTip({ id, size }, ...children) {
  const node = el('div', { class: `head-tip is-${size}`, id, role: 'note' }, ...children);
  node.insertAdjacentHTML('afterbegin', TIP_ARROW);
  return node;
}

// Its arrow at the middle of its control, wherever the header put it.
function aimTip() {
  const node = document.querySelector('.head-tip');
  if (!node || !tipAnchor) return;
  const box = node.getBoundingClientRect();
  const at = tipAnchor.getBoundingClientRect();
  node.style.setProperty('--tip-arrow', `${Math.round(box.right - (at.left + at.width / 2))}px`);
}
window.addEventListener('resize', aimTip);

function tipClose(text, onclick) {
  const close = el('button', { class: 'head-tip-close', type: 'button', onclick });
  close.innerHTML = CLOSE;
  label(close, text);
  return close;
}

function langTip() {
  return headTip({ id: 'lang-tip', size: 'small' },
    el('span', { class: 'head-tip-icon', 'aria-hidden': 'true' }, '🌐'),
    el('p', { class: 'head-tip-text' }, t('welcome.langTip.body')),
    tipClose(t('welcome.langTip.close'), seenLangTip));
}

// The coin, the bonus, and two buttons: Maybe later, and Buy a hint, which
// opens the hints (2026-11-11, the user asked: no blurb, no ×).
function bonusCard() {
  return headTip({ id: 'bonus-tip', size: 'card' },
    el('span', { class: 'bonus-coin', 'aria-hidden': 'true' }, coin()),
    el('p', { class: 'bonus-title' }, t('welcome.tip.title')),
    el('p', { class: 'bonus-amount' }, pts(ECONOMY.startingPoints)),
    el('div', { class: 'bonus-actions' },
      el('button', { class: 'btn btn-ghost', type: 'button', 'data-id': 'bonus-later', onclick: seenHintTip },
        t('welcome.tip.later')),
      el('button', {
        class: 'btn btn-primary', type: 'button', 'data-id': 'bonus-buy',
        onclick: () => {
          seenHintTip();
          if (view && view.openHints) view.openHints();
        }
      }, t('welcome.tip.button'))));
}

// Closed, the tip makes way for What's new, which a new player sees next;
// found by tapping the gear (show false), it waits for the play page.
function seenLangTip(show = true) {
  if (store.get().settings.langTipSeen) return;
  store.update((s) => { s.settings.langTipSeen = true; });
  save = store.get();
  renderHeader();
  if (show) showNews();
}

function seenHintTip() {
  if (store.get().settings.hintTipSeen) return;
  store.update((s) => { s.settings.hintTipSeen = true; });
  save = store.get();
  renderHeader();
}

hintsBtn.addEventListener('click', () => {
  seenHintTip();
  if (view && view.openHints) view.openHints();
});
// The gear is where the language tip pointed: found, it goes.
settingsBtn.addEventListener('click', () => { if (save.settings.langAsked) seenLangTip(false); });
closeBtn.addEventListener('click', closePage);

byId('brand').addEventListener('click', (event) => {
  event.preventDefault();
  if (page().name === 'play') window.scrollTo({ top: 0, behavior: 'smooth' });
  else home();
});

// Links to a page (the points, the gear, About in Settings, the result
// card's links) open it as a new entry that knows its depth (go()).
document.addEventListener('click', (event) => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = event.target.closest && event.target.closest('a[href^="#"]');
  const path = link ? link.getAttribute('href').slice(1) : '';
  if (!path || link.target) return;
  event.preventDefault();
  go(path);
});

// Achievements the history has earned and the save hasn't yet (a save from
// before they existed, or one just merged): earned now, in one toast.
function catchUp() {
  let earned = [];
  store.update((s) => { earned = earnAchievements(s, { date: localDate() }); });
  const note = describeAll(earned);
  if (note) toast(note);
  return earned.length > 0;
}

// Settings changed something (a look, the language, debug points) or a save
// arrived from another device: the header takes it; Settings redraws itself.
function settingsChanged() {
  save = store.get();
  setLang(save.settings.lang);
  catchUp();
  applyLook();
  renderHeader();
}

// Undo put the save from before back (js/undo.js): Settings redraws where it
// is, any other page is drawn again from the save, and so forgets a game just
// over that the save may not have.
onUndone(() => {
  settingsChanged();
  forgetEnded();
  if (page().name === 'settings' && view) view.refresh();
  else renderAll();
});

// Another tab changed the save, or the home-screen app did (on Android it
// shares Chrome's storage): this one takes it and draws again, so its next
// change can't write over theirs with what it held (js/store.js sync()).
// The storage event comes while the other tab writes; a tab that was in
// the background, or kept by the browser to come back to (pageshow), checks
// as it returns.
function saveChangedElsewhere() {
  if (!store.sync()) return;
  save = store.get();
  setLang(save.settings.lang);
  applyLook();
  renderAll();
}
window.addEventListener('storage', (event) => {
  if (event.key === null || event.key === store.SAVE_KEY) saveChangedElsewhere();
  // The copy kept for Undo came or went: Settings shows whether there's one.
  if (event.key === store.UNDO_KEY && page().name === 'settings' && view) view.refresh();
});
window.addEventListener('pageshow', (event) => { if (event.persisted) saveChangedElsewhere(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) saveChangedElsewhere(); });

// With no saved choice, follow the device as it switches.
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
  if (save.settings.scheme === null) {
    crossfade(() => {
      applyLook();
      if (view && view.refresh && page().name === 'points') view.refresh();
    });
  }
});

// ── Game data ────────────────────────────────────────────────────────
//
// Loaded once in the background; the play page draws straight away and its
// cards fill in when it arrives.

const game = { data: null, engine: null, glyph: null, error: false, moved: 0 };

const ready = loadData().then((data) => {
  // First: dailies from an earlier epoch become keep-playing games.
  game.moved = store.useEpoch(data.epoch);
  game.data = data;
  game.engine = createEngine(data);
  game.glyph = glyphMaker(data.tiles, { dotInside: RULES.dotInside });
}).catch((e) => {
  console.error('[kanjiru] the game data didn’t load', e);
  game.error = true;
});

// A mode can be played once the game screen supports it and it has answers
// (Idioms': counted in answers.json before its own file loads).
const playable = (mode) => !!(mode.playable && game.data && listCount(game.data, mode.answers || String(mode.length)));

// A mode whose list is in a file of its own (Idioms, data/game/idioms.json)
// loads it when its card opens or its game does, once (js/engine/data.js).
// Resolves true once the list is in, false if it couldn't load.
function listReady(mode) {
  if (!game.data) return Promise.resolve(false);
  return loadList(game.data, mode.answers || String(mode.length)).then(() => true, (e) => {
    console.error(`[kanjiru] the ${mode.id} list didn’t load`, e);
    return false;
  });
}

// ── The play page ────────────────────────────────────────────────────

const app = document.getElementById('app');

const pad = (n) => String(n).padStart(2, '0');
function clock(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 3600)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
}

// The switches the mode's card has (modes.js switches: Hard and Guided for
// Classic, Hard alone for Idioms), right on the card: they pick the level of
// that mode's next game, and of one with no moves yet; each mode keeps its
// own (js/play/session.js setLevel(), the user's pick, 2026-12-19). No
// title over them (2026-11-10, the user asked); screen readers hear "Level".
function levelSwitches(mode) {
  const level = LEVEL[currentLevel(mode)];
  const set = (key, on) => {
    const hard = key === 'hard' ? on : level.hard;
    const guided = key === 'guided' ? on : level.guided;
    setLevel(mode, settingsLevel(hard, guided, mode.guess));
    renderCards(`level-${mode.id}-${key}`);
  };
  return el('div', { class: 'play-level', role: 'group', 'aria-label': t('play.level') },
    mode.switches.map((key) => switchRow({
      id: `level-${mode.id}-${key}`,
      name: t(`play.${key}.name`),
      tag: t('play.mult', { mult: LEVEL[settingsLevel(key === 'hard', key === 'guided', mode.guess)].points }),
      // Idioms' Hard is about whole kanji (levels.js guess).
      note: t(mode.guess === 'kanji' ? `play.${key}.bodyKanji` : `play.${key}.body`),
      on: level[key],
      onChange: (on) => set(key, on)
    })),
    // A mode with a timer (step 10.4c): its Timed switch, on until turned
    // off; off pays the mode's untimed multiplier.
    mode.timer ? switchRow({
      id: `timed-${mode.id}`,
      name: t('play.timed.name'),
      tag: t('play.timed.tag', { mult: mode.timer.untimed }),
      note: t('play.timed.body', { first: mode.timer.first, step: mode.timer.step }),
      on: currentTimed(mode),
      onChange: (on) => { setTimed(mode, on); renderCards(`timed-${mode.id}`); }
    }) : null);
}

// New game, under Continue (2026-12-19, the user's pick; it replaced the
// flag beside Continue, 2026-11-10): ends the game on the go without opening
// it, with the game's own ask (give up, or a new puzzle). Either way the
// card starts afresh; giving up records the loss, pays its parts and names
// the answer.
async function endFromCard(mode) {
  // A new puzzle comes from the mode's list (Idioms': its own file).
  const listed = await listReady(mode);
  if (page().name !== 'play') return;
  if (!listed) { toast({ icon: '⚠️', title: t('play.loadFailed') }); return; }
  const on = openPractice(game.engine, game.data, mode);
  if (!on || on.state.status !== 'playing') return;
  const pick = await askEnd(on.state);
  if (!pick || page().name !== 'play') return;
  if (pick === 'new') {
    skipPractice(mode);
    // The next game is drawn now, so it skips this answer.
    openPractice(game.engine, game.data, mode, { skip: on.state.answer });
    toast({ icon: '🏳️', title: t('game.end.skipped') });
  } else {
    const r = game.engine.giveUp(on.state);
    if (r.error) return;
    const done = finish(game.engine, mode, { ...on, state: r.state });
    toast({
      icon: '🏳️', title: t('play.gaveUp', { answer: r.state.answer }),
      body: done.paid && done.points.total > 0 ? t('reward.points', { n: done.points.total }) : ''
    });
    const note = describeAll(done.rewards);
    if (note) toast(note);
  }
  renderCards();
  renderHistory();
  renderHeader();
  const next = cards && cards.querySelector('.play-card.is-open .play-actions .btn-primary');
  if (next) next.focus();
}

// The mode picker (step 10.2; the user picked it from mockups, 2026-12-18):
// a card per listed mode, stacked, one open at a time (settings.mode, else
// the first that plays). A closed card is its head: the mode's badge, its
// name, a line (how it plays, or the row a game on the go is on) and its
// streak. Tapping it opens it and closes the one open. The open card adds
// the switches its mode has, while no guess is made, and the main button,
// which names the mode ("Play Classic", or "Continue Classic" with the row
// under it), with New game under it for a game on the go. A mode that can't
// be played yet says Soon and doesn't open.

// What a mode's card shows: { can, soon, random, status, done, going, line,
// closedLine, row, streak }. A mode with a daily offers it first, then keep playing; one
// without (every mode, since 2026-11-09) starts a random puzzle, or carries
// on the one on the go.
function cardInfo(mode) {
  const can = playable(mode);
  // Soon: the catalogue says it can't play, or its answers are in and empty.
  const soon = !mode.playable || (!!game.data && !can);
  const random = can && !mode.daily ? practiceStatus(game.engine, mode) : null;
  const status = can && !random ? dailyStatus(game.data, mode) : null;
  const done = !!(status && status.entry);
  const going = random ? random.guesses > 0 : !!(status && status.started && status.guesses > 0);
  const now = random || status;
  const level = now ? t(`level.${now.level}.name`) : null;
  const row = going ? t('play.row', { n: Math.min(now.guesses + 1, now.rows || mode.guesses), rows: now.rows || mode.guesses }) : null;

  let line;
  if (soon) line = t(`mode.${mode.id}.desc`, { rows: mode.guesses });
  else if (!can) line = game.error ? t('play.loadFailed') : t('play.loading');
  else if (random) line = t(`mode.${mode.id}.desc`, { rows: mode.guesses });
  else if (!status) line = t('play.practiceOnly');
  else if (done && status.entry.won) line = t('play.won', { n: status.entry.guesses.length, level });
  else if (done) line = t('play.lost', { level });
  else if (going) line = t('play.going', { n: status.guesses, rows: mode.guesses, level });
  else line = t('play.ready', { rows: mode.guesses });
  // A closed card with a game on the go says where it stands instead.
  const closedLine = going && random ? t('play.rowLevel', { n: Math.min(random.guesses + 1, random.rows), rows: random.rows, level }) : line;
  const streak = modeStreak(store.get().history, mode.id);
  return { can, soon, random, status, done, going, line, closedLine, row, streak };
}

// The card open now: the one picked last, if it can open, else the first
// listed one that can.
function openModeId() {
  const listed = MODES.filter((m) => m.listed && m.playable);
  const picked = listed.find((m) => m.id === store.get().settings.mode);
  return (picked || listed[0] || {}).id || null;
}

function cardHead(mode, info, open) {
  const inner = [
    // The badge in the mode's own colour (modes.js seal), and its name,
    // the mode's word in the serif and that colour (the user's pick from
    // review/mode-titles.html, 2026-12-19).
    el('span', {
      class: 'play-seal kanji', lang: 'ja', 'aria-hidden': 'true', 'data-move': mode.sealMove,
      style: { '--seal-bg': `var(--color-seal-${mode.seal}-bg)`, '--seal-text': `var(--color-seal-${mode.seal}-text)` }
    }, mode.numeral),
    el('span', { class: 'play-heading' },
      info.status ? el('span', { class: 'play-title' }, t('play.daily', { n: info.status.puzzle }))
        : el('span', { class: 'play-title' },
          t('play.brand'), ' ',
          el('span', {
            class: 'play-mode',
            style: { '--seal-ink': `var(--color-seal-${mode.seal}-ink)` }
          }, t(`mode.${mode.id}.short`))),
      el('span', { class: `play-line${info.done && info.status.entry.won ? ' is-won' : ''}` },
        info.soon ? [el('span', { class: 'pill play-soon' }, t('play.soonTag')), ' '] : null,
        open ? info.line : info.closedLine)),
    // The mode's own streak, while one is going.
    info.streak ? el('span', { class: 'play-streak' },
      el('span', { 'aria-hidden': 'true' }, `${ECONOMY.rewardIcons.streak} ${info.streak}`),
      el('span', { class: 'visually-hidden' }, t('play.streak', { n: info.streak }))) : null
  ];
  // A mode that can't be played yet doesn't open: its head is a heading,
  // and tapping it (or a mouse over it) plays its badge's move, a preview.
  if (info.soon) {
    const head = el('h2', { class: 'play-head is-static', id: `play-${mode.id}` }, inner);
    head.addEventListener('click', () => moveSeal(head, mode));
    if (matchMedia('(hover: hover)').matches) head.addEventListener('mouseenter', () => moveSeal(head, mode));
    return head;
  }
  return el('h2', { class: 'play-head-wrap' },
    el('button', {
      class: 'play-head', type: 'button', id: `play-${mode.id}`, 'data-id': `mode-${mode.id}`,
      ...headState(mode, open),
      onclick: () => openCard(mode.id)
    }, inner));
}

// A head's state: open, it says so and names its body, and can't be
// pressed (the card stays open until another opens); closed, it opens.
function headState(mode, open) {
  return {
    'aria-expanded': String(open),
    'aria-controls': open ? `play-${mode.id}-body` : null,
    'aria-disabled': open ? 'true' : null
  };
}
const setHead = (head, mode, open) => Object.entries(headState(mode, open)).forEach(([k, v]) => {
  if (v === null) head.removeAttribute(k); else head.setAttribute(k, v);
});

// The open card's body: its switches (while the next game can still take
// them), then the main button and New game.
function cardBody(mode, info) {
  const { can, random, status, done, going } = info;
  const name = t(`mode.${mode.id}.short`);
  const button = (cls, text, path, sub = null) => el('button', {
    class: `btn ${cls}`, type: 'button', 'data-id': `play-${mode.id}-${path.includes('/') ? 'more' : 'go'}`, onclick: () => go(path)
  }, el('span', { class: 'btn-text' }, text), sub ? el('span', { class: 'btn-sub' }, sub) : null);
  let actions = [];
  if (random) {
    actions = [button('btn-primary btn-large play-main', t(going ? 'play.continueMode' : 'play.startMode', { mode: name }), mode.id, info.row),
      going ? el('button', {
        class: 'btn btn-ghost play-new', type: 'button', 'data-id': `play-${mode.id}-new`, onclick: () => endFromCard(mode)
      }, t('play.newGame')) : null];
  } else if (can && (!status || done)) {
    actions = [button('btn-primary btn-large', t('play.more'), `${mode.id}/practice`),
      status ? button('btn-secondary btn-large', t('play.result'), mode.id) : null];
  } else if (can) {
    actions = [button('btn-primary btn-large play-main', t(going ? 'play.continueMode' : 'play.startMode', { mode: name }), mode.id, info.row)];
  }
  return el('div', { class: 'play-body', id: `play-${mode.id}-body` },
    can && !going && (mode.switches.length || mode.timer) ? levelSwitches(mode) : null,
    // Where the daily stands, once it's done: the time to the next.
    done ? el('p', { class: 'play-countdown' },
      el('span', {}, t('play.nextDaily')),
      el('span', { class: 'countdown-time', 'data-countdown': '' }, clock(msToNextDaily()))) : null,
    actions.some(Boolean) ? el('div', { class: 'play-actions' }, actions) : null);
}

function playCard(mode, openId) {
  const info = cardInfo(mode);
  const open = !info.soon && mode.id === openId;
  return el('section', {
    class: `card play-card${open ? ' is-open' : ''}${info.soon ? ' is-soon' : ''}`,
    'data-mode': mode.id, 'aria-labelledby': `play-${mode.id}`
  },
    cardHead(mode, info, open),
    open ? cardBody(mode, info) : null);
}

// Tapping a closed card opens it and closes the one open, each easing
// (js/dom.js growIn, shrinkOut); the focus stays on the head tapped.
function openCard(id) {
  if (!cards || id === openModeId()) return;
  store.update((s) => { s.settings.mode = id; });
  const mode = MODE[id];
  const was = cards.querySelector('.play-card.is-open');
  const next = cards.querySelector(`.play-card[data-mode="${id}"]`);
  if (!mode || !next) { renderCards(); return; }
  if (was) {
    const head = was.querySelector('.play-head');
    const body = was.querySelector('.play-body');
    was.classList.remove('is-open');
    if (head) setHead(head, MODE[was.dataset.mode], false);
    const line = was.querySelector('.play-line');
    const wasInfo = cardInfo(MODE[was.dataset.mode]);
    if (line) line.textContent = wasInfo.closedLine;
    if (body) {
      body.removeAttribute('id');
      body.setAttribute('inert', '');
      shrinkOut(body).then(() => body.remove());
    }
  }
  const info = cardInfo(mode);
  next.classList.add('is-open');
  setHead(next.querySelector('.play-head'), mode, true);
  next.querySelector('.play-line').textContent = info.line;
  const body = cardBody(mode, info);
  next.append(body);
  growIn(body);
  moveSeal(next, mode);
  // Its list, if it has a file of its own, so Play starts at once.
  if (listPending(game.data || {}, mode.answers)) listReady(mode);
}

// A mode's badge moves when its card opens (modes.js sealMove; the user
// asked, 2026-12-19): Classic is stamped like a hanko, Reverse turns over,
// Idioms counts 一 二 三 四. The first two are CSS (styles.css .play-seal);
// a count sets each numeral in turn, each with a pop. None under reduced
// motion (motion() is 0).
function moveSeal(where, mode) {
  const seal = where && where.querySelector('.play-seal');
  if (!seal || !motion('sealPress')) return;
  clearTimeout(seal.counting);
  if (mode.sealMove === 'count') {
    const marks = [...RULES.numerals].slice(0, RULES.numerals.indexOf(mode.numeral) + 1);
    const step = (i) => {
      seal.textContent = marks[i];
      replay(seal);
      if (i + 1 < marks.length) seal.counting = setTimeout(() => step(i + 1), motion('sealCount'));
    };
    step(0);
    return;
  }
  replay(seal);
}
// Plays a badge's CSS move again from the start.
function replay(seal) {
  seal.classList.remove('is-moving');
  void seal.offsetWidth;
  seal.classList.add('is-moving');
  seal.addEventListener('animationend', () => seal.classList.remove('is-moving'), { once: true });
}

// The last games played, under the album's card (js/history.js): album.js
// recent of them, and a link to the album, which has them all (the user
// asked, 2026-12-19). (Not named history: that's window.history, which the
// routes use.)
let played = null;

// Deleting a game from history (2026-11-10, the user asked for any game):
// one ask, then it's gone from the list and the stats (store.deleteGame);
// what it paid stays. The focus goes to the game that took its place.
async function deleteFromHistory(g) {
  const pick = await ask({
    icon: '🗑️',
    title: t('history.deleteTitle'),
    body: t('history.deleteBody', { answer: g.answer }),
    options: [{ id: 'delete', name: t('history.deleteYes'), desc: t('history.deleteDesc'), danger: true }]
  });
  if (pick !== 'delete' || page().name !== 'play') return;
  const items = played ? [...played.querySelectorAll('.history-item')] : [];
  const at = items.findIndex((node) => node.dataset.game === `${g.modeId}/${g.key}`);
  store.deleteGame(g.modeId, g.key);
  // The game eases shut before the list is drawn without it.
  if (items[at]) await shrinkOut(items[at]);
  toast({ icon: '🗑️', title: t('history.deleted', { answer: g.answer }) });
  if (page().name !== 'play') return;
  renderHistory();
  // The streaks on the cards and in the header follow history, and so does
  // the album's card.
  renderCards();
  renderHeader();
  const left = played ? [...played.querySelectorAll('.history-summary')] : [];
  const next = left[Math.min(Math.max(at, 0), left.length - 1)] || (cards && cards.querySelector('.play-actions .btn-primary'));
  if (next) next.focus();
}

function renderHistory() {
  const fresh = historyCard({
    save: store.get(), data: game.data, engine: game.engine, glyph: game.glyph, shown: ALBUM.recent,
    onDelete: deleteFromHistory,
    // The album's card ends the list: the rest of the games are there.
    footer: (albumNode = albumCard())
  });
  if (played && played.isConnected) {
    if (fresh) played.replaceWith(fresh);
    else played.remove();
  } else if (fresh && cards && cards.isConnected) {
    // Above the install tip, which stays at the bottom.
    if (tip && tip.isConnected) tip.before(fresh);
    else app.append(fresh);
  }
  played = fresh;
  // Idioms games list their reading and meaning from Idioms' own file:
  // with any in history, it loads, and the list is drawn again.
  if (!game.data) return;
  const history = store.get().history;
  const waiting = MODES.filter((m) => history[m.id] && Object.keys(history[m.id]).length && listPending(game.data, m.answers));
  if (waiting.length) Promise.all(waiting.map(listReady)).then((ok) => { if (ok.some(Boolean) && page().name === 'play') renderHistory(); });
}

// Adding Kanjiru to the home screen (js/install.js): on a phone, once there's
// progress to keep, at the bottom of the play page, folded to its title.
// Not now puts it off a while.
function installTip() {
  if (!tipDue(store.get())) return null;
  const p = platform();
  const later = async () => {
    store.update((s) => { s.settings.installLater = localDate(); });
    if (tip && tip.isConnected) await shrinkOut(tip);
    renderTip();
    const next = app.querySelector('.play-actions .btn');
    if (next) next.focus();
  };
  return smoothFold(el('details', { class: 'card fold install-tip' },
    el('summary', { class: 'fold-summary' },
      el('h2', { class: 'fold-title', id: 'install-tip-title' }, t('install.title')),
      el('span', { class: 'fold-chevron', 'aria-hidden': 'true' })),
    el('div', { class: 'fold-body install-body' },
      el('p', { class: 'install-why' }, t(`install.why.${p}`)),
      installSteps(p),
      el('p', { class: 'install-note' }, t('install.tipBackup')),
      el('div', { class: 'btn-row' },
        canPrompt() ? el('button', { class: 'btn btn-primary', type: 'button', onclick: () => promptInstall() }, t('install.button')) : null,
        el('button', { class: 'btn btn-ghost', type: 'button', onclick: later }, t('install.later'))))));
}

let tip = null;
function renderTip() {
  const fresh = installTip();
  // Opened by the player, it stays open when it redraws.
  if (fresh && tip && tip.open) fresh.open = true;
  if (tip && tip.isConnected) {
    if (fresh) tip.replaceWith(fresh);
    else tip.remove();
  } else if (fresh && cards && cards.isConnected) app.append(fresh);
  tip = fresh;
}

// The install prompt arrived, or the app was installed.
onInstallChange(() => { if (page().name === 'play') renderTip(); });

let cards = null;
let playTimer = 0;

// ── What's new (js/news.js, js/config/news.js) ───────────────────────
// Once, on the play page, to every player (a new one after the first
// visit's language tip): a sheet with Close and Show me, which tours each
// item on the page. Never over another ask, the language picker or its
// tip; Settings opens it again (newsWanted).
let newsWanted = false;
// Each gives what its item's tour step points at (the targets registry.js
// NEWS_TARGETS names): an element, a list of them (lit together, in page
// order), a stand-in with its own tip and undo, or null to skip the step.
const newsTargets = {
  shrine: () => (shrineBtn.hidden ? null : shrineBtn),
  modes: (item) => {
    if (!cards || !cards.isConnected) return null;
    const found = (item.modes || []).map((id) => cards.querySelector(`.play-card[data-mode="${id}"]`)).filter(Boolean);
    return found.length ? found : null;
  },
  // Before a first game there's no album card: a dashed stand-in under the
  // mode cards, where it will appear, and a line on how it starts.
  album: () => {
    if (albumNode && albumNode.isConnected) return albumNode;
    if (!cards || !cards.isConnected) return null;
    const ghost = el('div', { class: 'album-ghost' },
      el('span', { class: 'album-ghost-title' }, t('album.title')),
      el('span', { class: 'album-ghost-line' }, t('news.item.album.ghost')));
    cards.after(ghost);
    return { target: ghost, tip: 'news.item.album.tipEmpty', undo: () => ghost.remove() };
  }
};
// Each item's hero picture: the shrine's box, the new modes' badges, and
// the Daruma as the album draws it (showNews() waits for its layers).
function newsIcon(item) {
  if (item.target === 'shrine') {
    const box = el('span', { class: 'news-omikuji' });
    box.innerHTML = OMIKUJI_BOX;
    return box;
  }
  if (item.target === 'modes') {
    return el('span', { class: 'news-seals' }, (item.modes || []).map((id) => MODE[id]).filter(Boolean).map((m) => el('span', {
      class: 'play-seal kanji', lang: 'ja',
      style: { '--seal-bg': `var(--color-seal-${m.seal}-bg)`, '--seal-text': `var(--color-seal-${m.seal}-text)` }
    }, m.numeral)));
  }
  if (item.target === 'album') {
    const s = store.get();
    const played = albumGames(s.history);
    const figure = el('span', { class: 'news-daruma' });
    figure.innerHTML = darumaSvg(darumaKanji(played), albumLook(s), { season: chapterNow(played).season, tight: true });
    return figure;
  }
  return null;
}
async function showNews() {
  if (page().name !== 'play' || !game.data) return;
  // The real Daruma, not the plain one drawn while its layers load.
  await loadDaruma();
  if (page().name !== 'play') return;
  const s = store.get();
  const news = newsWanted ? latestNews() : newsDue(s);
  newsWanted = false;
  if (!news) return;
  // Not over the language picker, its tip at the gear, or any other ask.
  if (!s.settings.langAsked || !s.settings.langTipSeen || document.querySelector('dialog[open]')) return;
  store.update((x) => { x.settings.newsSeen = news.id; });
  save = store.get();
  openNews(news, {
    icon: newsIcon,
    onShow: () => tour(news.items.map((item) => ({
      id: item.id,
      find: () => (newsTargets[item.target] ? newsTargets[item.target](item) : null)
    })))
  });
}

// The album's card, at the end of the games list (step 10.3, the user's
// pick, 2026-12-20; under the mode picker until the playtest moved it
// there): the Daruma with the newest win's kanji, how many words and
// the season, and a dot when a look from the album's shop is New. The
// whole card opens the album. With no games played there's no list, and
// no card.
let albumNode = null;
function albumCard() {
  const s = store.get();
  const played = albumGames(s.history);
  const now = chapterNow(played);
  const kanji = darumaKanji(played);
  const figure = el('span', { class: 'album-card-daruma', 'aria-hidden': 'true' });
  figure.innerHTML = darumaSvg(kanji, albumLook(s), { season: now.season, tight: true });
  const fresh = anyNew(s, true);
  const line = now.wins
    ? t('album.cardLine', { n: now.wins, chapter: now.chapter, season: t(`album.season.${now.season.id}`) })
    : t('album.cardEmpty');
  return el('a', { class: `album-card is-${now.season.id}`, href: '#album', 'data-id': 'album-card' },
    figure,
    el('span', { class: 'album-card-text' },
      el('span', { class: 'album-card-title' }, t('album.title'),
        el('span', { class: 'album-card-kanji', lang: 'ja', 'aria-hidden': 'true' }, now.season.kanji)),
      el('span', { class: 'album-card-line' }, line),
      fresh ? el('span', { class: 'visually-hidden' }, t('album.cardNew')) : null),
    fresh ? el('span', { class: 'head-dot', 'aria-hidden': 'true' }) : null,
    el('span', { class: 'album-card-go', 'aria-hidden': 'true' }, '›'));
}
function renderAlbumCard() {
  const fresh = albumCard();
  if (albumNode && albumNode.isConnected) albumNode.replaceWith(fresh);
  albumNode = fresh;
  return fresh;
}
// The Daruma's layers arrive: its card draws it again.
loadDaruma().then(() => { if (page().name === 'play' && albumNode && albumNode.isConnected) renderAlbumCard(); });

// The cards again (the data arrived, or a switch moved), keeping the focus
// on the switch that moved.
function renderCards(focusId = null) {
  const openId = openModeId();
  const fresh = el('div', { class: 'play-cards', role: 'group', 'aria-label': t('play.modes') },
    MODES.filter((m) => m.listed).map((m) => playCard(m, openId)));
  if (cards && cards.isConnected) cards.replaceWith(fresh);
  cards = fresh;
  // The open card's list, if it has a file of its own (openCard() too).
  const opened = MODE[openId];
  if (opened && game.data && playable(opened) && listPending(game.data, opened.answers)) listReady(opened);
  if (focusId) {
    const target = fresh.querySelector(`[data-id="${focusId}"]`);
    if (target) target.focus();
  }
  return fresh;
}

// How to play, always above the card: open until the first game is
// played, then folded to its title (docs/DESIGN.md, "Screens and menus").
let guide = null;

function renderPlay() {
  const save = store.get();
  const newcomer = games(save.history).length === 0;
  if (guide) guide.stop();
  guide = howTo({ open: newcomer, tiles: save.settings.tiles });
  played = null;
  tip = null;
  cards = null;
  albumNode = null;
  app.replaceChildren(guide.node, renderCards());
  renderHistory();
  renderTip();
  showNews();
  // The countdown ticks; at midnight the new daily takes the card. With no
  // daily listed (none now), there's nothing to count down to.
  if (!MODES.some((m) => m.listed && m.daily)) return;
  const day = localDate();
  playTimer = setInterval(() => {
    if (localDate() !== day) { renderAll(); return; }
    document.querySelectorAll('[data-countdown]').forEach((node) => { node.textContent = clock(msToNextDaily()); });
  }, 1000);
}

// ── Routes ───────────────────────────────────────────────────────────

let view = null;          // the game or a page, while one is open
let routed = null;        // the hash last drawn, so one move draws once
let askingLanguage = false;   // the first visit's language picker is open

function page() {
  const [first, kind] = location.hash.replace(/^#/, '').split('/');
  if (first === 'album' && kind === 'shop') return { name: 'albumShop' };
  if (PAGES.has(first)) return { name: first };
  const mode = MODE[first];
  // A mode without dailies plays a random puzzle at #<mode> too.
  return mode ? { name: 'game', mode, kind: kind === 'practice' || !mode.daily ? 'practice' : 'daily' } : { name: 'play' };
}

// How many pages deep this entry is, counted from the play page's.
const depth = () => (window.history.state && window.history.state.depth) || 0;

function go(path) {
  if (`#${path}` === location.hash) return;
  window.history.pushState({ depth: depth() + 1 }, '', `#${path}`);
  route();
}

// 漢: back to the play page's own entry, so Back doesn't return to the
// page just left. Opened straight at a page, the play page takes its place.
function home() {
  const d = depth();
  if (d > 0) { window.history.go(-d); return; }
  window.history.replaceState(null, '', location.pathname + location.search);
  route();
}

// Close (Points, Settings, About): back where you came from.
function closePage() {
  if (depth() > 0) window.history.back();
  else home();
}

// Draws the page the URL names, once per move (Back fires both popstate
// and hashchange). A move deeper slides the new page in from the right;
// one back (Close, 漢, the browser's Back) slides it out (slide()).
let shownDepth = depth();
function route(event) {
  if (routed === location.hash) return;
  routed = location.hash;
  const from = document.body.dataset.page;
  const to = page().name;
  const d = depth();
  const way = to === from ? null
    : d > shownDepth ? 'forward'
    : d < shownDepth || to === 'play' ? 'back' : 'forward';
  shownDepth = d;
  slide(way, () => {
    const drawn = renderAll();
    window.scrollTo(0, 0);
    // A page opened at one spot (Points at a look won, js/points.js).
    if (view && view.reveal) view.reveal();
    glass();   // at the top now, before the scroll event's frame
    arrive(from);
    return drawn;
  }, !!(event && event.hasUAVisualTransition));
}

// Page moves, like an iPhone (2026-11-11, the user picked it from a demo):
// going deeper, the new page slides in from the right over the old, which
// drifts left beneath it; going back, the page slides away to the right.
// The header stays and its controls fade (styles.css html[data-move]).
// Done with the View Transitions API, from pictures of both pages, so
// nothing on either replays; a browser without it, reduced motion, or a
// browser that animated its own swipe back (native) changes at once.
let moves = 0;
function slide(way, draw, native = false) {
  if (!way || native || !motion('page') || !document.startViewTransition) { draw(); return; }
  const root = document.documentElement;
  const id = ++moves;
  root.dataset.move = way;
  const move = document.startViewTransition(draw);
  move.finished.finally(() => { if (moves === id) delete root.dataset.move; });
}

// A move between pages, for someone who can't see it happen: a screen
// reader hears the page's name (index.html's #route-status, a live
// region), and a player on the keyboard keeps a focus: the control that
// opened the page hides, which would drop it. A page of its own puts it on
// Close; closing one puts it back on the control that opened it (the
// points, the gear). With a mouse or a finger nothing takes the focus, so
// no ring shows; and in a game it stays where the game's keys expect it.
const routeStatus = byId('route-status');
// The look the Points page opens on, from the shrine's View in Points, and
// the album's shop, for one of its looks.
let pointsFocus = null;
let albumFocus = null;
const OPENERS = { points: walletBtn, shrine: shrineBtn, settings: settingsBtn };
let keyed = false;   // the last move came from the keyboard
document.addEventListener('keydown', (event) => { if (!event.metaKey && !event.ctrlKey && !event.altKey) keyed = true; }, true);
document.addEventListener('pointerdown', () => { keyed = false; }, true);

function arrive(from) {
  const p = page();
  if (routeStatus) routeStatus.textContent = CRUMBS[p.name] ? t(CRUMBS[p.name]) : t('header.home');
  if (!keyed) return;
  const to = PAGES.has(p.name) ? closeBtn : OPENERS[from];
  if (to && !to.hidden) to.focus({ preventScroll: true });
}

async function renderGame({ mode, kind }) {
  app.replaceChildren(el('p', { class: 'loading' }, t('play.loading')));
  await ready;
  const now = page();
  if (now.name !== 'game' || now.mode !== mode || now.kind !== kind || view) return;   // moved on meanwhile
  // Idioms' list, in a file of its own, before its game opens.
  const listed = playable(mode) ? await listReady(mode) : false;
  if (page().name !== 'game' || page().mode !== mode || page().kind !== kind || view) return;
  if (!playable(mode) || !listed) {
    app.replaceChildren(el('section', { class: 'card game-soon' },
      el('p', {}, game.error || (playable(mode) && !listed) ? t('play.loadFailed') : t('game.soon')),
      el('div', { class: 'btn-row' },
        el('button', { class: 'btn btn-secondary', type: 'button', onclick: home }, t('game.home')))));
    return;
  }
  view = openGame(app, {
    data: game.data, engine: game.engine, glyph: game.glyph, mode, kind,
    onHome: home,
    onPractice: () => {
      window.history.replaceState(window.history.state, '', `#${mode.id}/practice`);
      route();
    },
    onWallet: () => { if (view) renderHeader(); },
    onReload: renderAll
  });
  renderHeader();
}

// Every page: the header sticks to the top and turns to glass as the page
// slides under it (--glass, 0 to 1, following the scroll; styles.css
// .app-header). The user liked it on the Points page, asked for it on
// Settings, then everywhere, a game too (2026-11-10).
const appHeader = document.querySelector('.app-header');
let glassFrame = 0;
function glass() {
  glassFrame = 0;
  const lead = parseFloat(TOKENS.active().spacing.lg) || 1;
  appHeader.style.setProperty('--glass', Math.min(1, Math.max(0, window.scrollY / lead)).toFixed(3));
}
const onGlassScroll = () => { if (!glassFrame) glassFrame = requestAnimationFrame(glass); };
window.addEventListener('scroll', onGlassScroll, { passive: true });
window.addEventListener('resize', onGlassScroll);

function renderAll() {
  const p = page();
  // An ask or a buy left open belongs to the page it was on: cancelled, or
  // its button would still act from the next page (step 9.0's audit). The
  // first visit's language picker belongs to none, so it stays.
  if (!askingLanguage) closeAsk();
  closeBuy();
  // A game closing for a page of its own keeps a game just over, so Close
  // comes back to its result; the play page forgets it (js/play/screen.js).
  if (view) { view.destroy({ keep: PAGES.has(p.name) }); view = null; }
  if (p.name === 'play') forgetEnded();
  // What's new and its tour belong to the play page.
  endTour();
  closeNews();
  if (guide) { guide.stop(); guide = null; }
  clearInterval(playTimer);
  // Before the header, which shows the hints in a game on the go.
  document.body.classList.toggle('is-game', p.name === 'game');
  document.body.dataset.page = p.name;
  glass();
  renderHeader();
  routed = location.hash;
  // A page move waits for the game to be drawn, when its data is in.
  if (p.name === 'game') {
    const drawn = renderGame(p);
    // Not while a list of its own is still downloading (Idioms'): the
    // page slides at once and its game draws when the list is in.
    const waiting = game.data && p.mode && listPending(game.data, p.mode.answers || String(p.mode.length));
    if ((game.data && !waiting) || game.error) return drawn;
  } else if (p.name === 'points') {
    view = openPoints(app, {
      onLook: () => { save = store.get(); applyLook(); renderHeader(); },
      onWallet: renderHeader,
      focus: pointsFocus
    });
    pointsFocus = null;
  } else if (p.name === 'shrine') {
    view = openShrine(app, {
      onWallet: renderHeader,
      // View in Points (or the album's shop, for its looks): the link goes
      // there; this says which card.
      onView: (key) => {
        if (key.startsWith('album:')) albumFocus = key;
        else pointsFocus = key;
      }
    });
  } else if (p.name === 'album') {
    view = openAlbum(app, {
      ready, game: () => game, listReady,
      onDeleted: renderHeader
    });
  } else if (p.name === 'albumShop') {
    view = openAlbumShop(app, { onWallet: renderHeader, focus: albumFocus });
    albumFocus = null;
  } else if (p.name === 'settings') {
    view = openSettings(app, {
      onChange: settingsChanged,
      // Settings' What's new: back to the play page, which opens it.
      onNews: () => { newsWanted = true; home(); }
    });
  }
  else if (p.name === 'about') view = openAbout(app);
  else renderPlay();
  return null;
}

window.addEventListener('popstate', route);
window.addEventListener('hashchange', route);

// The first visit asks which language to play in, each offered in its own
// words, the device's first (2026-11-10, the user asked). Not now follows
// the device. Either way it asks once (settings.langAsked); Settings can
// change it any time.
async function askLanguage() {
  if (save.settings.langAsked) return;
  askingLanguage = true;
  const device = detect();
  const order = [...LANGUAGES].sort((a, b) => (b.id === device) - (a.id === device));
  const pick = await ask({
    icon: '🌐',
    title: t('welcome.lang.title'),
    options: order.map((l) => ({ id: l.id, name: l.name, desc: tIn(l.id, 'welcome.lang.play'), lang: l.id })),
    cancel: t('welcome.lang.later')
  });
  askingLanguage = false;
  store.update((s) => {
    s.settings.langAsked = true;
    if (pick) s.settings.lang = pick;
  });
  const was = lang();
  // A new language crossfades in (js/dom.js crossfade()).
  crossfade(() => {
    settingsChanged();
    if (lang() !== was) renderAll();
  });
}

// iOS Safari shows a press (:active, styles.css) only on a page that
// listens for touches (from memory, not checked; harmless elsewhere).
document.addEventListener('touchstart', () => {}, { passive: true });

catchUp();
applyLook();
renderAll();
// Just after Delete all data (js/settings.js), which reloads the page here.
if (store.takeStartedOver()) offerUndo({ icon: '🌱', title: t('reset.all.done') });
askLanguage();
// The play cards wait for the data. Dailies it moved to keep playing
// (useEpoch, on the first visit after launch) change the Points page's
// streak and stats, so it redraws too.
ready.then(() => {
  const now = page().name;
  if (now === 'play') { renderCards(); renderHistory(); showNews(); }
  else if (now === 'points' && game.moved && view) view.refresh();
});
