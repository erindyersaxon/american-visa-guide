/* Builds data/tax-planner/states-2026.json.
   Base: Tax Foundation's yearly table (CC BY-NC 4.0, reformatted here).
   On top: states-official-2026.json, figures read on each state's own site.
   Usage: node scripts/tax-planner/import-states.mjs <Tax Foundation .xlsx> */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const NAMES = `Ala.=AL=Alabama|Alaska=AK=Alaska|Ariz.=AZ=Arizona|Ark.=AR=Arkansas|Calif.=CA=California|Colo.=CO=Colorado|Conn.=CT=Connecticut|Del.=DE=Delaware|Fla.=FL=Florida|Ga.=GA=Georgia|Hawaii=HI=Hawaii|Idaho=ID=Idaho|Ill.=IL=Illinois|Ind.=IN=Indiana|Iowa=IA=Iowa|Kans.=KS=Kansas|Ky.=KY=Kentucky|La.=LA=Louisiana|Maine=ME=Maine|Md.=MD=Maryland|Mass.=MA=Massachusetts|Mich.=MI=Michigan|Minn.=MN=Minnesota|Miss.=MS=Mississippi|Mo.=MO=Missouri|Mont.=MT=Montana|Nebr.=NE=Nebraska|Nev.=NV=Nevada|N.H.=NH=New Hampshire|N.J.=NJ=New Jersey|N.M.=NM=New Mexico|N.Y.=NY=New York|N.C.=NC=North Carolina|N.D.=ND=North Dakota|Ohio=OH=Ohio|Okla.=OK=Oklahoma|Ore.=OR=Oregon|Pa.=PA=Pennsylvania|R.I.=RI=Rhode Island|S.C.=SC=South Carolina|S.D.=SD=South Dakota|Tenn.=TN=Tennessee|Tex.=TX=Texas|Utah=UT=Utah|Vt.=VT=Vermont|Va.=VA=Virginia|Wash.=WA=Washington|W.Va.=WV=West Virginia|Wis.=WI=Wisconsin|Wyo.=WY=Wyoming|D.C.=DC=District of Columbia`
  .split('|').map((x) => x.split('=')).reduce((m, [abbr, code, name]) => m.set(abbr, { code, name }), new Map());

// "$153 credit" -> credit; 1500 -> deduction; "n.a." or 0 -> null
function amount(cell) {
  const n = Number(String(cell ?? '').replace(/[^0-9.]/g, '').replace(/^\.+|\.+$/g, ''));
  if (!n) return null;
  return { amount: n, as: /credit/i.test(String(cell)) ? 'credit' : 'deduction' };
}

/* rows: arrays of cells in the table's column order
   [state, single rate, single from, joint rate, joint from, std single,
    std couple, exemption single, exemption couple, dependent] */
export function parseStates(rows) {
  const states = [];
  let current = null;
  for (const row of rows) {
    const label = String(row[0] ?? '').trim();
    const abbr = label.split(' (')[0].trim();
    if (NAMES.has(abbr)) {
      current = {
        ...NAMES.get(abbr), kind: 'none', single: [], joint: [],
        deduction: { single: amount(row[5]), joint: amount(row[6]) },
        exemption: { single: amount(row[7]), joint: amount(row[8]), dependent: amount(row[9]) },
        notes: [], localTax: false,
      };
      states.push(current);
    }
    if (!current) continue;
    if (/\((?:[a-z]+, )*a[,)]/.test(label)) current.localTax = true;
    if (/capital gains/i.test(String(row[1]))) current.kind = 'gains-only';
    if (typeof row[1] === 'number') current.single.push([row[2], row[1]]);
    if (typeof row[3] === 'number') current.joint.push([row[4], row[3]]);
    // Washington's amounts sit on the row after its label.
    if (current.kind === 'gains-only' && amount(row[5])) current.deduction = { single: amount(row[5]), joint: amount(row[6]) };
  }
  for (const s of states) if (s.kind !== 'gains-only') s.kind = kindOf(s);
  return states;
}

function kindOf(s) {
  const taxed = s.single.filter(([, rate]) => rate > 0);
  if (!taxed.length) return 'none';
  return taxed.length === 1 ? 'flat' : 'graduated';
}

export function applyOfficial(states, official) {
  return states.map((base) => {
    const merged = { ...base, ...official.states[base.code] };
    if (merged.kind !== 'gains-only') merged.kind = kindOf(merged);
    return merged;
  });
}

async function readRows(file) {
  const { default: ExcelJS } = await import('exceljs');
  const book = new ExcelJS.Workbook();
  await book.xlsx.readFile(file);
  const sheet = book.getWorksheet('2026');
  const value = (cell) => {
    const v = cell.value;
    if (v && typeof v === 'object') return v.richText ? v.richText.map((t) => t.text).join('') : v.result ?? '';
    return v ?? '';
  };
  const rows = [];
  for (let r = 3; r <= 218; r++) {
    const row = sheet.getRow(r);
    rows.push(['A', 'B', 'D', 'E', 'G', 'H', 'I', 'J', 'K', 'L'].map((c) => value(row.getCell(c))));
  }
  return rows;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'data', 'tax-planner');
  const official = JSON.parse(fs.readFileSync(path.join(dir, 'states-official-2026.json'), 'utf8'));
  const states = applyOfficial(parseStates(await readRows(process.argv[2])), official);
  const head = {
    taxYear: 2026,
    asOf: official.asOf,
    credit: {
      text: 'Base table: Tax Foundation, 2026 State Individual Income Tax Rates and Brackets, as of 11 February 2026. Reformatted, and updated with each state’s own figures.',
      url: 'https://taxfoundation.org/data/all/state/state-income-tax-rates-2026/',
      license: 'CC BY-NC 4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-nc/4.0/',
    },
  };
  const body = states.map((s) => `    ${JSON.stringify(s)}`).join(',\n');
  fs.writeFileSync(path.join(dir, 'states-2026.json'),
    `${JSON.stringify(head, null, 2).slice(0, -2)},\n  "states": [\n${body}\n  ]\n}\n`);
  console.log(`Wrote ${states.length} states`);
}
