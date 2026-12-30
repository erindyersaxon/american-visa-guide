/* The Accounts, Summary and About tabs. Layout helpers and the tax tabs are in
   sheets.mjs; the account rules are the ones in model.mjs. */
import { MESSAGES } from './model.mjs';
import { ADVICE, addSheet, put, formula, link, heading, tableHead, input, at, OWNERS, LEFT_OUT, PROBLEMS, longDate, quote, goodRate } from './sheets.mjs';

const SITE = 'https://www.americanvisaguide.com';
const MUTED = { color: { argb: 'FF5A5A5A' } };
const MONEY = '$#,##0;-$#,##0;$0';
const ACCOUNT_ROWS = 40;

/* ---------- Accounts ---------- */

export function buildAccounts(book, refs, data, routes) {
  const sheet = addSheet(book, 'Accounts', [31, 22, 32, 11, 17, 19, 17, 66, 22, 4, ...Array(14).fill(13)], 'Accounts outside the US');
  const { param, accountTypes } = data;
  const { cells } = routes;
  put(sheet, 'A3', 'The FBAR goes to FinCEN, part of the US Treasury. Form 8938 goes to the IRS with your tax return. An account can need both.');
  sheet.mergeCells('A3:H3');

  put(sheet, 'A4', 'Both forms are in dollars. Their rules use the Treasury rate for the last day of the year, not the yearly average on Start here. In the Treasury converter, choose 31 December {year} and United Kingdom-Pound, then copy the number after “1.00 U.S. Dollar =”.', MUTED);
  sheet.mergeCells('A4:H4');
  sheet.getRow(4).height = 36;

  const pounds = '0.0000';
  put(sheet, 'A5', `Pounds per US dollar on 31 December {year}`);
  input(sheet, refs, 'yearEndRate', 'B5', 'rate', pounds);
  link(sheet, 'C5', 'US Treasury converter: choose 31 December', 'https://fiscaldata.treasury.gov/currency-exchange-rates-converter/');
  ['citizen', 'arrival'].forEach((who, i) => {
    put(sheet, `A${6 + i}`, `Does the IRS treat the ${who === 'citizen' ? 'US citizen or green card holder' : 'new arrival'} as living abroad for {year}?`);
    input(sheet, refs, `livedAbroad.${who}`, `B${6 + i}`, 'yesNo');
  });
  put(sheet, 'C6', 'This raises the Form 8938 limits. Leave blank if you are not sure: the planner then uses the lower limits.', MUTED);
  sheet.mergeCells('C5:H5');
  sheet.mergeCells('C6:H6');

  /* One row per account, with its workings to the right. */
  const HEAD = 24;
  const first = HEAD + 1;
  const last = HEAD + ACCOUNT_ROWS;
  const range = (col) => `$${col}$${first}:$${col}$${last}`;
  heading(sheet, `A${HEAD - 1}`, 'Your accounts');
  tableHead(sheet, HEAD, ['Owner', 'Bank or firm (optional)', 'Type', 'Currency', `Highest balance in all of {year}`, 'Highest balance since the tax residence date', `Balance on 31 December {year}`, 'What this row means', 'Read more']);
  const work = ['Row started', 'Type found', 'Basics done', 'FBAR', 'Form 8938', 'Highest, $', 'Since move, $', 'Year end, $', 'FBAR ready', '8938 ready', '8938 ready, new arrival', 'Owner missing'];
  work.forEach((label, i) => put(sheet, `${String.fromCharCode(75 + i)}${HEAD}`, label, MUTED));
  const rate = at(refs, 'yearEndRate');
  const owners = Object.values(OWNERS);
  const moveYear = `${cells.mode}="move-year"`;
  for (let r = first; r <= last; r++) {
    const i = r - first;
    input(sheet, refs, `accounts.${i}.owner`, `A${r}`, { type: 'list', formulae: [`"${owners.join(',')}"`], error: 'Choose an owner from the list.' });
    input(sheet, refs, `accounts.${i}.institution`, `B${r}`);
    input(sheet, refs, `accounts.${i}.type`, `C${r}`, { type: 'list', formulae: [accountTypes.range('Type')], error: 'Choose a type from the list.' });
    input(sheet, refs, `accounts.${i}.currency`, `D${r}`, { type: 'list', formulae: ['"GBP,USD"'], error: 'Choose GBP or USD. Change other currencies to dollars first.' });
    for (const [key, col] of [['highYear', 'E'], ['highSince', 'F'], ['yearEnd', 'G']]) input(sheet, refs, `accounts.${i}.${key}`, `${col}${r}`, 'amount', '#,##0.00');
    const number = (cell) => `IF(ISNUMBER(${cell}),IF(${cell}>=0,1,0),0)`;
    const pick = (h) => `INDEX(${accountTypes.range(h)},$L${r})`;
    const cell = (col, text, format) => formula(sheet, `${col}${r}`, text, format, MUTED);
    cell('K', `IF(COUNTA(A${r}:G${r})>0,1,0)`);
    cell('L', `IFERROR(MATCH(C${r},${accountTypes.range('Type')},0),0)`);
    cell('V', `IF(OR(${owners.map((o) => `A${r}="${o}"`).join(',')}),0,1)`);
    cell('M', `IF(AND(V${r}=0,L${r}>0,OR(D${r}="USD",AND(D${r}="GBP",${goodRate(rate)}=1))),1,0)`);
    cell('N', `IF(L${r}=0,"",${pick('FBAR')})`);
    cell('O', `IF(L${r}=0,"",${pick('Form 8938')})`);
    const dollars = (from, most = from) => `IF(AND(M${r}=1,${number(from)}=1),${most}/IF(D${r}="GBP",${rate},1),0)`;
    // A highest balance cannot be lower than a later one, so the larger figure counts.
    cell('P', dollars(`E${r}`, `MAX(E${r}:G${r})`), MONEY);
    // In a later year the new arrival is a resident all year, so the whole year counts.
    cell('Q', `IF(${moveYear},${dollars(`F${r}`, `MAX(F${r}:G${r})`)},P${r})`, MONEY);
    cell('R', dollars(`G${r}`), MONEY);
    cell('S', `M${r}*${number(`E${r}`)}`);
    cell('T', `S${r}*${number(`G${r}`)}`);
    cell('U', `M${r}*${number(`G${r}`)}*IF(${moveYear},${number(`F${r}`)},${number(`E${r}`)})`);
    const done = `AND(T${r}=1,OR(A${r}="${OWNERS.citizen}",U${r}=1))`;
    const lower = (a, b) => `AND(ISNUMBER(${a}${r}),ISNUMBER(${b}${r}),${a}${r}<${b}${r})`;
    const odd = `OR(${lower('E', 'F')},${lower('E', 'G')},AND(${moveYear},${lower('F', 'G')}))`;
    const says = (col, name) => `"${name}: "&IF(${col}${r}="yes","counts. ",IF(${col}${r}="no","does not count. ","unclear. "))`;
    const why = `IF(OR(N${r}="ask",O${r}="ask"),"${MESSAGES.ask}. ","")&${pick('Note')}&""`;
    formula(sheet, `H${r}`, `IF(K${r}=0,"",IF(${done},IF(${odd},"Check this row: a highest balance is lower than another balance here. ","")&${says('N', 'FBAR')}&${says('O', 'Form 8938')}&IF(${pick('Fund')}=1,"Funds can be PFICs. ","")&${why},IF(AND(D${r}="GBP",${rate}<>"",${goodRate(rate)}=0),"Check the exchange rate near the start of this tab. It should be pounds per US dollar, for example 0.76.","Fill in the rest of this row")))`);
    formula(sheet, `I${r}`, `IF(L${r}=0,"",IF(${pick('Fund')}=1,HYPERLINK("${SITE}/life/tax#life_7a","PFICs: UK investments"),IF(${pick('Link')}<>"",HYPERLINK(${pick('Link')},"GOV.UK"),"")))`, undefined, { color: { argb: 'FF1F5F99' }, underline: true });
    sheet.getRow(r).height = 62;
    refs[`accounts.${i}.message`] = { sheet: 'Accounts', cell: `H${r}` };
  }

  /* The answers. Each compares two totals with two limits; the FBAR has one of each. */
  heading(sheet, 'A9', 'What to file');
  tableHead(sheet, 10, ['Form', 'Answer', 'Why', '', 'Highest total counted', 'Limit', 'Year-end total counted', 'Limit']);
  const mask = (who, share = '1') => (who === 'both' ? '1' : `((${range('A')}="${OWNERS[who]}")+(${range('A')}="${OWNERS.joint}")*${share})`);
  // Spouses who are both US tax residents and file separately each count half (Form 8938 instructions).
  const half = `IF(${cells.mode}="before",1,0.5)`;
  const limit = (who, when, abroad) => `IF(${abroad},${param(`form8938.abroad.${who}.${when}`)},${param(`form8938.us.${who}.${when}`)})`;
  const abroad = (who) => `${at(refs, `livedAbroad.${who}`)}="Yes"`;
  const residence = at(refs, 'residenceDate');
  const results = [
    ['fbar.citizen', `FBAR: ${OWNERS.citizen}`, 'citizen', 'N', 'S', 'P', param('fbarThreshold')],
    ['fbar.arrival', `FBAR: ${OWNERS.arrival}`, 'arrival', 'N', 'S', 'P', param('fbarThreshold')],
    ['form8938.joint', 'Form 8938: joint return', 'both', 'O', 'T', 'P', limit('joint', 'anyTime', `OR(${abroad('citizen')},${abroad('arrival')})`), limit('joint', 'yearEnd', `OR(${abroad('citizen')},${abroad('arrival')})`)],
    ['form8938.citizen', `Form 8938: ${OWNERS.citizen}, separate return or head of household`, 'citizen', 'O', 'T', 'P', limit('other', 'anyTime', abroad('citizen')), limit('other', 'yearEnd', abroad('citizen'))],
    ['form8938.arrival', `Form 8938: ${OWNERS.arrival}, separate return`, 'arrival', 'O', 'U', 'Q', limit('other', 'anyTime', abroad('arrival')), limit('other', 'yearEnd', abroad('arrival'))],
  ];
  sheet.mergeCells('C10:D10');
  results.forEach(([path, label, who, answer, ready, high, highLimit, endLimit], i) => {
    const r = 11 + i;
    const total = (col, sure) => `SUMPRODUCT(${mask(who, path.startsWith('form8938') ? half : '1')}*${sure ? `(${range(answer)}="yes")` : `((${range(answer)}="yes")+(${range(answer)}="ask"))`}*${range(ready)}*${range(col)})`;
    put(sheet, `A${r}`, label, { bold: true });
    formula(sheet, `E${r}`, total(high, false), MONEY);
    formula(sheet, `F${r}`, highLimit, MONEY);
    if (endLimit) { formula(sheet, `G${r}`, total('R', false), MONEY); formula(sheet, `H${r}`, endLimit, MONEY).alignment = { horizontal: 'left', vertical: 'top' }; }
    const over = (sure) => (endLimit ? `OR(${total(high, sure)}>F${r},${total('R', sure)}>H${r})` : `${total(high, sure)}>F${r}`);
    const unfinished = `SUMPRODUCT(${range('K')}*(${who === 'both' ? '1' : `((${mask(who)}+${range('V')})>0)`})*(1-${range(ready)}))>0`;
    const core = `IF(SUM(${range('K')})=0,"${MESSAGES.accounts}",IF(${over(true)},"${MESSAGES.file}",IF(${unfinished},"${MESSAGES.accounts}",IF(${over(false)},"${MESSAGES.ask}","${MESSAGES.no}"))))`;
    const inEdition = path.startsWith('form8938.citizen') ? core : `IF(${cells.mode}="before","${MESSAGES.edition}",${core})`;
    formula(sheet, `B${r}`, path === 'fbar.citizen' ? core : `IF(${residence}="","${MESSAGES.start}",IF(ISNUMBER(${residence}),${inEdition},"${MESSAGES.entries}"))`, undefined, { bold: true });
    formula(sheet, `C${r}`, `IF(B${r}="${MESSAGES.file}","You are over a limit.",IF(B${r}="${MESSAGES.ask}","You are over a limit only if accounts marked “unclear” count. The strict reading is to file.",IF(B${r}="${MESSAGES.no}","Your totals do not pass a limit. Check that every account is listed.",IF(AND(B${r}="${MESSAGES.accounts}",${rate}<>"",${goodRate(rate)}=0),"Check the exchange rate near the start of this tab.",""))))`);
    sheet.mergeCells(`C${r}:D${r}`);
    refs[path] = { sheet: 'Accounts', cell: `B${r}` };
  });
  [
    'The FBAR is worked out for each person. A joint account counts in full for each owner. If all your accounts together pass $10,000 at any time in the year, you file.',
    'The FBAR figures use the whole calendar year, even for someone who moved partway through it. The IRS page does not address that case, so this is the stricter reading.',
    'Form 8938 is worked out for each return. It is needed only if you must file a tax return. On a joint return it uses the whole year. On the new arrival’s separate return it starts at the tax residence date.',
    '“Joint” means owned with your spouse. On separate returns, each spouse counts half of a joint account toward the Form 8938 limits, but reports its full value if they file. Own an account with someone else? List it under your own name, in full.',
    'Accounts the IRS chart does not name count toward the totals to be safe, and say “unclear”.',
  ].forEach((text, i) => { put(sheet, `A${17 + i}`, `• ${text}`, MUTED); sheet.mergeCells(`A${17 + i}:H${17 + i}`); });
  link(sheet, 'A22', 'IRS: Form 8938 and FBAR compared', 'https://www.irs.gov/businesses/comparison-of-form-8938-and-fbar-requirements');
  link(sheet, 'C22', 'FinCEN: file the FBAR', 'https://bsaefiling.fincen.gov/file/FBAR');
}

