/*
   American Visa Guide: section sidebar ("In this section")
   One list of links per section, shared by every page in it. Styles live in
   /css/section-nav.css.

   Usage, in the page <head>:
     <link rel="stylesheet" href="/css/section-nav.css?v=...">
     <script src="/js/section-nav.js?v=..." data-section="interview" defer></script>

   Renders twice from the same list:
   - wide screens: a fixed rail on the left (same look as the guide sidebar);
   - narrower screens: an "In this section" fold-out under the breadcrumb.
   CSS shows one or the other. The current page is marked with aria-current.

   Stage pages (<body class="has-snav has-srail">) work the other way round,
   like a standard article: text on the left and a rail on the right
   with "On this page" and "Related tools". The section list stays in the
   "In this section" fold-out at every width.
 */

(function () {
  'use strict';

  /* Each group: an optional heading and its links. `sub: true` indents a
     link under the one before it ("only if this applies"). An entry with
     `group` instead of `href` is a small label that sorts a long list into
     kinds; the indented links under it belong to it. */
  const SECTIONS = {
    guide: {
      label: 'Guide',
      groups: [
        {
          links: [
            { href: '/guide', text: 'Guide overview' },
          ],
        },
        {
          heading: 'Stages',
          route: true,
          links: [
            { href: '/guide/i130', text: '1: USCIS / I-130' },
            { href: '/guide/i130/evidence', text: 'Evidence for your I-130', sub: true },
            { href: '/guide/i130/filing', text: 'Filing the I-130', sub: true },
            { href: '/guide/i130/while-you-wait', text: 'While USCIS reviews it', sub: true },
            { href: '/guide/i130/rfe', text: 'If you get an RFE', sub: true },
            { href: '/guide/i130/petitioner-interview', text: 'Petitioner interview', sub: true },
            { href: '/guide/i130/mistakes-and-denials', text: 'Mistakes and denials', sub: true },
            { href: '/guide/delayed-i130', text: 'If your I-130 is delayed', sub: true },
            { href: '/guide/crba', text: 'If your child is a US citizen (CRBA)', sub: true },
            { href: '/guide/nvc', text: '2: National Visa Center (NVC)' },
            { href: '/guide/nvc/financial', text: 'Steps 4 and 5: I-864 and finances', sub: true },
            { href: '/guide/nvc/documents', text: 'Steps 6 to 9: DS-260 and documents', sub: true },
            { href: '/guide/nvc/dq', text: 'Step 10: DQ', sub: true },
            { href: '/guide/waiting', text: '3: Waiting for the interview letter' },
            { href: '/guide/interview-letter', text: '4: Interview letter (IL) received' },
            { href: '/guide/medical', text: '5: Medical exam' },
            { href: '/guide/interview', text: '6: Embassy interview' },
            { href: '/guide/interview/prepare', text: 'Prepare for your interview', sub: true },
            { href: '/guide/interview/questions', text: 'Interview questions', sub: true },
            { href: '/guide/interview/on-the-day', text: 'On the day', sub: true },
            { href: '/guide/interview/experiences', text: 'Community interview accounts', sub: true },
            { href: '/guide/interview/reinterview', text: 'Called back to interview', sub: true },
            { href: '/guide/after-interview', text: '7: After the interview' },
            { href: '/guide/after-interview/221g', text: 'Handed a 221(g)', sub: true },
            { href: '/guide/after-interview/administrative-processing', text: 'Administrative processing', sub: true },
            { href: '/guide/before-you-leave', text: '8: Before you leave the UK' },
            { href: '/guide/us-entry', text: '9: US entry' },
            { href: '/life', text: 'Life in the USA →' },
          ],
        },
        {
          heading: 'Related',
          links: [
            { href: '/interview', text: 'Interview: start here' },
            { href: '/guide/domicile', text: 'Petitioner domicile' },
            { href: '/public-charge', text: 'Public charge' },
            { href: '/tools', text: 'Tools' },
            { href: '/glossary', text: 'Glossary' },
            { href: '/about#resources', text: 'Official resources' },
          ],
        },
      ],
    },
    naturalization: {
      label: 'Naturalization',
      groups: [
        {
          links: [
            { href: '/naturalization', text: 'Naturalization overview' },
          ],
        },
        {
          heading: 'Steps',
          route: true,
          links: [
            { href: '/naturalization/paths', text: 'Start: Which path are you on?' },
            { href: '/naturalization/eligibility', text: '1: Check if you can apply' },
            { href: '/naturalization/good-moral-character', text: '2: Good moral character' },
            { href: '/naturalization/file-n400', text: '3: Fill in and file Form N-400' },
            { href: '/naturalization/biometrics', text: '4: Biometrics' },
            { href: '/naturalization/test', text: '5: English and civics test' },
            { href: '/naturalization/english-test', text: 'English test practice', sub: true },
            { href: '/naturalization/interview', text: '6: Interview' },
            { href: '/naturalization/oath', text: '7: Oath ceremony' },
            { href: '/naturalization/after-citizenship', text: '8: After you become a citizen' },
          ],
        },
        {
          heading: 'Tools and help',
          links: [
            { href: '/naturalization/when-can-i-apply', text: 'When can I apply? (calculator)' },
            { href: '/naturalization/delays-and-denials', text: 'Delays, denials and your options' },
            { href: '/naturalization/checklist', text: 'N-400 checklist' },
            { href: '/naturalization/test#flashcards', text: 'Civics flashcards' },
          ],
        },
      ],
    },
    // Same groups, order and names as the Tools page (/tools), so a tool page
    // shows the other tools for its stage. Tools that live in another section
    // (interview, public charge, naturalization) are listed here too.
    tools: {
      label: 'Tools',
      groups: [
        {
          links: [
            { href: '/tools', text: 'All tools, by stage' },
          ],
        },
        {
          heading: 'Every stage',
          links: [
            { href: '/tools/master-checklist', text: 'Master checklist' },
            { href: '/tools/workbook', text: 'Master workbook' },
          ],
        },
        {
          heading: 'Stage 1: I-130',
          links: [
            { href: '/tools/checklist-i130', text: 'I-130 pre-submission checklist' },
            { href: '/tools/relationship-evidence', text: 'Relationship evidence template' },
            { href: '/tools/case-data-reader', text: 'myUSCIS case data reader' },
          ],
        },
        {
          heading: 'Stage 1: Evidence examples',
          links: [
            { group: 'Spouses' },
            { href: '/tools/relationship-evidence/example', text: 'Spouse of a US citizen (CR1, IR1)', sub: true },
            { href: '/tools/relationship-evidence/permanent-resident-spouse-example', text: 'Spouse of a permanent resident (F2A)', sub: true },
            { group: 'Children' },
            { href: '/tools/relationship-evidence/parent-child-example', text: 'Child of unmarried parents', sub: true },
            { href: '/tools/relationship-evidence/stepchild-example', text: 'Stepchild', sub: true },
            { href: '/tools/relationship-evidence/adopted-child-example', text: 'Adopted child', sub: true },
            { href: '/tools/relationship-evidence/unmarried-son-daughter-example', text: 'Unmarried son or daughter (F1)', sub: true },
            { href: '/tools/relationship-evidence/married-son-daughter-example', text: 'Married son or daughter (F3)', sub: true },
            { group: 'Parents and siblings' },
            { href: '/tools/relationship-evidence/parent-example', text: 'Parent (IR5)', sub: true },
            { href: '/tools/relationship-evidence/sibling-example', text: 'Brother or sister (F4)', sub: true },
          ],
        },
        {
          heading: 'Stage 2: NVC',
          links: [
            { href: '/tools/checklist-nvc', text: 'NVC document checklist' },
            { href: '/tools/i864-household', text: 'I-864 household decision tree' },
            { href: '/tools/worksheet-i864', text: 'I-864 Affidavit of Support worksheet' },
            { href: '/tools/worksheet-ds260', text: 'DS-260 preparation worksheet' },
          ],
        },
        {
          heading: 'Stage 5: Medical exam',
          links: [
            { href: '/tools/checklist-medical', text: 'Medical day checklist' },
          ],
        },
        {
          heading: 'Stage 6: Embassy interview',
          links: [
            { href: '/tools/checklist-binder', text: 'Interview binder layout' },
            { href: '/tools/checklist-interview', text: 'Interview day checklist' },
            { href: '/interview/day-sheet', text: 'Interview-day sheet' },
            { href: '/public-charge/statement', text: 'Public charge statement builder' },
            { href: '/interview/questions', text: 'Interview question bank' },
            { href: '/interview/dates', text: 'Interview date checker' },
            { href: '/interview/templates', text: 'Interview email templates' },
          ],
        },
        {
          heading: 'Stage 7: After the interview',
          links: [
            { href: '/interview/221g/green-sheet', text: 'Green sheet triage' },
            { href: '/interview/221g/history-worksheet', text: '15-year history worksheet' },
          ],
        },
        {
          heading: 'Naturalization',
          links: [
            { href: '/naturalization/checklist', text: 'N-400 checklist' },
            { href: '/naturalization/test#flashcards', text: 'Civics flashcards' },
            { href: '/naturalization/english-test', text: 'English test practice' },
          ],
        },
      ],
    },
    'public-charge': {
      label: 'Public charge',
      groups: [
        {
          links: [
            { href: '/public-charge', text: 'Overview: what you must prove' },
            { href: '/public-charge/statement', text: 'Statement builder' },
          ],
        },
        {
          heading: 'Prepare',
          links: [
            { href: '/public-charge/evidence', text: 'The evidence pack' },
            { href: '/public-charge/questions', text: 'Questions to rehearse' },
            { href: '/public-charge/sponsors', text: 'Sponsors and the I-864' },
            { href: '/public-charge/children-and-parents', text: 'Children and parents (IR2, IR5)' },
            { href: '/public-charge/template', text: 'Statement template' },
          ],
        },
        {
          heading: 'After, and background',
          links: [
            { href: '/public-charge/refused', text: 'If refused under 212(a)(4)' },
            { href: '/public-charge/sources', text: 'What is confirmed, and sources' },
          ],
        },
        {
          heading: 'Where it fits',
          links: [
            { href: '/guide/nvc', text: 'Stage 2: NVC (the I-864)' },
            { href: '/guide/interview', text: 'Stage 6: Embassy interview' },
            { href: '/interview', text: 'Interview: start here' },
          ],
        },
      ],
    },
    data: {
      label: 'Data',
      groups: [
        {
          links: [
            { href: '/data', text: 'Data overview' },
            { href: '/data/dashboard', text: 'Every chart on one page' },
            { href: '/data/how-long', text: 'How long will it take?' },
          ],
        },
        {
          heading: 'From members',
          links: [
            { href: '/data/interview-letters', text: 'Interview letters' },
            { href: '/data/wait-times', text: 'Wait times and calculator' },
            { href: '/data/interviews', text: 'Interviews and passports' },
            { href: '/data/escalations', text: 'I-130 escalations and outcomes' },
          ],
        },
        {
          heading: 'From official reports',
          links: [
            { href: '/data/i130-us', text: 'I-130s across the US' },
            { href: '/data/family-visas', text: 'London and worldwide family visa data' },
            { href: '/data/tracker-vs-uscis', text: "Do members' waits match USCIS?" },
            { href: '/data/uk-born', text: 'UK-born green card holders and new citizens' },
          ],
        },
        {
          links: [
            { href: 'https://forms.fillout.com/t/dTRqnkx9uxus', text: 'Share your timeline' },
            { href: '/data/methodology', text: 'How the data works' },
          ],
        },
      ],
    },
    interview: {
      label: 'Interview',
      groups: [
        {
          links: [
            { href: '/interview', text: 'Start here: your situation' },
          ],
        },
        {
          heading: 'Prepare',
          links: [
            { href: '/guide/interview', text: 'Stage 6: Embassy interview' },
            { href: '/public-charge', text: 'Public charge' },
            { href: '/public-charge/statement', text: 'Statement builder', sub: true },
            { href: '/interview/questions', text: 'Question bank' },
            { href: '/tools/checklist-interview', text: 'Interview day checklist' },
            { href: '/interview/day-sheet', text: 'Interview-day sheet' },
            { href: '/interview/dates', text: 'Date checker' },
            { href: '/interview/templates', text: 'Email templates' },
          ],
        },
        {
          heading: '221(g) and called back',
          links: [
            { href: '/guide/interview/prepare#prevent', text: 'Avoiding a 221(g)' },
            { href: '/guide/after-interview/221g', text: 'Handed a 221(g)' },
            { href: '/interview/221g/green-sheet', text: 'Green sheet triage', sub: true },
            { href: '/guide/after-interview/administrative-processing', text: 'Administrative processing', sub: true },
            { href: '/interview/221g/history-worksheet', text: '15-year history worksheet', sub: true },
            { href: '/guide/domicile', text: 'Petitioner domicile', sub: true },
            { href: '/guide/interview/reinterview', text: 'Called back: re-interview' },
          ],
        },
        {
          heading: 'After the interview',
          links: [
            { href: '/guide/after-interview', text: 'Stage 7: After the interview' },
            { href: '/interview/visa-pause', text: 'Visa pause ruling' },
          ],
        },
      ],
    },
  };

  /* Related tools: a short list of tools at the bottom of each page, so you
     can reach the checklist or worksheet for the step you just read about
     without going back to /tools. TOOLS holds each tool's name and one line;
     RELATED_TOOLS lists, per page, the tools to show, most useful first.
     A page never lists itself. */
  const TOOLS = {
    '/tools/master-checklist': { title: 'Master checklist', desc: 'Every document for every stage in one table.' },
    '/tools/workbook': { title: 'Master workbook', desc: 'Tasks, documents, costs and shipping in one spreadsheet.' },
    '/tools/checklist-i130': { title: 'I-130 pre-submission checklist', desc: 'Check the petition before you file it.' },
    '/tools/relationship-evidence': { title: 'Relationship evidence template', desc: 'Lay out photos, messages and call logs with captions.' },
    '/tools/relationship-evidence/example': { title: 'Relationship evidence example', desc: 'A finished evidence pack for a fictional couple.' },
    '/tools/case-data-reader': { title: 'myUSCIS case data reader', desc: 'See which office has your I-130 and what each event code means.' },
    '/tools/checklist-nvc': { title: 'NVC document checklist', desc: 'Everything to upload to CEAC, in order.' },
    '/tools/i864-household': { title: 'I-864 household decision tree', desc: 'Work out household size and whether you need a joint sponsor.' },
    '/tools/worksheet-i864': { title: 'I-864 Affidavit of Support worksheet', desc: 'Draft the I-864 answers before you fill in the form.' },
    '/tools/worksheet-ds260': { title: 'DS-260 preparation worksheet', desc: 'Plan your DS-260 answers offline before CEAC times out.' },
    '/tools/checklist-medical': { title: 'Medical day checklist', desc: 'What to bring to VisaMedicals and what happens there.' },
    '/tools/checklist-binder': { title: 'Interview binder layout', desc: 'What goes in each section of your document folder.' },
    '/tools/checklist-interview': { title: 'Interview day checklist', desc: 'Final checks and what to bring in the last week.' },
    '/interview/day-sheet': { title: 'Interview-day sheet', desc: 'One printable page for the night before.' },
    '/interview/questions': { title: 'Interview question bank', desc: 'Questions members were asked at London, with flashcards.' },
    '/interview/dates': { title: 'Interview date checker', desc: 'Your statement deadline and last day to enter the US.' },
    '/interview/templates': { title: 'Interview email templates', desc: 'Emails for reschedules, CEAC uploads and 221(g) responses.' },
    '/interview/221g/green-sheet': { title: 'Green sheet triage', desc: 'Tick your 221(g) boxes and get a to-do list and deadline.' },
    '/interview/221g/history-worksheet': { title: '15-year history worksheet', desc: 'Travel, address, work and education history, checked against your DS-260.' },
    '/public-charge/statement': { title: 'Public charge statement builder', desc: 'Answer the questions and get the finished statement and email.' },
    '/public-charge/template': { title: 'Public charge statement template', desc: 'The email that sends your statement to the embassy.' },
    '/data/how-long': { title: 'How long will it take?', desc: 'Estimate your timeline from members’ reported waits.' },
    '/naturalization/when-can-i-apply': { title: 'When can I apply? calculator', desc: 'Your earliest N-400 filing date from your green card date.' },
    '/naturalization/checklist': { title: 'N-400 checklist', desc: 'Every step from deciding to file to the oath, with tick boxes.' },
    '/naturalization/test#flashcards': { title: 'Civics test flashcards', desc: 'All 128 questions and answers of the 2025 civics test.' },
    '/naturalization/english-test': { title: 'English test practice', desc: 'The USCIS reading and writing vocabulary.' },
  };

  const RELATED_TOOLS = {
    // Guide
    '/guide': ['/tools/master-checklist', '/tools/workbook', '/data/how-long', '/tools/checklist-binder'],
    '/guide/i130': ['/tools/checklist-i130', '/tools/relationship-evidence', '/tools/relationship-evidence/example', '/tools/case-data-reader'],
    '/guide/i130/rfe': ['/tools/relationship-evidence', '/tools/relationship-evidence/example', '/tools/case-data-reader', '/tools/checklist-i130'],
    '/guide/i130/evidence': ['/tools/relationship-evidence', '/tools/relationship-evidence/example', '/tools/checklist-i130'],
    '/guide/i130/filing': ['/tools/checklist-i130', '/tools/relationship-evidence'],
    '/guide/i130/while-you-wait': ['/tools/case-data-reader', '/data/how-long'],
    '/guide/i130/petitioner-interview': ['/tools/relationship-evidence', '/tools/case-data-reader'],
    '/guide/i130/mistakes-and-denials': ['/tools/case-data-reader', '/tools/checklist-i130'],
    '/guide/nvc/financial': ['/tools/i864-household', '/tools/worksheet-i864', '/tools/checklist-nvc', '/public-charge/statement'],
    '/guide/nvc/documents': ['/tools/worksheet-ds260', '/tools/checklist-nvc'],
    '/guide/nvc/dq': ['/data/how-long', '/tools/checklist-nvc'],
    '/guide/delayed-i130': ['/tools/case-data-reader', '/data/how-long', '/tools/checklist-i130'],
    '/guide/delayed-i130/mandamus': ['/tools/case-data-reader', '/data/how-long'],
    '/guide/crba': ['/tools/master-checklist', '/tools/checklist-binder', '/tools/workbook'],
    '/guide/nvc': ['/tools/checklist-nvc', '/tools/i864-household', '/tools/worksheet-i864', '/tools/worksheet-ds260', '/public-charge/statement'],
    '/guide/waiting': ['/data/how-long', '/tools/checklist-binder', '/public-charge/statement', '/tools/master-checklist'],
    '/guide/interview-letter': ['/tools/checklist-medical', '/interview/dates', '/tools/checklist-binder', '/public-charge/statement'],
    '/guide/medical': ['/tools/checklist-medical', '/interview/dates', '/tools/checklist-binder'],
    '/guide/interview': ['/tools/checklist-binder', '/tools/checklist-interview', '/interview/day-sheet', '/interview/questions', '/public-charge/statement', '/interview/templates'],
    '/guide/interview/prepare': ['/interview/dates', '/tools/checklist-binder', '/public-charge/statement', '/interview/221g/history-worksheet'],
    '/guide/interview/questions': ['/interview/questions', '/public-charge/statement', '/tools/relationship-evidence'],
    '/guide/interview/on-the-day': ['/interview/day-sheet', '/tools/checklist-interview', '/tools/checklist-binder'],
    '/guide/interview/experiences': ['/interview/questions', '/interview/day-sheet', '/tools/checklist-interview'],
    '/guide/after-interview': ['/interview/221g/green-sheet', '/interview/221g/history-worksheet', '/interview/templates', '/interview/dates'],
    '/guide/before-you-leave': ['/tools/workbook', '/interview/dates', '/tools/master-checklist'],
    '/guide/us-entry': ['/tools/workbook', '/interview/dates', '/naturalization/when-can-i-apply'],

    // Interview
    '/interview': ['/tools/checklist-interview', '/interview/day-sheet', '/interview/questions', '/interview/dates', '/interview/templates', '/public-charge/statement'],
    '/guide/after-interview/221g': ['/interview/221g/green-sheet', '/interview/templates', '/interview/221g/history-worksheet', '/interview/dates'],
    '/guide/after-interview/administrative-processing': ['/interview/221g/history-worksheet', '/interview/templates', '/interview/221g/green-sheet'],
    '/guide/domicile': ['/interview/221g/green-sheet', '/interview/templates', '/tools/worksheet-i864'],
    '/interview/221g/green-sheet': ['/interview/221g/history-worksheet', '/interview/templates', '/tools/worksheet-i864'],
    '/interview/221g/history-worksheet': ['/interview/221g/green-sheet', '/tools/worksheet-ds260', '/interview/templates'],
    '/interview/dates': ['/interview/day-sheet', '/tools/checklist-interview', '/interview/templates'],
    '/interview/day-sheet': ['/tools/checklist-interview', '/tools/checklist-binder', '/interview/dates'],
    '/interview/questions': ['/public-charge/statement', '/tools/relationship-evidence', '/tools/checklist-interview', '/interview/day-sheet'],
    '/guide/interview/reinterview': ['/interview/questions', '/interview/templates', '/tools/checklist-binder', '/public-charge/statement'],
    '/interview/templates': ['/interview/dates', '/interview/221g/green-sheet', '/tools/checklist-interview'],
    '/interview/visa-pause': ['/interview/dates', '/interview/templates', '/interview/221g/green-sheet'],

    // Public charge
    '/public-charge': ['/public-charge/statement', '/public-charge/template', '/tools/i864-household', '/tools/worksheet-i864'],
    '/public-charge/statement': ['/public-charge/template', '/tools/worksheet-i864', '/tools/checklist-binder'],
    '/public-charge/template': ['/public-charge/statement', '/tools/worksheet-i864', '/interview/dates'],
    '/public-charge/evidence': ['/public-charge/statement', '/tools/checklist-binder', '/tools/worksheet-i864'],
    '/public-charge/questions': ['/interview/questions', '/public-charge/statement', '/interview/day-sheet'],
    '/public-charge/sponsors': ['/tools/i864-household', '/tools/worksheet-i864', '/public-charge/statement'],
    '/public-charge/children-and-parents': ['/tools/i864-household', '/tools/worksheet-i864', '/public-charge/statement'],
    '/public-charge/refused': ['/interview/221g/green-sheet', '/interview/templates', '/public-charge/statement'],
    '/public-charge/sources': ['/public-charge/statement', '/tools/i864-household'],

    // Naturalization
    '/naturalization': ['/naturalization/when-can-i-apply', '/naturalization/checklist', '/naturalization/test#flashcards', '/naturalization/english-test'],
    '/naturalization/paths': ['/naturalization/when-can-i-apply', '/naturalization/checklist'],
    '/naturalization/eligibility': ['/naturalization/when-can-i-apply', '/naturalization/checklist'],
    '/naturalization/good-moral-character': ['/naturalization/checklist', '/naturalization/when-can-i-apply'],
    '/naturalization/file-n400': ['/naturalization/checklist', '/naturalization/when-can-i-apply'],
    '/naturalization/biometrics': ['/naturalization/checklist', '/naturalization/test#flashcards'],
    '/naturalization/test': ['/naturalization/english-test', '/naturalization/checklist'],
    '/naturalization/english-test': ['/naturalization/test#flashcards', '/naturalization/checklist'],
    '/naturalization/interview': ['/naturalization/test#flashcards', '/naturalization/english-test', '/naturalization/checklist'],
    '/naturalization/oath': ['/naturalization/checklist'],
    '/naturalization/after-citizenship': ['/naturalization/checklist'],
    '/naturalization/when-can-i-apply': ['/naturalization/checklist', '/naturalization/test#flashcards'],
    '/naturalization/delays-and-denials': ['/naturalization/checklist', '/naturalization/when-can-i-apply'],
    '/naturalization/checklist': ['/naturalization/when-can-i-apply', '/naturalization/test#flashcards', '/naturalization/english-test'],
  };

  // Node (tests): hand over the lists and stop before touching the DOM.
  if (typeof document === 'undefined') {
    if (typeof module !== 'undefined' && module.exports) module.exports = { SECTIONS, TOOLS, RELATED_TOOLS };
    return;
  }

  const script = document.currentScript;
  const key = script && script.dataset.section;

  function clean(path) {
    return path.replace(/\.html$/, '').replace(/\/+$/, '') || '/';
  }

  /* A `route: true` group draws its numbered links as stops on one line,
     like the homepage list: "2: NVC" shows a stop marker, the number in the
     wordmark serif and the title. Links indented under a stop sit on the
     line without a marker. */
  const NUMBERED = /^(\d+): (.+)$/;

  function listHTML(section, here) {
    return section.groups.map(function (group) {
      const stops = group.route
        ? group.links.map(function (l, i) { return NUMBERED.test(l.text || '') ? i : -1; })
          .filter(function (i) { return i > -1; })
        : [];
      const first = stops[0];
      const last = stops[stops.length - 1];
      const items = group.links.map(function (link, i) {
        if (link.group) return '<li class="snav-group">' + link.group + '</li>';
        const isCurrent = clean(link.href) === here;
        const current = isCurrent ? ' aria-current="page"' : '';
        const classes = [];
        if (link.sub) classes.push('snav-sub');
        let text = link.text;
        const m = group.route && NUMBERED.exec(link.text);
        if (m) {
          classes.push('snav-stop');
          if (i === first) classes.push('snav-stop--first');
          if (i === last) classes.push('snav-stop--last');
          if (isCurrent) classes.push('snav-stop--current');
          text = '<span class="snav-n"><span class="snav-sr">Stage </span>' + m[1] + '</span>' +
            '<span class="snav-t">' + m[2] + '</span>';
        } else if (group.route && i > first && i < last) {
          classes.push('snav-online');
        }
        const cls = classes.length ? ' class="' + classes.join(' ') + '"' : '';
        return '<li' + cls + '><a href="' + link.href + '"' + current + '>' + text + '</a></li>';
      }).join('');
      const heading = group.heading
        ? '<p class="snav-heading">' + group.heading + '</p>'
        : '';
      const listCls = group.route ? 'snav-list snav-route' : 'snav-list';
      return heading + '<ul class="' + listCls + '" role="list">' + items + '</ul>';
    }).join('');
  }

  function mount() {
    const section = SECTIONS[key];
    if (!section) return;
    if (document.querySelector('.snav-rail')) return;

    const here = clean(window.location.pathname);
    const list = listHTML(section, here);
    const label = section.label;

    if (document.body.classList.contains('has-srail')) {
      mountFold(list, label);
      mountPageRail(here);
      return;
    }

    // Wide screens: fixed rail
    const rail = document.createElement('nav');
    rail.className = 'snav-rail';
    rail.setAttribute('aria-label', label + ' section');
    rail.innerHTML = '<p class="snav-label">' + label + '</p>' + list;
    document.body.appendChild(rail);
    document.body.classList.add('has-snav');

    // On short screens the rail scrolls; start it with the current page in
    // view. Only the rail scrolls, never the page.
    const current = rail.querySelector('[aria-current="page"]');
    if (current && rail.scrollHeight > rail.clientHeight) {
      rail.scrollTop = current.offsetTop - rail.clientHeight / 2;
    }

    // Get out of the footer's way. As the footer rises, the rail gets shorter
    // (its list scrolls) so it always ends above the footer; once there is
    // too little room left to be useful it hides, and it comes back on the
    // way up. The footer comes from nav.js, so look it up when needed. Scroll
    // events already arrive at most once a frame, so no extra throttling.
    const FOOTER_GAP = 24;   // space kept between rail and footer
    const MIN_RAIL = 200;    // shorter than this, the rail hides
    // Start level with the breadcrumb, below the site banner and the
    // sticky header, then stay put under the header once the page scrolls.
    const sticky = parseFloat(getComputedStyle(document.documentElement)
      .getPropertyValue('--sticky-offset')) || 64;
    const startAt = document.querySelector('.avg-crumbs') ||
      document.querySelector('main');
    function place() {
      if (!startAt) return;
      const top = Math.max(sticky + 24, startAt.getBoundingClientRect().top);
      rail.style.top = Math.round(top) + 'px';
    }
    function clearFooter() {
      const railTop = rail.getBoundingClientRect().top;
      // Keep the same gap at the bottom of the window, wherever the rail starts
      const winMax = window.innerHeight - railTop - FOOTER_GAP;
      const footer = document.querySelector('.avg-footer');
      const room = footer
        ? footer.getBoundingClientRect().top - railTop - FOOTER_GAP
        : winMax;
      rail.style.maxHeight = Math.max(Math.min(room, winMax), 0) + 'px';
      rail.classList.toggle('snav-rail--hidden', room < MIN_RAIL);
    }
    function onScroll() { place(); clearFooter(); }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();

    mountFold(list, label);
  }

  // Narrower screens: fold-out under the breadcrumb (and its "Part of" line)
  function mountFold(list, label) {
    const main = document.querySelector('main');
    if (!main) return;
    const fold = document.createElement('details');
    fold.className = 'snav-fold';
    fold.innerHTML =
      '<summary><span>In this section: <strong>' + label + '</strong></span></summary>' +
      '<nav aria-label="' + label + ' section">' + list + '</nav>';

    let anchor = main.querySelector('.avg-crumbs');
    if (anchor && anchor.nextElementSibling &&
        anchor.nextElementSibling.classList.contains('avg-partof')) {
      anchor = anchor.nextElementSibling;
    }
    if (anchor) {
      anchor.insertAdjacentElement('afterend', fold);
    } else {
      main.insertBefore(fold, main.firstChild);
    }
  }


  /* Right-hand rail for stage pages: "On this page" and "Related tools".
     The contents come from the page's own "On this page" box when it has
     one, otherwise from its section headings. The rail is fixed, like the
     left rail, and gets out of the footer's way the same way. */
  const RAIL_SKIP = /^(notes|sources)$/i;

  function slug(text) {
    return 'sec-' + text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48);
  }

  function pageContents(main) {
    const toc = main.querySelector('div.toc');
    if (toc) {
      return Array.prototype.map.call(toc.querySelectorAll('a[href^="#"]'), function (a) {
        return { href: a.getAttribute('href'), text: a.textContent.trim() };
      });
    }
    // Section headings. A page with few of them also lists its titled
    // sections: open sections (section.sub-sec) and any accordions left
    // (.sub-acc-item, which stage.js opens from a link).
    const headings = main.querySelectorAll('h2');
    const withAccordions = headings.length < 6;
    const out = [];
    main.querySelectorAll(withAccordions ? 'h2, .sub-acc-item[id], section.sub-sec[id]' : 'h2').forEach(function (el) {
      const isAcc = el.classList.contains('sub-acc-item') || el.classList.contains('sub-sec');
      if (isAcc && el.parentElement.closest('.sub-acc-item, section.sub-sec')) return;
      const label = isAcc ? el.querySelector('.sub-sec-title, .sub-acc-label') : el;
      if (!label) return;
      const text = label.textContent.replace(/\s+/g, ' ').trim();
      if (!text || RAIL_SKIP.test(text) || el.closest('.snav-fold, .related-tools')) return;
      if (!el.id) {
        let id = slug(text);
        while (document.getElementById(id)) id += '-2';
        el.id = id;
      }
      out.push({ href: '#' + el.id, text: text });
    });
    return out;
  }

  function escapeHTML(t) {
    return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function mountPageRail(here) {
    const main = document.querySelector('main');
    if (!main || document.querySelector('.srail')) return;

    const contents = pageContents(main);
    const tools = (RELATED_TOOLS[here] || []).filter(function (href) {
      return TOOLS[href] && clean(href.split('#')[0]) !== here;
    });
    if (!contents.length && !tools.length) return;

    let html = '';
    if (contents.length) {
      html += '<nav class="srail-toc" aria-labelledby="srail-toc-hd">' +
        '<h2 class="srail-hd" id="srail-toc-hd">On this page</h2><ol role="list">' +
        contents.map(function (c) {
          return '<li><a href="' + c.href + '">' + escapeHTML(c.text) + '</a></li>';
        }).join('') + '</ol></nav>';
    }
    if (tools.length) {
      html += '<section class="srail-related" aria-labelledby="srail-rel-hd">' +
        '<h2 class="srail-hd" id="srail-rel-hd">Related tools</h2><ul role="list">' +
        tools.map(function (href) {
          return '<li><a href="' + href + '">' + TOOLS[href].title + '</a>' +
            '<span>' + TOOLS[href].desc + '</span></li>';
        }).join('') + '</ul></section>';
    }

    const rail = document.createElement('aside');
    rail.className = 'srail';
    rail.setAttribute('aria-label', 'On this page and related tools');
    rail.setAttribute('data-pagefind-ignore', '');
    rail.innerHTML = html;
    // Straight after the text in the reading and tab order; CSS fixes it in place.
    main.insertAdjacentElement('afterend', rail);

    // Mark the section being read: the last one whose heading has passed
    // under the sticky header.
    const links = Array.prototype.slice.call(rail.querySelectorAll('.srail-toc a'));
    const pairs = links.map(function (a) {
      return [a, document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1)))];
    }).filter(function (p) { return p[1]; });
    const sticky = parseFloat(getComputedStyle(document.documentElement)
      .getPropertyValue('--sticky-offset')) || 64;
    // The rail starts level with the breadcrumb, then stays put under the
    // sticky header once the page scrolls.
    const startAt = main.querySelector('.avg-crumbs') || main;
    function place() {
      const top = Math.max(sticky + 32, startAt.getBoundingClientRect().top);
      rail.style.top = Math.round(top) + 'px';
    }
    function spy() {
      const line = Math.max(sticky + 48, window.innerHeight * 0.3);
      let current = null;
      pairs.forEach(function (p) {
        if (p[1].getBoundingClientRect().top < line) current = p[0];
      });
      links.forEach(function (a) {
        if (a === current) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    }

    const FOOTER_GAP = 24;
    const MIN_RAIL = 160;
    function clearFooter() {
      const footer = document.querySelector('.avg-footer');
      if (!footer) return;
      const railTop = rail.getBoundingClientRect().top;
      const room = footer.getBoundingClientRect().top - railTop - FOOTER_GAP;
      const cssMax = window.innerHeight - railTop - FOOTER_GAP;
      rail.style.maxHeight = room < cssMax ? Math.max(room, 0) + 'px' : '';
      rail.classList.toggle('srail--hidden', room < MIN_RAIL);
    }

    let queued = false;
    function onScroll() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () { queued = false; place(); spy(); clearFooter(); });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    place();
    spy();
    clearFooter();
  }

  /* Related tools at the bottom of the page: above the previous/next links
     when the page has them, otherwise at the end of <main>. */
  function mountRelatedTools() {
    const main = document.querySelector('main');
    if (!main || main.querySelector('.related-tools')) return;
    const here = clean(window.location.pathname);
    const hrefs = (RELATED_TOOLS[here] || []).filter(function (href) {
      return TOOLS[href] && clean(href.split('#')[0]) !== here;
    });
    if (!hrefs.length) return;

    const items = hrefs.map(function (href) {
      const t = TOOLS[href];
      return '<li><a class="related-tools__card" href="' + href + '">' +
        '<span class="related-tools__name">' + t.title + '</span>' +
        '<span class="related-tools__desc">' + t.desc + '</span>' +
        '</a></li>';
    }).join('');

    const box = document.createElement('aside');
    box.className = 'related-tools';
    box.setAttribute('aria-labelledby', 'related-tools-title');
    box.setAttribute('data-pagefind-ignore', '');
    box.innerHTML =
      '<h2 class="related-tools__title" id="related-tools-title">Related tools</h2>' +
      '<ul class="related-tools__list" role="list">' + items + '</ul>' +
      '<p class="related-tools__all"><a href="/tools">All tools, by stage →</a></p>';

    const prevnext = main.querySelector('.stage-prevnext');
    if (prevnext) {
      prevnext.parentNode.insertBefore(box, prevnext);
    } else {
      main.appendChild(box);
    }
  }

  function start() {
    mount();
    mountRelatedTools();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
