import assert from "node:assert/strict";
import { test } from "node:test";
import { extractTableForQuestion, tableToReadableText } from "../lib/submission-tables";

test("repeatable question with columns — one row per entry, columns in the question's declared order (not JSON key order)", () => {
  const question = {
    type: "repeatable",
    columns: [
      { id: "programme", label: "Programme" },
      { id: "indicator", label: "Output Indicator" },
      { id: "annualTarget", label: "Annual Target" },
    ],
  };
  const value = [
    { indicator: "Hectares restored", annualTarget: "120", programme: "River Basin" },
    { indicator: "Trainings held", annualTarget: "6", programme: "Water Conservation" },
  ];
  const table = extractTableForQuestion(question, value, "https://example.com");
  assert.ok(table);
  assert.deepEqual(table!.columns.map((c) => c.key), ["programme", "indicator", "annualTarget"]);
  assert.equal(table!.rows.length, 2);
  assert.equal(table!.rows[0].programme, "River Basin");
  assert.equal(table!.rows[1].indicator, "Trainings held");
});

test("repeatable question — strips rich-text HTML and resolves an evidence column's attachment path to an absolute URL", () => {
  const question = {
    type: "repeatable",
    columns: [
      { id: "outcomesObserved", label: "Outcomes Observed" },
      { id: "evidence", label: "Evidence", type: "evidence" },
    ],
  };
  const value = [{ outcomesObserved: "<p>Increased uptake</p>", evidence: "/api/attachments/abc123" }];
  const table = extractTableForQuestion(question, value, "https://example.com");
  assert.equal(table!.rows[0].outcomesObserved, "Increased uptake");
  assert.equal(table!.rows[0].evidence, "https://example.com/api/attachments/abc123");
});

test("not a table-bearing question type — returns null so the caller falls back to flattenAnswer", () => {
  assert.equal(extractTableForQuestion({ type: "longtext" }, "plain text", "https://example.com"), null);
  assert.equal(extractTableForQuestion({ type: "text" }, "plain text", "https://example.com"), null);
});

test("repeatable question with no columns declared, or an empty/missing value — returns null, not an empty table", () => {
  assert.equal(extractTableForQuestion({ type: "repeatable" }, [{ a: "1" }], "https://example.com"), null);
  assert.equal(extractTableForQuestion({ type: "repeatable", columns: [{ id: "a", label: "A" }] }, [], "https://example.com"), null);
  assert.equal(extractTableForQuestion({ type: "repeatable", columns: [{ id: "a", label: "A" }] }, null, "https://example.com"), null);
});

test("sustainabilityProjects — only CHECKED mechanisms become rows, named from MECHANISM_DEFS by position", () => {
  const value = [
    {
      name: "River Basin Restoration",
      mechanisms: [
        { checked: true, why: "Community owns the asset", remark: "", fields: { "Responsible stakeholder after exit": "Gram Sabha" } },
        { checked: false, why: "", remark: "", fields: {} },
      ],
      remark: "",
    },
  ];
  const table = extractTableForQuestion({ type: "sustainabilityProjects" }, value, "https://example.com");
  assert.ok(table);
  assert.equal(table!.rows.length, 1, "only the checked mechanism should produce a row");
  assert.equal(table!.rows[0].project, "River Basin Restoration");
  assert.equal(table!.rows[0].mechanism, "Exit Strategy Timeline");
  assert.ok(table!.rows[0].details.includes("Gram Sabha"));
});

test("riskProjects — rows are positionally mapped to RISK_CATEGORY_LABELS, and a prompt left entirely blank is skipped", () => {
  const value = [
    {
      project: "Water Conservation",
      rows: [
        { faced: "Funder dependence", mitigation: "Diversify partners", effect: "Slower growth", status: "Active", remark: "" },
        { faced: "", mitigation: "", effect: "", status: "", remark: "" },
      ],
      remark: "",
    },
  ];
  const table = extractTableForQuestion({ type: "riskProjects" }, value, "https://example.com");
  assert.ok(table);
  assert.equal(table!.rows.length, 1, "the all-blank second prompt should not produce a row");
  assert.equal(table!.rows[0].project, "Water Conservation");
  assert.equal(table!.rows[0].category, "Sustainability");
  assert.equal(table!.rows[0].faced, "Funder dependence");
});

test("tableToReadableText — one clearly labeled line per row, for formats that can only have one cell per question", () => {
  const table = { columns: [{ key: "a", label: "A" }, { key: "b", label: "B" }], rows: [{ a: "1", b: "2" }, { a: "3", b: "" }] };
  const text = tableToReadableText(table);
  assert.equal(text, "Row 1: A: 1 | B: 2\nRow 2: A: 3 | B: —");
});

test("tableToReadableText — null/empty table returns empty string, not a blank-looking table", () => {
  assert.equal(tableToReadableText(null), "");
  assert.equal(tableToReadableText({ columns: [{ key: "a", label: "A" }], rows: [] }), "");
});
