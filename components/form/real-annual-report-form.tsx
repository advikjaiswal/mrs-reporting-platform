"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Save, Send, CheckCircle2, Lock, ClipboardCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { cn } from "@/lib/utils";
import { FormSectionNav } from "./form-section-nav";
import { FormQuestionPanel } from "./form-question-panel";
import { FormGuidancePanel } from "./form-guidance-panel";
import { GuidelinesPanel } from "./guidelines-panel";
import { tierForGrant, TIER_LABEL } from "@/lib/data/tier";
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

/** A required field that's hidden from this grantee — by conditionalOn or by tierGate — must never
 *  count toward "incomplete", or a Tier A grantee could be permanently blocked by a field only
 *  Tier B/C grantees ever see. */
function isRequiredAndVisible(field: FormSection["fields"][number], answers: SectionAnswers, tier: "A" | "B" | "C"): boolean {
  if (!field.required) return false;
  if (field.conditionalOn && answers[field.conditionalOn.fieldId] !== field.conditionalOn.equals) return false;
  if (field.tierGate && !field.tierGate.includes(tier)) return false;
  return true;
}

function computeStatus(section: FormSection, answers: SectionAnswers, tier: "A" | "B" | "C"): SectionStatus {
  const visibleRequired = section.fields.filter((f) => isRequiredAndVisible(f, answers, tier));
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
  fallbackGrantReceived,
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
  /** Organisation.grant.cumulativeReceived from prior submissions — used to compute tier before Section 1's own cumulativeGrantReceived field has been filled in this draft. */
  fallbackGrantReceived: number;
}) {
  const router = useRouter();
  const [activeId, setActiveId] = useState("guidelines");
  const [answers, setAnswers] = useState<AllAnswers>(initialAnswers);
  const [status, setStatus] = useState(initialStatus);
  const [navCollapsed, setNavCollapsed] = useState(false);
  const [guidanceCollapsed, setGuidanceCollapsed] = useState(false);
  const [pending, startTransition] = useTransition();
  const [autosaveState, setAutosaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");

  const locked = status === "SUBMITTED" || status === "LOCKED" || !canEdit;

  // Checklist §1 "Implement draft autosave" — debounced, silent (no toast spam),
  // and skipped whenever there's nothing new to save or the report is locked.
  const lastSavedRef = useRef(initialAnswers);
  const statusesRef = useRef<Record<string, SectionStatus>>({});
  useEffect(() => {
    if (locked) return;
    if (answers === lastSavedRef.current) return;
    const timer = setTimeout(() => {
      setAutosaveState("saving");
      saveDraft(answers, statusesRef.current)
        .then(() => {
          lastSavedRef.current = answers;
          setStatus((s) => (s === "NOT_STARTED" ? "DRAFT" : s));
          setAutosaveState("saved");
        })
        .catch(() => setAutosaveState("error"));
    }, 3000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answers, locked]);

  const grantReceivedTyped = parseFloat(String((answers.a1 as Record<string, unknown> | undefined)?.cumulativeGrantReceived ?? ""));
  const tier = tierForGrant(Number.isFinite(grantReceivedTyped) && grantReceivedTyped > 0 ? grantReceivedTyped : fallbackGrantReceived);

  const statuses = useMemo(() => {
    const result: Record<string, SectionStatus> = {};
    for (const s of sections) result[s.id] = computeStatus(s, answers[s.id] ?? {}, tier);
    return result;
  }, [sections, answers, tier]);
  // Mutating a ref during render is undefined behavior under React's rules (breaks under
  // Strict Mode double-invocation / concurrent rendering) — write it in an effect instead.
  // The autosave effect's own 3000ms debounce means this always commits long before it's read.
  useEffect(() => {
    statusesRef.current = statuses;
  }, [statuses]);

  const activeSection = activeId === "guidelines" || activeId === "review" ? undefined : sections.find((s) => s.id === activeId);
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
        lastSavedRef.current = answers;
        setAutosaveState("saved");
        setStatus("DRAFT");
        toast.success("Draft saved", { description: "Your answers are saved to the server." });
      } catch (e) {
        toast.error("Couldn't save draft", { description: e instanceof Error ? e.message : "Unknown error." });
      }
    });
  }

  const incompleteSections = sections.filter((s) => statuses[s.id] !== "Completed" && s.fields.some((f) => f.required));

  /** Checklist §1 "Implement submission review" — Submit opens a read-only summary of every section's
   *  status first; the actual submission only happens from there, via handleConfirmSubmit. */
  function handleGoToReview() {
    if (incompleteSections.length > 0) {
      toast.error("Some required sections are incomplete", { description: incompleteSections.map((s) => s.title).join(", ") });
      return;
    }
    setActiveId("review");
  }

  function handleConfirmSubmit() {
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
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>
              {completedCount} of {sections.length} sections complete
              {(status === "SUBMITTED" || status === "LOCKED") && <span className="ml-2 text-[#0ca30c]">· Submitted</span>}
            </span>
            <span className="rounded-full border border-border bg-muted/50 px-2 py-0.5 text-[11px] font-medium text-foreground" title={TIER_LABEL[tier]}>
              Tier {tier}
            </span>
            {!locked && autosaveState !== "idle" && (
              <span className="text-[11px] text-muted-foreground">
                {autosaveState === "saving" ? "Saving…" : autosaveState === "saved" ? "All changes saved" : "Autosave failed — use Save Draft"}
              </span>
            )}
          </p>
          <div className="flex items-center gap-2">
            {locked ? (
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Lock className="size-3.5" />
                {canEdit ? "Submitted — locked for editing" : "View only"}
              </span>
            ) : activeId === "review" ? (
              <Button variant="outline" size="sm" onClick={() => setActiveId("guidelines")} disabled={pending}>
                Back to form
              </Button>
            ) : (
              <>
                <Button variant="outline" size="sm" onClick={handleSaveDraft} disabled={pending}>
                  <Save className="size-3.5" />
                  Save Draft
                </Button>
                <Button size="sm" onClick={handleGoToReview} disabled={pending}>
                  <ClipboardCheck className="size-3.5" />
                  Review &amp; Submit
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
        ) : activeId === "review" ? (
          <div className="flex-1 overflow-y-auto">
            <div className="mx-auto max-w-2xl px-6 py-6">
              <h2 className="text-lg font-semibold text-foreground">Review before submitting</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Check every section below. Once submitted, this report is locked — a Super Admin will need to return it for correction before you can edit it again.
              </p>
              <div className="mt-4 divide-y divide-border rounded-lg border border-border">
                {sections.map((s) => {
                  const sectionAnswers = answers[s.id] ?? {};
                  const missing = s.fields.filter((f) => isRequiredAndVisible(f, sectionAnswers, tier) && !isFilled(sectionAnswers[f.id]));
                  return (
                    <div key={s.id} className="flex items-start justify-between gap-4 px-4 py-3">
                      <div>
                        <button type="button" onClick={() => setActiveId(s.id)} className="text-sm font-medium text-foreground hover:underline">
                          Section {s.code}: {s.title}
                        </button>
                        {missing.length > 0 && <p className="mt-0.5 text-xs text-destructive">Missing: {missing.map((f) => f.label).join(", ")}</p>}
                      </div>
                      <span
                        className={cn(
                          "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium",
                          statuses[s.id] === "Completed" && "bg-[#0ca30c]/10 text-[#0ca30c]",
                          statuses[s.id] === "Partial" && "bg-amber-100 text-amber-700",
                          statuses[s.id] === "Pending" && "bg-muted text-muted-foreground"
                        )}
                      >
                        {statuses[s.id]}
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="mt-6 flex items-center gap-2">
                <Button onClick={handleConfirmSubmit} disabled={pending}>
                  <Send className="size-3.5" />
                  Confirm &amp; Submit
                </Button>
                <Button variant="outline" onClick={() => setActiveId("guidelines")} disabled={pending}>
                  Back to form
                </Button>
              </div>
            </div>
          </div>
        ) : (
          activeSection && (
            // Locking must never land on this wrapper: it holds FormQuestionPanel's own
            // `overflow-y-auto` scroll container, and `pointer-events-none` here blocks wheel
            // scroll on the whole subtree, not just clicks — that was the "scroll is locked"
            // bug. FormQuestionPanel applies the lock to its inner content div instead, so the
            // scroll container itself always stays interactive.
            <div className="relative flex min-h-0 flex-1 flex-col">
              {locked && (
                <div className="pointer-events-none sticky top-0 z-10 flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-6 py-2 text-xs font-medium text-amber-800">
                  <Lock className="size-3.5 shrink-0" />
                  {canEdit
                    ? "This report has been submitted and is locked — nothing on this page can be edited. Ask a Super Admin to return it for correction if changes are needed."
                    : "View only — you don't have edit access to this organisation's report."}
                </div>
              )}
              <FormQuestionPanel
                locked={locked}
                section={activeSection}
                answers={answers[activeId] ?? {}}
                onFieldChange={handleFieldChange}
                onFileUpload={locked ? undefined : (fieldId, file) => uploadFile(activeId, fieldId, file)}
                tier={tier}
              />
            </div>
          )
        )}
        <FormGuidancePanel
          guidance={activeId === "review" ? undefined : activeGuidance}
          sectionTitle={activeId === "guidelines" ? "Guidelines" : activeId === "review" ? "Review" : activeSection?.title ?? ""}
          collapsed={guidanceCollapsed}
          onToggleCollapsed={() => setGuidanceCollapsed((c) => !c)}
        />
      </div>
    </div>
  );
}