/* ---------- Summary ---------- */

export function buildSummary(book, refs, data, where, routes) {
  const sheet = addSheet(book, 'Summary', [46, 24, 24, 24, 24], 'Summary for a tax preparer');
  sheet.pageSetup = { orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 1 };
  const { cells } = routes;
  const r = (path) => at(refs, path);
  const echo = (address, path, format) => formula(sheet, address, `IF(${r(path)}="","Not filled in",${r(path)})`, format).alignment = { horizontal: 'left', vertical: 'top' };
  heading(sheet, 'A4', 'Your details');
  put(sheet, 'A5', 'Tax residence date'); echo('B5', 'residenceDate', 'd mmmm yyyy');
  put(sheet, 'A6', 'State'); echo('B6', 'state');
  put(sheet, 'A7', 'Pounds per dollar, yearly average'); echo('B7', 'rate', '0.0000');
  put(sheet, 'A8', 'Rules used');
  formula(sheet, 'B8', `IF(${cells.missing}>0,"",IF(${cells.mode}="move-year","Year of the move",IF(${cells.mode}="later","Both residents all year","${MESSAGES.edition}")))`);

  heading(sheet, 'A10', 'Income');
  tableHead(sheet, 11, ['In dollars', 'UK, before the move', 'UK, after the move', 'US', 'UK tax paid']);
  ['citizen', 'arrival'].forEach((who, i) => {
    const w = where[who];
    put(sheet, `A${12 + i}`, OWNERS[who]);
    const uk = (keys) => `IF(${cells.block}<>"","",(${keys.map((k) => `SUM(${w.every(k)})`).join('+')})/${cells.rate})`;
    formula(sheet, `B${12 + i}`, uk(['ukBefore']), MONEY);
    formula(sheet, `C${12 + i}`, uk(['ukAfter']), MONEY);
    formula(sheet, `D${12 + i}`, `IF(${cells.block}<>"","",SUM(${w.every('us')}))`, MONEY);
    formula(sheet, `E${12 + i}`, uk(['taxBefore', 'taxAfter']), MONEY);
  });

  heading(sheet, 'A15', 'Filing routes');
  tableHead(sheet, 16, ['Route', 'Federal tax', 'State tax', 'Total', 'Can you use it?']);
  // The same warning as on Filing routes, so the printed page carries it too.
  ['federal', 'state', 'total'].forEach((part, i) => { sheet.getCell(`${'BCD'[i]}16`).value = { formula: r(`headings.${part}`) }; });
  [['joint', 'Joint return'], ['separate', 'Separate returns'], ['head', 'Head of household, plus a separate return']].forEach(([route, label], i) => {
    put(sheet, `A${17 + i}`, label);
    ['federal', 'state', 'total', 'available'].forEach((part, j) => formula(sheet, `${'BCDE'[j]}${17 + i}`, r(`routes.${route}.${part}`), part === 'available' ? undefined : MONEY));
    sheet.getRow(17 + i).height = 36;
    refs[`summary.${route}.total`] = { sheet: 'Summary', cell: `D${17 + i}` };
  });

  heading(sheet, 'A21', 'Accounts outside the US');
  [['fbar.citizen', `FBAR: ${OWNERS.citizen}`], ['fbar.arrival', `FBAR: ${OWNERS.arrival}`], ['form8938.joint', 'Form 8938: joint return'],
    ['form8938.citizen', `Form 8938: ${OWNERS.citizen}`], ['form8938.arrival', `Form 8938: ${OWNERS.arrival}`]].forEach(([path, label], i) => {
    put(sheet, `A${22 + i}`, label);
    formula(sheet, `B${22 + i}`, r(path));
    sheet.mergeCells(`B${22 + i}:E${22 + i}`);
    refs[`summary.${path}`] = { sheet: 'Summary', cell: `B${22 + i}` };
  });

  heading(sheet, 'A28', 'Questions for the preparer');
  formula(sheet, 'A29', `IF(AND(${cells.problems}=0,NOT(${cells.checkDate})),"None from Filing routes.","The figures do not fully cover these. They need a review:")`);
  sheet.mergeCells('A29:E29');
  PROBLEMS.forEach(([key, { question }], i) => {
    formula(sheet, `A${30 + i}`, `IF(${r(`problems.${key}`)}="","",${quote(question)})`);
    sheet.mergeCells(`A${30 + i}:E${30 + i}`);
  });
  const flagged = Array.from({ length: ACCOUNT_ROWS }, (_, i) => refs[`accounts.${i}.message`].cell);
  const messages = `Accounts!$H$${flagged[0].slice(1)}:$H$${flagged.at(-1).slice(1)}`;
  const unclear = (col) => messages.replaceAll('$H$', `$${col}$`);
  refs['summary.askAccounts'] = { sheet: 'Summary', cell: 'A38' };
  formula(sheet, 'A38', `IF(COUNTIF(${unclear('N')},"ask")+COUNTIF(${unclear('O')},"ask")>0,"Accounts marked “unclear”: do they count for the FBAR or Form 8938?","")`);
  formula(sheet, 'A39', `IF(COUNTIF(${messages},"*PFIC*")>0,"Funds: are any of these PFICs, and is Form 8621 needed?","")`);
  sheet.mergeCells('A38:E38');
  sheet.mergeCells('A39:E39');

  heading(sheet, 'A41', 'Dates');
  const dates = [
    ['Federal tax return', { formula: data.param('returnDates') }],
    ['FBAR', { formula: data.param('fbarDates') }],
    ['Form 8938', 'Goes in with your federal tax return.'],
    ['State tax return', 'Check your state tax agency. The State tab has the link.'],
    ['Estimated tax', { formula: data.param('estimatedTax') }],
  ];
  dates.forEach(([label, text], i) => {
    put(sheet, `A${42 + i}`, label);
    put(sheet, `B${42 + i}`, text);
    sheet.mergeCells(`B${42 + i}:E${42 + i}`);
    if (i < 2) sheet.getRow(42 + i).height = 36;
    if (label === 'Estimated tax') sheet.getRow(42 + i).height = 52;
  });
  put(sheet, 'A47', `Left out: ${LEFT_OUT.map((t) => t[0].toLowerCase() + t.slice(1)).join('; ').replace('social Security', 'Social Security')}.`, MUTED);
  sheet.mergeCells('A47:E47');
}

