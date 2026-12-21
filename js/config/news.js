/*
 * What's new: a sheet every player sees once on the play page (a new one
 * after the first visit's language tip), with Close and Show me, which
 * tours each item on the page (js/news.js).
 *
 *   id      permanent: the save remembers the last one seen
 *           (settings.newsSeen), so a new entry shows once to everyone;
 *           its title is news.entry.<id>
 *   items   in order, each { id, target }: its text is news.item.<id>.name,
 *           .desc (the sheet) and .tip (the tour); target names what the
 *           tour points at (app.js newsTargets), and an item whose target
 *           isn't on the page is skipped (the album's has a stand-in
 *           until a first game);
 *           modes: the modes whose badges its picture shows
 *
 * The last entry is the one that shows; Settings opens it again.
 */
export const NEWS = [
  {
    id: 'shrine-modes-album',
    items: [
      { id: 'omikuji', target: 'shrine' },
      { id: 'modes', target: 'modes', modes: ['reverse', 'idiom'] },
      { id: 'album', target: 'album' }
    ]
  }
];
