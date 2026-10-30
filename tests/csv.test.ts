import assert from 'node:assert/strict';
import { test } from 'node:test';
import { csvResponse, toCsv } from '../lib/csv';

test('escapes commas, quotes, CR and newlines without losing Unicode', () => {
  assert.equal(toCsv([{ answer: '₹1,000 "grant"\rnext' }], [{ key: 'answer', label: 'Answer' }]), 'Answer\r\n"₹1,000 ""grant""\rnext"');
});
test('neutralises spreadsheet formulas in respondent text but preserves numeric negatives', () => {
  const csv = toCsv([{ answer: '=HYPERLINK("https://example.org")', amount: -12 }, { answer: ' \t+SUM(1,2)', amount: 0 }], [{ key: 'answer', label: 'Answer' }, { key: 'amount', label: 'Amount' }]);
  assert.ok(csv.includes("'=HYPERLINK"));
  assert.ok(csv.includes("' \t+SUM"));
  assert.ok(csv.includes(',-12'));
});

test('escapes a bare carriage return and protects headers too', () => {
  assert.equal(toCsv([{ answer: 'first\rsecond' }], [{ key: 'answer', label: '=title' }]), "'=title\r\n\"first\rsecond\"");
});
test('download response supports Excel Unicode detection and disables shared caching', async () => {
  const response = csvResponse('answers.csv', 'Answer\r\n₹100');
  const bytes = new Uint8Array(await response.arrayBuffer());
  assert.deepEqual(Array.from(bytes.slice(0, 3)), [239, 187, 191]);
  assert.equal(response.headers.get('Cache-Control'), 'private, no-store');
  assert.equal(response.headers.get('Content-Disposition'), 'attachment; filename="answers.csv"');
});
