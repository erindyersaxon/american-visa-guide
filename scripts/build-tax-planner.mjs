// Builds the tax and FBAR planner, one spreadsheet with a choice of tax year, from the
// figures in data/tax-planner/. Runs at deploy (vercel.json buildCommand) and
// as `npm run build:tax-planner`. Yearly steps: docs/tax-planner.md.
// Design: docs/superpowers/specs/2026-12-29-tax-fbar-planner-design.md
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ExcelJS from 'exceljs';
import { buildData, buildStart, buildIncome, buildRoutes, buildState, colorByYear } from './tax-planner/sheets.mjs';
import { buildAccounts, buildSummary, buildAbout } from './tax-planner/answer-sheets.mjs';
import { buildDocuments } from './tax-planner/documents.mjs';
import { style } from './tax-planner/style.mjs';

export { OWNERS } from './tax-planner/sheets.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const TABS = ['Start here', 'Documents', 'Income', 'Filing routes', 'State', 'Accounts', 'Summary', 'About', 'Data'];
export const YEARS = [2026, 2027]; // the first is the year the state figures cover, and the one a new file opens on
export const OUTPUT = path.join(ROOT, 'public/downloads/american-visa-guide-tax-planner.xlsx');

// federal: one entry a year, in the order of YEARS.
export function buildPlanner({ federal, states, types, generatedAt }) {
  const book = new ExcelJS.Workbook();
  book.creator = 'American Visa Guide';
  book.created = generatedAt;
  book.calcProperties.fullCalcOnLoad = true;
  const refs = {}; // path -> where that answer or result sits
  const source = { federal, states, types, generatedAt };
  // Data comes first because every other tab points at it. The tabs are put in reading order at the end.
  const data = buildData(book, source);
  buildStart(book, refs, data);
  buildDocuments(book, refs, data);
  const where = buildIncome(book, refs);
  const routes = buildRoutes(book, refs, data, where);
  buildState(book, refs, data, source);
  buildAccounts(book, refs, data, routes);
  buildSummary(book, refs, data, where, routes);
  buildAbout(book, source);
  style(book, refs);
  colorByYear(book);
  for (const sheet of book.worksheets) sheet.orderNo = TABS.indexOf(sheet.name);
  return { book, refs };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const read = (name) => JSON.parse(fs.readFileSync(path.join(ROOT, 'data/tax-planner', name), 'utf8'));
  const [states, types] = [read('states-2026.json'), read('account-types.json')];
  const { book } = buildPlanner({ federal: YEARS.map((year) => read(`federal-${year}.json`)), states, types, generatedAt: new Date() });
  fs.mkdirSync(path.dirname(OUTPUT), { recursive: true });
  await book.xlsx.writeFile(OUTPUT);
  console.log(`Tax planner: ${path.relative(ROOT, OUTPUT)}`);
}
