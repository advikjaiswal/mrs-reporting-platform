import { FieldShell } from "./field-shell";
import { SimpleInput } from "./simple-input";
import { DropdownField, RadioField } from "./select-field";
import { MultiSelectField } from "./multi-select-field";
import { CheckboxField } from "./checkbox-field";
import { RichTextField } from "./rich-text-field";
import { FileUploadField } from "./file-upload-field";
import { RepeatableRowsField } from "./repeatable-rows-field";
import type { FormField } from "@/types";

export function FieldRenderer({
  field,
  value,
  onChange,
  numberLabel,
}: {
  field: FormField;
  value: unknown;
  onChange: (value: unknown) => void;
  numberLabel?: string;
}) {
  return (
    <FieldShell
      label={`${numberLabel ?? ""}${field.label}`}
      helpText={field.helpText}
      required={field.required}
      mcaMandatory={field.mcaMandatory}
      stacked={field.type === "repeatable"}
    >
      {(field.type === "text" || field.type === "number" || field.type === "currency" || field.type === "date") && (
        <SimpleInput type={field.type} id={field.id} value={(value as string) ?? ""} onChange={onChange} />
      )}
      {field.type === "dropdown" && <DropdownField options={field.options ?? []} value={(value as string) ?? ""} onChange={onChange} />}
      {field.type === "multiselect" && (
        <MultiSelectField id={field.id} options={field.options ?? []} value={(value as string[]) ?? []} onChange={onChange} />
      )}
      {field.type === "radio" && <RadioField id={field.id} options={field.options ?? []} value={(value as string) ?? ""} onChange={onChange} />}
      {field.type === "checkbox" && <CheckboxField id={field.id} checked={value === true} onChange={onChange} />}
      {field.type === "longtext" && <RichTextField id={field.id} value={(value as string) ?? ""} onChange={onChange} wordLimit={field.wordLimit} />}
      {field.type === "file" && (
        <FileUploadField id={field.id} value={(value as string) ?? ""} onChange={onChange} />
      )}
      {field.type === "repeatable" && field.columns && (
        <RepeatableRowsField id={field.id} label={`${numberLabel ?? ""}${field.label}`} columns={field.columns} rows={(value as Record<string, string>[]) ?? []} onChange={onChange} />
      )}
    </FieldShell>
  );
}
