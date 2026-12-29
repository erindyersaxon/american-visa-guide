/* The Documents tab: what to gather, how to save it and how long to keep it.
   The periods come from the pages linked beside them. See docs/tax-planner.md. */
import { addSheet, put, formula, link, heading, tableHead, input, at, YEAR } from './sheets.mjs';

const MUTED = { color: { argb: 'FF5A5A5A' } };
const DATE = 'd mmmm yyyy';
export const STATUSES = ['Need it', 'Have it', 'Saved', 'Not for me'];

const IRS = {
  gather: ['IRS: Gather your documents', 'https://www.irs.gov/filing/gather-your-documents'],
  p17: ['IRS Publication 17: records', 'https://www.irs.gov/publications/p17'],
  p501: ['IRS Publication 501', 'https://www.irs.gov/publications/p501'],
  p503: ['IRS Publication 503: childcare', 'https://www.irs.gov/publications/p503'],
  p514: ['IRS Publication 514: foreign tax credit', 'https://www.irs.gov/publications/p514'],
  p519: ['IRS Publication 519: aliens', 'https://www.irs.gov/publications/p519'],
  tc305: ['IRS Topic 305: Recordkeeping', 'https://www.irs.gov/taxtopics/tc305'],
  fbar: ['IRS: FBAR records', 'https://www.irs.gov/businesses/small-businesses-self-employed/report-of-foreign-bank-and-financial-accounts-fbar'],
  itin: ['IRS: ITIN', 'https://www.irs.gov/tin/itin/individual-taxpayer-identification-number-itin'],
  pin: ['IRS: Identity Protection PIN', 'https://www.irs.gov/identity-theft-fraud-scams/get-an-identity-protection-pin'],
  premium: ['IRS: Premium tax credit', 'https://www.irs.gov/affordable-care-act/individuals-and-families/the-premium-tax-credit-the-basics'],
  rates: ['IRS: yearly average rates', 'https://www.irs.gov/individuals/international-taxpayers/yearly-average-currency-exchange-rates'],
};
const UK = {
  forms: ['GOV.UK: P45, P60 and P11D', 'https://www.gov.uk/paye-forms-p45-p60-p11d'],
  account: ['GOV.UK: personal tax account', 'https://www.gov.uk/personal-tax-account'],
  sa302: ['GOV.UK: SA302 tax calculation', 'https://www.gov.uk/sa302-tax-calculation'],
  keep: ['GOV.UK: how long to keep records', 'https://www.gov.uk/keeping-your-pay-tax-records/how-long-to-keep-your-records'],
  pension: ['GOV.UK: tax on your pension', 'https://www.gov.uk/tax-on-pension'],
};

const GOOD = 'For good';
const SOLD = 'Three years after you file for the year you sell';

