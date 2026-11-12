import { test } from "node:test";
import assert from "node:assert/strict";
import { projectCountsFromAnswers, aggregateProjectCounts } from "../lib/data/project-counts";

test("projectCountsFromAnswers — no submission (null/undefined answers) is all zeros, not a throw", () => {
  assert.deepEqual(projectCountsFromAnswers(null), { total: 0, ongoing: 0, completed: 0 });
  assert.deepEqual(projectCountsFromAnswers(undefined), { total: 0, ongoing: 0, completed: 0 });
});

test("projectCountsFromAnswers — no a3 section, or a3 with no projects rows", () => {
  assert.deepEqual(projectCountsFromAnswers({}), { total: 0, ongoing: 0, completed: 0 });
  assert.deepEqual(projectCountsFromAnswers({ a3: {} }), { total: 0, ongoing: 0, completed: 0 });
  assert.deepEqual(projectCountsFromAnswers({ a3: { projects: [] } }), { total: 0, ongoing: 0, completed: 0 });
});

test("projectCountsFromAnswers — buckets Ongoing and Extended together, Completed separately, counts everything toward total", () => {
  const answers = {
    a3: {
      projects: [{ status: "Ongoing" }, { status: "Extended" }, { status: "Completed" }, { status: "Completed" }, { status: "" }, { status: "Some unrecognised value" }],
    },
  };
  assert.deepEqual(projectCountsFromAnswers(answers), { total: 6, ongoing: 2, completed: 2 });
});

test("projectCountsFromAnswers — real form status strings are exact-cased, not the Programme model's ALL-CAPS enum", () => {
  // The live form's Section 3 dropdown stores "Ongoing"/"Completed"/"Extended", not the
  // Prisma ProjectStatus enum's "ONGOING"/"COMPLETED"/"EXTENDED" — this is the actual bug
  // this whole module exists to get right, so it's worth a dedicated regression test.
  const answers = { a3: { projects: [{ status: "ONGOING" }, { status: "COMPLETED" }] } };
  assert.deepEqual(projectCountsFromAnswers(answers), { total: 2, ongoing: 0, completed: 0 }, "enum-cased strings must not match — they're not what the real form writes");
});

test("aggregateProjectCounts — sums across multiple submissions, including orgs with no submission at all", () => {
  const result = aggregateProjectCounts([
    { a3: { projects: [{ status: "Ongoing" }] } },
    null, // an org with no submission yet
    { a3: { projects: [{ status: "Completed" }, { status: "Extended" }] } },
  ]);
  assert.deepEqual(result, { total: 3, ongoing: 2, completed: 1 });
});
