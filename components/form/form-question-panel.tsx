import { FieldRenderer } from "./fields/field-renderer";
import type { FormSection } from "@/types";

type Answers = Record<string, unknown>;

/** a, b, c, ... z, aa, ab, ... — sequential letters for however many visible fields a section has. */
function letterFor(index: number): string {
  let n = index;
  let s = "";
  do {
    s = String.fromCharCode(97 + (n % 26)) + s;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return s;
}

export function FormQuestionPanel({
  section,
  answers,
  onFieldChange,
  onFileUpload,
}: {
  section: FormSection;
  answers: Answers;
  onFieldChange: (fieldId: string, value: unknown) => void;
  onFileUpload?: (fieldId: string, file: File) => Promise<string>;
}) {
  // Letters are assigned only to fields actually visible to this grantee right now, so a
  // conditional field being hidden never produces a gap like "1r" jumping straight to "1t".
  const visibleFields = section.fields.filter(
    (field) => !field.conditionalOn || answers[field.conditionalOn.fieldId] === field.conditionalOn.equals
  );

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
          {visibleFields.map((field, i) => (
            <FieldRenderer
              key={field.id}
              field={field}
              value={answers[field.id]}
              onChange={(v) => onFieldChange(field.id, v)}
              numberLabel={`${section.code}${letterFor(i)}. `}
              onFileUpload={onFileUpload ? (file) => onFileUpload(field.id, file) : undefined}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
