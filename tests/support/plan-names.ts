/**
 * The check for our own plan's name, with Adobe's three plan names taken out
 * first. Spec 0024, AC-8, as feature 38 amends it: "Acrobat Pro", "Acrobat
 * Studio" and "Acrobat Standard" are Adobe's plans, not ours, and
 * `/redact-pdf-without-acrobat` names them to say what it is about (row G2).
 * So a billing off check (no Pro to sell, spec 0012, AC-23) removes those
 * three exact phrases, case sensitive, and nothing else, then looks for
 * `\bPro\b` as before. A bare "Pro", or "Pro" beside any other word ("Pro
 * plan", "Go Pro", "acrobat Pro"), still counts (`plan-names.test.ts`).
 */

/** Adobe's plan names, exactly as Adobe writes them. Never widen this list. */
export const ADOBE_PLAN_NAMES: readonly string[] = Object.freeze([
  "Acrobat Pro",
  "Acrobat Studio",
  "Acrobat Standard",
]);

/** The text with each of Adobe's plan names taken out, case sensitive. */
export function withoutAdobePlans(text: string): string {
  return ADOBE_PLAN_NAMES.reduce((rest, name) => rest.split(name).join(" "), text);
}

/** Whether the text names our Pro plan once Adobe's plan names are gone. */
export function namesPro(text: string): boolean {
  return /\bPro\b/.test(withoutAdobePlans(text));
}
