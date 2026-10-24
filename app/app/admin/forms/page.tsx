import { redirect } from "next/navigation";
import { Topbar } from "@/components/shell/topbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { requireSessionOrRedirect } from "@/lib/authz/session";
import { getActiveSchemaVersion } from "@/lib/data/forms";
import { publishEditedSchemaAction } from "./actions";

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

  const boundPublish = publishEditedSchemaAction.bind(null, schema.id);

  return (
    <>
      <Topbar
        title="Form Builder"
        subtitle={`Editing version ${schema.version} (published ${schema.publishedAt?.toLocaleDateString("en-IN")}). Saving publishes a new version — this one is archived, and every existing submission keeps rendering against the version it was filled under.`}
      />
      <form action={boundPublish} className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {schema.sections.length} sections · {schema.sections.reduce((s, sec) => s + sec.questions.length, 0)} questions
          </p>
          <Button type="submit">Publish as new version</Button>
        </div>

        <div className="space-y-3">
          {schema.sections.map((section) => (
            <details key={section.id} className="rounded-lg border border-border bg-card">
              <summary className="cursor-pointer select-none px-4 py-3 text-sm font-semibold">
                {section.code}. {section.title}
                <span className="ml-2 font-normal text-muted-foreground">({section.questions.length} questions)</span>
                {section.mcaMandatory && (
                  <Badge variant="outline" className="ml-2 text-[10px]">
                    MCA mandatory section
                  </Badge>
                )}
              </summary>
              <div className="space-y-4 border-t border-border px-4 py-4">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor={`sectionTitle__${section.id}`} className="text-xs text-muted-foreground">
                    Section title
                  </Label>
                  <Input id={`sectionTitle__${section.id}`} name={`sectionTitle__${section.id}`} defaultValue={section.title} className="max-w-xl" />
                </div>

                <div className="space-y-3">
                  {section.questions.map((q) => (
                    <div key={q.id} className="grid grid-cols-1 gap-2 rounded-md border border-border/60 p-3 sm:grid-cols-[1fr_auto_auto] sm:items-start">
                      <div className="space-y-2">
                        <Input name={`label__${q.id}`} defaultValue={q.label} className="font-medium" />
                        <Input name={`helpText__${q.id}`} defaultValue={q.helpText ?? ""} placeholder="Help text" className="text-xs text-muted-foreground" />
                      </div>
                      <div className="flex items-center gap-3 text-xs">
                        <label className="flex items-center gap-1.5">
                          <input type="checkbox" name={`required__${q.id}`} defaultChecked={q.required} className="size-3.5" />
                          Required
                        </label>
                        <label className="flex items-center gap-1.5">
                          <input type="checkbox" name={`mcaMandatory__${q.id}`} defaultChecked={q.mcaMandatory} className="size-3.5" />
                          MCA mandatory
                        </label>
                      </div>
                      {q.wordLimit !== null && (
                        <Input name={`wordLimit__${q.id}`} type="number" defaultValue={q.wordLimit ?? undefined} className="w-24" placeholder="Word limit" />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </details>
          ))}
        </div>

        <div className="mt-4 flex justify-end">
          <Button type="submit">Publish as new version</Button>
        </div>
      </form>
    </>
  );
}
