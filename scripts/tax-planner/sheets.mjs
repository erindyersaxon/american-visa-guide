/* Lays out each tab of the planner. The rules are the ones in model.mjs,
   written as formulas. Every tax figure lives on the Data tab; no formula
   holds one. Formulas stay plain enough for older Excel and Google Sheets. */
import { MESSAGES, ROWS } from './model.mjs';

export const COLORS = { input: 'FFFFF2CC', needed: 'FFF8B878', answer: 'FFE4EDF6', head: 'FF2E4A7D', muted: 'FF5A5A5A', link: 'FF1F5F99' };
// A second color for each later year, so a printed or shared copy is easy to tell apart.
const ACCENTS = { 2027: { head: 'FF8A4B2A', answer: 'FFF8E9DF' } };
// The tax year in use: the choice on Start here, checked on the Data tab.
export const YEAR = 'Data!$B$6';
const YEAR_CHOICE = `'Start here'!$B$6`;
const WARNING = 'Rough estimate, not tax advice';
// Erin's words. The download page says the same, and a test compares them.
export const ADVICE = 'This is not tax advice, and I am not a tax professional. I suggest new immigrants seek professional tax preparation for at least their first year.';
const MONEY = '$#,##0;-$#,##0;$0';
const POUNDS = '£#,##0.00';
const DATE = 'd mmmm yyyy';

export const OWNERS = { citizen: 'US citizen or green card holder', arrival: 'New arrival', joint: 'Joint' };
export const PEOPLE = ['citizen', 'arrival'];

const letter = (n) => (n > 26 ? letter(Math.floor((n - 1) / 26)) : '') + String.fromCharCode(65 + ((n - 1) % 26));
const abs = (cell) => cell.replace(/^([A-Z]+)(\d+)$/, '$$$1$$$2');
export const quote = (text) => `"${text.replace(/"/g, '""')}"`;

/* ---------- small layout helpers ---------- */

const accents = new WeakMap();

/* Recolors headings and table heads for years after the first. The rule reads the
   year on its own tab, because Google Sheets refuses rules that read another tab. */
export function colorByYear(book) {
  for (const sheet of book.worksheets) {
    const marks = accents.get(sheet);
    if (!marks) continue;
    let priority = 0;
    for (const [year, { head: argb, answer }] of Object.entries(ACCENTS)) {
      const formulae = [`${abs(marks.yearCell)}=${year}`];
      const rule = (style) => [{ type: 'expression', priority: ++priority, formulae, style }];
      if (marks.words.length) sheet.addConditionalFormatting({ ref: marks.words.join(' '), rules: rule({ font: { color: { argb } } }) });
      if (marks.bars.length) sheet.addConditionalFormatting({ ref: marks.bars.join(' '), rules: rule({ fill: { type: 'pattern', pattern: 'solid', bgColor: { argb } } }) });
      if (marks.answers.length) sheet.addConditionalFormatting({ ref: marks.answers.join(' '), rules: rule({ fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: answer } } }) });
    }
  }
}

export const addAnswers = (sheet, addresses) => accents.get(sheet)?.answers.push(...addresses);

export function addSheet(book, name, widths, title, { warn = true, yearCell = 'C1', bar = Math.min(widths.length, 9) } = {}) {
  const sheet = book.addWorksheet(name, { views: [{ showGridLines: false, state: 'frozen', ySplit: 1 }] });
  sheet.columns = widths.map((width) => ({ width }));
  sheet.sheetProtection = { sheet: true, formatColumns: true, formatRows: true };
  sheet.pageSetup = { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 };
  put(sheet, 'A1', title, { name: 'Calibri', bold: true, size: 18, color: { argb: 'FFFFFFFF' } }).alignment = { vertical: 'middle' };
  for (let c = 1; c <= (bar || 8); c++) sheet.getCell(1, c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.head } };
  sheet.getRow(1).height = 40;
  if (yearCell) {
    const cell = formula(sheet, yearCell, YEAR, '"Tax year "0', { name: 'Calibri', bold: true, size: 14, color: { argb: 'FFFFFFFF' } });
    cell.alignment = { horizontal: 'left', vertical: 'middle' };
    accents.set(sheet, { yearCell, words: [], bars: [`A1:${letter(bar)}1`], answers: [] });
  }
  if (warn) put(sheet, 'A2', WARNING, { bold: true }).alignment = {};
  return sheet;
}

export function put(sheet, address, value, font, format) {
  const cell = sheet.getCell(address);
  // “{year}” in any text follows the year chosen on Start here.
  cell.value = typeof value === 'string' && value.includes('{year}') ? { formula: value.split('{year}').map(quote).join(`&${YEAR}&`) } : value;
  if (font) cell.font = font;
  if (format) cell.numFmt = format;
  cell.alignment = { wrapText: true, vertical: 'top' };
  return cell;
}

export const formula = (sheet, address, text, format, font) => put(sheet, address, { formula: text }, font, format);
export const link = (sheet, address, text, url) => put(sheet, address, { text, hyperlink: url }, { color: { argb: COLORS.link }, underline: true });

export function heading(sheet, address, text) {
  accents.get(sheet)?.words.push(address);
  return put(sheet, address, text, { bold: true, size: 14, color: { argb: COLORS.head } });
}

export function tableHead(sheet, row, labels) {
  accents.get(sheet)?.bars.push(`A${row}:${letter(labels.length)}${row}`);
  labels.forEach((label, i) => {
    const cell = put(sheet, `${letter(i + 1)}${row}`, label, { bold: true, color: { argb: 'FFFFFFFF' } });
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.head } };
  });
}

const CHECKS = {
  yesNo: { type: 'list', formulae: ['"Yes,No"'], error: 'Choose Yes or No.' },
  amount: { type: 'decimal', operator: 'greaterThanOrEqual', formulae: [0], error: 'Type a number, 0 or more, with no words.' },
  count: { type: 'whole', operator: 'between', formulae: [0, 20], error: 'Type a whole number.' },
  date: { type: 'date', operator: 'greaterThan', formulae: [new Date(Date.UTC(1950, 0, 1))], error: 'Type the day, the month as a word and the year, like 1 July 2026.',
    showInputMessage: true, promptTitle: 'How to type the date', prompt: 'Day, month as a word, year. For example: 1 July 2026' },
  rate: { type: 'decimal', operator: 'between', formulae: [0.4, 1], error: 'Type pounds per US dollar, for example 0.76. If yours is more than 1, it is the other way up.' },
};

// Marks a yellow cell and remembers where it is.
export function input(sheet, refs, path, address, check, format) {
  const cell = sheet.getCell(address);
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.input } };
  cell.border = { bottom: { style: 'thin', color: { argb: 'FFC9B458' } } };
  cell.protection = { locked: false };
  cell.alignment = { vertical: 'top', wrapText: true };
  if (format) cell.numFmt = format;
  const rule = typeof check === 'string' ? CHECKS[check] : check;
  if (rule) cell.dataValidation = { allowBlank: true, showErrorMessage: true, errorStyle: 'stop', errorTitle: MESSAGES.entries, ...rule };
  refs[path] = { sheet: sheet.name, cell: address, input: true };
}

export const at = (refs, path) => `'${refs[path].sheet}'!${abs(refs[path].cell)}`;
// Pounds per dollar has been well inside this range for decades. A rate outside it is most likely upside down.
export const goodRate = (cell) => `IF(ISNUMBER(${cell}),IF(AND(${cell}>=0.4,${cell}<=1),1,0),0)`;
const listOf = (range, error) => ({ type: 'list', formulae: [range], error });

