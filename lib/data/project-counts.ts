/**
 * Project Total/Ongoing/Completed counts, read from a submission's Section 3 (a3.projects)
 * repeatable table — the same source and bucketing the Impact Dashboard already uses
 * (components/dashboard/impact-dashboard-sections.tsx's "Ongoing"/"Completed"/"Extended"
 * tiles), not the Programme table's prisma.programme.count(...).
 *
 * Replaces that query on the Overview and Portfolio pages (lib/data/dashboard.ts,
 * app/app/organisations/[orgSlug]/page.tsx) per the known limitation documented in
 * CLAUDE.md: nothing in the real submission flow ever creates a Programme row, so that
 * count showed 0 forever for any organisation added after the initial seed — a deliberate,
 * client-confirmed call (not a silent side-effect) to flip the source now that the demo
 * seed data's own numbers are expected to go to 0 as a result.
 *
 * "Ongoing" and "Extended" are the two real status strings the live form's Section 3
 * dropdown actually stores (free text in the submission JSON, NOT the Programme model's
 * ProjectStatus enum, which uses "ONGOING"/"EXTENDED"/"COMPLETED") — both count as still-
 * active. Anything else (blank, unrecognised) still counts toward the total but neither
 * bucket, same as the old query's behavior for a Programme row with no matching status.
 */
export function projectCountsFromAnswers(answers: unknown): { total: number; ongoing: number; completed: number } {
  const root = answers && typeof answers === "object" && !Array.isArray(answers) ? (answers as Record<string, unknown>) : {};
  const a3 = root.a3 && typeof root.a3 === "object" && !Array.isArray(root.a3) ? (root.a3 as Record<string, unknown>) : {};
  const rows = Array.isArray(a3.projects) ? (a3.projects as { status?: unknown }[]) : [];

  let ongoing = 0;
  let completed = 0;
  for (const row of rows) {
    const status = typeof row.status === "string" ? row.status.trim() : "";
    if (status === "Ongoing" || status === "Extended") ongoing++;
    else if (status === "Completed") completed++;
  }
  return { total: rows.length, ongoing, completed };
}

/** Sums projectCountsFromAnswers across every submission in an already RBAC-scoped set. */
export function aggregateProjectCounts(answersList: unknown[]): { total: number; ongoing: number; completed: number } {
  return answersList.reduce<{ total: number; ongoing: number; completed: number }>(
    (acc, answers) => {
      const c = projectCountsFromAnswers(answers);
      return { total: acc.total + c.total, ongoing: acc.ongoing + c.ongoing, completed: acc.completed + c.completed };
    },
    { total: 0, ongoing: 0, completed: 0 }
  );
}
