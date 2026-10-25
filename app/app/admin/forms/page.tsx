import { redirect } from "next/navigation";
import { ArrowUp, ArrowDown, Trash2, Plus } from "lucide-react";
import { Topbar } from "@/components/shell/topbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { requireSessionOrRedirect } from "@/lib/authz/session";
import { getActiveSchemaVersion } from "@/lib/data/forms";
import {
  publishEditedSchemaAction,
  addSectionAction,
  removeSectionAction,
  moveSectionAction,
  addQuestionAction,
  removeQuestionAction,
  moveQuestionAction,
} from "./actions";
import { ConfirmSubmitButton } from "./confirm-submit-button";

const QUESTION_TYPE_OPTIONS = [
  { value: "text", label: "Text" },
  { value: "number", label: "Number" },
  { value: "currency", label: "Currency (₹)" },
  { value: "date", label: "Date" },
  { value: "dropdown", label: "Dropdown" },
  { value: "multiselect", label: "Multi-select" },
  { value: "radio", label: "Radio" },
  { value: "checkbox", label: "Checkbox" },
  { value: "longtext", label: "Long text" },
  { value: "file", label: "File / evidence" },
];

export default async function FormBuilderPage() {
  const session = await requireSessionOrRedirect();
  if (session.user.role !== "SUPER_ADMIN") redirect("/app");

  const schema = await getActiveSchemaVersion();
  if (!schema) {
    return (
      <>
        <Topbar title="Form Builder" />
        <div className="p-6 text-sm text-muted-foreground">No published form schema exists yet.</div>
      </>
    );
  }

  const EDIT_FORM_ID = "schema-edit-form";
  const boundPublish = publishEditedSchemaAction.bind(null, schema.id);
  const boundAddSection = addSectionAction.bind(null, schema.id);

  return (
    <>
      <Topbar
        title="Form Builder"
        subtitle={`Editing version ${schema.version} (published ${schema.publishedAt?.toLocaleDateString("en-IN")}). Every save — text edit, add/remove/reorder — publishes a new version; this one is archived, and every existing submission keeps rendering against the version it was filled under.`}
      />

      {/* This form has no DOM children of its own — text fields scattered through the
          sections below target it via the `form` attribute, so they can sit inside the
          same <details> blocks as the structural mini-forms (forms can't nest in HTML). */}
      <form id={EDIT_FORM_ID} action={boundPublish} />

      <div className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {schema.sections.length} sections · {schema.sections.reduce((s, sec) => s + sec.questions.length, 0)} questions
          </p>
          <Button type="submit" form={EDIT_FORM_ID}>
            Publish text edits as new version
          </Button>
        </div>

        <div className="space-y-3">
          {schema.sections.map((section, sIndex) => {
            const boundRemoveSection = removeSectionAction.bind(null, schema.id, section.code);
            const boundMoveUp = moveSectionAction.bind(null, schema.id, section.code, "up");
            const boundMoveDown = moveSectionAction.bind(null, schema.id, section.code, "down");
            const boundAddQuestion = addQuestionAction.bind(null, schema.id, section.code);

            return (
              <details key={section.id} className="rounded-lg border border-border bg-card">
                <summary className="flex cursor-pointer select-none items-center justify-between px-4 py-3 text-sm font-semibold">
                  <span>
                    {section.code}. {section.title}
                    <span className="ml-2 font-normal text-muted-foreground">({section.questions.length} questions)</span>
                    {section.mcaMandatory && (
                      <Badge variant="outline" className="ml-2 text-[10px]">
                        MCA mandatory section
                      </Badge>
                    )}
                  </span>
                </summary>
                <div className="space-y-4 border-t border-border px-4 py-4">
                  <div className="flex items-end justify-between gap-4">
                    <div className="flex flex-1 flex-col gap-1.5">
                      <Label htmlFor={`sectionTitle__${section.id}`} className="text-xs text-muted-foreground">
                        Section title
                      </Label>
                      <Input id={`sectionTitle__${section.id}`} name={`sectionTitle__${section.id}`} form={EDIT_FORM_ID} defaultValue={section.title} className="max-w-xl" />
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <form action={boundMoveUp}>
                        <Button type="submit" variant="outline" size="icon-sm" disabled={sIndex === 0} title="Move section up">
                          <ArrowUp className="size-3.5" />
                        </Button>
                      </form>
                      <form action={boundMoveDown}>
                        <Button type="submit" variant="outline" size="icon-sm" disabled={sIndex === schema.sections.length - 1} title="Move section down">
                          <ArrowDown className="size-3.5" />
                        </Button>
                      </form>
                      <form action={boundRemoveSection}>
                        <ConfirmSubmitButton
                          type="submit"
                          variant="outline"
                          size="icon-sm"
                          confirmText={`Remove "${section.title}"? This publishes a new version without it — already-submitted reports keep their original section intact.`}
                          title="Remove section"
                        >
                          <Trash2 className="size-3.5 text-destructive" />
                        </ConfirmSubmitButton>
                      </form>
                    </div>
                  </div>

                  <details className="rounded-md border border-dashed border-border p-3">
                    <summary className="cursor-pointer select-none text-xs font-medium text-muted-foreground">Guidance panel content (right-side help for this section)</summary>
                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="flex flex-col gap-1">
                        <Label className="text-xs text-muted-foreground">What to include (one per line)</Label>
                        <Textarea name={`whatToInclude__${section.id}`} form={EDIT_FORM_ID} defaultValue={section.whatToInclude.join("\n")} rows={4} className="text-xs" />
                      </div>
                      <div className="flex flex-col gap-1">
                        <Label className="text-xs text-muted-foreground">What not to include (one per line)</Label>
                        <Textarea name={`whatNotToInclude__${section.id}`} form={EDIT_FORM_ID} defaultValue={section.whatNotToInclude.join("\n")} rows={4} className="text-xs" />
                      </div>
                      <div className="flex flex-col gap-1">
                        <Label className="text-xs text-muted-foreground">Required evidence (one per line)</Label>
                        <Textarea name={`requiredEvidence__${section.id}`} form={EDIT_FORM_ID} defaultValue={section.requiredEvidence.join("\n")} rows={4} className="text-xs" />
                      </div>
                      <div className="flex flex-col gap-1">
                        <Label className="text-xs text-muted-foreground">Definitions — one per line, as &quot;Term: definition&quot;</Label>
                        <Textarea
                          name={`definitions__${section.id}`}
                          form={EDIT_FORM_ID}
                          defaultValue={((section.definitions as { term: string; definition: string }[] | null) ?? []).map((d) => `${d.term}: ${d.definition}`).join("\n")}
                          rows={4}
                          className="text-xs"
                        />
                      </div>
                    </div>
                  </details>

                  <div className="space-y-3">
                    {section.questions.map((q, qIndex) => {
                      const boundRemoveQuestion = removeQuestionAction.bind(null, schema.id, section.code, q.fieldKey);
                      const boundMoveQUp = moveQuestionAction.bind(null, schema.id, section.code, q.fieldKey, "up");
                      const boundMoveQDown = moveQuestionAction.bind(null, schema.id, section.code, q.fieldKey, "down");

                      return (
                        <div key={q.id} className="grid grid-cols-1 gap-2 rounded-md border border-border/60 p-3 sm:grid-cols-[1fr_auto_auto_auto] sm:items-start">
                          <div className="space-y-2">
                            <Input name={`label__${q.id}`} form={EDIT_FORM_ID} defaultValue={q.label} className="font-medium" />
                            <Input name={`helpText__${q.id}`} form={EDIT_FORM_ID} defaultValue={q.helpText ?? ""} placeholder="Help text" className="text-xs text-muted-foreground" />
                            {["dropdown", "multiselect", "radio"].includes(q.type) && (
                              <Input
                                name={`options__${q.id}`}
                                form={EDIT_FORM_ID}
                                defaultValue={(q.options as string[] | null)?.join(", ") ?? ""}
                                placeholder="Options, comma-separated"
                                className="text-xs"
                              />
                            )}
                          </div>
                          <div className="flex items-center gap-3 text-xs">
                            <label className="flex items-center gap-1.5">
                              <input type="checkbox" name={`required__${q.id}`} form={EDIT_FORM_ID} defaultChecked={q.required} className="size-3.5" />
                              Required
                            </label>
                            <label className="flex items-center gap-1.5">
                              <input type="checkbox" name={`mcaMandatory__${q.id}`} form={EDIT_FORM_ID} defaultChecked={q.mcaMandatory} className="size-3.5" />
                              MCA mandatory
                            </label>
                          </div>
                          {q.wordLimit !== null && (
                            <Input name={`wordLimit__${q.id}`} form={EDIT_FORM_ID} type="number" defaultValue={q.wordLimit ?? undefined} className="w-24" placeholder="Word limit" />
                          )}
                          <div className="flex items-center gap-1.5">
                            <form action={boundMoveQUp}>
                              <Button type="submit" variant="outline" size="icon-sm" disabled={qIndex === 0} title="Move question up">
                                <ArrowUp className="size-3.5" />
                              </Button>
                            </form>
                            <form action={boundMoveQDown}>
                              <Button type="submit" variant="outline" size="icon-sm" disabled={qIndex === section.questions.length - 1} title="Move question down">
                                <ArrowDown className="size-3.5" />
                              </Button>
                            </form>
                            <form action={boundRemoveQuestion}>
                              <ConfirmSubmitButton
                                type="submit"
                                variant="outline"
                                size="icon-sm"
                                confirmText={`Remove the question "${q.label}"? This publishes a new version without it.`}
                                title="Remove question"
                              >
                                <Trash2 className="size-3.5 text-destructive" />
                              </ConfirmSubmitButton>
                            </form>
                          </div>
                        </div>
                      );
                    })}
                    {section.questions.length === 0 && <p className="text-xs text-muted-foreground">No questions in this section yet.</p>}
                  </div>

                  <form action={boundAddQuestion} className="flex flex-wrap items-end gap-2 rounded-md border border-dashed border-border p-3">
                    <div className="flex min-w-48 flex-1 flex-col gap-1">
                      <Label className="text-xs text-muted-foreground">New question label</Label>
                      <Input name="label" required placeholder="e.g. Number of community meetings held" />
                    </div>
                    <div className="flex flex-col gap-1">
                      <Label className="text-xs text-muted-foreground">Type</Label>
                      <select name="type" className="h-9 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs" defaultValue="text">
                        {QUESTION_TYPE_OPTIONS.map((t) => (
                          <option key={t.value} value={t.value}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex min-w-48 flex-col gap-1">
                      <Label className="text-xs text-muted-foreground">Options (comma-separated, for dropdown/radio)</Label>
                      <Input name="options" placeholder="Yes, No, N/A" />
                    </div>
                    <Button type="submit" variant="outline" size="sm">
                      <Plus className="size-3.5" />
                      Add question
                    </Button>
                  </form>
                </div>
              </details>
            );
          })}
        </div>

        <form action={boundAddSection} className="mt-4 flex flex-wrap items-end gap-2 rounded-lg border border-dashed border-border p-4">
          <div className="flex min-w-64 flex-1 flex-col gap-1">
            <Label className="text-xs text-muted-foreground">New section title</Label>
            <Input name="title" required placeholder="e.g. Volunteer Engagement" />
          </div>
          <Button type="submit" variant="outline">
            <Plus className="size-3.5" />
            Add section
          </Button>
        </form>

        <div className="mt-4 flex justify-end">
          <Button type="submit" form={EDIT_FORM_ID}>
            Publish text edits as new version
          </Button>
        </div>
      </div>
    </>
  );
}
