"use client";

import { useEffect, useMemo, useState } from "react";
import { Save, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormSectionNav } from "./form-section-nav";
import { FormQuestionPanel } from "./form-question-panel";
import { FormGuidancePanel } from "./form-guidance-panel";
import { previewToast } from "@/lib/preview-toast";
import type { FormSection, FormGuidanceEntry, SectionStatus } from "@/types";

type SectionAnswers = Record<string, unknown>;
type AllAnswers = Record<string, SectionAnswers>;

function isFilled(value: unknown): boolean {
  if (value === undefined || value === null) return false;
  if (typeof value === "string") return value.trim().length > 0;
  if (typeof value === "boolean") return value;
  if (Array.isArray(value)) return value.length > 0;
  return true;
}

function computeStatus(section: FormSection, answers: SectionAnswers): SectionStatus {
  const visibleRequired = section.fields.filter((f) => {
    if (!f.required) return false;
    if (f.conditionalOn && answers[f.conditionalOn.fieldId] !== f.conditionalOn.equals) return false;
    return true;
  });

  if (visibleRequired.length === 0) {
    const anyTouched = section.fields.some((f) => isFilled(answers[f.id]));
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
  const storageKey = `mrs-annual-report-${orgSlug}`;
  const [activeId, setActiveId] = useState(sections[0]?.id ?? "");
  const [answers, setAnswers] = useState<AllAnswers>({});
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) setAnswers(JSON.parse(raw));
    } catch {
      // ignore corrupt/unavailable storage — form just starts blank
    }
    setLoaded(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(answers));
    } catch {
      // ignore — localStorage may be unavailable (private browsing, etc.)
    }
  }, [answers, loaded, storageKey]);

  const statuses = useMemo(() => {
    const result: Record<string, SectionStatus> = {};
    for (const s of sections) result[s.id] = computeStatus(s, answers[s.id] ?? {});
    return result;
  }, [sections, answers]);

  const activeSection = sections.find((s) => s.id === activeId) ?? sections[0];
  const activeGuidance = guidance.find((g) => g.sectionId === activeId && !g.fieldId);

  const completedCount = Object.values(statuses).filter((s) => s === "Completed").length;

  function handleFieldChange(fieldId: string, value: unknown) {
    setAnswers((prev) => ({ ...prev, [activeId]: { ...prev[activeId], [fieldId]: value } }));
  }

  return (
    <div className="flex h-[calc(100vh-57px)] flex-col">
      <div className="flex items-center justify-between border-b border-border px-6 py-2.5">
        <p className="text-xs text-muted-foreground">
          {completedCount} of {sections.length} sections complete
        </p>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => previewToast("Save Draft")}>
            <Save className="size-3.5" />
            Save Draft
          </Button>
          <Button size="sm" onClick={() => previewToast("Submit")}>
            <Send className="size-3.5" />
            Submit
          </Button>
        </div>
      </div>
      <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
        <FormSectionNav sections={sections} statuses={statuses} activeId={activeId} onSelect={setActiveId} />
        {activeSection && (
          <FormQuestionPanel section={activeSection} answers={answers[activeId] ?? {}} onFieldChange={handleFieldChange} />
        )}
        <FormGuidancePanel guidance={activeGuidance} sectionTitle={activeSection?.title ?? ""} />
      </div>
    </div>
  );
}
