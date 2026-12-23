/*
 * Starts the game's three data files loading, from index.html's <head>,
 * before the modules that use them arrive. A classic script, so it runs at
 * once; a file, not inline, so the page can refuse inline scripts.
 *
 * It leaves each file's promise (its JSON) in window.KANJIRU_DATA under its
 * path, and js/engine/data.js loadData() takes them from there, so each file
 * is asked for once: a <link rel="preload"> was asked for again whenever the
 * service worker or the cache answered. tests/head.test.js checks the list.
 */
(function () {
  var base = 'data/';
  var early = window.KANJIRU_DATA = {};
  ['game/kanji.json', 'game/answers.json', 'parts.json'].forEach(function (path) {
    early[base + path] = fetch(base + path).then(function (response) {
      if (!response.ok) throw new Error("couldn't load " + base + path + ' (' + response.status + ')');
      return response.json();
    });
    // loadData() deals with a failure; until it does, it isn't unhandled.
    early[base + path].catch(function () {});
  });
})();
