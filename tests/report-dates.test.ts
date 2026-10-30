import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseReportDate, formatReportDate } from '../lib/report-dates';

test('round-trips calendar selections as DD/MM/YYYY without timezone shifts', () => {
  assert.equal(formatReportDate(new Date(2026, 0, 5)), '05/01/2026');
  assert.equal(formatReportDate(parseReportDate('29/02/2024')!), '29/02/2024');
});
test('reads legacy ISO dates and rejects impossible dates', () => {
  assert.equal(formatReportDate(parseReportDate('2025-03-07')!), '07/03/2025');
  for (const invalid of ['31/02/2026', '2026-02-30', '', 'some date', '12/13/2026']) assert.equal(parseReportDate(invalid), undefined);
});
