import fs from 'fs';
import path from 'path';
import xlsx from 'xlsx';

const root = process.cwd();
const dataDir = path.join(root, 'data', 'who');
const outFile = path.join(root, 'src', 'data', 'whoGrowth.ts');

const readSheetRows = (filePath) => {
  const workbook = xlsx.readFile(filePath);
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  return xlsx.utils.sheet_to_json(sheet, { header: 1, raw: true });
};

const parseLmsRows = (rows) => {
  const data = [];
  for (let i = 1; i < rows.length; i += 1) {
    const row = rows[i];
    if (!row || row.length < 4) continue;
    const month = Number(row[0]);
    if (!Number.isFinite(month)) continue;
    const L = Number(row[1]);
    const M = Number(row[2]);
    const S = Number(row[3]);
    if (![L, M, S].every(Number.isFinite)) continue;
    data.push({ month, L, M, S });
  }
  return data;
};

const loadWfa = (sex) => {
  const fileName = sex === 'female' ? 'wfa_girls_0-5.xlsx' : 'wfa_boys_0-5.xlsx';
  return parseLmsRows(readSheetRows(path.join(dataDir, fileName)));
};

const loadLhfa = (sex) => {
  const fileName0to2 = sex === 'female' ? 'lhfa_girls_0-2.xlsx' : 'lhfa_boys_0-2.xlsx';
  const fileName2to5 = sex === 'female' ? 'lhfa_girls_2-5.xlsx' : 'lhfa_boys_2-5.xlsx';
  const part0to2 = parseLmsRows(readSheetRows(path.join(dataDir, fileName0to2)));
  const part2to5 = parseLmsRows(readSheetRows(path.join(dataDir, fileName2to5)));

  const byMonth = new Map();
  part0to2.forEach((entry) => {
    if (entry.month <= 24) byMonth.set(entry.month, entry);
  });
  part2to5.forEach((entry) => {
    if (entry.month > 24) byMonth.set(entry.month, entry);
  });

  return Array.from(byMonth.values()).sort((a, b) => a.month - b.month);
};

const formatNumber = (value) => {
  const fixed = Number(value).toFixed(5);
  return fixed.replace(/\.?0+$/, '');
};

const formatEntries = (entries) =>
  entries
    .map(
      (entry) =>
        `  { month: ${entry.month}, L: ${formatNumber(entry.L)}, M: ${formatNumber(entry.M)}, S: ${formatNumber(entry.S)} }`
    )
    .join(',\n');

const buildData = () => {
  const wfaFemale = loadWfa('female');
  const wfaMale = loadWfa('male');
  const lhfaFemale = loadLhfa('female');
  const lhfaMale = loadLhfa('male');

  const content = `// WHO Child Growth Standards (L, M, S) for 0-5 years.
// Sources: https://www.who.int/tools/child-growth-standards/standards and
// https://cdn.who.int/media/docs/default-source/child-growth/child-growth-standards/indicators/
export type Sex = 'female' | 'male';
export type LmsEntry = { month: number; L: number; M: number; S: number };

export const whoWFA: Record<Sex, LmsEntry[]> = {
  female: [
${formatEntries(wfaFemale)}
  ],
  male: [
${formatEntries(wfaMale)}
  ]
};

export const whoLHFA: Record<Sex, LmsEntry[]> = {
  female: [
${formatEntries(lhfaFemale)}
  ],
  male: [
${formatEntries(lhfaMale)}
  ]
};
`;

  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, content, 'utf8');
  console.log(`Wrote ${outFile}`);
};

buildData();
