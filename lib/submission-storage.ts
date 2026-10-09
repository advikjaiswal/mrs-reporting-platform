type SectionAnswers = Record<string, unknown>;
export type AllAnswers = Record<string, SectionAnswers>;

export interface StoredSubmission {
  answers: AllAnswers;
  submitted: boolean;
  submittedAt?: string;
}

export function submissionStorageKey(orgSlug: string): string {
  return `mrs-annual-report-${orgSlug}`;
}

/** Reads either the current {answers, submitted} shape or an older flat-answers-only save. */
export function parseStoredSubmission(raw: string): StoredSubmission {
  const parsed = JSON.parse(raw);
  if (parsed && typeof parsed === "object" && "answers" in parsed) return parsed as StoredSubmission;
  return { answers: parsed as AllAnswers, submitted: false };
}

export function readStoredSubmission(orgSlug: string): StoredSubmission | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(submissionStorageKey(orgSlug));
    return raw ? parseStoredSubmission(raw) : null;
  } catch {
    return null;
  }
}