export function longDate(date) {
  const d = typeof date === 'string' ? new Date(`${date}T00:00:00Z`) : date;
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

/* ---------- Data ---------- */

// Words, not years: apps disagree on whether the text "2026" is a number.
const STATUS_WORDS = { 2026: 'official', 2025: 'earlier', draft: 'draft' };

const SLOTS = [['deduction', 'single'], ['deduction', 'joint'], ['exemption', 'single'], ['exemption', 'joint'], ['exemption', 'dependent']];

export function buildData(book, { federal, states, types }) {
  const sheet = addSheet(book, 'Data', [], 'Data', { yearCell: null });
  put(sheet, 'A3', 'The other tabs read these figures. The About tab lists the sources.', { italic: true, color: { argb: COLORS.muted } });
  const FIRST = 6;
  let column = 1;
  // Writes one block and returns a range and a cell finder for its columns.
  const block = (title, headers, rows) => {
    const start = column;
    heading(sheet, `${letter(start)}4`, title).alignment = {};
    headers.forEach((h, i) => { sheet.getCell(FIRST - 1, start + i).value = h; sheet.getCell(FIRST - 1, start + i).font = { bold: true }; });
    rows.forEach((row, r) => row.forEach((v, c) => { if (v !== null && v !== undefined && v !== '') sheet.getCell(FIRST + r, start + c).value = v; }));
    column += headers.length + 1;
    const col = (h) => {
      if (!headers.includes(h)) throw new Error(`No Data column ${h}`);
      return letter(start + headers.indexOf(h));
    };
    return {
      range: (h) => `Data!$${col(h)}$${FIRST}:$${col(h)}$${FIRST + rows.length - 1}`,
      cell: (h, r) => `Data!$${col(h)}$${FIRST + r}`,
    };
  };

  const [first] = federal;
  const limits = (f) => ['us', 'abroad'].flatMap((place) => ['joint', 'other'].flatMap((who) =>
    ['yearEnd', 'anyTime'].map((when, i) => [`form8938.${place}.${who}.${when}`, f.form8938[place][who][i]])));
  const flatten = (name, value) => (typeof value === 'object' ? Object.entries(value).flatMap(([k, v]) => flatten(`${name}.${k}`, v)) : [[name, value]]);
  const figures = (f) => [
    ['taxYear', f.taxYear],
    ...Object.entries(f.standardDeduction).map(([k, v]) => [`standardDeduction.${k}`, v]),
    ...flatten('credits', f.credits),
    ['fbarThreshold', f.fbarThreshold], ...limits(f),
    ['dueDay', new Date(`${f.dueDate}T00:00:00Z`)],
    ['returnDates', `${longDate(f.dueDate)}. With an extension: ${longDate(f.extendedDate)}. An extension gives you more time to file, not to pay.`],
    ['estimatedTax', `Last payment for ${f.taxYear}: ${longDate(f.lastEstimatedPayment)}. You usually avoid a penalty if you owe less than $1,000, or paid at least 90% of this year’s tax or 100% of last year’s, whichever is smaller. Use 110% if last year’s income was over $150,000, or $75,000 if you file separately.`],
    ['fbarDates', `15 April ${f.taxYear + 1}, with an automatic extension to 15 October ${f.taxYear + 1}.`],
  ];
  // One column a year, and “In use” picks the year chosen on Start here.
  const byYear = federal.map(figures);
  const params = byYear[0];
  const values = block('Single figures', ['Figure', 'In use', ...federal.map((f) => f.taxYear)],
    params.map(([k], i) => [k, null, ...byYear.map((list) => list[i][1])]));
  const years = `Data!$C$${FIRST - 1}:$${letter(2 + federal.length)}$${FIRST - 1}`;
  params.forEach((_, i) => formula(sheet, `B${FIRST + i}`, `INDEX($C${FIRST + i}:$${letter(2 + federal.length)}${FIRST + i},1,IFERROR(MATCH(${YEAR_CHOICE}+0,${years},0),1))`).alignment = {});
  if (values.cell('In use', 0) !== YEAR) throw new Error('The tax year has moved on the Data tab');
  const param = (name) => {
    const i = params.findIndex(([k]) => k === name);
    if (i < 0) throw new Error(`No figure ${name}`);
    return values.cell('In use', i);
  };

  const steps = (brackets) => brackets.map(([from, rate], i) => [from, Number((rate - (brackets[i - 1]?.[1] ?? 0)).toFixed(6)), rate]);
  const fed = block('Federal brackets', ['Year', 'Route', 'From', 'Added rate', 'Rate'],
    federal.flatMap((f) => Object.entries(f.brackets).flatMap(([route, b]) => steps(b).map((x) => [f.taxYear, route, ...x]))));

  const lines = [];
  const place = {};
  for (const s of states.states) for (const status of ['single', 'joint']) {
    place[`${s.code}.${status}`] = [lines.length + 1, s[status].length];
    steps(s[status]).forEach((x) => lines.push([s.code, status, ...x]));
  }
  const stateSteps = block(`State brackets, ${states.taxYear}`, ['State', 'Status', 'From', 'Added rate', 'Rate'], lines);

  const slotName = ([a, b]) => `${a}.${b}`;
  const headers = ['Name', 'Code', 'Kind',
    ...SLOTS.flatMap((s) => ['amount', 'as', 'from', 'rate', 'floor'].map((f) => `${slotName(s)}.${f}`)),
    'flat.over', 'flat.amount', 'Local tax', 'single.first', 'single.count', 'joint.first', 'joint.count',
    'Agency', 'Source', 'Source link', 'Figures', 'Note 1', 'Note 2', 'Note 3'];
  const table = block(`States, ${states.taxYear}`, headers, states.states.map((s) => [
    s.name, s.code, s.kind,
    ...SLOTS.flatMap(([a, b]) => {
      const x = s[a][b];
      return x ? [x.amount, x.as, x.reduce?.from, x.reduce?.rate, x.reduce ? x.reduce.floor : null] : [null, null, null, null, null];
    }),
    s.flatAmount?.over, s.flatAmount?.amount, s.localTax ? 1 : 0,
    ...place[`${s.code}.single`], ...place[`${s.code}.joint`],
    s.agencyUrl, s.source.title, s.source.url, STATUS_WORDS[s.source.status], ...[0, 1, 2].map((i) => s.notes[i] ?? null),
  ]));

  const accountTypes = block('Account types', ['Type', 'FBAR', 'Form 8938', 'Fund', 'Note', 'Link'],
    types.map((t) => [t.label, t.fbar, t.form8938, t.fundFlag ? 1 : 0, t.note, t.url]));
  return { param, years, yearList: federal.map((f) => f.taxYear), firstYear: first.taxYear, fed, stateSteps, table, accountTypes };
}

/* ---------- Start here ---------- */

const CREDIT_ROWS = [
  ['joint', 'Credits taken off: joint return', 'The planner’s answer. Already in the figures on Filing routes.'],
  ['separate', 'Credits taken off: separate returns', 'The planner gives the children to the US citizen or green card holder. The child must have lived with that parent for more than half the year.'],
  ['head', 'Credits taken off: head of household', 'The same rule applies.'],
];

const RATE_NOTE = 'US tax returns are in dollars. The planner uses this rate to change your pounds to dollars, and it cannot look it up for you. Use the IRS yearly average for {year}, which comes out after the year ends. Until then, use the latest Treasury rate, then come back and change it. The IRS general rule is the rate when you were paid, so ask a preparer about large one-off amounts.';

export function buildStart(book, refs, data) {
  const sheet = addSheet(book, 'Start here', [58, 30, 68], 'Tax and FBAR planner');
  put(sheet, 'A3', { richText: [
    { text: `${ADVICE}\n`, font: { name: 'Calibri', size: 11, bold: true } },
    { text: 'For a couple where one spouse moves to the US. Fill in the yellow cells. Orange means the planner still needs an answer. Pale blue is the planner’s answer.', font: { name: 'Calibri', size: 11 } },
  ] });
  sheet.mergeCells('A3:C3');
  sheet.getRow(3).height = 54;
  const ask = (row, path, label, check, help, format) => {
    put(sheet, `A${row}`, label);
    input(sheet, refs, path, `B${row}`, check, format);
    if (help) put(sheet, `C${row}`, help, { color: { argb: COLORS.muted } });
  };

  heading(sheet, 'A5', 'The basics');
  ask(6, 'taxYear', 'Tax year', { type: 'list', formulae: [`"${data.yearList.join(',')}"`], error: 'Choose a year from the list.' },
    'US tax years run from January to December. A new choice changes the tax figures, dates and colors, not what you typed. Save a separate copy for each year.', '0');
  sheet.getCell('B6').value = data.firstYear;
  ask(7, 'residenceDate', 'Date the new arrival became a US tax resident', 'date', '', DATE);
  // The cell refuses words that are typed, but not ones that are pasted. The example follows the tax year.
  const day = at(refs, 'residenceDate');
  const withYear = (text) => text.split('{year}').map(quote).join(`&${YEAR}&`);
  formula(sheet, 'C7', `IF(AND(${day}<>"",NOT(ISNUMBER(${day}))),${withYear('The planner cannot read this as a date. Type it with the month as a word, like 1 July {year}.')},${withYear('Usually the first day in the US as a permanent resident, even if that was in an earlier year. Type the month as a word, like 1 July {year}. The US and the UK read 01/07/{year} as different days.')})`, undefined, { color: { argb: COLORS.muted } });
  sheet.getRow(7).height = 52;
  ask(8, 'state', `State you lived in on 31 December {year}`, listOf(data.table.range('Name'), 'Choose a state from the list.'), 'Choose from the list. DC is listed as District of Columbia.');
  ask(9, 'children', 'Number of children you can claim as dependents', 'count', 'Used for tax credits and state amounts. Leave blank if none. If you have any, answer the credit questions further down too.');
  ask(10, 'rate', 'Pounds per US dollar, for example 0.76', 'rate', '', '0.0000');
  const rate = at(refs, 'rate');
  const upsideDown = `"This looks like dollars per pound. Type "&ROUND(1/${rate},4)&" instead."`;
  const wrongRate = `IF(ISNUMBER(${rate}),IF(AND(${rate}>1,${rate}<=2.5),${upsideDown},"The planner cannot use this rate. Type pounds per US dollar, for example 0.76."),"The planner cannot use this rate. Type a number, for example 0.76.")`;
  formula(sheet, 'C10', `IF(${rate}="",${withYear(RATE_NOTE)},IF(${goodRate(rate)}=1,${withYear(RATE_NOTE)},${wrongRate}))`, undefined, { color: { argb: COLORS.muted } });
  sheet.getRow(10).height = 97;
  link(sheet, 'B11', 'IRS list of rate sources', 'https://www.irs.gov/individuals/international-taxpayers/foreign-currency-and-currency-exchange-rates');
  link(sheet, 'A11', 'US Treasury converter: latest rate', 'https://fiscaldata.treasury.gov/currency-exchange-rates-converter/');
  link(sheet, 'C11', 'IRS yearly average exchange rates', 'https://www.irs.gov/individuals/international-taxpayers/yearly-average-currency-exchange-rates');
  put(sheet, 'A12', 'Which number to copy: on the IRS yearly average page, find United Kingdom, Pound, under {year}. In the Treasury converter, choose the latest date and United Kingdom-Pound, then copy the number after “1.00 U.S. Dollar =”.', { color: { argb: COLORS.muted } });
  sheet.mergeCells('A12:C12');
  sheet.getRow(12).height = 36;

  heading(sheet, 'A13', 'Questions that change the answer');
  ask(14, 'marriedAtYearEnd', `Were you married on 31 December {year}?`, 'yesNo');
  ask(15, 'earlierJointChoice', 'Did you already choose, on an earlier joint return, to treat the new arrival as a US resident?', 'yesNo',
    'That choice carries on until you end it. The planner then counts all income from every country, for both of you, all year.');
  ask(16, 'earlierUsVisits', `Was the new arrival in the US for more than 10 days in {year} before that date?`, 'yesNo',
    'Time in the US earlier in the year can make the tax residence date earlier. Filing routes shows how to count the days.');
  ask(17, 'usIncomeBefore', `Did the new arrival have US income in {year} before that date?`, 'yesNo');
  ask(18, 'twoStates', `Did either of you live in more than one US state in {year}, or reach your state after that date?`, 'yesNo',
    'If yes, the state figures are incomplete. Filing routes says why.');
  ask(19, 'usWorkUkPay', `Did either of you do any work in the US in {year} for a UK employer or client?`, 'yesNo',
    'The US counts pay by where the work was done, so the credit for UK tax may not apply. Filing routes shows how to enter it.');

  heading(sheet, 'A21', 'Head of household questions');
  put(sheet, 'C21', 'It needs a qualifying person other than your spouse. A “No” or a blank rules it out.', { color: { argb: COLORS.muted } });
  ask(22, 'head.residentAllYear', `Was one of you a US citizen or US tax resident for all of {year}?`, 'yesNo');
  ask(23, 'head.qualifyingPerson', 'Did a qualifying person, usually your child, live with that spouse for more than half the year?', 'yesNo', 'Your husband or wife does not count as the qualifying person.');
  ask(24, 'head.halfCosts', 'Did that spouse pay more than half the cost of keeping up the home?', 'yesNo');
  ask(25, 'head.spouseApartSixMonths', `Did you live in separate homes for the last six months of {year}?`, 'yesNo', 'Needed once both of you are US tax residents all year.');

  heading(sheet, 'A27', 'Children and tax credits');
  put(sheet, 'C27', 'Skip this part if you have no children.', { color: { argb: COLORS.muted } });
  ask(28, 'childrenWithSsn', 'How many of those children were under 17 on 31 December {year} and have a Social Security number?', 'count',
    'These count for the child tax credit. The number must be valid for work and issued by the due date of your return. Type 0 if none. The others count for a smaller credit, and must be US citizens or residents with an SSN or ITIN.');
  ask(29, 'careChildren', 'How many children under 13 did you pay for childcare for, so you could both work?', 'count', 'For the childcare credit, which needs a joint return in most cases.');
  ask(30, 'careCosts', 'What you paid for that childcare in {year}, in dollars', 'amount', 'Leave out anything paid from a dependent care account at work.', '$#,##0.00');
  ask(31, 'careEmployer', 'Paid from a dependent care account at work, in dollars', 'amount', 'W-2 box 10. It lowers the most you can claim.', '$#,##0.00');
  CREDIT_ROWS.forEach(([, label, note], i) => {
    put(sheet, `A${32 + i}`, label, { bold: true });
    put(sheet, `C${32 + i}`, note, { color: { argb: COLORS.muted } });
  });

  link(sheet, 'A36', 'IRS Publication 519: residence dates and choices for spouses', 'https://www.irs.gov/publications/p519');
  link(sheet, 'A37', 'IRS tool: What is my filing status?', 'https://www.irs.gov/help/ita/what-is-my-filing-status');
  link(sheet, 'A38', 'IRS: Child tax credit', 'https://www.irs.gov/credits-deductions/individuals/child-tax-credit');
  link(sheet, 'A39', 'IRS: Child and dependent care credit, Form 2441', 'https://www.irs.gov/forms-pubs/about-form-2441');
  link(sheet, 'A40', 'IRS: Credits and deductions for individuals', 'https://www.irs.gov/credits-and-deductions-for-individuals');
}

/* ---------- Income ---------- */

const INCOME_ROWS = { // investment rows sit together so one range covers them
  interest: ['Interest', 'Include interest inside a Cash ISA. The US taxes it.'],
  dividends: ['Dividends', 'Include dividends inside an ISA.'],
  gains: ['Gains from selling shares or property', 'Your gain, not the sale price. The planner does not take off the exclusion for selling your main home.'],
  fundGains: ['Income or gains from non-US funds', 'Unit trusts, OEICs, investment trusts and non-US ETFs. The figures count this at ordinary rates, which may be too low. See Filing routes.'],
  wages: ['Wages', 'US: W-2 box 1, or federal taxable gross on your last pay stub. UK: before tax, 1 January to 31 December. A P60 runs from 6 April to 5 April, so add up your payslips instead.'],
  selfEmployment: ['Self-employment', 'Your profit. The figures leave out US self-employment tax. See Filing routes.'],
  pensions: ['Pensions', 'The figures count this as ordinary income, which may be wrong for a pension. Look yours up on GOV.UK. See Filing routes.'],
  other: ['Other income', ''],
};
const INCOME_COLUMNS = { ukBefore: 'B', taxBefore: 'C', ukAfter: 'D', taxAfter: 'E', us: 'F' };

export function buildIncome(book, refs) {
  const sheet = addSheet(book, 'Income', [38, 16, 14, 16, 14, 16, 16, 56], 'Income for the year');
  put(sheet, 'A3', 'UK amounts in pounds, US amounts in dollars. Leave a cell blank if there is nothing to enter.');
  sheet.mergeCells('A3:H3');
  put(sheet, 'A5', 'Use the US tax year, 1 January to 31 December, for income and for the UK tax paid on it. Pay belongs to the country where the work was done, not where the employer is.');
  sheet.mergeCells('A5:H5');
  put(sheet, 'A4', '“The move” is each person’s own date. For the new arrival, it is the tax residence date on Start here. For the other spouse, it is the day they started living in the state. If you lived there all year, put everything under “after the move”.');
  sheet.mergeCells('A4:H4');
  const where = {};
  // Amounts must start at row 10 or later: ExcelJS writes overlapping entry checks for a block that crosses from row 9 to row 10.
  let row = 8;
  for (const who of PEOPLE) {
    heading(sheet, `A${row}`, OWNERS[who]);
    tableHead(sheet, row + 1, ['Income', 'UK income before the move (£)', 'UK tax paid on it (£)', 'UK income after the move (£)', 'UK tax paid on it (£)', 'US income ($)', 'Total in dollars', 'Notes']);
    const first = row + 2;
    Object.entries(INCOME_ROWS).forEach(([name, [label, note]], i) => {
      const r = first + i;
      put(sheet, `A${r}`, label);
      for (const [key, col] of Object.entries(INCOME_COLUMNS)) input(sheet, refs, `people.${who}.${name}.${key}`, `${col}${r}`, 'amount', key === 'us' ? '$#,##0.00' : POUNDS);
      const rate = at(refs, 'rate');
      const pounds = `SUM(B${r})+SUM(D${r})`;
      formula(sheet, `G${r}`, `IF(${rate}="","",IF(${goodRate(rate)}=1,(${pounds})/${rate}+SUM(F${r}),IF(${pounds}>0,"Check the rate",SUM(F${r}))))`, MONEY);
      put(sheet, `H${r}`, note, { color: { argb: COLORS.muted } });
    });
    const last = first + ROWS.length - 1;
    put(sheet, `A${last + 1}`, 'US federal tax already withheld or paid');
    input(sheet, refs, `people.${who}.withheldFederal`, `F${last + 1}`, 'amount', '$#,##0.00');
    put(sheet, `H${last + 1}`, 'Federal income tax only: W-2 box 2, or Fed Withholding on your last pay stub. Leave out Social Security (OASDI) and Medicare. Add any estimated payments you made with Form 1040-ES.', { color: { argb: COLORS.muted } });
    put(sheet, `A${last + 2}`, 'US state tax already withheld or paid');
    input(sheet, refs, `people.${who}.withheldState`, `F${last + 2}`, 'amount', '$#,##0.00');
    put(sheet, `H${last + 2}`, 'State income tax only: W-2 box 17, or the state withholding line on your last pay stub. Add any estimated payments you made to your state.', { color: { argb: COLORS.muted } });
    const names = Object.keys(INCOME_ROWS);
    const span = (col, a, b) => `Income!$${col}$${first + names.indexOf(a)}:$${col}$${first + names.indexOf(b)}`;
    where[who] = {
      all: `Income!$B$${first}:$F$${last + 2}`,
      invest: (key) => span(INCOME_COLUMNS[key], 'interest', 'fundGains'),
      earn: (key) => span(INCOME_COLUMNS[key], 'wages', 'other'),
      every: (key) => span(INCOME_COLUMNS[key], 'interest', 'other'),
      cell: (name, key) => `Income!$${INCOME_COLUMNS[key]}$${first + names.indexOf(name)}`,
      row: (name) => `Income!$B$${first + names.indexOf(name)}:$F$${first + names.indexOf(name)}`,
      withheld: `Income!$F$${last + 1}:$F$${last + 2}`,
    };
    row = last + 5;
  }
  link(sheet, `A${row - 1}`, 'GOV.UK: tax on your pension', 'https://www.gov.uk/tax-on-pension');
  link(sheet, `A${row}`, 'IRS Publication 519: income to report', 'https://www.irs.gov/publications/p519');
  return where;
}

/* ---------- Filing routes ---------- */

export const LEFT_OUT = [
  'The earned income tax credit, education credits, state tax credits and other credits not named here',
  'Social Security and Medicare tax',
  'Self-employment tax',
  'Net investment income tax and alternative minimum tax',
  'The foreign earned income exclusion',
  'Lower rates for long-term gains and qualified dividends',
  'Extra tax on non-US funds (PFICs)',
  'The exclusion for selling your main home: up to $250,000 of gain, or $500,000 on a joint return',
  'Itemized deductions',
  'Local income taxes, and extra state taxes or lost credits at high incomes',
  'Community property rules, which can split income between spouses on separate returns',
];

const ROUTES = {
  joint: ['Joint return', 'One return for both of you, with all your income from every country for the whole year. In the year of the move you both sign a statement to choose this. Neither of you can make that choice again in a later year.', 'IRS: Nonresident spouse', 'https://www.irs.gov/individuals/international-taxpayers/nonresident-spouse'],
  separate: ['Separate returns', 'One return each. In the year of the move, the new arrival files a dual-status return. It counts income from the tax residence date and has no standard deduction.', 'IRS: Taxation of dual-status individuals', 'https://www.irs.gov/individuals/international-taxpayers/taxation-of-dual-status-individuals'],
  head: ['Head of household, plus a separate return', 'The US citizen or green card holder files as head of household. The new arrival files a separate return. It needs a qualifying person other than your spouse.', 'IRS Publication 501: Head of household', 'https://www.irs.gov/publications/p501'],
};

/* Cases the figures do not fully cover. text says what the figures do and which
   way they may be wrong. question is the short form on Summary. */
export const PROBLEMS = [
  ['selfEmployment', { name: 'Self-employment', link: ['IRS: Self-employment tax', 'https://www.irs.gov/businesses/small-businesses-self-employed/self-employment-tax-social-security-and-medicare-taxes'],
    text: 'The figures count your profit as income but leave out self-employment tax, so they are likely too low. The rate is 15.3%. If you pay UK National Insurance on the work, an agreement between the US and the UK may mean you do not owe it.',
    question: 'Self-employment: is US self-employment tax due, or does the agreement with the UK cover it?' }],
  ['fundGains', { name: 'Non-US funds', link: ['IRS: About Form 8621', 'https://www.irs.gov/forms-pubs/about-form-8621'],
    text: 'The figures use ordinary tax rates. Many non-US funds are PFICs. Their gains can be taxed at the highest rate, with interest added, so your tax could be much higher. You may need Form 8621.',
    question: 'Non-US funds: are they PFICs, and how much extra tax is due?' }],
  ['pensions', { name: 'Pensions', link: ['GOV.UK: Tax on your pension when you live abroad', 'https://www.gov.uk/tax-on-pension/tax-when-you-live-abroad'],
    text: 'The figures count the whole amount as ordinary income and take off UK tax you paid on it. That may be wrong for your pension. Look yours up on GOV.UK before you rely on them.',
    question: 'Pension income: which country taxes it, and how much of it?' }],
  ['usIncomeBefore', { name: 'US income before the tax residence date', link: ['IRS: Taxation of dual-status individuals', 'https://www.irs.gov/individuals/international-taxpayers/taxation-of-dual-status-individuals'],
    text: 'The figures tax this at the usual rates. On a separate return for the year of the move, US income from before that date that is not from work or a business can be taxed at a flat 30%, or less under the tax treaty.',
    question: 'US income before the tax residence date: does the flat 30% rate or the treaty apply?' }],
  ['earlierUsVisits', { name: 'Earlier time in the US', link: ['IRS: Substantial presence test', 'https://www.irs.gov/individuals/international-taxpayers/substantial-presence-test'],
    text: 'Count your days. You pass the test with at least 31 days this year and 183 in total, adding a third of last year’s days and a sixth of the year before’s. If you pass, tax residence can start on an earlier visit. Try that date on Start here.',
    question: 'Earlier time in the US: is the tax residence date earlier?' }],
  ['usWorkUkPay', { name: 'US work for a UK employer', link: ['IRS: Where pay is taxed', 'https://www.irs.gov/individuals/international-taxpayers/source-of-income-personal-service-income'],
    text: 'The US treats pay for work done in the US as US income, whoever pays you. If it is in a UK column on Income, the credit for UK tax may be too big and your tax too low. Move that pay to the US column, in dollars, and leave out the UK tax on it.',
    question: 'Work done in the US for a UK employer: can any credit for UK tax apply?' }],
  ['twoStates', { name: 'More than one state', link: ['Find your state tax agency', 'https://taxadmin.org/fta-members/'],
    text: 'The figures treat everything after the move as earned in the state you chose. In practice each state taxes its own share. For a rough range, note the state tax here, choose the other state on Start here and compare.',
    question: 'More than one state: how is the income split between them?' }],
  ['marriedAtYearEnd', { name: 'Not married on 31 December', link: ['IRS Publication 501: Filing status', 'https://www.irs.gov/publications/p501'],
    text: 'Only “Separate returns” shows figures. Read it as two single returns: the federal rates are the same except at very high incomes. An unmarried parent who pays more than half the cost of the home may be able to file as head of household.',
    question: 'Not married on 31 December: single, or head of household?' }],
];

const NEEDED = {
  taxYear: 'tax year', residenceDate: 'tax residence date', state: 'state', rate: 'exchange rate', marriedAtYearEnd: 'married on 31 December',
  earlierJointChoice: 'earlier joint choice', earlierUsVisits: 'earlier time in the US', usIncomeBefore: 'earlier US income', twoStates: 'more than one state', usWorkUkPay: 'US work for a UK employer',
};
// Needed only once there is a child.
const NEEDED_WITH_CHILDREN = ['childrenWithSsn', 'children with a Social Security number'];

/* A spreadsheet cannot stop someone deleting an answer in a cell they may type
   in. So a blank one turns orange, and a line at the top names it. */
function showNeeded(book, refs, needed) {
  const sheet = book.getWorksheet('Start here');
  const [ssn, ssnName] = NEEDED_WITH_CHILDREN;
  const names = { ...NEEDED, [ssn]: ssnName };
  const all = [...needed, ssn];
  const blank = (path) => (path === ssn ? `AND(SUM(${abs(refs.children.cell)})>0,ISBLANK(${abs(refs[ssn].cell)}))` : `ISBLANK(${abs(refs[path].cell)})`);
  formula(sheet, 'A4', `IF(${all.map((p) => `IF(${blank(p)},1,0)`).join('+')}=0,"Every answer the planner needs is filled in.","Still needed:"&${all.map((p) => `IF(${blank(p)}," • ${names[p]}","")`).join('&')})`, undefined, { bold: true });
  sheet.mergeCells('A4:C4');
  sheet.getRow(4).height = 34;
  refs['start.needed'] = { sheet: 'Start here', cell: 'A4' };
  all.forEach((path, i) => sheet.addConditionalFormatting({
    ref: refs[path].cell,
    rules: [{ type: 'expression', priority: 101 + i, formulae: [blank(path)], style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.needed } } } }],
  }));
}

