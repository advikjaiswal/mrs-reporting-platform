"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Save, Send, CheckCircle2, Lock, ClipboardCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { cn } from "@/lib/utils";
import { FormSectionNav } from "./form-section-nav";
import { FormQuestionPanel, AUTO_CALC_FIELD_IDS } from "./form-question-panel";
import { FormGuidancePanel } from "./form-guidance-panel";
import { GuidelinesPanel } from "./guidelines-panel";
import { tierForGrant, TIER_LABEL } from "@/lib/data/tier";
import { isAuthFailureMessage } from "@/lib/text-utils";
import type { AllAnswers } from "@/lib/submission-storage";
import type { FormSection, FormGuidanceEntry, SectionStatus } from "@/types";

type SectionAnswers = Record<string, unknown>;
type Action = (answers: AllAnswers, completion: Record<string, string>) => Promise<{ submissionId?: string; error?: string }>;

function isFilled(value: unknown): boolean {
  if (value === undefined || value === null) return false;
  if (typeof value === "string") return value.trim().length > 0;
  if (typeof value === "boolean") return value;
  if (Array.isArray(value)) return value.length > 0;
  return true;
}

/** Codex QA pass finding (live-verified) — this checked `field.required`, but no field in the
 *  real schema (data/form-sections.ts, prisma/seed.ts) ever sets `required: true`; every
 *  section's actual mandatory fields are flagged `mcaMandatory` instead (the same flag
 *  lib/data/forms.ts's mcaCompletion/sectionCompletionSummary already key off). Checking only
 *  `required` meant visibleRequired was ALWAYS empty, for every section, for every grantee —
 *  which fell straight into the "no required fields" fallback below on every single section.
 *
 *  A required field that's hidden from this grantee — by conditionalOn or by tierGate — must never
 *  count toward "incomplete", or a Tier A grantee could be permanently blocked by a field only
 *  Tier B/C grantees ever see. */
function isRequiredAndVisible(field: FormSection["fields"][number], answers: SectionAnswers, tier: "A" | "B" | "C"): boolean {
  if (!field.required && !field.mcaMandatory) return false;
  if (field.conditionalOn && answers[field.conditionalOn.fieldId] !== field.conditionalOn.equals) return false;
  if (field.tierGate && !field.tierGate.includes(tier)) return false;
  return true;
}

/** Fields that can hold a value with zero substantive user input: `remarks` is a generic
 *  "explain any issues" box present on every section (data/form-sections.ts's REMARK_HELP),
 *  and the three auto-calc fields (form-question-panel.tsx's useFinancialAutoCalc) get written
 *  to "0" the instant Section 2 renders, before the grantee touches anything. Counting either
 *  as "this section has real content" is how a section with no mcaMandatory-and-visible field
 *  (e.g. Section 1 for a Tier A grantee, whose only mcaMandatory field is Tier B/C-gated) could
 *  be marked Completed — and then LOCKED on submit (protectCompletedSections) — from a single
 *  keystroke in the Remark box, or from Section 2 merely being opened. */
const NON_SUBSTANTIVE_FIELD_IDS = new Set(["remarks", ...AUTO_CALC_FIELD_IDS]);

/** Live-reported bug (2026-12-02, client: "can't upload anything in Section 17") — confirmed
 *  live against production: 11 of 19 already-submitted orgs have "a17" (Appendix: Supporting
 *  Documents) wrongly marked Completed-and-locked after attaching just one of its five
 *  optional file fields, one of them ("Palluyir Trust") literally wrote "Unable to upload the
 *  documents here" into the section's own description box as a workaround. A section with no
 *  required field has no real "done" state — `computeStatus` correctly calls it "Completed"
 *  the moment one field is touched, but for an evidence/appendix section that only means
 *  "there's at least one document so far," not "finished," and locking it on submit means the
 *  grantee can never attach a SECOND document afterward.
 *
 *  This can't be "any section with no required field" — checked live against the production
 *  schema and EVERY section except "MCA/CSR Compliance Summary" has zero required/mcaMandatory
 *  fields, so that rule would have disabled per-section locking almost everywhere, not just
 *  Section 17. The actual distinguishing trait is that Section 17 is the only section where
 *  file-upload fields are a MAJORITY of its content (5 of 6) — Sections 1/2/11 each have one
 *  incidental file field alongside a majority of real narrative/financial content that
 *  genuinely IS finished once submitted, and must keep locking exactly as before. */
function isLockableSection(section: FormSection): boolean {
  if (section.fields.some((f) => f.required || f.mcaMandatory)) return true;
  const fileFieldCount = section.fields.filter((f) => f.type === "file").length;
  return fileFieldCount * 2 <= section.fields.length;
}

