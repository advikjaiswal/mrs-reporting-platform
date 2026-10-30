import assert from 'node:assert/strict';
import { test } from 'node:test';
import { submissionAnswerRows } from '../lib/submission-export';

const submission = {
  id: 's1', status: 'SUBMITTED', submittedAt: new Date('2026-10-26T12:00:00Z'), updatedAt: new Date('2026-10-26T12:00:00Z'),
  organisation: { name: 'Test Partner', slug: 'test-partner' }, reportingPeriod: { label: 'FY 2025–26' },
  schemaVersion: { version: '1.2', sections: [{ code: '13', title: 'Original section title', questions: [{ fieldKey: 'remarks', label: 'Original question label' }, { fieldKey: 'missing', label: 'Unanswered' }] }] },
  answers: { a13: { remarks: '<p>Section 13 only</p>', table: [{ amount: 0, confirmed: false }, { amount: 12 }] }, a14: { remarks: 'Separate note' }, a12: { projects: [{ fields: { 'Date(s) of establishment': '05/01/2026' } }] } },
};
test('exports every nested answer without merging remarks or losing zero and false', () => {
  const rows = submissionAnswerRows(submission);
  assert.equal(rows.find(r => r.answerPath === '/a13/remarks')?.answer, 'Section 13 only');
  assert.equal(rows.find(r => r.answerPath === '/a14/remarks')?.answer, 'Separate note');
  assert.equal(rows.find(r => r.answerPath === '/a13/table/0/amount')?.answer, 0);
  assert.equal(rows.find(r => r.answerPath === '/a13/table/0/confirmed')?.answer, 'false');
  assert.equal(rows.find(r => r.answerPath.endsWith('/Date(s) of establishment'))?.answer, '05/01/2026');
});
test('uses the pinned schema labels, keeps original rich text, and includes unanswered questions', () => {
  const rows = submissionAnswerRows(submission);
  const remark = rows.find(r => r.answerPath === '/a13/remarks')!;
  assert.equal(remark.section, 'Original section title');
  assert.equal(remark.question, 'Original question label');
  assert.equal(remark.schemaVersion, '1.2');
  assert.equal(remark.rawValue, JSON.stringify('<p>Section 13 only</p>'));
  assert.equal(rows.find(r => r.answerPath === '/a13/missing')?.answer, '');
});
test('preserves empty arrays and escapes JSON pointer property names', () => {
  const rows = submissionAnswerRows({ ...submission, answers: { a13: { 'x/y~z': [], remarks: null } } });
  assert.equal(rows.find(r => r.answerPath === '/a13/x~1y~0z')?.rawValue, '[]');
  assert.equal(rows.find(r => r.answerPath === '/a13/remarks')?.rawValue, 'null');
});