const EITC_CHECK = 'https://www.irs.gov/credits-deductions/individuals/earned-income-tax-credit/use-the-eitc-assistant';
// The joint income at which the earned income credit ends, by number of children.
const federalKidLimits = (param, kids) => [0, 1, 2].reduceRight((rest, n) => `IF(${kids}=${n},${param(`credits.earnedIncome.endsJoint.${n}`)},${rest})`, param('credits.earnedIncome.endsJoint.3'));

const CREDIT_INPUTS = ['childrenWithSsn', 'careChildren', 'careCosts', 'careEmployer'];

export function buildRoutes(book, refs, data, where) {
  const sheet = addSheet(book, 'Filing routes', [34, 19, 19, 19, 19, 24, 60, 30], 'Filing routes side by side');
  const F = (cell) => `'Filing routes'!${abs(cell)}`;
  const start = (path) => at(refs, path);
  const yes = (path) => `${start(path)}="Yes"`;
  const { table, fed, stateSteps, param } = data;

  /* Workings sit under the answers so a preparer can follow them. */
  const W = 48;
  heading(sheet, `A${W}`, 'Workings');
  const cells = {};
  const work = (row, key, label, text) => {
    put(sheet, `A${W + row}`, label);
    formula(sheet, `B${W + row}`, text);
    cells[key] = F(`B${W + row}`);
  };
  const yesNoRange = `'Start here'!$B$14:$B$25`;
  const bad = [
    `(COUNTA(${yesNoRange})-COUNTIF(${yesNoRange},"Yes")-COUNTIF(${yesNoRange},"No"))`,
    ...['residenceDate', 'children', 'rate', ...CREDIT_INPUTS].map((p) => `IF(AND(${start(p)}<>"",NOT(ISNUMBER(${start(p)}))),1,0)`),
    ...['children', ...CREDIT_INPUTS].map((p) => `IF(ISNUMBER(${start(p)}),IF(${start(p)}<0,1,0),0)`),
    // More children in a credit question than in all, or childcare costs with no child.
    ...['childrenWithSsn', 'careChildren'].map((p) => `IF(SUM(${start(p)})>SUM(${start('children')}),1,0)`),
    `IF(AND(SUM(${start('careCosts')})>0,SUM(${start('careChildren')})=0),1,0)`,
    `IF(ISNUMBER(${start('rate')}),1-${goodRate(start('rate'))},0)`,
    `IF(${start('taxYear')}="",0,IF(ISNUMBER(MATCH(${start('taxYear')}+0,${data.years},0)),0,1))`,
    `IF(${start('state')}="",0,IF(ISNUMBER(MATCH(${start('state')},${table.range('Name')},0)),0,1))`,
    ...PEOPLE.map((who) => `COUNTIF(${where[who].all},"<0")`),
    // Words typed among the amounts: filled cells that are not numbers.
    ...PEOPLE.map((who) => `(COUNTA(${where[who].all})-COUNT(${where[who].all}))`),
  ];
  work(1, 'bad', 'Entries that need checking', bad.join('+'));
  const needed = Object.keys(NEEDED);
  showNeeded(book, refs, needed);
  work(2, 'missing', 'Answers still needed on Start here', [...needed.map((p) => `IF(${start(p)}="",1,0)`), `IF(AND(SUM(${start('children')})>0,${start('childrenWithSsn')}=""),1,0)`].join('+'));
  const year = param('taxYear');
  work(3, 'mode', 'Which rules apply', `IF(${yes('earlierJointChoice')},"later",IF(${start('residenceDate')}>DATE(${year},12,31),"before",IF(${start('residenceDate')}>DATE(${year},1,1),"move-year","later")))`);
  work(4, 'block', 'Message shown in place of figures', `IF(${cells.bad}>0,"${MESSAGES.entries}",IF(${cells.missing}>0,"${MESSAGES.start}",IF(${cells.mode}="before","${MESSAGES.edition}","")))`);
  const has = (name) => PEOPLE.map((who) => `COUNTIF(${where[who].row(name)},">0")`).join('+');
  const flags = {
    selfEmployment: `${has('selfEmployment')}>0`, fundGains: `${has('fundGains')}>0`, pensions: `${has('pensions')}>0`,
    usIncomeBefore: yes('usIncomeBefore'), usWorkUkPay: yes('usWorkUkPay'), twoStates: yes('twoStates'),
    marriedAtYearEnd: `${start('marriedAtYearEnd')}="No"`,
  };
  // This one warns, and does not mark the figures incomplete. The date matters only in the year of the move.
  cells.checkDate = `AND(${yes('earlierUsVisits')},${cells.mode}="move-year")`;
  work(5, 'problems', 'Cases the figures do not fully cover', Object.values(flags).map((f) => `IF(${f},1,0)`).join('+'));
  work(6, 'rate', 'Pounds per dollar used', `IF(ISNUMBER(${start('rate')}),IF(${start('rate')}>0,${start('rate')},1),1)`);
  work(7, 'before', 'Count the new arrival’s income from before the move on separate returns (1 = yes)', `IF(${cells.mode}="move-year",0,1)`);
  work(8, 'kids', 'Children', `SUM(${start('children')})`);
  work(9, 'stateRow', 'Row of your state on the Data tab', `IFERROR(MATCH(${start('state')},${table.range('Name')},0),1)`);
  const headAnswers = ['residentAllYear', 'qualifyingPerson', 'halfCosts'].map((k) => yes(`head.${k}`));
  work(10, 'headOk', 'Head of household possible (1 = yes)', `IF(AND(${start('marriedAtYearEnd')}<>"No",${headAnswers.join(',')},OR(${cells.mode}="move-year",${yes('head.spouseApartSixMonths')})),1,0)`);
  work(11, 'withheld', 'US tax already withheld or paid', `SUM(${where.citizen.withheld})+SUM(${where.arrival.withheld})`);
  sheet.getCell(`B${W + 11}`).numFmt = MONEY;

  const wages = (who) => `((SUM(${where[who].cell('wages', 'ukBefore')})+SUM(${where[who].cell('wages', 'ukAfter')}))/${cells.rate}+SUM(${where[who].cell('wages', 'us')}))`;
  work(12, 'ssnKids', 'Children for the child tax credit', `SUM(${start('childrenWithSsn')})`);
  const careMost = `IF(${start('careChildren')}=1,${param('credits.care.costs.one')},${param('credits.care.costs.two')})-SUM(${start('careEmployer')})`;
  work(13, 'careCosts', 'Childcare costs that count, up to the lower of your two earnings', `IF(SUM(${start('careChildren')})=0,0,MAX(0,MIN(SUM(${start('careCosts')}),${careMost},${PEOPLE.map(wages).join(',')})))`);
  sheet.getCell(`B${W + 13}`).numFmt = MONEY;

  const H = W + 15;
  tableHead(sheet, H, ['Each return', 'Joint', 'US citizen or green card holder, separate', 'US citizen or green card holder, head of household', 'New arrival, separate']);
  const columns = [
    { col: 'B', fed: 'joint', state: 'joint', who: PEOPLE, before: { arrival: '1' }, kids: true, care: true, limit: 'joint' },
    { col: 'C', fed: 'separate', state: 'single', who: ['citizen'], kids: true },
    { col: 'D', fed: 'head', state: 'single', who: ['citizen'], kids: true },
    { col: 'E', fed: 'separate', state: 'single', who: ['arrival'], before: { arrival: cells.before }, deduct: cells.before },
  ];
  const pick = (h) => `INDEX(${table.range(h)},${cells.stateRow})`;
  const row = {};
  const line = (offset, key, label, make, format = MONEY) => {
    row[key] = H + offset;
    put(sheet, `A${H + offset}`, label);
    for (const c of columns) formula(sheet, `${c.col}${H + offset}`, make(c, (k) => `${c.col}$${row[k]}`), format);
  };
  const pounds = (group, before, after) => (c) => `(${c.who.map((who) =>
    `SUM(${where[who][group](after)})+${c.before?.[who] ?? 1}*SUM(${where[who][group](before)})`).join('+')})/${cells.rate}`;
  const deduct = (c, amount) => (c.deduct ? `${c.deduct}*${amount}` : amount);
  // An amount that may shrink with income, never less than its floor.
  const worth = (slot) => (c, r) => deduct(c, `MAX(${pick(`${slot}.${c.state}.floor`)}+0,${pick(`${slot}.${c.state}.amount`)}-${pick(`${slot}.${c.state}.rate`)}*MAX(0,${r('total')}-${pick(`${slot}.${c.state}.from`)}))`);
  const split = (as) => (c, r) => [['ded', `deduction.${c.state}`], ['ex', `exemption.${c.state}`], ['dep', 'exemption.dependent']]
    .map(([k, slot]) => `IF(${pick(`${slot}.as`)}="${as}",${r(k)},0)`).join('+');

  line(1, 'investUk', 'UK interest, dividends and gains', pounds('invest', 'ukBefore', 'ukAfter'));
  line(2, 'earnUk', 'Other UK income', pounds('earn', 'ukBefore', 'ukAfter'));
  line(3, 'us', 'US income', (c) => c.who.map((who) => `SUM(${where[who].every('us')})`).join('+'));
  line(4, 'total', 'Income counted', (c, r) => `${r('investUk')}+${r('earnUk')}+${r('us')}`);
  line(5, 'sd', 'Federal standard deduction', (c) => deduct(c, param(`standardDeduction.${c.fed}`)));
  line(6, 'taxable', 'Federal taxable income', (c, r) => `MAX(0,${r('total')}-${r('sd')})`);
  line(7, 'tax', 'Federal tax before credits', (c, r) => `SUMPRODUCT((${fed.range('Year')}=${year})*(${fed.range('Route')}="${c.fed}")*(${r('taxable')}>${fed.range('From')})*(${r('taxable')}-${fed.range('From')})*${fed.range('Added rate')})`);
  line(8, 'investTax', 'UK tax paid on interest, dividends and gains', pounds('invest', 'taxBefore', 'taxAfter'));
  line(9, 'earnTax', 'UK tax paid on other income', pounds('earn', 'taxBefore', 'taxAfter'));
  const credit = (g) => (c, r) => `IF(${r('total')}=0,0,MIN(${r(`${g}Tax`)},${r('tax')}*${r(`${g}Uk`)}/${r('total')}))`;
  line(10, 'investCredit', 'Credit for UK tax on interest, dividends and gains', credit('invest'));
  line(11, 'earnCredit', 'Credit for UK tax on other income', credit('earn'));
  // Credits for children, in the IRS order: childcare, child tax credit, then the part that can be refunded.
  const figure = (name) => param(`credits.${name}`);
  const stepsOver = (income, over, each) => `ROUNDUP(MAX(0,${income}-${over})/${each},0)`;
  line(12, 'afterUk', 'Tax after the credit for UK tax', (c, r) => `${r('tax')}-${r('investCredit')}-${r('earnCredit')}`);
  line(13, 'care', 'Childcare credit', (c, r) => {
    if (!c.care) return '0';
    const part = (n) => `${figure('care.point')}*${stepsOver(r('total'), figure(`care.${n}.over`), figure(`care.${n}.each`))}`;
    const share = `MAX(${figure('care.second.floor')},MAX(${figure('care.first.floor')},${figure('care.rate')}-${part('first')})-${part('second')})`;
    return `MIN(${r('afterUk')},${cells.careCosts}*${share})`;
  });
  line(14, 'child', 'Child tax credit and credit for other dependents, before limits', (c, r) => {
    if (!c.kids) return '0';
    const full = `${cells.ssnKids}*${figure('child.amount')}+(${cells.kids}-${cells.ssnKids})*${figure('child.other')}`;
    const most = `MAX(0,${full}-${figure('child.phaseOut.less')}*${stepsOver(r('total'), figure(`child.phaseOut.${c.limit ?? 'other'}`), figure('child.phaseOut.each'))})`;
    return c.limit ? most : `IF(${start('head.qualifyingPerson')}="No",0,${most})`;
  });
  line(15, 'childUsed', 'Used against tax', (c, r) => `MIN(${r('child')},${r('afterUk')}-${r('care')})`);
  line(16, 'childBack', 'Child tax credit you can get back', (c, r) => (c.kids
    ? `MIN(${r('child')}-${r('childUsed')},${cells.ssnKids}*${figure('child.refund.most')},${figure('child.refund.rate')}*MAX(0,${c.who.map(wages).join('+')}-${figure('child.refund.earnedOver')}))`
    : '0'));
  line(17, 'federal', 'Federal tax', (c, r) => `${r('afterUk')}-${r('care')}-${r('childUsed')}-${r('childBack')}`);
  line(18, 'ded', 'State standard deduction or credit', worth('deduction'));
  line(19, 'ex', 'State exemption or credit', worth('exemption'));
  line(20, 'dep', 'State amount for children', (c) => (c.kids ? `${cells.kids}*${pick('exemption.dependent.amount')}` : '0'));
  line(21, 'stateTaxable', 'State taxable income', (c, r) => `MAX(0,${r('total')}-(${split('deduction')(c, r)}))`);
  line(22, 'stateTax', 'State tax on the full income', (c, r) => {
    const s = (h) => stateSteps.range(h);
    const x = r('stateTaxable');
    const steps = `SUMPRODUCT((${s('State')}=${pick('Code')})*(${s('Status')}="${c.state}")*(${x}>${s('From')})*(${x}-${s('From')})*${s('Added rate')})`;
    const flat = `IF(${x}>${pick('flat.over')},${pick('flat.amount')}+0,0)`;
    return `IF(OR(${pick('Kind')}="none",${pick('Kind')}="gains-only",${r('total')}=0),0,MAX(0,${steps}+${flat}-(${split('credit')(c, r)})))`;
  });
  line(23, 'after', 'Income after the move', (c, r) => `(${c.who.map((who) => `SUM(${where[who].every('ukAfter')})`).join('+')})/${cells.rate}+${r('us')}`);
  line(24, 'state', 'State tax for the time after the move', (c, r) => `IF(${r('total')}=0,0,${r('stateTax')}*${r('after')}/${r('total')})`);

  /* The answers. */
  formula(sheet, 'A3', `IF(${cells.block}<>"",${cells.block},IF(${cells.problems}>0,"Incomplete estimate. Use these figures as a starting point, and have them reviewed before you file. This tab says what is missing.",IF(${cells.checkDate},"Check the tax residence date. An earlier date can change separate returns and head of household.","The routes are listed in no order. Which one suits you depends on more than the total.")))`);
  sheet.mergeCells('A3:G3');
  tableHead(sheet, 5, ['Route', 'Federal tax', 'State tax', 'Total', 'Left to pay after US tax withheld or paid', 'Can you use it?', 'What it means', 'Read more']);
  // The heading carries the warning, so a figure is never read without it.
  const federalGaps = `${cells.problems}-IF(${yes('twoStates')},1,0)>0`;
  const flagged = (label, when) => `IF(${when},"${label} (incomplete)","${label}")`;
  const headings = { federal: flagged('Federal tax', federalGaps), state: flagged('State tax', `${cells.problems}>0`), total: flagged('Total', `${cells.problems}>0`), left: flagged('Left to pay after US tax withheld or paid', `${cells.problems}>0`) };
  Object.entries(headings).forEach(([part, text], i) => {
    const cell = `${'BCDE'[i]}5`;
    sheet.getCell(cell).value = { formula: text };
    refs[`headings.${part}`] = { sheet: 'Filing routes', cell };
  });
  const parts = { joint: ['B'], separate: ['C', 'E'], head: ['D', 'E'] };
  Object.entries(ROUTES).forEach(([route, [name, meaning, linkText, url]], i) => {
    const r = 6 + i;
    const sum = (key) => parts[route].map((col) => `${col}$${row[key]}`).join('+');
    const show = (text) => `IF(${cells.block}<>"",${cells.block},${text})`;
    // Not married: only separate returns mean anything, as two single ones.
    const figure = (text) => show(route === 'separate' ? text : `IF(${flags.marriedAtYearEnd},"${MESSAGES.head}",${text})`);
    put(sheet, `A${r}`, name, { bold: true });
    formula(sheet, `B${r}`, figure(sum('federal')), MONEY);
    formula(sheet, `C${r}`, figure(sum('state')), MONEY);
    formula(sheet, `D${r}`, figure(`${sum('federal')}+${sum('state')}`), MONEY, { bold: true });
    formula(sheet, `E${r}`, figure(`D${r}-${cells.withheld}`), MONEY);
    const can = {
      joint: show(`IF(${cells.mode}="move-year","Yes, if you both choose it","Yes")`),
      separate: show(`IF(${cells.checkDate},"Yes, but check the date","Yes")`),
      head: `IF(${cells.headOk}=1,${show(`IF(${cells.checkDate},"Yes, on your answers, but check the date","Yes, on your answers")`)},"${MESSAGES.head}")`,
    }[route];
    formula(sheet, `F${r}`, `IF(${flags.marriedAtYearEnd},${route === 'separate' ? show('"Yes, as two single returns"') : `"${MESSAGES.head}"`},${can})`);
    put(sheet, `G${r}`, meaning);
    link(sheet, `H${r}`, linkText, url);
    sheet.getRow(r).height = 64;
    for (const [part, col] of [['federal', 'B'], ['state', 'C'], ['total', 'D'], ['left', 'E'], ['available', 'F']]) refs[`routes.${route}.${part}`] = { sheet: 'Filing routes', cell: `${col}${r}` };
  });
  CREDIT_ROWS.forEach(([route], i) => {
    const page = book.getWorksheet('Start here');
    const total = parts[route].map((col) => ['care', 'childUsed', 'childBack'].map((k) => F(`${col}${row[k]}`)).join('+')).join('+');
    const text = `IF(${cells.block}<>"",${cells.block},${route === 'separate' ? total : `IF(${flags.marriedAtYearEnd},"${MESSAGES.head}",${total})`})`;
    formula(page, `B${32 + i}`, route === 'head' ? `IF(${cells.headOk}=1,${text},"${MESSAGES.head}")` : text, MONEY, { bold: true });
    page.getRow(32 + i).height = 37; // room for the longest message
    refs[`credits.${route}`] = { sheet: 'Start here', cell: `B${32 + i}` };
  });
  const investment = `B$${row.investUk}+${PEOPLE.map((who) => `SUM(${where[who].invest('us')})`).join('+')}`;
  const ends = federalKidLimits(param, cells.kids);
  formula(sheet, 'A10', `IF(AND(${cells.block}="",${cells.problems}-IF(${yes('twoStates')},1,0)=0,${PEOPLE.map(wages).join('+')}>0,B$${row.total}<${ends},${investment}<=${param('credits.earnedIncome.investmentLimit')}),HYPERLINK("${EITC_CHECK}","Your joint income may be low enough for the earned income tax credit. These figures leave it out. Check with the IRS EITC Assistant."),"")`, undefined, { color: { argb: COLORS.link }, underline: true });
  sheet.mergeCells('A10:G10');
  put(sheet, 'A9', 'A minus figure means you may get money back. If you owe $1,000 or more in federal tax, you could also owe a penalty for paying too little during the year. Summary has the rule and the last payment date.', { color: { argb: COLORS.muted } });
  sheet.mergeCells('A9:G9');

  heading(sheet, 'A11', 'Cases these figures do not fully cover');
  sheet.mergeCells('A11:D11');
  tableHead(sheet, 12, ['Your case', 'On your answers', 'What the figures do, and what to check', '', '', '', '', 'Read more']);
  sheet.mergeCells('C12:G12');
  PROBLEMS.forEach(([key, { name, text, link: [title, url] }], i) => {
    const r = 13 + i;
    put(sheet, `A${r}`, name, { bold: true });
    formula(sheet, `B${r}`, `IF(${key === 'earlierUsVisits' ? cells.checkDate : flags[key]},"Applies to you","")`, undefined, { bold: true });
    put(sheet, `C${r}`, text);
    sheet.mergeCells(`C${r}:G${r}`);
    link(sheet, `H${r}`, title, url);
    refs[`problems.${key}`] = { sheet: 'Filing routes', cell: `B${r}` };
  });

  heading(sheet, 'A21', 'What this leaves out');
  put(sheet, 'A22', 'Some of these would lower your tax. Others would raise it, such as self-employment tax and net investment income tax.');
  sheet.mergeCells('A22:G22');
  LEFT_OUT.forEach((text, i) => { put(sheet, `A${23 + i}`, `• ${text}`); sheet.mergeCells(`A${23 + i}:G${23 + i}`); });

  heading(sheet, 'A34', 'How it works');
  [
    'Federal: add the income each return counts, take off the standard deduction, then apply the brackets.',
    'Credit for UK tax: the smaller of the UK tax you paid and the US tax on the same income. Interest, dividends and gains are worked out apart from other income, because the IRS limits them separately.',
    'State: work out tax on the return’s full income, then keep the share earned after the move. States differ. This usually gives a higher figure.',
    'State figures for separate returns and head of household use the state’s single rates.',
    'In the year of the move, the new arrival gets no state deduction on a separate return.',
    'Child tax credit: it comes off after the credit for UK tax. Part of what is left can come back as a refund. With three or more children, another IRS method can give a larger refund.',
    'To be paid that refund, you or your spouse on a joint return must be a US citizen, US national or “qualified alien”, such as a green card holder, on the day you file. The IRS has drafted a new form for this, Schedule 3-A.',
    'Childcare credit: on a joint return only, up to the lower of your two wages. It cannot be refunded.',
  ].forEach((text, i) => { put(sheet, `A${35 + i}`, `• ${text}`); sheet.mergeCells(`A${35 + i}:G${35 + i}`); });
  return { cells, row };
}

