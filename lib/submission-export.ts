/** One row per answer leaf; JSON pointers preserve project/row identity in nested tables. */
type ExportSubmission = {
  id: string;
  status: string;
  submittedAt: Date | null;
  updatedAt: Date;
  organisation: { name: string; slug: string };
  reportingPeriod: { label: string };
  schemaVersion: { version: string; sections: { code: string; title: string; questions: { fieldKey: string; label: string }[] }[] };
  answers: unknown;
};
type AnswerRow = Record<string, string | number> & { answerPath: string; rawValue: string; answer: string | number };

export const ANSWER_COLUMNS = [
  { key: 'organisation', label: 'Organisation' },
  { key: 'orgSlug', label: 'Organisation Slug' },
  { key: 'submissionId', label: 'Submission ID' },
  { key: 'period', label: 'Reporting Period' },
  { key: 'status', label: 'Status' },
  { key: 'schemaVersion', label: 'Form Version' },
  { key: 'submittedAt', label: 'Submitted At (UTC)' },
  { key: 'updatedAt', label: 'Updated At (UTC)' },
  { key: 'sectionCode', label: 'Section Code' },
  { key: 'section', label: 'Section' },
  { key: 'fieldKey', label: 'Question Key' },
  { key: 'question', label: 'Question' },
  { key: 'answerPath', label: 'Answer Path (JSON Pointer; array indexes start at 0)' },
  { key: 'answer', label: 'Answer' },
  { key: 'rawValue', label: 'Original Value (JSON)' },
];

function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}
function pointer(key: string) { return key.replace(/~/g, '~0').replace(/\//g, '~1'); }
function readable(value: unknown): string | number {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') return value;
  if (typeof value !== 'string') return typeof value === 'object' ? JSON.stringify(value) : String(value);
  return value.replace(/<br\s*\/?\s*>|<\/p>|<\/div>|<\/li>/gi, '\n').replace(/<\/?[a-z][^>]*>/gi, '').replace(/&nbsp;/gi, ' ').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>').replace(/&quot;/gi, '"').replace(/&#39;/gi, "'").replace(/&amp;/gi, '&').trim();
}

export function submissionAnswerRows(submission: ExportSubmission): AnswerRow[] {
  const rows: AnswerRow[] = [];
  const answers = record(submission.answers);
  const sections = submission.schemaVersion.sections;
  const sectionKeys = [...new Set([...sections.map(s => `a${s.code}`), ...Object.keys(answers)])];
  for (const sectionKey of sectionKeys) {
    const section = sections.find(s => `a${s.code}` === sectionKey);
    const sectionAnswers = record(answers[sectionKey]);
    const fields = [...new Set([...(section?.questions.map(q => q.fieldKey) ?? []), ...Object.keys(sectionAnswers)])];
    for (const fieldKey of fields) {
      const question = section?.questions.find(q => q.fieldKey === fieldKey);
      const metadata = {
        organisation: submission.organisation.name, orgSlug: submission.organisation.slug,
        submissionId: submission.id, period: submission.reportingPeriod.label, status: submission.status,
        schemaVersion: submission.schemaVersion.version, submittedAt: submission.submittedAt?.toISOString() ?? '', updatedAt: submission.updatedAt.toISOString(),
        sectionCode: section?.code ?? sectionKey, section: section?.title ?? sectionKey, fieldKey, question: question?.label ?? fieldKey,
      };
      function visit(value: unknown, path: string) {
        const entries = Array.isArray(value) ? value.map((v, i) => [String(i), v] as const) : Object.entries(record(value));
        if (entries.length > 0) {
          for (const [key, child] of entries) visit(child, `${path}/${pointer(key)}`);
        } else {
          rows.push({ ...metadata, answerPath: path, answer: readable(value), rawValue: value === undefined ? '' : JSON.stringify(value) });
        }
      }
      visit(sectionAnswers[fieldKey], `/${pointer(sectionKey)}/${pointer(fieldKey)}`);
    }
  }
  return rows;
}