// [document, what to save and where to find it, how long (a period or words), source]
const GROUPS = [
  ['About you', [
    ['Social Security number or ITIN for each person on the return', 'Have the numbers ready for both of you and each child. Keep the cards and letters somewhere safe, not in this file.', GOOD, IRS.itin],
    ['Identity Protection PIN, if you have one', 'The IRS gives you a new one each year. Give it only to your preparer when you file.', 'Until next year’s PIN', IRS.pin],
    ['Last year’s US tax return', 'The IRS uses a figure from it to check who you are when you file online.', GOOD, IRS.gather],
    ['Proof of the move date, and a list of days in the US', 'Copy the stamped immigrant visa and keep the boarding pass. You get no I-94 for that entry. For earlier visits, print your I-94 travel history.', GOOD, IRS.p519],
    ['Signed statement for a joint return in the year of the move', 'Save a copy of the statement you both sign and attach. Neither of you can make this choice again, so you may need to show it.', GOOD, IRS.p519],
  ]],
  ['US income', [
    ['W-2 from each US employer', 'Save your last pay stub of the year too, so you can check one against the other.', 'Until you start getting Social Security benefits', IRS.p17],
    ['1099 forms', 'From banks, brokers, retirement plans and state tax refunds.', 'three', IRS.gather],
    ['Form 1095-A, if you bought Marketplace health insurance', 'From your Marketplace account.', 'three', IRS.premium],
  ]],
  ['UK income and tax', [
    ['Every UK payslip from January to December {year}', 'The US year is the calendar year, so a P60 alone does not match it. Download payslips before you leave the job.', 'ten', IRS.p514],
    ['P60s, P45 and P11D', 'Save the P60 for each UK tax year that overlaps {year}, the P45 from any job you left, and a P11D if you had company benefits.', 'ten', UK.forms],
    ['Proof of UK tax paid', 'Your personal tax account shows the Income Tax you paid in the previous five years. Save it each year.', 'ten', UK.account],
    ['Self Assessment return and tax calculation, if you filed one', 'Save the return, the SA302 and proof of each payment.', 'ten', UK.sa302],
    ['Interest and dividends', 'Statements that show what each account paid from January to December, including ISAs.', 'ten', IRS.p514],
    ['Investments: what you paid and when', 'Purchase and sale records, including inside an ISA.', SOLD, IRS.tc305],
    ['Pension statements', 'The planner counts a pension as ordinary income, which may be wrong. Look yours up on GOV.UK.', 'ten', UK.pension],
    ['The exchange rates you used', 'Save the page as a PDF, with the date.', 'ten', IRS.rates],
  ]],
  ['Accounts outside the US', [
    ['For each account: name on it, number, bank name and address, type, highest balance', 'The IRS asks you to keep these five facts for the FBAR. Bank statements can show them.', 'fbar', IRS.fbar],
    ['Copy of the FBAR you filed, with its confirmation', 'You file it on the FinCEN website, apart from your tax return.', 'fbar', IRS.fbar],
  ]],
  ['Credits and deductions', [
    ['Proof each child lived with you', 'School or doctor’s letters that show the address and dates.', 'three', IRS.p501],
    ['Childcare: who, where and how much', 'Provider’s name, address and tax number, with receipts.', 'three', IRS.p503],
    ['Other costs', 'Student loan interest, tuition, mortgage interest, property tax, gifts to charity, and retirement or health savings.', 'three', IRS.gather],
  ]],
  ['Homes', [
    ['Any home you own, in either country', 'Purchase papers, fees and the cost of improvements. Add the sale papers when you sell.', SOLD, IRS.p17],
  ]],
  ['After you file', [
    ['Complete federal and state returns', 'Save the full PDF with every form, and the message that says the IRS accepted it.', GOOD, IRS.p17],
    ['Payments, refunds and letters', 'Proof you paid, and anything the IRS, HMRC or your state sends you.', 'three', IRS.tc305],
  ]],
];

