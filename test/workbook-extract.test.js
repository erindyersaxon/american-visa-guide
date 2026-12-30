// The master workbook's Tasks tab reads each stage page's Action list and
// "Before you move on" list (scripts/workbook/extract.mjs).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const PUBLIC = path.join(__dirname, '..', 'public');
const FEES = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'facts.json'), 'utf8'));
const load = () => import('../scripts/workbook/extract.mjs');

test('htmlToText drops markup, hidden text and entities', async () => {
  const { htmlToText } = await load();
  const html = '<span class="role role--either">Either<span class="sr-only">:</span></span> We&rsquo;ve <a href="x">paid</a>.';
  assert.equal(htmlToText(html), 'Either We’ve paid.');
});

test('htmlToText drops footnote markers', async () => {
  const { htmlToText } = await load();
  const html = 'one after the other.<sup class="fn"><a id="fnref-1" href="#fn-1" aria-describedby="notes-title">1</a></sup>';
  assert.equal(htmlToText(html), 'one after the other.');
});

test('a closing pointer link is dropped, a closing instruction link is kept', async () => {
  const { extractStage } = await load();
  const page = items => `<h1>Stage</h1><section><h2 id="action-list-title">Actions</h2><ol>${items.map(i =>
    `<li><span class="role role--beneficiary">Beneficiary<span class="sr-only">:</span></span> ${i}</li>`).join('')}</ol></section>`;
  const texts = extractStage(page([
    'Do the thing. See <a href="#x">what to do after a move</a>.',
    'Do the thing. The steps are in <a href="#x">Stage 4</a>.',
    'Do the thing. <a href="#x">Why</a>.',
    'Need a visitor or student visa? <a href="#x">Get it before you file</a>.',
    'Plan travel. <a href="#x">Work out your last entry date</a>.',
  ]), '/t').actions.map(t => t.text);
  assert.deepEqual(texts, [
    'Do the thing.',
    'Do the thing.',
    'Do the thing.',
    'Need a visitor or student visa? Get it before you file.',
    'Plan travel. Work out your last entry date.',
  ]);
});

test('extractStage reads the NVC stage', async () => {
  const { extractStage } = await load();
  const stage = extractStage(fs.readFileSync(path.join(PUBLIC, 'guide/nvc.html'), 'utf8'), '/guide/nvc');
  assert.equal(stage.title, 'Stage 2: National Visa Center (NVC)');
  assert.ok(stage.actions.length >= 5);
  assert.equal(stage.actions[0].who, 'Petitioner');
  assert.match(stage.actions[0].text, new RegExp(`^Pay the \\$${FEES['fee.nvc.visa'].amount.toLocaleString('en-US')} visa processing fee`));
  for (const t of stage.actions) {
    assert.doesNotMatch(t.text, /[<&]|^(Petitioner|Beneficiary|Either)\b/, t.text);
  }
});

test('extractStage reads topic tags and expandable lines in an Action list', async () => {
  const { extractStage } = await load();
  const stage = extractStage(fs.readFileSync(path.join(PUBLIC, 'guide/nvc.html'), 'utf8'), '/guide/nvc');
  const dom = stage.actions.find(t => /^Domicile: /.test(t.text));
  assert.equal(dom.who, 'Petitioner');
  assert.match(dom.text, /utility bills\. If the petitioner lives abroad: Upload a signed letter of intent/);
  assert.ok(stage.actions.some(t => t.who === 'Beneficiary' && /^Public charge: Draft your public charge statement/.test(t.text)));
  for (const t of stage.actions) assert.doesNotMatch(t.text, /[<&]/, t.text);
});

test('every stage on the main path tags its domicile and public charge work', async () => {
  // Stage 6 confirms earlier work, so its tags sit in the Before you move on checks at the end of its Action list.
  const { STAGE_PAGES } = await load();
  const withTasks = STAGE_PAGES.filter(p => /class="topic"/.test(fs.readFileSync(path.join(PUBLIC, p.file), 'utf8'))).map(p => p.url);
  assert.deepEqual(withTasks, ['/guide/i130', '/guide/nvc', '/guide/waiting', '/guide/interview-letter', '/guide/medical',
    '/guide/interview', '/guide/after-interview', '/guide/before-you-leave']);
});

