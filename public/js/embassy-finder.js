/*
   American Visa Guide: the embassy finder on /guide/other-embassies.
   Data: embassy-data.js, which must load first. Two pure functions hold the
   rules, so Node can test them; the page behavior follows.

   Answers stay on the page: nothing is sent, stored or put in the address.
 */
(function () {
  'use strict';

  const PALESTINIAN = 'Palestinian territories';
  const UNLISTED = '?';
  const DAY = 864e5;

  // True when the list, the travel ban and the embassy notices were all checked
  // in the last `maxDays` days. A missing or broken date counts as out of date.
  function isFresh(data, now) {
    const today = Math.floor(now.getTime() / DAY);
    return ['list', 'ban', 'notices'].every(function (k) {
      const checked = Date.parse(data.checked && data.checked[k]);
      return today - checked / DAY <= data.maxDays;
    });
  }

  function flagFor(data, live, nat) {
    const banned = function (place) { return data.ban.indexOf(place) > -1; };
    if (banned(nat)) return { kind: 'nationality', place: nat };
    if (live === PALESTINIAN || nat === PALESTINIAN) return { kind: 'documents', place: PALESTINIAN };
    if (banned(live)) return { kind: nat ? 'other-nationality' : 'residence', place: live };
    return null;
  }

  // `live` and `nat` are names from data.places, '' for not chosen, or '?' for
  // "Not on this list".
  function answer(data, live, nat) {
    const block = function (place, isNationality) {
      if (place === UNLISTED) return { place: place, codes: [], kind: 'unlisted' };
      // No source says which embassy NVC uses for Palestinian nationality alone.
      if (isNationality && place === PALESTINIAN) return { place: place, codes: [], kind: 'ask-nvc' };
      return { place: place, codes: data.places[place], kind: 'listed' };
    };
    const a = live ? block(live, false) : null;
    const b = nat && nat !== live ? block(nat, true) : null;
    return {
      flag: flagFor(data, live, nat),
      live: a,
      nat: b,
      same: Boolean(a && b && a.kind === 'listed' && b.kind === 'listed'
        && a.codes.slice().sort().join() === b.codes.slice().sort().join()),
    };
  }

  // Node (tests): hand over the rules and stop before touching the page.
  if (typeof document === 'undefined') {
    if (typeof module !== 'undefined' && module.exports) module.exports = { answer: answer, isFresh: isFresh };
    return;
  }
})();
