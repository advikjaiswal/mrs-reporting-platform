import { FieldRenderer } from "./fields/field-renderer";
import type { FormSection } from "@/types";

type Answers = Record<string, unknown>;

export function FormQuestionPanel({
  section,
  answers,
  onFieldChange,
}: {
  section: FormSection;
  answers: Answers;
  onFieldChange: (fieldId: string, value: unknown) => void;
}) {
  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto max-w-3xl px-6 py-6">
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-foreground">
            Section {section.code}: {section.title}
          </h2>
          {section.description && <p className="mt-1 text-sm text-muted-foreground">{section.description}</p>}
          {section.legalBasis && <p className="mt-1 text-xs text-muted-foreground">{section.legalBasis}</p>}
        </div>
        <div>
          {section.fields.map((field) => {
            if (field.conditionalOn && answers[field.conditionalOn.fieldId] !== field.conditionalOn.equals) {
              return null;
            }
            return <FieldRenderer key={field.id} field={field} value={answers[field.id]} onChange={(v) => onFieldChange(field.id, v)} />;
          })}
        </div>
      </div>
    </div>
  );
}