/* ---------- About ---------- */

export function buildAbout(book, { federal, states, generatedAt }) {
  const sheet = addSheet(book, 'About', [120, 18], 'About this planner', { yearCell: 'B1' });
  let row = 3;
  const say = (text, font) => put(sheet, `A${row++}`, text, font);
  const head = (text) => { row += 1; heading(sheet, `A${row++}`, text); };
  const source = (text, url) => link(sheet, `A${row++}`, text, url);
  say(`For tax years ${federal.map((f) => f.taxYear).join(' and ')}. Made by American Visa Guide on ${longDate(generatedAt)}. Federal figures checked ${longDate(federal.at(-1).asOf)}.`);
  say(ADVICE, { bold: true });
  say('This planner is for planning, and it does not prepare a return. Ask a tax preparer who knows both the US and the UK before you file.');
  say('Your figures stay in your own copy of this file. American Visa Guide never sees them.');

  head('How to use it');
  say('1. Fill in Start here. 2. Gather what is on Documents. 3. Fill in Income. 4. Read Filing routes and State. 5. List every account on Accounts. 6. Print Summary for your preparer.');
  say('Some cases are only partly covered, such as self-employment, pensions and non-US funds. The figures still show, marked incomplete, and Filing routes says what is missing. Have those reviewed.');

  head('Not covered, but here is where to start');
  say('This list is incomplete. Have your own case reviewed before you file.');
  say('Rental property: report the rent and your costs on Schedule E. Tax can be due on UK rent too, with a credit for UK tax.');
  source('IRS Publication 527: Residential rental property', 'https://www.irs.gov/publications/p527');
  say('A UK company: Form 5471, for some officers, directors and shareholders.');
  source('IRS: About Form 5471', 'https://www.irs.gov/forms-pubs/about-form-5471');
  say('A UK partnership: Form 8865.');
  source('IRS: About Form 8865', 'https://www.irs.gov/forms-pubs/about-form-8865');
  say('A trust outside the US, or a large gift or inheritance from someone abroad: Form 3520.');
  source('IRS: About Form 3520', 'https://www.irs.gov/forms-pubs/about-form-3520');
  say('US returns or FBARs you should have filed in earlier years: the IRS has streamlined procedures for people whose mistake was not willful.');
  source('IRS: Streamlined filing compliance procedures', 'https://www.irs.gov/individuals/international-taxpayers/streamlined-filing-compliance-procedures');

  head('Federal sources');
  // Most sources serve both years, so list each one once.
  const all = new Map(federal.flatMap((f) => f.sources.map((s) => [s.url, `${s.title}, checked ${longDate(f.asOf)}`])));
  all.forEach((text, url) => source(text, url));
  say('Publications 519 and 501 were the editions for 2025 returns when I checked.');

  head('State sources');
  source(`Tax Foundation: 2026 State Individual Income Tax Rates and Brackets, as of 11 February 2026`, states.credit.url);
  source(`Tax Foundation’s license: ${states.credit.license}`, states.credit.licenseUrl);
  say(`I reformatted Tax Foundation’s table and changed figures where a state’s own figures differ. I checked every state on ${longDate(states.asOf)}. The State tab links each state’s source.`);

  head('What the estimate leaves out');
  LEFT_OUT.forEach((text) => say(`• ${text}`));

  head('When you are ready for the full return');
  say('This planner does not fill in a return. If you prepare your own, Excel1040 is a free spreadsheet that follows the federal forms line by line. It expects you to know what to enter. I have no connection to it.');
  source('Excel1040, by Glenn Reeves', 'https://sites.google.com/view/incometaxspreadsheet/home');

  head('Tax preparation: UK to US transition');
  say('Many UK-based US tax preparers do not support clients after relocation. Register with an expat specialist early, before your first US filing year, and expect higher costs for that first year.');
  say('To prepare for that first meeting, fill in this planner. It gives a rough estimate for each way you can file, and lists the accounts to report.');
  say('Professional services:');
  source('Greenback Expat Tax Services', 'https://www.greenbacktaxservices.com/');
  source('Universal Tax Professionals', 'https://universaltaxprofessionals.com/');
  source('Bright!Tax', 'https://brighttax.com/');
  say('Self-preparation tools:');
  source('MyExpatTaxes', 'https://www.myexpattaxes.com/');
  source('ExpatFile', 'https://expatfile.tax/');
  say('Nobody pays me to list these.');

  head('Where to get help');
  say('Volunteers prepare simple returns for free. They cannot do your return if you must file an FBAR, or if it is a dual-status return. In those cases, look for a paid preparer who knows US and UK tax.');
  source('IRS: find free volunteer help near you', 'https://freetaxassistance.for.irs.gov/s/sitelocator');
  source('AARP Foundation Tax-Aide', 'https://taxaide.aarpfoundation.org/');
  source('IRS directory of tax preparers', 'https://irs.treasury.gov/rpo/rpo.jsf');
  source('More free, state and local help', `${SITE}/tools/tax-planner#help`);

  head('More on the site');
  source('Tax after you move', `${SITE}/life/tax`);
  source('Get a new copy', `${SITE}/tools/tax-planner`);
}