test('loadStages reads every stage in order', async () => {
  const { loadStages, STAGE_PAGES } = await load();
  const stages = loadStages(PUBLIC);
  assert.equal(stages.length, 11);
  assert.deepEqual(stages.map(s => s.url), STAGE_PAGES.map(p => p.url));
  for (const s of stages) assert.ok(s.actions.length > 0, `${s.url} actions`);
});

test('repeated tasks and stage pointers are marked to skip', async () => {
  const { loadStages } = await load();
  const skipped = loadStages(PUBLIC).flatMap(s => s.actions.filter(t => t.skip).map(t => [s.url, t.text]));
  const expected = [
    ['/guide/waiting', 'US tax deadline passed since DQ?'],
    ['/guide/waiting', 'When the IL arrives, go to Stage 4'],
    ['/guide/interview', 'As soon as your letter arrives, enter the date'],
    ['/guide/interview', 'Public charge: Five working days before'],
    ['/guide/interview', 'After the interview, go to Stage 7'],
    ['/guide/after-interview', 'Plan travel:'],
    ['/guide/us-entry', 'Have health cover from the day you land;'],
    ['/guide/us-entry', `Pay the $${FEES['fee.uscis.immigrant'].amount.toLocaleString('en-US')} USCIS Immigrant Fee`],
  ];
  assert.equal(skipped.length, expected.length, JSON.stringify(skipped));
  for (const [url, start] of expected) {
    assert.ok(skipped.some(([u, t]) => u === url && t.startsWith(start)), `${url}: ${start}`);
  }
});

test('extractStage fails loudly on an item with no role', async () => {
  const { extractStage } = await load();
  const html = '<h1>T</h1><section><h2 id="action-list-title"></h2><ol><li>No role</li></ol></section>';
  assert.throws(() => extractStage(html, '/guide/broken'), /\/guide\/broken/);
});

test('extractStage reads only the list inside its own section', async () => {
  const { extractStage } = await load();
  const role = '<span class="role role--either">Either<span class="sr-only">:</span></span>';
  const html = `<h1>T</h1>
    <section><h2 id="action-list-title">Action list</h2><p>No list here.</p></section>
    <section><h2 id="before-you-move-on-title">Before you move on</h2><ul><li>${role} Verify.</li></ul></section>`;
  assert.throws(() => extractStage(html, '/guide/missing-list'), /\/guide\/missing-list.*action-list-title/);
});

test('extractStage ignores commented-out items', async () => {
  const { extractStage } = await load();
  const role = '<span class="role role--either">Either<span class="sr-only">:</span></span>';
  const html = `<h1>T</h1>
    <section><h2 id="action-list-title">A</h2><ol><li>${role} Shown.</li><!-- <li>${role} Hidden.</li> --></ol></section>
    <section><h2 id="before-you-move-on-title">B</h2><ul><li>${role} Check.</li></ul></section>`;
  const stage = extractStage(html, '/guide/comments');
  assert.deepEqual(stage.actions.map(t => t.text), ['Shown.']);
});

test('extractStage flags a skip and drops a trailing link prompt', async () => {
  const { extractStage } = await load();
  const role = '<span class="role role--either">Either<span class="sr-only">:</span></span>';
  const html = `<h1>T</h1><section><h2 id="action-list-title">A</h2><ol>
    <li>${role} Do X. <a href="/why">Why</a>.</li>
    <li>${role} Do Y. See <a href="/s3">Stage 3</a>.</li>
    <li data-workbook="skip">${role} Do Z. The steps are in <a href="/s4">Stage 4</a>.</li>
    <li>${role} Read <a href="/a">the guide</a> first.</li>
  </ol></section>`;
  const stage = extractStage(html, '/guide/t');
  assert.deepEqual(stage.actions.map(t => [t.text, t.skip]),
    [['Do X.', false], ['Do Y.', false], ['Do Z.', true], ['Read the guide first.', false]]);
});
