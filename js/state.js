// Shared mutable state: modules read and assign through this object (state.cards = …), never their own copies.
export const state = {
  cards: [],
  stats: {}, push: {}, // users/{uid}/meta/{stats,push}
  prefs: {}, // users/{uid}/meta/prefs: answer-check settings set by the user; missing ones fall back to srs.js CHECK
  q: [], total: 0, recent: [], // review queue, cards in the current session (progress line), words just shown
  trainAt: 0, // where the progress train last stopped, in %
  draft: '', search: '', // home «Новое слово» text (kept until reload) and dictionary query (kept while inside the dictionary)
  news: null // today's streak news once shown, so it stays on home for the session
};
