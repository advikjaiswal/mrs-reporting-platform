type Answers = Record<string, Record<string, unknown>>;
type Completion = Record<string, string>;

/**
 * Per-section submission locking (review #4/#5) — "a locked filled section is fine but an
 * unfilled section should be editable and submittable for organisations." A SUBMITTED report
 * is NOT locked all-or-nothing: only a section that was already "Completed" in the EXISTING
 * stored row at submission time stays locked; anything Pending/Partial stays open.
 *
 * This is the actual enforcement point, not just a UI nicety — it forcibly restores a
 * Completed section's answers to the stored original regardless of what the client sent, so a
 * stale or deliberately tampered client payload can never actually change a locked section.
 * Pulled out of app/app/report/[orgSlug]/actions.ts (a "use server" file, which can only
 * export async functions — a plain sync function like this can't live there and still be
 * unit-testable) so the single most consequential piece of logic in the app has a real test
 * covering it directly, not only via live manual verification each round.
 *
 * `nonLockableSectionIds` — live-reported bug (2026-12-02): a section that's overwhelmingly
 * optional file-upload fields (e.g. "Appendix: Supporting Documents" — five of its six fields
 * are type "file") gets marked "Completed" in `sectionCompletion` the moment ONE optional file
 * is attached (see `isLockableSection` in real-annual-report-form.tsx for the exact rule and
 * why "no required field" alone is too broad — almost every section in production has zero
 * required/mcaMandatory fields), but that's not "finished," it's "at least one document so
 * far." Without this exclusion, this function re-freezes that section's answers to whatever
 * was there at submission time on every subsequent save, silently discarding any newly-
 * uploaded document's URL — the live symptom was "uploads don't work at all" for that section.
 * This recomputes from the CURRENT schema on every call rather than trusting history, so a row
 * already wrongly marked "Completed" self-corrects on its very next save once the caller
 * passes the right set — no backfill needed.
 */
export function protectCompletedSections(
  incomingAnswers: Answers,
  incomingCompletion: Completion,
  existing: { answers: unknown; sectionCompletion: unknown; status: string } | null,
  nonLockableSectionIds: Set<string> = new Set()
): { answers: Answers; completion: Completion } {
  if (!existing || existing.status !== "SUBMITTED") return { answers: incomingAnswers, completion: incomingCompletion };
  const existingAnswers = (existing.answers as Answers) ?? {};
  const existingCompletion = (existing.sectionCompletion as Completion) ?? {};
  const answers: Answers = { ...incomingAnswers };
  const completion: Completion = { ...incomingCompletion };
  for (const [sectionKey, status] of Object.entries(existingCompletion)) {
    if (status === "Completed" && !nonLockableSectionIds.has(sectionKey)) {
      answers[sectionKey] = existingAnswers[sectionKey] ?? {};
      completion[sectionKey] = "Completed";
    }
  }
  return { answers, completion };
}
