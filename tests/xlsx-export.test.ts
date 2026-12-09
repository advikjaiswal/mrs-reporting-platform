import assert from "node:assert/strict";
import { test } from "node:test";
import ExcelJS from "exceljs";
import { toMultiSheetXlsxBuffer } from "../lib/xlsx-export";

test("client-reported bug fix (2026-12-09) — multi-sheet XLSX gets one real sheet per table, with real columns and rows", async () => {
  const buf = await toMultiSheetXlsxBuffer([
    { name: "Submissions", columns: [{ key: "org", label: "Organisation" }], rows: [{ org: "Test Org" }] },
    { name: "4. Output Indicators", columns: [{ key: "programme", label: "Programme" }], rows: [{ programme: "River Basin" }, { programme: "Water Conservation" }] },
  ]);
  const workbook = new ExcelJS.Workbook();
  // ExcelJS's own index.d.ts declares `interface Buffer extends ArrayBuffer {}` in the global
  // scope, which merges with (and is structurally incompatible with) this project's real
  // @types/node Buffer class — a pre-existing upstream typings bug, not a real runtime issue.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await workbook.xlsx.load(buf as any);
  assert.deepEqual(workbook.worksheets.map((w) => w.name), ["Submissions", "4. Output Indicators"]);
  assert.equal(workbook.getWorksheet("4. Output Indicators")!.rowCount, 3); // header + 2 rows
});

test("sheet name containing Excel-illegal characters (a question label with slashes) is sanitized, not left to throw", async () => {
  const buf = await toMultiSheetXlsxBuffer([{ name: "3. Programmes / Projects / Interventions", columns: [{ key: "a", label: "A" }], rows: [{ a: "1" }] }]);
  const workbook = new ExcelJS.Workbook();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await workbook.xlsx.load(buf as any);
  assert.equal(workbook.worksheets.length, 1);
  assert.ok(!/[*?:\\/[\]]/.test(workbook.worksheets[0].name), `sheet name "${workbook.worksheets[0].name}" still has an illegal character`);
});

test("two sheet names that sanitize/truncate to the same 31 characters get disambiguated instead of colliding", async () => {
  const longA = "12. A. Sustainability — will the change persist after the grant ends?";
  const longB = "12. A. Sustainability — will the change persist after a different grant ends?";
  const buf = await toMultiSheetXlsxBuffer([
    { name: longA, columns: [{ key: "a", label: "A" }], rows: [{ a: "1" }] },
    { name: longB, columns: [{ key: "a", label: "A" }], rows: [{ a: "2" }] },
  ]);
  const workbook = new ExcelJS.Workbook();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await workbook.xlsx.load(buf as any);
  const names = workbook.worksheets.map((w) => w.name);
  assert.equal(new Set(names).size, 2, `expected two distinct sheet names, got ${JSON.stringify(names)}`);
});
