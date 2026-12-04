/*
   American Visa Guide: "Where does my delayed I-130 stand?" calculator
   (/guide/delayed-i130). Client-side only: nothing entered here leaves the
   browser.

   Reads USCIS figures from /js/processing-times.js (window.AVG_PT), which is
   updated by hand. Also fills any [data-pt] element on the page from that
   file, so page text and calculator always quote the same numbers.
*/
(function () {
  'use strict';

  const PT = window.AVG_PT;
  if (!PT) return;

  /* ---------- the escalation rules (content decisions, not code) ----------
     Every marker is measured from the posted USCIS time the reader enters,
     so the advice moves when USCIS's number moves. */
  // A demand letter has no threshold: it can go before or after the posted
  // time, and is stronger the further past it (Erin, 4 December 2026).
  const RULES = {
    // Months past the posted time at which the banner says "well past".
    // Only changes the wording; no step waits for it.
    wellPastMonths: 6,
    // Days after USCIS receives an unanswered demand letter before a writ.
    writAfterLetterDays: 30,
  };

  const DAY = 86400000;
  const AVG_MONTH = 30.4375; // days

  /* ---------- helpers ---------- */
  function get(path) {
    return path.split('.').reduce((o, k) => (o == null ? o : o[k]), PT);
  }
  function fmtMonths(n) {
    return (Math.round(n * 10) / 10).toLocaleString('en-GB', { maximumFractionDigits: 1 });
  }
  function fmtDate(d) {
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  }
  function parseDate(v) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || '');
    return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null;
  }
  function today() {
    const n = new Date();
    return new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()));
  }
  function addMonths(d, months) {
    return new Date(d.getTime() + months * AVG_MONTH * DAY);
  }
  function monthsBetween(a, b) {
    return (b - a) / DAY / AVG_MONTH;
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }
  // Most recent fiscal year with a historic median filled in.
  function latestMedian() {
    const h = PT.i130ir.historicMedian;
    const years = Object.keys(h).filter((k) => typeof h[k] === 'number').sort();
    const fy = years[years.length - 1];
    return fy ? { fy, months: h[fy] } : null;
  }

  /* ---------- fill [data-pt] spans in the page text ---------- */
  document.querySelectorAll('[data-pt]').forEach((el) => {
    const key = el.getAttribute('data-pt');
    if (key === 'checked') {
      const d = parseDate(PT.checked);
      if (d) el.textContent = fmtDate(d);
      return;
    }
    if (key === 'latestMedian') {
      const m = latestMedian();
      if (m) el.textContent = `${fmtMonths(m.months)} months (${m.fy.replace('FY', 'fiscal year ')})`;
      return;
    }
    const v = get(key);
    if (typeof v === 'number') el.textContent = fmtMonths(v);
    else if (typeof v === 'string') el.textContent = v;
  });

  /* ---------- the calculator ---------- */
  const form = document.getElementById('dc-form');
  if (!form) return;
  const elReceipt = document.getElementById('dc-receipt');
  const elPosted = document.getElementById('dc-posted');
  const elLetter = document.getElementById('dc-letter');
  const elError = document.getElementById('dc-error');
  const elResult = document.getElementById('dc-result');
  const elReset = document.getElementById('dc-reset');

  elPosted.value = PT.i130ir.posted.months;

  function fail(msg) {
    elError.textContent = msg;
    elError.hidden = false;
    elResult.hidden = true;
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    elError.hidden = true;

    const receipt = parseDate(elReceipt.value);
    const posted = parseFloat(elPosted.value);
    const letter = parseDate(elLetter.value);
    const now = today();

    if (!receipt) return fail('Enter the receipt date from your I-797C receipt notice (NOA1).');
    if (receipt > now) return fail('The receipt date is in the future. Check the date on your receipt notice.');
    if (!(posted > 0 && posted < 200)) return fail('Enter the posted processing time in months, for example 29.5.');
    if (letter && letter < receipt) return fail('The demand letter date is before your receipt date.');

    const pending = monthsBetween(receipt, now);
    const postedReached = addMonths(receipt, posted);
    const wellPastFrom = addMonths(receipt, posted + RULES.wellPastMonths);
    const median = latestMedian();
    const wrongOffice = PT.i130ir.notForSpouses.find((o) => Math.abs(o.months - posted) < 0.05);

    let tone, kicker, headline, sub;
    if (now < postedReached) {
      tone = 'wait';
      kicker = 'Inside the posted processing time';
      headline = `${fmtMonths(pending)} months pending`;
      sub = `You reach the posted ${fmtMonths(posted)} months on ${fmtDate(postedReached)}. Until then the government can say your case is moving in order.`;
    } else if (now < wellPastFrom) {
      tone = 'go';
      kicker = 'Past the posted processing time';
      headline = `${fmtMonths(pending)} months pending`;
      sub = `You passed the posted ${fmtMonths(posted)} months on ${fmtDate(postedReached)}. Case and congressional inquiries now fit. A demand letter is stronger here than inside the posted time, and stronger still the longer you wait past it.`;
    } else {
      tone = 'go';
      kicker = 'Well past the posted processing time';
      headline = `${fmtMonths(pending)} months pending`;
      sub = `That is ${fmtMonths(pending - posted)} months beyond the posted ${fmtMonths(posted)} months. The further past it, the clearer it is that the delay is unreasonable, not an attempt to jump the queue. A demand letter is much stronger now than inside the posted time, if you have recorded the earlier steps.`;
    }

    const steps = [];
    steps.push(`<li><strong>USCIS case inquiry:</strong> once your case inquiry date passes. Enter your receipt date in the <a href="https://egov.uscis.gov/processing-times/" target="_blank" rel="noopener noreferrer">USCIS processing times tool</a> to get it. USCIS works it out from the time it takes to finish 93% of cases, so it usually falls after ${fmtDate(postedReached)}.</li>`);
    steps.push(`<li><strong>Congressional inquiry:</strong> once your case is outside the posted time, from ${fmtDate(postedReached)}.</li>`);
    steps.push(`<li><strong>Posted time record:</strong> save a dated screenshot of the processing times tool each month. A record of what USCIS posted throughout your wait is evidence for a demand letter and a writ.</li>`);
    steps.push(now < postedReached
      ? `<li><strong>Demand letter:</strong> you can send one before or after ${fmtDate(postedReached)}, once the earlier steps are on record. It is stronger after, and the longer after, the stronger. Send only one: it is a warning that you will sue.</li>`
      : `<li><strong>Demand letter:</strong> any time now, once the earlier steps are on record. You passed the posted time on ${fmtDate(postedReached)}, and the longer past it, the stronger the letter. Send only one: it is a warning that you will sue.</li>`);
    if (letter) {
      const writFrom = new Date(letter.getTime() + RULES.writAfterLetterDays * DAY);
      steps.push(`<li><strong>Writ of mandamus:</strong> from ${fmtDate(writFrom)}, ${RULES.writAfterLetterDays} days after USCIS received your letter, if it has not decided. Speak to an AILA attorney first.</li>`);
    } else {
      steps.push(`<li><strong>Writ of mandamus:</strong> ${RULES.writAfterLetterDays} days after USCIS receives an unanswered demand letter. Enter the date it was received to see the date.</li>`);
    }

    let compare = '';
    if (median) {
      const ratio = pending / median.months;
      compare = `<p class="result-sub">For comparison, USCIS's historic median for immediate-relative petitions was ${fmtMonths(median.months)} months in ${median.fy.replace('FY', 'fiscal year ')} (October to September): half of cases were decided within that time. ${ratio >= 1.5 ? `Your wait is about ${fmtMonths(ratio)} times that.` : ''} The two figures are measured differently, so treat this as context for an attorney, not a legal test.</p>`;
    }

    const warn = wrongOffice
      ? `<p class="calc-error">${esc(wrongOffice.office)} shows ${fmtMonths(wrongOffice.months)} months, but ${esc(wrongOffice.why)} For a spouse, parent or child, use "All Field Offices", even if your receipt notice names a service center or your case is at the National Benefits Center.</p>`
      : '';

    elResult.innerHTML = `
      ${warn}
      <div class="result-banner ${tone}">
        <p class="result-kicker">${kicker}</p>
        <p class="result-date">${headline}</p>
        <p class="result-sub">${sub}</p>
      </div>
      <h3>When each step fits</h3>
      <ul>${steps.join('')}</ul>
      ${compare}
      <p class="result-sub">These markers are our reading of community practice and published court rulings, not legal advice. No law sets a number of months.</p>`;
    elResult.hidden = false;
  });

  elReset.addEventListener('click', () => {
    form.reset();
    elPosted.value = PT.i130ir.posted.months;
    elError.hidden = true;
    elResult.hidden = true;
  });
})();