/* ---------- State ---------- */

const KINDS = { none: 'No state income tax', flat: 'One flat rate', graduated: 'Rates that rise with income', 'gains-only': 'Taxes large capital gains only' };
const FIGURES = (year) => ({ official: `Official ${year} figures`, earlier: 'Some figures are from 2025. See the notes.', draft: `Draft or preliminary ${year} figures. See the notes.` });

export function buildState(book, refs, data, { states }) {
  const sheet = addSheet(book, 'State', [40, 30, 30, 50], 'State income tax');
  const { table, stateSteps, param } = data;
  put(sheet, 'A4', 'Look up another state (optional)');
  input(sheet, refs, 'stateLookup', 'B4', listOf(table.range('Name'), 'Choose a state from the list.'));
  put(sheet, 'C4', 'This changes this tab only. Filing routes uses the state on Start here.', { color: { argb: COLORS.muted } });
  sheet.mergeCells('C4:D4');
  const chosen = `IF($B$4<>"",$B$4,${at(refs, 'state')})`;
  const nRow = `IFERROR(MATCH(${chosen},${table.range('Name')},0),0)`;
  put(sheet, 'A5', 'State');
  formula(sheet, 'B5', `IF(${nRow}=0,"Choose a state",${chosen})`, undefined, { bold: true });
  put(sheet, 'A6', 'Row on the Data tab', { color: { argb: COLORS.muted } });
  formula(sheet, 'B6', nRow, undefined, { color: { argb: COLORS.muted } });
  sheet.getCell('B6').alignment = { horizontal: 'left' };
  const pick = (h) => `INDEX(${table.range(h)},$B$6)`;
  const show = (text) => `IF($B$6=0,"",${text})`;
  const choose = (h, map) => Object.entries(map).reduceRight((rest, [k, v]) => `IF(${pick(h)}=${quote(k)},${quote(v)},${rest})`, '""');

  put(sheet, 'A7', 'Type of tax');
  formula(sheet, 'B7', show(choose('Kind', KINDS)));
  put(sheet, 'A8', 'Figures used');
  formula(sheet, 'B8', show(choose('Figures', FIGURES(states.taxYear))));
  refs['state.figures'] = { sheet: 'State', cell: 'B8' };
  // The first year on the list is the year the state figures cover.
  if (data.firstYear !== states.taxYear) throw new Error('The state figures do not match the first year');
  formula(sheet, 'C8', `IF(${param('taxYear')}=INDEX(${data.years},1,1),"","This planner uses ${states.taxYear} state rates. The "&${param('taxYear')}&" rates were not published when I built it.")`, undefined, { bold: true });
  sheet.mergeCells('C8:D8');
  sheet.getRow(8).height = 32;

  tableHead(sheet, 10, ['Amounts', 'Single', 'Couple', '']);
  [['Standard deduction', 'deduction'], ['Exemption for each return', 'exemption']].forEach(([label, slot], i) => {
    const r = 11 + i;
    put(sheet, `A${r}`, label);
    ['single', 'joint'].forEach((who, j) => formula(sheet, `${'BC'[j]}${r}`, show(`IF(${pick(`${slot}.${who}.amount`)}=0,"None",${pick(`${slot}.${who}.amount`)})`), MONEY));
    formula(sheet, `D${r}`, show(`IF(${pick(`${slot}.single.as`)}="credit","Taken off the tax, not the income. ","")&IF(${pick(`${slot}.single.rate`)}>0,"Shrinks as income rises.","")`));
  });
  put(sheet, 'A13', 'Each child');
  formula(sheet, 'B13', show(`IF(${pick('exemption.dependent.amount')}=0,"None",${pick('exemption.dependent.amount')})`), MONEY);
  formula(sheet, 'D13', show(`IF(${pick('exemption.dependent.as')}="credit","Taken off the tax, not the income.","")`));

  heading(sheet, 'A15', 'Notes');
  formula(sheet, 'A16', show(`IF(${pick('Local tax')}=1,"Some places in this state add a local income tax. The planner leaves it out.",IF(${pick('Note 1')}&${pick('Note 2')}&${pick('Note 3')}="","No notes for this state.",""))`), undefined, { bold: true });
  [1, 2, 3].forEach((n) => formula(sheet, `A${16 + n}`, show(`${pick(`Note ${n}`)}&""`)));
  formula(sheet, 'A20', show(`HYPERLINK(${pick('Agency')},"Open the state tax agency’s site")`), undefined, { color: { argb: COLORS.link }, underline: true });
  formula(sheet, 'A21', show(`HYPERLINK(${pick('Source link')},"Source: "&${pick('Source')})`), undefined, { color: { argb: COLORS.link }, underline: true });
  for (let r = 16; r <= 21; r++) { sheet.mergeCells(`A${r}:D${r}`); if (r < 20) sheet.getRow(r).height = 32; }

  tableHead(sheet, 23, ['Single: income from', 'Single: rate', 'Couple: income from', 'Couple: rate']);
  const most = Math.max(...states.states.flatMap((s) => [s.single.length, s.joint.length]));
  for (let n = 1; n <= most; n++) {
    ['single', 'joint'].forEach((who, j) => ['From', 'Rate'].forEach((h, k) => {
      const text = show(`IF(${n}>${pick(`${who}.count`)},"",INDEX(${stateSteps.range(h)},${pick(`${who}.first`)}+${n - 1}))`);
      formula(sheet, `${'ABCD'[2 * j + k]}${23 + n}`, text, h === 'Rate' ? '0.00%' : MONEY).alignment = { horizontal: 'left' };
    }));
  }
  const after = 24 + most;
  put(sheet, `A${after}`, 'Income here means income after deductions.', { color: { argb: COLORS.muted } });
  put(sheet, `A${after + 1}`, `${states.credit.text} ${states.credit.license}.`, { color: { argb: COLORS.muted } });
  sheet.mergeCells(`A${after + 1}:D${after + 1}`);
  sheet.getRow(after + 1).height = 32;
  link(sheet, `A${after + 2}`, 'Tax Foundation: 2026 state income tax rates', states.credit.url);
}
