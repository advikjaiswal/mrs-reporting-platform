import { Document, Page, Text, View, StyleSheet, renderToBuffer } from "@react-pdf/renderer";
import { letterFor } from "./form-numbering";
import { flattenAnswer } from "./text-utils";
import { extractTableForQuestion, type ExtractedTable } from "./submission-tables";

/**
 * "Download the whole report" — checklist follow-up. A readable, printable PDF of one full
 * Annual Report submission, organised by section with every question/answer pair — not a
 * raw data dump, so VIC/Rainmatter staff can download and file/share it like the physical
 * document it replaces. Uses the SAME question-number scheme ("1a.", "2d.") as the live form
 * and the wide-format CSV, computed from each section's static declared order.
 */

type PdfSubmission = {
  organisation: { name: string };
  reportingPeriod: { label: string };
  status: string;
  submittedAt: Date | null;
  submittedBy: { name: string } | null;
  schemaVersion: {
    version: string;
    sections: {
      code: string;
      title: string;
      questions: { fieldKey: string; label: string; type: string; columns?: unknown; numberOverride: string | null; consumesLetterSlot?: boolean | null }[];
    }[];
  };
  answers: unknown;
};

function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

/** @react-pdf/renderer's default (Helvetica, a PDF standard font) has no glyph for ₹ or most
 *  non-ASCII characters — they silently render as a broken superscript placeholder instead of
 *  failing loudly, which is what originally surfaced this. Embedding a Unicode font is the
 *  "real" fix but adds a binary asset and a cold-start font-load cost for one symbol; ₹ → "Rs."
 *  is unambiguous, exactly what a reader would say it as, and costs nothing extra. Applied to
 *  every piece of PDF text — labels (which bake "(₹)" into the question wording) and values. */
function pdfSafeText(value: string): string {
  return value.replace(/₹/g, "Rs. ");
}

const styles = StyleSheet.create({
  page: { padding: 36, fontSize: 9.5, fontFamily: "Helvetica", color: "#1a1a1a" },
  coverTitle: { fontSize: 18, fontWeight: 700, marginBottom: 4 },
  coverSubtitle: { fontSize: 11, color: "#555555", marginBottom: 16 },
  metaRow: { flexDirection: "row", marginBottom: 3 },
  metaLabel: { width: 130, color: "#555555" },
  sectionHeader: { fontSize: 12, fontWeight: 700, marginTop: 16, marginBottom: 6, color: "#0ca30c", borderBottom: "1pt solid #dddddd", paddingBottom: 3 },
  qa: { marginBottom: 7 },
  question: { fontWeight: 700, marginBottom: 1.5 },
  answer: { color: "#333333" },
  empty: { color: "#999999", fontStyle: "italic" },
  footer: { position: "absolute", bottom: 20, left: 36, right: 36, fontSize: 7.5, color: "#999999", textAlign: "center" },
  table: { marginTop: 2, marginBottom: 4, border: "0.75pt solid #cccccc" },
  tableHeaderRow: { flexDirection: "row", backgroundColor: "#eef7ee" },
  tableRow: { flexDirection: "row", borderTop: "0.5pt solid #dddddd" },
  tableHeaderCell: { flex: 1, fontSize: 6.5, fontWeight: 700, padding: 3, color: "#0ca30c" },
  tableCell: { flex: 1, fontSize: 6.5, padding: 3, color: "#333333", borderLeft: "0.5pt solid #dddddd" },
});

/** Section 4/5/6/12/14 (and every other repeatable/structured-table question) — client-
 *  reported bug (2026-12-09): these were rendered as one giant flattened paragraph, which read
 *  as "the table is missing" rather than a table. Draws a real grid instead: header row of the
 *  question's own declared column labels, one data row per table entry. `wrap={false}` on each
 *  row only (not the table as a whole) so a single row never splits awkwardly across a page
 *  break while a long table can still flow across several pages. */
function renderTable(table: ExtractedTable) {
  return (
    <View style={styles.table}>
      <View style={styles.tableHeaderRow}>
        {table.columns.map((c) => (
          <Text key={c.key} style={styles.tableHeaderCell}>
            {pdfSafeText(c.label)}
          </Text>
        ))}
      </View>
      {table.rows.map((row, i) => (
        <View key={i} style={styles.tableRow} wrap={false}>
          {table.columns.map((c, ci) => (
            <Text key={c.key} style={[styles.tableCell, ci === 0 ? { borderLeft: "none" } : {}]}>
              {pdfSafeText(row[c.key] || "—")}
            </Text>
          ))}
        </View>
      ))}
    </View>
  );
}

export async function renderSubmissionPdf(submission: PdfSubmission, origin: string): Promise<Buffer> {
  const answers = record(submission.answers);

  const doc = (
    <Document title={`${submission.organisation.name} — Annual Report ${submission.reportingPeriod.label}`}>
      <Page size="A4" style={styles.page}>
        <Text style={styles.coverTitle}>{submission.organisation.name}</Text>
        <Text style={styles.coverSubtitle}>Annual Impact Report — {submission.reportingPeriod.label}</Text>
        <View style={styles.metaRow}>
          <Text style={styles.metaLabel}>Status</Text>
          <Text>{submission.status}</Text>
        </View>
        <View style={styles.metaRow}>
          <Text style={styles.metaLabel}>Submitted By</Text>
          <Text>{submission.submittedBy?.name ?? "—"}</Text>
        </View>
        <View style={styles.metaRow}>
          <Text style={styles.metaLabel}>Submitted At</Text>
          <Text>{submission.submittedAt ? submission.submittedAt.toISOString().slice(0, 10) : "—"}</Text>
        </View>
        <View style={styles.metaRow}>
          <Text style={styles.metaLabel}>Form Version</Text>
          <Text>{submission.schemaVersion.version}</Text>
        </View>

        {submission.schemaVersion.sections.map((section) => {
          const sectionAnswers = record(answers[`a${section.code}`]);
          let letterIndex = 0;
          return (
            <View key={section.code} wrap>
              <Text style={styles.sectionHeader}>
                Section {section.code}: {pdfSafeText(section.title)}
              </Text>
              {section.questions.map((q) => {
                const consumesSlot = !q.numberOverride || q.consumesLetterSlot !== false;
                const number = q.numberOverride ?? `${section.code}${letterFor(letterIndex)}`;
                if (consumesSlot) letterIndex++;
                const value = sectionAnswers[q.fieldKey];
                const table = extractTableForQuestion(q, value, origin);

                if (table) {
                  return (
                    <View key={q.fieldKey} style={styles.qa}>
                      <Text style={styles.question}>
                        {number}. {pdfSafeText(q.label)}
                      </Text>
                      {renderTable(table)}
                    </View>
                  );
                }

                const text = pdfSafeText(flattenAnswer(value, origin));
                return (
                  <View key={q.fieldKey} style={styles.qa} wrap={false}>
                    <Text style={styles.question}>
                      {number}. {pdfSafeText(q.label)}
                    </Text>
                    <Text style={text ? styles.answer : styles.empty}>{text || "Not answered"}</Text>
                  </View>
                );
              })}
            </View>
          );
        })}

        <Text style={styles.footer} render={({ pageNumber, totalPages }) => `MRS Reporting Platform — Page ${pageNumber} of ${totalPages}`} fixed />
      </Page>
    </Document>
  );

  return renderToBuffer(doc);
}
