// Works out a finished planner the way a spreadsheet app would, for tests only.
// HyperFormula 3.0.0 is GPL and is never shipped to readers.
const { HyperFormula } = require('hyperformula');

const engines = new WeakMap();
const serial = (iso) => Math.round((Date.parse(`${iso}T00:00:00Z`) - Date.UTC(1899, 11, 30)) / 86400000);

function plain(value) {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'object') return value;
  if (value instanceof Date) return serial(value.toISOString().slice(0, 10));
  if (value.formula) return `=${value.formula}`;
  if (value.richText) return value.richText.map((t) => t.text).join('');
  return value.text ?? null;
}

function engineFor(book) {
  if (!engines.has(book)) {
    const sheets = {};
    for (const sheet of book.worksheets) {
      const rows = [];
      for (let r = 1; r <= sheet.rowCount; r++) {
        const row = [];
        // The second cell of a merged pair repeats the first one's value.
        for (let c = 1; c <= sheet.columnCount; c++) {
          const cell = sheet.getCell(r, c);
          row.push(cell.isMerged && cell.master !== cell ? null : plain(cell.value));
        }
        rows.push(row);
      }
      sheets[sheet.name] = rows;
    }
    engines.set(book, HyperFormula.buildFromSheets(sheets, { licenseKey: 'gpl-v3', useArrayArithmetic: true }));
  }
  return engines.get(book);
}

// Turns the model's input object into [path, cell value] pairs.
function flatten(input, labels) {
  const out = [];
  const add = (path, value) => {
    if (value === undefined || value === null) return;
    out.push([path, typeof value === 'boolean' ? (value ? 'Yes' : 'No') : value]);
  };
  const { people = {}, accounts = [], head = {}, livedAbroad = {}, state, residenceDate, ...rest } = input;
  for (const [k, v] of Object.entries(rest)) add(k, v);
  add('state', labels.state(state));
  if (residenceDate) add('residenceDate', /^\d{4}-/.test(residenceDate) ? serial(residenceDate) : residenceDate); // words stay words
  for (const [k, v] of Object.entries(head)) add(`head.${k}`, v);
  for (const [k, v] of Object.entries(livedAbroad)) add(`livedAbroad.${k}`, v);
  for (const [who, person] of Object.entries(people)) {
    add(`people.${who}.withheldFederal`, person.withheldFederal);
    add(`people.${who}.withheldState`, person.withheldState);
    for (const [row, cells] of Object.entries(person.rows || {}))
      for (const [column, value] of Object.entries(cells)) add(`people.${who}.${row}.${column}`, value);
  }
  accounts.forEach((account, i) => {
    for (const [k, v] of Object.entries(account)) add(`accounts.${i}.${k}`, labels[k] ? labels[k](v) : v);
  });
  return out;
}

/* Returns a reader: get(path) gives a result, get.all() every cell on every tab. */
function recalc(book, refs, input, labels) {
  const engine = engineFor(book);
  const address = ({ sheet, cell }) => engine.simpleCellAddressFromString(cell, engine.getSheetId(sheet));
  const values = new Map(flatten(input, labels));
  engine.batch(() => {
    for (const [path, ref] of Object.entries(refs)) if (ref.input) engine.setCellContents(address(ref), values.get(path) ?? null);
  });
  for (const path of values.keys()) if (!refs[path]?.input) throw new Error(`No input cell for ${path}`);
  const results = new Map(Object.entries(refs).map(([path, ref]) => [path, engine.getCellValue(address(ref))]));
  const cells = engine.getAllSheetsValues();
  const get = (path) => {
    if (!results.has(path)) throw new Error(`No cell called ${path}`);
    return results.get(path);
  };
  get.all = () => Object.entries(cells).flatMap(([sheet, rows]) => rows.flatMap((row, r) => row.map((value, c) => ({ sheet, r: r + 1, c: c + 1, value }))));
  return get;
}

const isErrorValue = (v) => Boolean(v && typeof v === 'object' && 'type' in v);

module.exports = { recalc, isErrorValue };
