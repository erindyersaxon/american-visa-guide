/*
   American Visa Guide: glossary.
   Single source of truth for the abbreviations and community terms used
   across the site. Edit TERMS here only; every page updates.

   On any page that loads this script:
   - The first use of each abbreviation inside <main> gets an <abbr title>.
   - Every <div data-glossary></div> becomes a collapsible "Terms on this
     page" list, filtered to the terms that appear on the page.
   - <div data-glossary="all"></div> renders the full list (the /glossary page).
   Self-styled so it renders with or without the stage/article CSS.
 */
(function () {
  'use strict';

  // match: the exact text to find (case-sensitive). Omit for terms that are
  // listed but never auto-marked (multi-word community phrases).
  // official: the term's entry in the DHS statistics glossary. Write the full
  // URL: scripts/build-search.mjs evaluates this array on its own.
  const TERMS = [
    // Forms
    { term: 'I-130', full: 'Petition for Alien Relative', def: 'The form the US citizen or permanent resident files with USCIS to prove the family relationship. Approval moves the case to NVC.', match: 'I-130' },
    { term: 'I-130A', full: 'Supplemental Information for Spouse Beneficiary', def: 'Filed with an I-130 for a spouse. Gives the beneficiary\'s address and employment history.', match: 'I-130A' },
    { term: 'I-864', full: 'Affidavit of Support', def: 'The sponsor\'s legally binding promise to support the immigrant, with proof of income. Filed at NVC.', match: 'I-864' },
    { term: 'I-864A', full: 'Contract Between Sponsor and Household Member', def: 'Lets a household member\'s income count toward the sponsor\'s I-864.', match: 'I-864A' },
    { term: 'DS-260', full: 'Immigrant Visa Electronic Application', def: 'The beneficiary\'s visa application, completed online in CEAC during the NVC stage.', match: 'DS-260' },
    { term: 'I-751', full: 'Petition to Remove Conditions on Residence', def: 'Filed by CR1 and CR2 holders before the 2-year conditional green card expires.', match: 'I-751' },
    { term: 'N-400', full: 'Application for Naturalization', def: 'The form a permanent resident files to become a US citizen.', match: 'N-400', official: 'https://ohss.dhs.gov/glossary#naturalization' },
    { term: 'I-601', full: 'Application for Waiver of Grounds of Inadmissibility', def: 'Asks USCIS to waive a ground the consular officer refused the visa on, where a waiver is available.', match: 'I-601' },
    { term: '221(g)', full: 'INA section 221(g) refusal', def: 'A refusal at the interview while the officer waits for something more. Usually resolved by sending exactly what the green sheet asks for.', match: '221(g)', link: '/guide/after-interview/221g' },

    // Agencies and systems
    { term: 'USCIS', full: 'US Citizenship and Immigration Services', def: 'Decides the I-130, and later issues the green card.', match: 'USCIS', official: 'https://ohss.dhs.gov/glossary#uscis' },
    { term: 'NVC', full: 'National Visa Center', def: 'Part of the State Department. Collects fees, the DS-260 and documents after I-130 approval, then sends the case to London.', match: 'NVC' },
    { term: 'CEAC', full: 'Consular Electronic Application Center', def: 'The State Department website where you pay NVC fees, complete the DS-260, upload documents and check case status.', match: 'CEAC' },
    { term: 'AIS', full: 'Appointment and courier system', def: 'The London visa appointment site (ais.usvisa-info.com). You register your interview and choose how your passport comes back.', match: 'AIS' },
    { term: 'DOS', full: 'US Department of State', def: 'Runs NVC and the embassy. Decides the visa itself.', match: 'DOS', official: 'https://ohss.dhs.gov/glossary#department-of-state' },
    { term: 'CBP', full: 'US Customs and Border Protection', def: 'Inspects you at the port of entry. You become a permanent resident when a CBP officer admits you.', match: 'CBP', official: 'https://ohss.dhs.gov/glossary#cbp' },
    { term: 'IRS', full: 'Internal Revenue Service', def: 'The US tax authority. Issues the Tax Return Transcripts sponsors upload.', match: 'IRS' },
    { term: 'SSA', full: 'Social Security Administration', def: 'Issues Social Security numbers.', match: 'SSA' },
    { term: 'SSN', full: 'Social Security Number', def: 'The US identity number for work, tax and banking. Requested through the DS-260.', match: 'SSN' },
    { term: 'ACRO', full: 'ACRO Criminal Records Office', def: 'Issues the UK police certificate. Valid 12 months for the embassy.', match: 'ACRO' },
    { term: 'HMRC', full: 'HM Revenue & Customs', def: 'The UK tax authority.', match: 'HMRC' },
    { term: 'AILA', full: 'American Immigration Lawyers Association', def: 'Professional body for US immigration attorneys. Its directory lists lawyers by practice area.', match: 'AILA' },

    // Notices and statuses
    { term: 'NOA1', full: 'Notice of Action 1 (receipt notice)', def: 'USCIS confirms it received the I-130. Carries the receipt number and priority date.', match: 'NOA1' },
    { term: 'NOA2', full: 'Notice of Action 2 (approval notice)', def: 'USCIS approved the I-130. The case moves to NVC.', match: 'NOA2' },
    { term: 'RFE', full: 'Request for Evidence', def: 'USCIS asks for missing or weak evidence. The community also calls it an RFE when NVC rejects a document in CEAC.', match: 'RFE' },
    { term: 'NOID', full: 'Notice of Intent to Deny', def: 'USCIS says it plans to deny the petition and explains why. You can answer before it decides.', match: 'NOID' },
    { term: 'DQ', full: 'Documentarily Qualified', def: 'NVC has reviewed and accepted everything it needs. Sending your documents is not enough: DQ comes when NVC accepts them. The State Department also says documentarily complete. The case joins the London queue for an interview letter. "DQ\'d" means you reached it.', match: 'DQ' },
    { term: 'IL', full: 'Interview Letter', def: 'The email from National_Visa_Center@state.gov with your interview date.', match: 'IL' },
    { term: 'AP', full: 'Administrative processing', def: 'Further checks after a 221(g) refusal. CEAC can also show it for a few days after an approval, while the visa prints.', match: 'AP' },
    { term: 'PD', full: 'Priority date', def: 'The date USCIS received your I-130. Sets your place in the queue.', match: 'PD' },

    // Visa categories and routes
    { term: 'IR', full: 'Immediate Relative', def: 'Spouses, unmarried children under 21 and parents of US citizens. No annual cap.', match: 'IR', official: 'https://ohss.dhs.gov/glossary#immediate-relatives-of-us-citizen' },
    { term: 'CR1 / IR1', full: 'Conditional or 10-year resident spouse', def: 'CR1 if married under 2 years when you enter the US (2-year green card); IR1 if 2 years or more (10-year green card).', match: 'CR1' },
    { term: 'F categories', full: 'Family Preference (F1, F2A, F2B, F3, F4)', def: 'Capped categories. The priority date must be current on the Visa Bulletin before a visa can be issued.', official: 'https://ohss.dhs.gov/glossary#family-sponsored-preferences' },
    { term: 'F2A', full: 'Spouses and children under 21 of permanent residents', def: 'A capped family category, so the case waits for its priority date on the Visa Bulletin. Becomes an immediate relative case if the petitioner naturalizes.', match: 'F2A' },
    { term: 'F2B', full: 'Unmarried sons and daughters, 21 or older, of permanent residents', def: 'A capped family category, usually with a wait of several years. Moves to F1 if the petitioner naturalizes.', match: 'F2B' },

    // Visa Bulletin
    { term: 'Visa Bulletin', full: '', def: 'The State Department\'s monthly list of cut-off dates for each capped category and country. A case moves forward when its priority date is earlier than the date shown.' },
    { term: 'FAD', full: 'Final Action Date', def: 'The Visa Bulletin chart that decides when a visa can be issued. The case can be scheduled for an interview once the priority date is earlier than this date.', match: 'FAD' },
    { term: 'DFF', full: 'Dates for Filing', def: 'The earlier Visa Bulletin chart. Once the priority date is earlier than this date, NVC invites you to pay fees and submit documents.', match: 'DFF' },
    { term: 'Current', full: 'Shown as "C"', def: 'No waiting line in that chart this month: any priority date qualifies. "My PD is current" means the priority date is earlier than the cut-off date.', cased: true },
    { term: 'Retrogression', full: '', def: 'When a Visa Bulletin date moves backwards because demand is higher than the visas left. A case that was current can fall behind again.' },
    { term: 'Chargeability', full: '', def: 'The country a visa counts against, normally the beneficiary\'s country of birth. Decides which Visa Bulletin column applies.' },
    { term: 'ROW', full: 'Rest of world', def: 'Forum name for the Visa Bulletin column "All Chargeability Areas Except Those Listed". Used by everyone not born in mainland China, India, Mexico or the Philippines, including the UK.', match: 'ROW' },
    { term: 'LPR', full: 'Lawful permanent resident', def: 'A green card holder.', match: 'LPR', official: 'https://ohss.dhs.gov/glossary#LPR' },
    { term: 'AOS', full: 'Adjustment of Status', def: 'Getting a green card from inside the US. This site covers the other route, consular processing through London.', match: 'AOS', official: 'https://ohss.dhs.gov/glossary#adjustment-of-status' },
    { term: 'DCF', full: 'Direct Consular Filing', def: 'Filing the I-130 at an embassy instead of USCIS, for a US citizen living abroad in exceptional cases. The I-130 page sums up the London criteria; this site does not support DCF cases.', match: 'DCF' },
    { term: 'CRBA', full: 'Consular Report of Birth Abroad', def: 'Proof that a child born abroad was a US citizen at birth. Replaces an immigrant visa for that child.', match: 'CRBA' },

    // Reading the data
    { term: 'Median', full: '', def: 'The middle wait: half of the cases took less time and half took longer. The data pages use medians, not averages, so a few very long cases do not pull the figure up.' },
    { term: 'Middle half', full: '', def: 'The range the middle 50% of cases fall in, leaving out the quickest quarter and the slowest quarter.' },
    { term: 'Fiscal year', full: 'FY', def: 'The US government year, 1 October to 30 September. Fiscal year 2026 began on 1 October 2025.' },

    // People and community terms
    { term: 'Petitioner', full: '', def: 'The US citizen or permanent resident who files the I-130.' },
    { term: 'Beneficiary', full: '', def: 'The family member immigrating to the US.' },
    { term: 'Joint sponsor', full: '', def: 'A second US citizen or permanent resident who files their own I-864 when the petitioner\'s income is not enough.' },
    { term: 'IL drop', full: 'Interview letter drop', def: 'What members call a group of interview letters London sends out at once.' },
    { term: 'The line', full: '', def: 'The oldest priority date USCIS is still deciding. Cases behind it wait their turn.' },
    { term: 'Wet signature', full: '', def: 'Signed by hand in ink, then scanned. The I-864 needs one.' },
    { term: 'Tax return transcript', full: '', def: 'An IRS summary of a filed tax return. London expects one for every sponsor.' },
    { term: 'Public charge', full: '', def: 'Whether the officer thinks you are likely to depend on government support. Weighed at the interview.', link: '/public-charge' },
  ];

  const CSS = `
    .glossary__row--target { background:#fef3c7; box-shadow:0 0 0 0.5rem #fef3c7; border-radius:2px; }
    .glossary__row { scroll-margin-top:5rem; }
    .glossary { margin:1.25rem 0 1.75rem; border:1px solid #e2e8f0; border-radius:var(--radius-md, 0.375rem); background:#ffffff; overflow:hidden; font-size:0.86rem; line-height:1.55; }
    .glossary summary { cursor:pointer; padding:0.8rem 1.1rem; font-weight:700; color:#1e293b; list-style:none; }
    .glossary summary::-webkit-details-marker { display:none; }
    .glossary summary::before { content:"\\25B8"; display:inline-block; margin-right:0.5rem; transition:transform .15s; }
    .glossary[open] summary::before { transform:rotate(90deg); }
    .glossary__list { margin:0; padding:0; list-style:none; border-top:1px solid #e2e8f0; }
    .glossary__row { display:grid; grid-template-columns:10rem 1fr; gap:0.25rem 1rem; padding:0.6rem 1.1rem; border-bottom:1px solid #e2e8f0; }
    .glossary__row:last-child { border-bottom:none; }
    .glossary__term { font-weight:700; color:#0f172a; }
    .glossary__full { display:block; font-weight:600; color:#475569; }
    .glossary__body { margin:0; color:#0f172a; }
    .glossary__form { white-space:nowrap; }
    .glossary a { color:#1e293b; font-weight:600; }
    .glossary__more { padding:0.6rem 1.1rem; margin:0; border-top:1px solid #e2e8f0; }
    abbr.gl-abbr { text-decoration:underline dotted; text-underline-offset:2px; cursor:help; }
    @media (max-width:600px) { .glossary__row { grid-template-columns:1fr; } }
    @media print { .glossary summary::before { content:none; } }`;

  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // Word-ish boundaries that also treat "-" as part of a form number,
  // so I-130 does not match inside I-130A.
  const pattern = t => new RegExp('(^|[^A-Za-z0-9-])(' + esc(t.match) + ')(?![A-Za-z0-9-])');

  const SKIP = new Set(['A', 'ABBR', 'BUTTON', 'SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'SELECT', 'OPTION', 'CODE', 'PRE', 'SUMMARY', 'H1', 'TITLE', 'LABEL']);

  function textNodes(root) {
    const out = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(n) {
        for (let el = n.parentElement; el && el !== root; el = el.parentElement) {
          if (SKIP.has(el.tagName) || el.hasAttribute('data-no-glossary') || el.classList.contains('glossary') || el.classList.contains('sidebar') || el.classList.contains('breadcrumb') || el.classList.contains('av-chart') || el.namespaceURI === 'http://www.w3.org/2000/svg') return NodeFilter.FILTER_REJECT;
        }
        return n.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    while (walker.nextNode()) out.push(walker.currentNode);
    return out;
  }

  // For each term, wrap its first occurrence in <main>. Text nodes inside
  // an <abbr> are skipped, so a fresh walk per term sees the current DOM.
  function markFirstUses(root) {
    TERMS.filter(t => t.match && t.full).forEach(t => {
      const re = pattern(t);
      for (const node of textNodes(root)) {
        const m = re.exec(node.nodeValue);
        if (!m) continue;
        const target = node.splitText(m.index + m[1].length);
        target.splitText(t.match.length);
        const abbr = document.createElement('abbr');
        abbr.className = 'gl-abbr';
        abbr.title = t.full;
        abbr.textContent = t.match;
        target.parentNode.replaceChild(abbr, target);
        return;
      }
    });
  }

  // Anchor for one term on the full /glossary page, e.g. term-dq. Site
  // search links here; scripts/build-search.mjs builds the same slug.
  function slug(t) {
    return 'term-' + t.term.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  // Keeps a form name such as DS-260 on one line.
  const keepForms = s => s.replace(/\b[A-Z]{1,3}-\d+[A-Z]?s?\b/g, '<span class="glossary__form">$&</span>');

  function row(t, withId) {
    const full = t.full ? `<span class="glossary__full">${keepForms(t.full)}</span>` : '';
    const link = (t.link ? ` <a href="${t.link}">More</a>` : '') +
      (t.official ? ` <a href="${t.official}" target="_blank" rel="noopener noreferrer">DHS definition</a>` : '');
    const id = withId ? ` id="${slug(t)}"` : '';
    return `<li class="glossary__row"${id}><div class="glossary__term">${keepForms(t.term)}${full}</div><p class="glossary__body">${keepForms(t.def)}${link}</p></li>`;
  }

  function termsOnPage(root) {
    const text = root.textContent;
    return TERMS.filter(t => {
      if (t.match) return pattern(t).test(text);
      // cased: a term that is also an everyday word ("Current") counts only with its capital.
      return new RegExp('\\b' + esc(t.term) + '\\b', t.cased ? '' : 'i').test(text);
    });
  }

  // Alphabetical, ignoring case and a leading "The", with numbers first
  // ("221(g)" before "ACRO"). The /glossary page and each "Terms on this
  // page" list both use this order.
  const sortName = t => t.term.replace(/^the\s+/i, '');
  function byName(a, b) {
    return sortName(a).localeCompare(sortName(b), 'en', { sensitivity: 'base', numeric: true });
  }

  function render() {
    if (!document.getElementById('glossary-css')) {
      const st = document.createElement('style');
      st.id = 'glossary-css';
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    const main = document.querySelector('main') || document.body;
    const onPage = termsOnPage(main);

    document.querySelectorAll('[data-glossary]').forEach(el => {
      const all = el.getAttribute('data-glossary') === 'all';
      const list = (all ? TERMS : onPage).slice().sort(byName);
      if (!list.length) { el.remove(); return; }
      if (all) {
        el.outerHTML = `<div class="glossary" style="padding:0"><ul class="glossary__list" style="border-top:none">${list.map(t => row(t, true)).join('')}</ul></div>`;
      } else {
        el.outerHTML = `<details class="glossary"><summary>Terms on this page (${list.length})</summary><ul class="glossary__list">${list.map(t => row(t)).join('')}</ul><p class="glossary__more"><a href="/glossary">Full glossary</a></p></details>`;
      }
    });

    markFirstUses(main);

    // The list renders after load, so the browser's own jump to
    // /glossary#term-... has already missed. Do it now.
    const target = window.location.hash.startsWith('#term-') &&
      document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
    if (target) {
      target.classList.add('glossary__row--target');
      target.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { TERMS, byName };
  if (typeof document === 'undefined') return;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', render);
  } else {
    render();
  }
})();
