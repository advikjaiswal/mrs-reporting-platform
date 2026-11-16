"use client";

import { useEffect } from "react";
import { FieldRenderer } from "./fields/field-renderer";
import { cn } from "@/lib/utils";
import { letterFor } from "@/lib/form-numbering";
import type { FormSection } from "@/types";

type Answers = Record<string, unknown>;
type Row = Record<string, string>;

function sumActual(rows: unknown): number {
  if (!Array.isArray(rows)) return 0;
  return (rows as Row[]).reduce((sum, r) => sum + (parseFloat(r.actual) || 0), 0);
}

/**
 * PRD §8 ("Automatic calculations for budget vs actuals, variance, closing
 * balance") — Section 2's totalReceipts/totalExpenditure/closingBalance
 * fields are declared as "Auto-calculated" in their own help text but were
 * previously plain editable currency inputs with no computation behind
 * them. This derives the real values from the receipts/expenditure
 * repeatable tables in the same section's answers, every render, and
 * writes the result back through onFieldChange so it's what actually gets
 * persisted — not whatever a grantee happened to type.
 */
function useFinancialAutoCalc(section: FormSection, answers: Answers, onFieldChange: (fieldId: string, value: unknown) => void) {
  const hasReceipts = section.fields.some((f) => f.id === "receipts");
  const hasExpenditure = section.fields.some((f) => f.id === "expenditure");
  const totalReceipts = hasReceipts ? sumActual(answers.receipts) : null;
  const totalExpenditure = hasExpenditure ? sumActual(answers.expenditure) : null;
  const closingBalance = totalReceipts !== null && totalExpenditure !== null ? totalReceipts - totalExpenditure : null;

  useEffect(() => {
    if (totalReceipts !== null && answers.totalReceipts !== String(totalReceipts)) onFieldChange("totalReceipts", String(totalReceipts));
    if (totalExpenditure !== null && answers.totalExpenditure !== String(totalExpenditure)) onFieldChange("totalExpenditure", String(totalExpenditure));
    if (closingBalance !== null && answers.closingBalance !== String(closingBalance)) onFieldChange("closingBalance", String(closingBalance));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [totalReceipts, totalExpenditure, closingBalance]);
}

/** Exported so real-annual-report-form.tsx's completion-status fallback can exclude these too —
 *  useFinancialAutoCalc sets them to "0" the moment Section 2 renders, even with nothing filled
 *  in, so counting them as "touched" is never a signal of real user input. */
export const AUTO_CALC_FIELD_IDS = new Set(["totalReceipts", "totalExpenditure", "closingBalance"]);

export function FormQuestionPanel({
  section,
  answers,
  onFieldChange,
  onFileUpload,
  tier,
  locked,
}: {
  section: FormSection;
  answers: Answers;
  onFieldChange: (fieldId: string, value: unknown) => void;
  onFileUpload?: (fieldId: string, file: File) => Promise<{ url?: string; error?: string }>;
  /** PRD checklist §1 — tier-based conditional visibility. Omitted entirely on the public preview form, which has no concept of a grantee tier and shows every field regardless. */
  tier?: "A" | "B" | "C";
  /** Applied to the inner content div only, never the scroll container itself — pointer-events-none
   *  on the scroll container would also block wheel-scroll, not just clicks. */
  locked?: boolean;
}) {
  useFinancialAutoCalc(section, answers, onFieldChange);

  function isVisible(field: FormSection["fields"][number]): boolean {
    if (field.conditionalOn && answers[field.conditionalOn.fieldId] !== field.conditionalOn.equals) return false;
    if (field.tierGate && tier && !field.tierGate.includes(tier)) return false;
    return true;
  }

  /**
   * /review finding (deep-dive pass) — letters used to be assigned only to fields actually
   * visible to THIS grantee, so a hidden conditional/tier-gated field never left a gap. But
   * lib/submission-export.ts's wideColumnsForSchema() and lib/submission-pdf.tsx both number
   * by the question's STATIC position in the schema (so CSV/PDF columns stay stable across
   * every submission on the same schema version) — so for any org missing a conditional or
   * tier-gated field, the same question got a DIFFERENT letter on the live form than in that
   * same org's own exported report. Fixed to assign every field its static-position letter
   * first (iterating the FULL field list, same as the export), THEN filter to only render the
   * ones actually visible — so a number means the same thing everywhere it's shown, at the
   * cost of a hidden field now leaving a visible gap (e.g. "1a", "1c" with "1b" hidden)
   * instead of silently relettering everything after it.
   */
  let letterIndex = 0;
  const numberedFields = section.fields.map((field) => {
    const consumesSlot = !field.numberOverride || field.consumesLetterSlot !== false;
    const numberLabel = field.numberOverride ? `${field.numberOverride} ` : `${section.code}${letterFor(letterIndex)}. `;
    if (consumesSlot) letterIndex++;
    return { field, numberLabel };
  });
  const visibleFields = numberedFields.filter(({ field }) => isVisible(field));

  return (
    <div className="flex-1 overflow-y-auto">
      <div className={cn("mx-auto max-w-3xl px-6 py-6", locked && "pointer-events-none select-none opacity-60")}>
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-foreground">
            Section {section.code}: {section.title}
          </h2>
          {section.description && <p className="mt-1 text-sm text-muted-foreground">{section.description}</p>}
          {section.legalBasis && <p className="mt-1 text-xs text-muted-foreground">{section.legalBasis}</p>}
        </div>
        <div>
          {visibleFields.map(({ field, numberLabel }) => {
            const isAutoCalc = AUTO_CALC_FIELD_IDS.has(field.id);
            const displayValue = isAutoCalc ? answers[field.id] : undefined;
            return (
              <FieldRenderer
                key={`${section.id}:${field.id}`}
                field={field.id === "remarks" ? { ...field, label: "Remarks for this section" } : field}
                value={answers[field.id]}
                onChange={(v) => onFieldChange(field.id, v)}
                numberLabel={numberLabel}
                onFileUpload={onFileUpload ? (file) => onFileUpload(field.id, file) : undefined}
                readOnly={isAutoCalc}
                readOnlyDisplay={isAutoCalc ? `₹${Number(displayValue ?? 0).toLocaleString("en-IN")}` : undefined}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
