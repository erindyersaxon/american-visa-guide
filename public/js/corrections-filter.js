/* Filters the corrections log by part of the site and by word. Without this
   script the controls stay hidden and the whole log shows. */
(function () {
  'use strict';

  const box = document.getElementById('corrections-filter');
  const entries = [...document.querySelectorAll('.correction')];
  if (!box || !entries.length) return;
  const section = box.querySelector('#cf-section');
  const search = box.querySelector('#cf-search');
  const count = box.querySelector('#cf-count');

  const SECTIONS = [['guide', 'Guide'], ['public-charge', 'Public charge'], ['tools', 'Tools'], ['data', 'Data'],
    ['life', 'Life in the USA'], ['naturalization', 'Naturalization'], ['other', 'Homepage and other pages']];
  const KNOWN = new Set(SECTIONS.map(([key]) => key));
  const simple = (s) => s.toLowerCase().replace(/[‘’]/g, "'").replace(/[\u2013\u2014]/g, '-');

  // An entry belongs to the section of every page named beside its date.
  const log = entries.map((el) => ({
    el,
    text: simple(el.textContent),
    sections: new Set([...el.querySelectorAll('.correction__meta a[href^="/"]')].map((a) => {
      const first = a.getAttribute('href').split(/[/#?]/)[1];
      return KNOWN.has(first) ? first : 'other';
    })),
  }));

  for (const [key, label] of SECTIONS) {
    if (log.some((entry) => entry.sections.has(key))) section.add(new Option(label, key));
  }

  function apply() {
    const words = simple(search.value).split(/\s+/).filter(Boolean);
    let shown = 0;
    for (const { el, text, sections } of log) {
      const keep = (!section.value || sections.has(section.value)) && words.every((w) => text.includes(w));
      el.hidden = !keep;
      if (keep) shown += 1;
    }
    if (shown === log.length) count.textContent = `Showing all ${log.length} corrections.`;
    else if (shown) count.textContent = `Showing ${shown} of ${log.length} corrections.`;
    else count.textContent = 'No corrections match. Try another word, or choose all sections.';
  }

  // A link to one entry has to work even if the filter is hiding it.
  function showLinked() {
    const target = document.getElementById(location.hash.slice(1));
    if (!target || !target.hidden || !target.matches('.correction')) return;
    section.value = '';
    search.value = '';
    apply();
    target.scrollIntoView();
  }

  section.addEventListener('change', apply);
  search.addEventListener('input', apply);
  window.addEventListener('hashchange', showLinked);
  box.hidden = false;
  apply();
})();
