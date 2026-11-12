import { test } from "node:test";
import assert from "node:assert/strict";
import { slugify } from "../lib/org-slug";

test("slugify — lowercases and hyphenates", () => {
  assert.equal(slugify("Wildlife Conservation Trust"), "wildlife-conservation-trust");
});

test("slugify — collapses runs of special characters into one hyphen", () => {
  assert.equal(slugify("Acme & Co., Ltd."), "acme-co-ltd");
});

test("slugify — strips leading/trailing hyphens left over from punctuation at the edges", () => {
  assert.equal(slugify("!!!Wildlife Trust!!!"), "wildlife-trust");
});

test("slugify — empty or fully-non-alphanumeric input falls back to 'org', not an empty slug", () => {
  assert.equal(slugify(""), "org");
  assert.equal(slugify("   "), "org");
  assert.equal(slugify("!!!"), "org");
});

test("slugify — numbers are preserved", () => {
  assert.equal(slugify("Org 2 Foundation"), "org-2-foundation");
});
