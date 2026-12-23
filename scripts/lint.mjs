// Check resources.csv before a PR is merged.
// Usage: node scripts/lint.mjs
import { readFileSync } from 'node:fs';

const CSV_FILE = new URL('../resources.csv', import.meta.url);
const COLUMNS = ['Category', 'Name', 'URL', 'Description', 'Tags', 'Pricing'];
const PRICING = new Set(['Free', 'Free + Pro', 'Paid', 'Free + Paid']);

function parseCsv(text) {
  const rows = []; let row = [], field = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i+1] === '"') { field += '"'; i++; } else q = false; } else field += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field); field = ''; if (row.some((x) => x !== '')) rows.push(row); row = []; }
    else if (c !== '\r') field += c;
  }
  if (field !== '' || row.length) { row.push(field); if (row.some((x) => x !== '')) rows.push(row); }
  return rows;
}

let errors = 0;
function fail(msg) { console.error('Lint error:', msg); errors++; }

const rows = parseCsv(readFileSync(CSV_FILE, 'utf-8'));
const header = rows.shift();
if (JSON.stringify(header) !== JSON.stringify(COLUMNS)) fail('header mismatch: ' + header.join(','));

const seenUrl = new Set();
const seenName = new Set();
rows.forEach((r, i) => {
  const line = i + 2;
  if (r.length !== COLUMNS.length) { fail(`line ${line}: ${r.length} columns (expected ${COLUMNS.length})`); return; }
  const [cat, name, url, desc, tags, pricing] = r;
  if (!cat.trim()) fail(`line ${line}: empty Category`);
  if (!name.trim()) fail(`line ${line}: empty Name`);
  if (!/^https:\/\//.test(url)) fail(`line ${line}: URL must start with https:// — ${url}`);
  if (!desc.trim()) fail(`line ${line}: empty Description`);
  if (!tags.trim()) fail(`line ${line}: empty Tags`);
  if (!PRICING.has(pricing)) fail(`line ${line}: unknown Pricing "${pricing}" (use Free / Free + Pro / Paid)`);
  if (seenUrl.has(url)) fail(`line ${line}: duplicate URL ${url}`);
  if (seenName.has(name)) fail(`line ${line}: duplicate Name ${name}`);
  seenUrl.add(url); seenName.add(name);
});

if (errors) { console.error(`\n${errors} error(s) found.`); process.exit(1); }
console.log(`OK — ${rows.length} resources, ${new Set(rows.map((r) => r[0])).size} categories.`);
