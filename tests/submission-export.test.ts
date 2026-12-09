import assert from 'node:assert/strict';
import { test } from 'node:test';
import { wideColumnsForSchema, submissionToWideRow } from '../lib/submission-export';

const schemaVersion = {
  version: '1.2',
  sections: [
    {
      code: '13',
      title: 'Original section title',
      questions: [
        { fieldKey: 'remarks', label: 'Original question label', numberOverride: null },
        { fieldKey: 'missing', label: 'Unanswered', numberOverride: null },
      ],
    },
    {
      code: '1',
      title: 'Grantee Details',
      questions: [
        { fieldKey: 'grantYear', label: 'Financial year for assessment', numberOverride: '1l.1' },
        { fieldKey: 'grantAgreementYear', label: 'Which year', numberOverride: '1l.2' },
      ],
    },
  ],
};

const submission = {
  id: 's1',
  status: 'SUBMITTED',
  submittedAt: new Date('2026-10-26T12:00:00Z'),
  updatedAt: new Date('2026-10-26T12:00:00Z'),
  organisation: { name: 'Test Partner', slug: 'test-partner' },
  reportingPeriod: { label: 'FY 2025–26' },
  submittedBy: { name: 'Jane Doe' },
  schemaVersion: schemaVersion as never,
  answers: {
    a13: { remarks: '<p>Section 13 only</p>' },
    a1: { grantYear: [{ amount: 0, confirmed: false }, { amount: 12 }], grantAgreementYear: 'Year 2', cumulativeGrantReceived: '150000000' },
  },
};

test('one row per submission, with a column per question using the live form\'s own numbering', () => {
  const columns = wideColumnsForSchema(schemaVersion as never);
  assert.ok(columns.some((c) => c.label === '13a. Original question label'));
  assert.ok(columns.some((c) => c.label === '13b. Unanswered'));
  assert.ok(columns.some((c) => c.label === '1l.1. Financial year for assessment'));
  assert.ok(columns.some((c) => c.label === '1l.2. Which year'));
});

test('flattens nested/rich-text answers, preserves zero and false, and leaves unanswered questions blank', () => {
  const row = submissionToWideRow(submission as never, 'https://example.com');
  assert.equal(row['a13.remarks'], 'Section 13 only');
  assert.ok(row['a1.grantYear'].includes('amount: 0'));
  assert.ok(row['a1.grantYear'].includes('confirmed: false'));
  assert.equal(row['a13.missing'], '');
});

test('computes Tier from the cumulative grant received, and carries fixed metadata columns', () => {
  const row = submissionToWideRow(submission as never, 'https://example.com');
  assert.equal(row.tier, 'C'); // ₹15cr > ₹5cr
  assert.equal(row.organisation, 'Test Partner');
  assert.equal(row.submittedBy, 'Jane Doe');
  assert.equal(row.schemaVersion, '1.2');
});

test('turns a stored /api/attachments path into an absolute, clickable URL', () => {
  const withFile = { ...submission, answers: { ...submission.answers, a1: { ...submission.answers.a1, grantAgreementYear: '/api/attachments/abc123' } } };
  const row = submissionToWideRow(withFile as never, 'https://example.com');
  assert.equal(row['a1.grantAgreementYear'], 'https://example.com/api/attachments/abc123');
});

test('client-reported bug fix (2026-12-09) — a repeatable-table question renders as labeled rows, not an unbroken flattened blob', () => {
  const tableSchema = {
    version: '1.2',
    sections: [
      {
        code: '4',
        title: 'Output Summary',
        questions: [
          {
            fieldKey: 'outputs',
            label: 'Output Indicators',
            type: 'repeatable',
            columns: [{ id: 'programme', label: 'Programme' }, { id: 'indicator', label: 'Indicator' }],
            numberOverride: null,
          },
        ],
      },
    ],
  };
  const tableSubmission = {
    ...submission,
    schemaVersion: tableSchema as never,
    answers: { a4: { outputs: [{ programme: 'River Basin', indicator: 'Hectares restored' }] } },
  };
  const row = submissionToWideRow(tableSubmission as never, 'https://example.com');
  assert.equal(row['a4.outputs'], 'Row 1: Programme: River Basin | Indicator: Hectares restored');
});
