/* The last pass over the planner: spacing, lines, fonts and colors. It changes
   how a tab looks, never what a cell says, so the sums stay in the other files. */
import { COLORS, YEAR, addAnswers } from './sheets.mjs';

const LINE = { style: 'thin', color: { argb: 'FFDDE3EA' } };
const BOX = { style: 'thin', color: { argb: 'FFE3CF86' } };
const TABS = { fill: 'FFE0B93A', read: COLORS.head, extra: 'FF9AA3AD' };

// width: columns a reader uses. next: the tab to open afterwards.
const LAYOUT = {
  'Start here': { tab: 'fill', width: 3, next: 'Documents', leftOnly: true },
  Documents: { tab: 'fill', width: 6, next: 'Income', leftOnly: true },
  Income: { tab: 'fill', width: 8, next: 'Filing routes' },
  'Filing routes': { tab: 'read', width: 8, next: 'State', compact: [13, 20], narrow: { from: 48, width: 5 } },
  State: { tab: 'read', width: 4, next: 'Accounts', noLinesFrom: 24 },
  Accounts: { tab: 'fill', width: 9, next: 'Summary' },
  Summary: { tab: 'read', width: 5 },
  About: { tab: 'extra', width: 2 },
  Data: { tab: 'extra', width: 0 },
};

const ANSWER = /^(routes|credits|keep|fbar|form8938)\.|^summary\.(joint|separate|head|fbar|form8938)\./;

const covered = (cell) => cell.isMerged && cell.master !== cell;
const yearJoin = `&${YEAR}&`;

// What a cell will say, where that is known now. Other formulas give their longest message.
function wording(cell) {
  const { value } = cell;
  if (value === null || value === undefined) return '';
  if (value.formula) {
    const parts = value.formula.match(/"(?:[^"]|"")*"/g) || [];
    if (parts.length && parts.join(yearJoin) === value.formula) return parts.map((p) => p.slice(1, -1)).join('2026');
    if (value.formula.includes('HYPERLINK')) return '';
    return parts.reduce((most, p) => (p.length > most.length ? p : most), '');
  }
  return typeof value === 'object' ? value.text || '' : String(value);
}

function widthOf(sheet, cell) {
  let width = 0;
  for (let c = cell.col; c === cell.col || (sheet.getCell(cell.row, c).isMerged && sheet.getCell(cell.row, c).master === cell); c++) width += sheet.getColumn(c).width;
  return width;
}

export function style(book, refs) {
  const answers = new Set(Object.entries(refs).filter(([path]) => ANSWER.test(path)).map(([, r]) => `${r.sheet}!${r.cell}`));
  for (const sheet of book.worksheets) {
    const { tab, width, next, noLinesFrom = Infinity, narrow, compact, leftOnly } = LAYOUT[sheet.name];
    sheet.properties.tabColor = { argb: TABS[tab] };
    if (next) {
      const cell = sheet.getCell('C2');
      // A formula, because ExcelJS writes links between tabs as outside links.
      cell.value = { formula: `HYPERLINK("#'${next}'!A1","Next: ${next}")` };
      cell.font = { bold: true, underline: true, color: { argb: COLORS.link } };
    }
    if (!width) continue;

    const shaded = [];
    sheet.eachRow((row, r) => {
      if (r === 1) return;
      const first = row.getCell(1);
      const isHead = first.fill?.fgColor?.argb === COLORS.head;
      let height = 0;
      let others = false;
      row.eachCell({ includeEmpty: true }, (cell, c) => {
        if (covered(cell)) return;
        cell.font = { name: 'Calibri', size: 11, ...cell.font };
        const text = wording(cell);
        const lines = Math.ceil((text.length * cell.font.size * (cell.font.bold ? 1.05 : 1)) / 11 / (widthOf(sheet, cell) - 1));
        if (cell.alignment?.wrapText) height = Math.max(height, lines * 15);
        const open = cell.protection?.locked === false;
        const side = !leftOnly && /[#%]/.test(cell.numFmt || '') ? { horizontal: 'right' } : c > 1 ? { horizontal: 'left', indent: 1 } : {};
        cell.alignment = { vertical: 'middle', ...side, ...cell.alignment, ...(cell.alignment?.vertical === 'top' ? { vertical: 'middle' } : {}) };
        if (c > 1 && c <= width && (open || cell.value !== null)) others = true;
        if (open) cell.border = { top: BOX, bottom: BOX, left: BOX, right: BOX };
        if (answers.has(`${sheet.name}!${cell.address}`)) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.answer } };
          shaded.push(cell.address);
        }
      });
      const heading = first.font?.size > 11;
      if (heading) row.height = 30;
      else if (compact && r >= compact[0] && r <= compact[1]) row.height = 17; // often blank
      else if (height) row.height = Math.max(row.height || 0, height + (isHead ? 10 : 7));
      if (heading || isHead || !others || first.value === null || first.value.hyperlink || r < 5 || r >= noLinesFrom) return;
      for (let c = 1; c <= (narrow && r >= narrow.from ? narrow.width : width); c++) {
        const cell = row.getCell(c);
        if (cell.protection?.locked !== false) cell.border = { ...cell.border, bottom: LINE };
      }
    });
    addAnswers(sheet, shaded);

    // A heading over a column of figures lines up with them.
    sheet.eachRow((row, r) => row.eachCell((cell, c) => {
      if (cell.fill?.fgColor?.argb !== COLORS.head || r === 1) return;
      if (sheet.getCell(r + 1, c).alignment?.horizontal === 'right') cell.alignment = { ...cell.alignment, horizontal: 'right', indent: 0 };
    }));
  }
}
