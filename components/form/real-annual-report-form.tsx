"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Save, Send, CheckCircle2, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { FormSectionNav } from "./form-section-nav";
import { FormQuestionPanel } from "./form-question-panel";
import { FormGuidancePanel } from "./form-guidance-panel";
import { GuidelinesPanel } from "./guidelines-panel";
import type { AllAnswers } from "@/lib/submission-storage";
import type { FormSection, FormGuidanceEntry, SectionStatus } from "@/types";

type SectionAnswers = Record<string, unknown>;
type Action = (answers: AllAnswers, completion: Record<string, string>) => Promise<{ submissionId: string }>;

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

export function RealAnnualReportForm({
  orgSlug,
  sections,
  guidance,
  initialAnswers,
  initialStatus,
  returnReason,
  canEdit,
  saveDraft,
  submit,
  uploadFile,
}: {
  orgSlug: string;
  sections: FormSection[];
  guidance: FormGuidanceEntry[];
  initialAnswers: AllAnswers;
  initialStatus: "DRAFT" | "SUBMITTED" | "LOCKED" | "RETURNED" | "NOT_STARTED";
  returnReason?: string | null;
  canEdit: boolean;
  saveDraft: Action;
  submit: Action;
  uploadFile: (sectionId: string, fieldId: string, file: File) => Promise<string>;
}) {
  const router = useRouter();
  const [activeId, setActiveId] = useState("guidelines");
  const [answers, setAnswers] = useState<AllAnswers>(initialAnswers);
  const [status, setStatus] = useState(initialStatus);
  const [navCollapsed, setNavCollapsed] = useState(false);
  const [guidanceCollapsed, setGuidanceCollapsed] = useState(false);
  const [pending, startTransition] = useTransition();

  const locked = status === "SUBMITTED" || status === "LOCKED" || !canEdit;

  const statuses = useMemo(() => {
    const result: Record<string, SectionStatus> = {};
    for (const s of sections) result[s.id] = computeStatus(s, answers[s.id] ?? {});
    return result;
  }, [sections, answers]);

  const activeSection = activeId === "guidelines" ? undefined : sections.find((s) => s.id === activeId);
  const activeGuidance = guidance.find((g) => g.sectionId === activeId && !g.fieldId);
  const completedCount = Object.values(statuses).filter((s) => s === "Completed").length;

  function handleFieldChange(fieldId: string, value: unknown) {
    if (locked) return;
    setAnswers((prev) => ({ ...prev, [activeId]: { ...prev[activeId], [fieldId]: value } }));
  }

  function handleSaveDraft() {
    startTransition(async () => {
      try {
        await saveDraft(answers, statuses);
        setStatus("DRAFT");
        toast.success("Draft saved", { description: "Your answers are saved to the server." });
      } catch (e) {
        toast.error("Couldn't save draft", { description: e instanceof Error ? e.message : "Unknown error." });
      }
    });
  }

  function handleSubmit() {
    const incomplete = sections.filter((s) => statuses[s.id] !== "Completed" && s.fields.some((f) => f.required));
    if (incomplete.length > 0) {
      toast.error("Some required sections are incomplete", { description: incomplete.map((s) => s.title).join(", ") });
      return;
    }
    startTransition(async () => {
      try {
        await submit(answers, statuses);
        setStatus("SUBMITTED");
        toast.success("Annual Report submitted", { icon: <CheckCircle2 className="size-4" /> });
        router.push(`/app/organisations/${orgSlug}`);
      } catch (e) {
        toast.error("Couldn't submit", { description: e instanceof Error ? e.message : "Unknown error." });
      }
    });
  }

  return (
    <div className="flex h-[calc(100vh-57px)] flex-col">
      <div className="flex flex-col gap-2 border-b border-border px-6 py-2.5">
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">
            {completedCount} of {sections.length} sections complete
            {(status === "SUBMITTED" || status === "LOCKED") && <span className="ml-2 text-[#0ca30c]">· Submitted</span>}
          </p>
          <div className="flex items-center gap-2">
            {locked ? (
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Lock className="size-3.5" />
                {canEdit ? "Submitted — locked for editing" : "View only"}
              </span>
            ) : (
              <>
                <Button variant="outline" size="sm" onClick={handleSaveDraft} disabled={pending}>
                  <Save className="size-3.5" />
                  Save Draft
                </Button>
                <Button size="sm" onClick={handleSubmit} disabled={pending}>
                  <Send className="size-3.5" />
                  Submit
                </Button>
              </>
            )}
          </div>
        </div>
        {status === "RETURNED" && returnReason && (
          <Alert>
            <AlertDescription>Returned for correction: {returnReason}</AlertDescription>
          </Alert>
        )}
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
          activeSection && (
            <FormQuestionPanel
              section={activeSection}
              answers={answers[activeId] ?? {}}
              onFieldChange={handleFieldChange}
              onFileUpload={locked ? undefined : (fieldId, file) => uploadFile(activeId, fieldId, file)}
            />
          )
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
