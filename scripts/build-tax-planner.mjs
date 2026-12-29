// Builds the tax and FBAR planner, one spreadsheet per tax year, from the
// figures in data/tax-planner/. Yearly steps: docs/tax-planner.md.
// Design: docs/superpowers/specs/2026-12-29-tax-fbar-planner-design.md
import ExcelJS from 'exceljs';
import { buildData, buildStart, buildIncome, buildRoutes, buildState } from './tax-planner/sheets.mjs';

export { OWNERS } from './tax-planner/sheets.mjs';

const TABS = ['Start here', 'Income', 'Filing routes', 'State', 'Data'];

export function buildPlanner({ federal, states, types, generatedAt }) {
  const book = new ExcelJS.Workbook();
  book.creator = 'American Visa Guide';
  book.created = generatedAt;
  book.calcProperties.fullCalcOnLoad = true;
  const refs = {};
  const source = { federal, states, types, generatedAt };
  // Data comes first because every other tab points at it; the tabs are put in reading order at the end.
  const data = buildData(book, source);
  buildStart(book, refs, data, source);
  const where = buildIncome(book, refs);
  buildRoutes(book, refs, data, where);
  buildState(book, refs, data, source);
  for (const sheet of book.worksheets) sheet.orderNo = TABS.indexOf(sheet.name);
  return { book, refs };
}