function computeStatus(section: FormSection, answers: SectionAnswers, tier: "A" | "B" | "C"): SectionStatus {
  const visibleRequired = section.fields.filter((f) => isRequiredAndVisible(f, answers, tier));
  if (visibleRequired.length === 0) {
    const anyTouched = section.fields.some((f) => !NON_SUBSTANTIVE_FIELD_IDS.has(f.id) && isFilled(answers[f.id]));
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
  uploadFile: (sectionId: string, fieldId: string, file: File) => Promise<{ url?: string; error?: string }>;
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

  // Checklist #4/#5 — "locking filled section is fine but unfilled section should be editable
  // and submittable for organisations." A SUBMITTED report is no longer locked all-or-nothing:
  // only sections that were ALREADY Completed when this page loaded (i.e. at submission time,
  // matching the server's own protectCompletedSections guard in actions.ts) are locked. This
  // is frozen at load, not recomputed live as the org fills in the remaining sections — so a
  // field doesn't suddenly go non-interactive mid-edit the moment it becomes the last one filled.
  const fullyLocked = status === "LOCKED" || !canEdit;
  const [lockedSectionIds] = useState<Set<string>>(() => {
    if (initialStatus !== "SUBMITTED") return new Set();
    const grantReceivedAtLoad = parseFloat(String((initialAnswers.a1 as Record<string, unknown> | undefined)?.cumulativeGrantReceived ?? ""));
    const tierAtLoad = tierForGrant(Number.isFinite(grantReceivedAtLoad) && grantReceivedAtLoad > 0 ? grantReceivedAtLoad : fallbackGrantReceived);
    return new Set(
      sections.filter((s) => isLockableSection(s) && computeStatus(s, initialAnswers[s.id] ?? {}, tierAtLoad) === "Completed").map((s) => s.id)
    );
  });
  function isSectionLocked(sectionId: string): boolean {
    return fullyLocked || (status === "SUBMITTED" && lockedSectionIds.has(sectionId));
  }
  const locked = isSectionLocked(activeId);
  const anySectionOpen = status === "SUBMITTED" && !fullyLocked && sections.some((s) => !lockedSectionIds.has(s.id));

  // Checklist §1 "Implement draft autosave" — debounced, silent (no toast spam),
  // and skipped whenever there's nothing new to save or the report is locked.
  const lastSavedRef = useRef(initialAnswers);
  const statusesRef = useRef<Record<string, SectionStatus>>({});

  /** /investigate finding, live incident (Wildlife Conservation Society - India,
   *  2026-11-27) — "we saved draft after every section... twice we lost everything." Root
   *  cause: this effect fired a brand-new `saveDraft` network call on every 3s-idle gap with
   *  NO coordination between overlapping in-flight requests — autosave firing again (or the
   *  explicit "Save Draft" button) while an earlier save was still in flight. Network
   *  responses aren't guaranteed to resolve in the order they were sent; if an EARLIER save
   *  (captured from a less-complete `answers` snapshot) happened to resolve AFTER a LATER,
   *  more-complete save, the stale response's data landed in the DB last — silently
   *  overwriting newer answers with older ones. protectCompletedSections (submission-locking.ts)
   *  only re-protects sections already marked Completed, so this was fully exposed for every
   *  Pending/Partial section, which is exactly what this org lost. High-frequency typers over a
   *  spotty connection (642 DATA_EDIT events logged for this one submission) made the race easy
   *  to hit, not a rare edge case.
   *
   *  Fixed by serializing every save (autosave AND the manual button) through `runSave`: at
   *  most one save request is ever in flight; a trigger that arrives while one is already
   *  running is queued (overwriting any earlier queued state, never stacking every
   *  intermediate keystroke) and automatically re-fired the instant the in-flight one finishes
   *  — so the save that actually lands last is always built from the LATEST answers, not
   *  whichever response happens to arrive last. */
  const saveInFlightRef = useRef(false);
  const pendingSaveRef = useRef<{ answers: AllAnswers; manual: boolean } | null>(null);
  const sessionWarnedRef = useRef(false);

  function handleSaveFailure(message: string, manual: boolean) {
    // Live incident (2026-12-09/10) — "data disappears after upload... happening in all
    // sections" + the screenshot'd "Couldn't save draft: An unexpected response was received
    // from the server." Autosave failures used to only flip a small, easy-to-miss status-bar
    // flag (no toast at all) — so a grantee whose 12h session (PRD §14.3) quietly expired
    // mid-session kept typing for however long, with every autosave silently failing in the
    // background, and only discovered it on reload (last-saved draft replacing their unsaved
    // work — "the data disappeared") or on their next manual save, by which point real work was
    // already at risk. Whatever actually threw here — the generic decode crash a session-expiry
    // redirect produces, or the clean "Not authenticated"/"deactivated" message the action
    // itself returns once the request does reach it — gets the SAME loud, persistent,
    // un-missable warning now, regardless of manual vs. autosave, shown once per page load (a
    // fresh one every 3s-autosave-retry would just be noise once the user has already seen it).
    if (isAuthFailureMessage(message) && !sessionWarnedRef.current) {
      sessionWarnedRef.current = true;
      toast.error("Your session may have expired — your save did NOT go through", {
        description:
          'Open a NEW tab, log in again there, then come back to THIS tab and click "Save Draft" to retry. Do not reload or close this tab first — your typed answers are still here, just not saved to the server yet.',
        duration: Infinity,
      });
    } else if (manual) {
      toast.error("Couldn't save draft", { description: message });
    }
    if (!manual) setAutosaveState("error");
  }

  async function runSave(ansToSave: AllAnswers, manual: boolean): Promise<{ error?: string }> {
    if (saveInFlightRef.current) {
      // Always keep the freshest answers; a manual request anywhere in the queue means the
      // eventual re-fire still owes the user a toast, not a silently-swallowed background save.
      pendingSaveRef.current = { answers: ansToSave, manual: manual || (pendingSaveRef.current?.manual ?? false) };
      return {};
    }
    saveInFlightRef.current = true;
    if (!manual) setAutosaveState("saving");
    try {
      const result = await saveDraft(ansToSave, statusesRef.current);
      if (result.error) {
        handleSaveFailure(result.error, manual);
        return result;
      }
      lastSavedRef.current = ansToSave;
      sessionWarnedRef.current = false;
      // Manual "Save Draft" always lands on DRAFT (e.g. resuming a RETURNED report); passive
      // autosave only bumps NOT_STARTED → DRAFT, never overriding RETURNED/SUBMITTED on its own.
      setStatus((s) => (manual ? "DRAFT" : s === "NOT_STARTED" ? "DRAFT" : s));
      setAutosaveState("saved");
      if (manual) toast.success("Draft saved", { description: "Your answers are saved to the server." });
      return {};
    } catch (e) {
      const message = e instanceof Error ? e.message : "Couldn't save the draft.";
      handleSaveFailure(message, manual);
      return { error: message };
    } finally {
      saveInFlightRef.current = false;
      const queued = pendingSaveRef.current;
      pendingSaveRef.current = null;
      if (queued) void runSave(queued.answers, queued.manual);
    }
  }

  useEffect(() => {
    if (fullyLocked) return;
    if (answers === lastSavedRef.current) return;
    const timer = setTimeout(() => {
      void runSave(answers, false);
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
    if (isSectionLocked(activeId)) return;
    setAnswers((prev) => ({ ...prev, [activeId]: { ...prev[activeId], [fieldId]: value } }));
  }

  function handleSaveDraft() {
    startTransition(async () => {
      await runSave(answers, true);
    });
  }

  /** Checklist §1 "Implement submission review" — Submit opens a read-only summary of every
   *  section's status first; the actual submission only happens from there, via
   *  handleConfirmSubmit. Checklist #4/#5: incomplete sections no longer block submitting —
   *  submitting locks whatever IS complete and leaves the rest open, so there's no reason to
   *  gate navigating to the review screen on full completion. */
  function handleGoToReview() {
    setActiveId("review");
  }

  function handleConfirmSubmit() {
    startTransition(async () => {
      const result = await submit(answers, statuses);
      if (result.error) {
        if (isAuthFailureMessage(result.error)) {
          toast.error("Your session may have expired — the report was NOT submitted", {
            description: 'Open a new tab, log in again, then come back here and click "Submit" again.',
            duration: Infinity,
          });
        } else {
          toast.error("Couldn't submit", { description: result.error });
        }
        return;
      }
      setStatus("SUBMITTED");
      toast.success("Annual Report submitted", { icon: <CheckCircle2 className="size-4" /> });
      router.push(`/app/organisations/${orgSlug}`);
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
            {!fullyLocked && autosaveState !== "idle" && (
              <span className="text-[11px] text-muted-foreground">
                {autosaveState === "saving" ? "Saving…" : autosaveState === "saved" ? "All changes saved" : "Autosave failed — use Save Draft"}
              </span>
            )}
            {anySectionOpen && (
              <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                Some sections still open to complete
              </span>
            )}
          </p>
          <div className="flex items-center gap-2">
            {fullyLocked ? (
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
                Check every section below. Submitting locks whichever sections are Completed at that point — anything still Pending or Partial stays open for you to come back and finish later.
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
                  {!canEdit
                    ? "View only — you don't have edit access to this organisation's report."
                    : fullyLocked
                      ? "This report has been submitted and is locked — nothing on this page can be edited. Ask a Super Admin to return it for correction if changes are needed."
                      : "This section was already complete when submitted, so it's locked. Other incomplete sections are still open — use the left-hand nav to keep filling those in. Ask a Super Admin to return this section if it needs correcting."}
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
