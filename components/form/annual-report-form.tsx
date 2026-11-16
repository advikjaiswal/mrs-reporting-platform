"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Save, Send, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormSectionNav } from "./form-section-nav";
import { FormQuestionPanel, AUTO_CALC_FIELD_IDS } from "./form-question-panel";
import { FormGuidancePanel } from "./form-guidance-panel";
import { GuidelinesPanel } from "./guidelines-panel";
import { submissionStorageKey, parseStoredSubmission, type AllAnswers, type StoredSubmission } from "@/lib/submission-storage";
import type { FormSection, FormGuidanceEntry, SectionStatus } from "@/types";

type SectionAnswers = Record<string, unknown>;

function isFilled(value: unknown): boolean {
  if (value === undefined || value === null) return false;
  if (typeof value === "string") return value.trim().length > 0;
  if (typeof value === "boolean") return value;
  if (Array.isArray(value)) return value.length > 0;
  return true;
}

/** Same fix as real-annual-report-form.tsx's computeStatus — no field in data/form-sections.ts
 *  ever sets `required: true`, so this fell into the fallback below on every section; and
 *  `remarks`/the auto-calc fields can hold a value with zero substantive input. */
const NON_SUBSTANTIVE_FIELD_IDS = new Set(["remarks", ...AUTO_CALC_FIELD_IDS]);

function computeStatus(section: FormSection, answers: SectionAnswers): SectionStatus {
  const visibleRequired = section.fields.filter((f) => {
    if (!f.required && !f.mcaMandatory) return false;
    if (f.conditionalOn && answers[f.conditionalOn.fieldId] !== f.conditionalOn.equals) return false;
    return true;
  });

  if (visibleRequired.length === 0) {
    const anyTouched = section.fields.some((f) => !NON_SUBSTANTIVE_FIELD_IDS.has(f.id) && isFilled(answers[f.id]));
    return anyTouched ? "Completed" : "Pending";
  }

  const filledCount = visibleRequired.filter((f) => isFilled(answers[f.id])).length;
  if (filledCount === 0) return "Pending";
  if (filledCount === visibleRequired.length) return "Completed";
  return "Partial";
}

export function AnnualReportForm({
  orgSlug,
  sections,
  guidance,
}: {
  orgSlug: string;
  sections: FormSection[];
  guidance: FormGuidanceEntry[];
}) {
  const storageKey = submissionStorageKey(orgSlug);
  const router = useRouter();
  const [activeId, setActiveId] = useState("guidelines");
  const [answers, setAnswers] = useState<AllAnswers>({});
  const [submitted, setSubmitted] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [navCollapsed, setNavCollapsed] = useState(false);
  const [guidanceCollapsed, setGuidanceCollapsed] = useState(false);

  // Deliberately not a lazy useState initializer: localStorage doesn't exist during SSR, so
  // this can only run after mount. The `loaded` flag below exists precisely because of that —
  // it blocks the save-back effect from firing with blank initial state before this read
  // completes, which would otherwise silently overwrite a real saved submission with nothing.
  // Justified: a one-time, SSR-incompatible hydration read, not an accidental cascading-render bug.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const stored = parseStoredSubmission(raw);
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setAnswers(stored.answers);
        setSubmitted(stored.submitted);
      }
    } catch {
      // ignore corrupt/unavailable storage — form just starts blank
    }
    setLoaded(true);
  }, [storageKey]);

  useEffect(() => {
    if (!loaded) return;
    try {
      const stored: StoredSubmission = { answers, submitted, submittedAt: submitted ? new Date().toISOString() : undefined };
      window.localStorage.setItem(storageKey, JSON.stringify(stored));
    } catch {
      // ignore — localStorage may be unavailable (private browsing, etc.)
    }
  }, [answers, submitted, loaded, storageKey]);

  const statuses = useMemo(() => {
    const result: Record<string, SectionStatus> = {};
    for (const s of sections) result[s.id] = computeStatus(s, answers[s.id] ?? {});
    return result;
  }, [sections, answers]);

  const activeSection = activeId === "guidelines" ? undefined : sections.find((s) => s.id === activeId);
  const activeGuidance = guidance.find((g) => g.sectionId === activeId && !g.fieldId);

  const completedCount = Object.values(statuses).filter((s) => s === "Completed").length;

  function handleFieldChange(fieldId: string, value: unknown) {
    setAnswers((prev) => ({ ...prev, [activeId]: { ...prev[activeId], [fieldId]: value } }));
  }

  function handleSaveDraft() {
    toast.success("Draft saved", { description: "Your answers are saved in this browser." });
  }

  function handleSubmit() {
    setSubmitted(true);
    toast.success("Annual Report submitted", { description: "The Partner Portal and Portfolio Overview now reflect this submission.", icon: <CheckCircle2 className="size-4" /> });
    router.push(`/organisations/${orgSlug}`);
  }

  return (
    <div className="flex h-[calc(100vh-57px)] flex-col">
      <div className="flex items-center justify-between border-b border-border px-6 py-2.5">
        <p className="text-xs text-muted-foreground">
          {completedCount} of {sections.length} sections complete
          {submitted && <span className="ml-2 text-[#0ca30c]">· Submitted</span>}
        </p>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleSaveDraft}>
            <Save className="size-3.5" />
            Save Draft
          </Button>
          <Button size="sm" onClick={handleSubmit}>
            <Send className="size-3.5" />
            Submit
          </Button>
        </div>
      </div>
      <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
        <FormSectionNav
          sections={sections}
          statuses={statuses}
          activeId={activeId}
          onSelect={setActiveId}
          collapsed={navCollapsed}
          onToggleCollapsed={() => setNavCollapsed((c) => !c)}
        />
        {activeId === "guidelines" ? (
          <GuidelinesPanel />
        ) : (
          activeSection && <FormQuestionPanel section={activeSection} answers={answers[activeId] ?? {}} onFieldChange={handleFieldChange} />
        )}
        <FormGuidancePanel
          guidance={activeGuidance}
          sectionTitle={activeId === "guidelines" ? "Guidelines" : activeSection?.title ?? ""}
          collapsed={guidanceCollapsed}
          onToggleCollapsed={() => setGuidanceCollapsed((c) => !c)}
        />
      </div>
    </div>
  );
}
