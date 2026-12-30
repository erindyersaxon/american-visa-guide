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

  const LIST = 'https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/list-of-posts.html';
  const INSTRUCTIONS = 'https://travel.state.gov/content/travel/en/us-visas/Supplements/Supplements_by_Post/';
  const PROCLAMATION = 'https://www.federalregister.gov/documents/2025/12/19/2025-23570/restricting-and-limiting-the-entry-of-foreign-nationals-to-protect-the-security-of-the-united-states';
  const EXCEPTIONS = 'https://travel.state.gov/en/newsroom/visas/2026/suspension-of-visa-issuance-to-foreign-nationals-to-protect-the-security-of-the-united-states.html';

  // The worksheet prints whether or not the finder can run.
  const print = document.getElementById('print-worksheet');
  if (print) {
    print.hidden = false;
    print.addEventListener('click', function () { window.print(); });
  }

  // The finder starts hidden, and stays so without its data or a recent check.
  const data = window.EMBASSY_DATA;
  const finder = document.getElementById('finder');
  if (!finder) return;
  if (!data || !isFresh(data, new Date())) {
    finder.classList.add('is-off');
    return;
  }

  const form = document.getElementById('finder-form');
  const flagBox = document.getElementById('f-flag');
  const out = document.getElementById('f-out');
  const menus = [document.getElementById('f-live'), document.getElementById('f-nat')];

  function link(href, text) {
    const a = document.createElement('a');
    a.href = href;
    a.textContent = text;
    if (/^https:/.test(href)) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
    return a;
  }

  // An element holding text and other elements, in order.
  function el(tag) {
    const e = document.createElement(tag);
    e.append.apply(e, Array.prototype.slice.call(arguments, 1));
    return e;
  }

  function clear() {
    flagBox.textContent = '';
    flagBox.className = '';
    out.textContent = '';
  }

  function showFlag(flag) {
    if (!flag) return;
    const country = flag.place.replace(/^Republic /, 'the Republic ');
    if (flag.kind === 'other-nationality') {
      flagBox.append(el('p', 'The travel ban covers nationals of ' + country + '. It goes by nationality, so living there doesn’t bring them under it.'));
      return;
    }
    const family = ', including the spouses, children and parents of US citizens. ';
    const dual = 'A dual national can apply on the passport of a country that isn’t on the list.';
    const says = {
      nationality: 'It suspends immigrant visas for nationals of ' + country + family + dual,
      documents: 'It suspends immigrant visas for anyone traveling on a document issued or endorsed by the Palestinian Authority' + family + dual,
      residence: 'It suspends immigrant visas for nationals of ' + country + family + 'It goes by nationality, not by where they live. Choose their nationality to check.',
    };
    const title = el('h3', flag.kind === 'nationality' ? 'This nationality is affected by the travel ban' : 'They may be affected by the travel ban');
    title.className = 'callout-title';
    flagBox.className = 'callout callout-warn';
    flagBox.append(title, el('p', says[flag.kind]),
      el('p', 'People under the ban can still apply and go to an interview, but the visa may be refused.'),
      el('p', 'Read the ', link(PROCLAMATION, 'proclamation'), ' and the ', link(EXCEPTIONS, 'State Department’s list of exceptions'), '. Talk to an immigration attorney before you spend more money.'));
  }

  function showBlock(title, block) {
    out.append(el('h3', title));
    if (block.kind === 'ask-nvc') {
      out.append(el('p', 'The State Department’s list doesn’t name the Palestinian territories. Ask NVC which embassy it would use.'));
      return;
    }
    if (block.kind === 'unlisted') {
      out.append(el('p', 'The State Department’s list doesn’t name it. Check the ', link(LIST, 'official list'), ', then ask NVC.'));
      return;
    }
    const palestinian = block.place === PALESTINIAN;
    const list = el('ul');
    block.codes.forEach(function (code) {
      const post = data.posts[code];
      const name = palestinian || post.city === post.country ? post.city : post.city + ', ' + post.country;
      list.append(el('li', el('strong', name), ': ',
        code === 'LND' ? link('/guide', 'use this whole guide') : link(INSTRUCTIONS + post.page, 'its interview instructions')));
    });
    out.append(list);
    block.codes.forEach(function (code) {
      const notice = data.notices[code];
      if (notice) out.append(el('p', notice.text + ' ', link(notice.url, notice.link), '.'));
    });
    if (palestinian) {
      out.append(el('p', 'The State Department’s list doesn’t name the West Bank or Gaza. The ', link('https://il.usembassy.gov/immigrant-visas/', 'Jerusalem embassy’s site'), ' says it handles residents of both. Check that it’s open for these visas.'));
    } else if (data.notes[block.place]) {
      out.append(el('p', data.notes[block.place]));
    } else if (block.codes.length > 1) {
      out.append(el('p', 'The list names more than one. NVC tells you which is yours.'));
    }
  }

  function show(result) {
    clear();
    showFlag(result.flag);
    if (!result.live) {
      out.append(el('p', 'Choose where they live first.'));
      return;
    }
    showBlock('Where they live', result.live);
    if (result.same) out.append(el('p', 'Their nationality leads to the same place.'));
    else if (result.nat) showBlock('Their nationality, if you ask NVC', result.nat);
    out.append(
      el('p', 'Check the ', link('https://www.usembassy.gov/', 'embassy’s website'), ' before you make plans. Immigrant visa interviews stopped worldwide in August 2026, and embassies are restarting unevenly. Embassies also usually close for US holidays and local ones.'),
      el('p', 'Other rules can depend on nationality too. ', link('#nationality', 'Check whether a restriction covers them'), '.'));
  }

  const byName = function (name) { return name.replace(/^The /, ''); };
  const places = Object.keys(data.places).sort(function (a, b) { return byName(a).localeCompare(byName(b), 'en'); });
  menus.forEach(function (menu) {
    places.forEach(function (name) {
      menu.add(new Option(data.alsoKnownAs[name] ? name + ' (' + data.alsoKnownAs[name] + ')' : name, name));
    });
    menu.add(new Option('Not on this list', UNLISTED));
    // An old answer must never sit under a new choice.
    menu.addEventListener('change', clear);
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    show(answer(data, menus[0].value, menus[1].value));
  });

  const oldest = Object.keys(data.checked).map(function (k) { return data.checked[k]; }).sort()[0];
  document.getElementById('f-checked').textContent = new Date(oldest).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  finder.hidden = false;
  const line = document.querySelector('.toc--auto a[href="#find"]');
  if (line) line.closest('li').hidden = false;
})();
