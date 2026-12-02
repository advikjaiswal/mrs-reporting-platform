import { test } from "node:test";
import assert from "node:assert/strict";
import { protectCompletedSections } from "../lib/submission-locking";

test("no existing submission — incoming data passes through untouched (first-ever save)", () => {
  const result = protectCompletedSections({ a1: { name: "Org" } }, { a1: "Partial" }, null);
  assert.deepEqual(result, { answers: { a1: { name: "Org" } }, completion: { a1: "Partial" } });
});

test("existing submission not SUBMITTED (DRAFT) — incoming data passes through untouched", () => {
  const existing = { answers: { a1: { name: "Old" } }, sectionCompletion: { a1: "Completed" }, status: "DRAFT" };
  const result = protectCompletedSections({ a1: { name: "New" } }, { a1: "Completed" }, existing);
  assert.deepEqual(result.answers, { a1: { name: "New" } });
});

test("existing submission RETURNED — incoming data passes through untouched (grantee is correcting it)", () => {
  const existing = { answers: { a1: { name: "Old" } }, sectionCompletion: { a1: "Completed" }, status: "RETURNED" };
  const result = protectCompletedSections({ a1: { name: "Corrected" } }, { a1: "Completed" }, existing);
  assert.deepEqual(result.answers, { a1: { name: "Corrected" } });
});

test("SUBMITTED + section was Completed — incoming changes to that section are discarded, server copy wins", () => {
  const existing = {
    answers: { a1: { name: "Real Org Name", grant: 500000 } },
    sectionCompletion: { a1: "Completed" },
    status: "SUBMITTED",
  };
  // Simulates a stale or tampered client trying to change a locked section.
  const tampered = { a1: { name: "TAMPERED", grant: 0 } };
  const result = protectCompletedSections(tampered, { a1: "Partial" }, existing);
  assert.deepEqual(result.answers.a1, { name: "Real Org Name", grant: 500000 }, "locked section's answers must be the stored original, not the incoming payload");
  assert.equal(result.completion.a1, "Completed", "locked section's completion status can't be downgraded either");
});

test("SUBMITTED + section was Pending/Partial — stays open, incoming edits are accepted", () => {
  const existing = {
    answers: { a1: { name: "Real Org Name" }, a2: {} },
    sectionCompletion: { a1: "Completed", a2: "Pending" },
    status: "SUBMITTED",
  };
  const incoming = { a1: { name: "TAMPERED" }, a2: { receipts: [{ amount: "1000" }] } };
  const result = protectCompletedSections(incoming, { a1: "Partial", a2: "Partial" }, existing);
  assert.deepEqual(result.answers.a1, { name: "Real Org Name" }, "a1 was Completed — still locked");
  assert.deepEqual(result.answers.a2, { receipts: [{ amount: "1000" }] }, "a2 was Pending — genuinely open for editing");
  assert.equal(result.completion.a2, "Partial", "a2's new completion status from this save is accepted");
});

test("SUBMITTED + a section the client never sent at all is still restored from the stored copy", () => {
  // A stale client that doesn't even know about a section shouldn't be able to make it
  // vanish from the saved answers either.
  const existing = {
    answers: { a1: { name: "Real Org Name" } },
    sectionCompletion: { a1: "Completed" },
    status: "SUBMITTED",
  };
  const incoming = {}; // client payload omits a1 entirely
  const result = protectCompletedSections(incoming, {}, existing);
  assert.deepEqual(result.answers.a1, { name: "Real Org Name" });
  assert.equal(result.completion.a1, "Completed");
});

test("SUBMITTED + existing sectionCompletion/answers are malformed (null/missing) — doesn't throw, just has nothing to protect", () => {
  const existing = { answers: null, sectionCompletion: null, status: "SUBMITTED" };
  const result = protectCompletedSections({ a1: { name: "New" } }, { a1: "Partial" }, existing);
  assert.deepEqual(result, { answers: { a1: { name: "New" } }, completion: { a1: "Partial" } });
});

test("SUBMITTED + section was Completed but is in nonLockableSectionIds (e.g. an all-optional appendix) — stays open, a new upload is accepted", () => {
  // Reproduces the live bug: Section 17 ("Appendix: Supporting Documents") got marked
  // Completed in a prior save the moment ONE optional file was attached, then SUBMITTED.
  // Without the exclusion, the second upload below would get discarded and the stored
  // single-file answer restored instead — exactly the "uploads don't work" symptom reported.
  const existing = {
    answers: { a17: { supportingDocument1: "/api/attachments/old-file" } },
    sectionCompletion: { a17: "Completed" },
    status: "SUBMITTED",
  };
  const incoming = { a17: { supportingDocument1: "/api/attachments/old-file", supportingDocument2: "/api/attachments/new-file" } };
  const result = protectCompletedSections(incoming, { a17: "Completed" }, existing, new Set(["a17"]));
  assert.deepEqual(result.answers.a17, {
    supportingDocument1: "/api/attachments/old-file",
    supportingDocument2: "/api/attachments/new-file",
  }, "a17 is non-lockable — the newly uploaded second document must be accepted, not discarded");
});
