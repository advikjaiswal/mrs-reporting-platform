/** a, b, c, ... z, aa, ab, ... — sequential letters, shared by the form UI (form-question-panel.tsx)
 *  and the wide-format CSV export so both use the exact same "1a", "1b", ... scheme. */
export function letterFor(index: number): string {
  let n = index;
  let s = "";
  do {
    s = String.fromCharCode(97 + (n % 26)) + s;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return s;
}

/**
 * The stable "1a. Label" number prefix for a question at `index` within its section's
 * STATIC declared order (ignoring any individual submission's conditional/tier visibility —
 * that's what makes it safe to use as a fixed CSV column header across every submission on
 * the same schema version). A `numberOverride` (e.g. "1l.1") is used verbatim and does not
 * consume a letter slot of its own.
 */
export function questionNumber(sectionCode: string, index: number, numberOverride?: string | null): string {
  return numberOverride ?? `${sectionCode}${letterFor(index)}`;
}