export function buildDocuments(book, refs, data) {
  const sheet = addSheet(book, 'Documents', [46, 64, 16, 30, 32, 36], 'Documents to gather and keep');
  const { param } = data;
  put(sheet, 'A3', 'Tick off each document, then use it to fill in Income and Accounts. Choose “Not for me” to skip a row.');
  sheet.mergeCells('A3:F3');
  sheet.mergeCells('A4:F4');

  /* How long to keep it. */
  heading(sheet, 'A6', 'How long to keep records for {year}');
  put(sheet, 'A7', 'Date you filed your {year} federal return');
  input(sheet, refs, 'filedDate', 'B7', 'date', DATE);
  put(sheet, 'C7', 'Leave blank until you file, and the filing deadline is used. Type the month as a word, like 1 March 2027.', MUTED);
  sheet.mergeCells('C7:F7');
  tableHead(sheet, 8, ['Rule', 'What it covers', '', 'Keep until at least', '', 'Source']);
  const due = param('dueDay');
  const filed = `MAX(${due},IF(ISNUMBER(${at(refs, 'filedDate')}),${at(refs, 'filedDate')},0))`; // an early return counts from the deadline
  const PERIODS = [
    ['three', 'Three years after you file', 'The usual IRS period for income, deductions and credits.', `EDATE(${filed},36)`, IRS.tc305],
    ['six', 'Six years after you file', 'If you leave out more than a quarter of your income, or more than $5,000 from accounts and assets outside the US.', `EDATE(${filed},72)`, IRS.tc305],
    ['fbar', 'Five years after the FBAR is due', 'Counted from the October date, to be safe.', `DATE(${YEAR}+6,10,15)`, IRS.fbar],
    ['ten', 'Ten years after the return is due', 'Proof of UK tax. You have ten years to claim or correct the credit for it.', `EDATE(${due},120)`, IRS.p514],
    ['uk', '22 months after the UK tax year ends', 'HMRC’s period if you send a Self Assessment return on time. It is longer if you are self-employed or a landlord.', `DATE(${YEAR}+3,2,5)`, UK.keep],
  ];
  const cellOf = {};
  PERIODS.forEach(([key, rule, covers, text, source], i) => {
    const r = 9 + i;
    put(sheet, `A${r}`, rule, { bold: true });
    put(sheet, `B${r}`, covers);
    formula(sheet, `D${r}`, text, DATE);
    link(sheet, `F${r}`, ...source);
    cellOf[key] = `$D$${r}`;
    refs[`keep.${key}`] = { sheet: 'Documents', cell: `D${r}` };
  });
  put(sheet, 'A14', 'My suggestion: keep the whole folder', { bold: true });
  put(sheet, 'B14', 'One date is easier to follow than five. Keep anything marked “For good” longer, and home and investment papers until after you sell.');
  formula(sheet, 'D14', `MAX(${Object.values(cellOf).join(',')})`, DATE, { bold: true });
  refs['keep.folder'] = { sheet: 'Documents', cell: 'D14' };
  put(sheet, 'A15', 'If you should have filed a US return and did not, there is no time limit, so keep everything. States set their own periods.', MUTED);
  sheet.mergeCells('A15:F15');

  /* How to save it. */
  heading(sheet, 'A17', 'How to save it');
  const tips = [
    'Make one folder for each US tax year, for example “{year} US tax”. Inside it, use the headings in this list as folder names.',
    'Start each file name with its date, for example “{year}-12 UK payslip”. The files then sort themselves.',
    'Download payslips, statements and P60s before you leave a job or close an account. You may lose access.',
    'Keep the paper originals of UK tax papers. For proof of foreign tax, the IRS asks for the original, a duplicate original or a certified copy.',
    'For other papers, a clear scan is fine. The IRS holds digital records to the same rules as paper, so check you can read every page.',
    'Back up the folder, use a strong password you use nowhere else, and turn on two-step sign-in.',
    'Do not type Social Security numbers, PINs or full account numbers into this planner. Ask your preparer for a secure way to send files.',
  ];
  tips.forEach((text, i) => { put(sheet, `A${18 + i}`, `• ${text}`); sheet.mergeCells(`A${18 + i}:F${18 + i}`); });
  link(sheet, 'A25', 'IRS Publication 4524: keep your tax data safe', 'https://www.irs.gov/pub/irs-pdf/p4524.pdf');

  /* The list. */
  let row = 27;
  let n = 0;
  const statusCells = [];
  for (const [title, items] of GROUPS) {
    heading(sheet, `A${row}`, title);
    tableHead(sheet, row + 1, ['Document', 'What to save, and where to find it', 'Status', 'Keep until at least', 'Where you saved it (optional)', 'Read more']);
    row += 2;
    for (const [name, what, period, source] of items) {
      put(sheet, `A${row}`, name, { bold: true });
      put(sheet, `B${row}`, what);
      input(sheet, refs, `documents.${n}.status`, `C${row}`, { type: 'list', formulae: [`"${STATUSES.join(',')}"`], error: 'Choose from the list.' });
      if (cellOf[period]) formula(sheet, `D${row}`, cellOf[period], DATE);
      else put(sheet, `D${row}`, period);
      input(sheet, refs, `documents.${n}.place`, `E${row}`);
      link(sheet, `F${row}`, ...source);
      statusCells.push(`C${row}`);
      row += 1;
      n += 1;
    }
    row += 1;
  }
  const range = `$C$${statusCells[0].slice(1)}:$C$${statusCells.at(-1).slice(1)}`;
  const done = STATUSES.slice(1).map((s) => `COUNTIF(${range},"${s}")`).join('-');
  // The count sits in the workings so a test and the line at the top read the same cell.
  put(sheet, `A${row}`, 'Documents still to find', MUTED);
  formula(sheet, `D${row}`, `${n}-${done}`, '0', MUTED);
  refs['documents.left'] = { sheet: 'Documents', cell: `D${row}` };
  formula(sheet, 'A4', `IF($D$${row}=0,"Every document is found or marked “Not for me”.","Still to find: "&$D$${row}&" of ${n}.")`, undefined, { bold: true });
}
