import { FieldShell } from "./field-shell";
import { SimpleInput } from "./simple-input";
import { DropdownField, RadioField } from "./select-field";
import { MultiSelectField } from "./multi-select-field";
import { CheckboxField } from "./checkbox-field";
import { RichTextField } from "./rich-text-field";
import { FileUploadField } from "./file-upload-field";
import { RepeatableRowsField } from "./repeatable-rows-field";
import { SustainabilityProjectsField } from "./sustainability-projects-field";
import { ScalingRecordsField } from "./scaling-records-field";
import { ConvergenceRecordsField } from "./convergence-records-field";
import { RiskProjectsField } from "./risk-projects-field";
import type { FormField } from "@/types";
import type { SustainabilityProjectValue, ScalingRecordValue, ConvergenceRecordValue, RiskProjectValue } from "@/lib/section12-config";

export function FieldRenderer({
  field,
  value,
  onChange,
  numberLabel,
  onFileUpload,
  readOnly,
  readOnlyDisplay,
}: {
  field: FormField;
  value: unknown;
  onChange: (value: unknown) => void;
  numberLabel?: string;
  onFileUpload?: (file: File) => Promise<{ url?: string; error?: string }>;
  /** Derived/computed fields (e.g. Section 2's auto-calculated totals) — shown as plain text, never an editable input. */
  readOnly?: boolean;
  readOnlyDisplay?: string;
}) {
  return (
    <FieldShell
      label={`${numberLabel ?? ""}${field.label}`}
      helpText={field.helpText}
      required={field.required}
      mcaMandatory={field.mcaMandatory}
      stacked={field.id === "remarks" || field.type === "repeatable" || field.type === "sustainabilityProjects" || field.type === "scalingRecords" || field.type === "convergenceRecords" || field.type === "riskProjects"}
    >
      {readOnly ? (
        <p className="flex h-9 items-center text-sm font-semibold tabular-nums text-foreground">{readOnlyDisplay}</p>
      ) : (
        <>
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
        <FileUploadField id={field.id} value={(value as string) ?? ""} onChange={onChange} onUpload={onFileUpload} />
      )}
      {field.type === "repeatable" && field.columns && (
        <RepeatableRowsField
          id={field.id}
          label={`${numberLabel ?? ""}${field.label}`}
          columns={field.columns}
          rows={(value as Record<string, string>[]) ?? []}
          onChange={onChange}
          onFileUpload={onFileUpload ? (rowIndex, colId, file) => onFileUpload(file) : undefined}
        />
      )}
      {field.type === "sustainabilityProjects" && (
        <SustainabilityProjectsField id={field.id} value={(value as SustainabilityProjectValue[]) ?? []} onChange={onChange} />
      )}
      {field.type === "scalingRecords" && <ScalingRecordsField id={field.id} value={(value as ScalingRecordValue[]) ?? []} onChange={onChange} />}
      {field.type === "convergenceRecords" && (
        <ConvergenceRecordsField id={field.id} value={(value as ConvergenceRecordValue[]) ?? []} onChange={onChange} />
      )}
          {field.type === "riskProjects" && <RiskProjectsField numberPrefix={numberLabel?.trim().replace(/\.$/, "")} id={field.id} value={(value as RiskProjectValue[]) ?? []} onChange={onChange} />}
        </>
      )}
    </FieldShell>
  );
}
