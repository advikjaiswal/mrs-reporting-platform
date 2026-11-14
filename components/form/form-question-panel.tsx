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

const AUTO_CALC_FIELD_IDS = new Set(["totalReceipts", "totalExpenditure", "closingBalance"]);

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

  // Letters are assigned only to fields actually visible to this grantee right now, so a
  // conditional field being hidden never produces a gap like "1r" jumping straight to "1t".
  const visibleFields = section.fields.filter((field) => {
    if (field.conditionalOn && answers[field.conditionalOn.fieldId] !== field.conditionalOn.equals) return false;
    if (field.tierGate && tier && !field.tierGate.includes(tier)) return false;
    return true;
  });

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
          {(() => {
            let letterIndex = 0;
            return visibleFields.map((field) => {
              const isAutoCalc = AUTO_CALC_FIELD_IDS.has(field.id);
              const displayValue = isAutoCalc ? answers[field.id] : undefined;
              // A field.numberOverride (e.g. "1l.1") is used verbatim. It still consumes a
              // letter slot by default (consumesLetterSlot !== false) — it's still "the next
              // field in sequence", just custom-labeled — so later fields keep their original
              // letters. Only a field explicitly opted out (consumesLetterSlot: false, for a
              // second override inserted alongside the first) leaves the counter untouched.
              const consumesSlot = !field.numberOverride || field.consumesLetterSlot !== false;
              const numberLabel = field.numberOverride ? `${field.numberOverride} ` : `${section.code}${letterFor(letterIndex)}. `;
              if (consumesSlot) letterIndex++;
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
            });
          })()}
        </div>
      </div>
    </div>
  );
}
