import { describe, expect, it } from "vitest";

import { namesPro, withoutAdobePlans } from "../support/plan-names";

/**
 * The plan check loosens by Adobe's three plan names alone. Spec 0024, AC-8,
 * as feature 38 amends it: anything else that reads "Pro" still fails a
 * billing off check, so the guard cannot quietly open wider.
 */
describe("namesPro", () => {
  it.each([
    "Pro",
    "Upgrade to Pro",
    "Pro plan",
    "Go Pro",
    "acrobat Pro",
    "Acrobat pro and Pro",
    "ACROBAT PRO and Pro",
    "Acrobat Professional and Pro",
  ])("still finds our plan in %j", (text) => {
    expect(namesPro(text)).toBe(true);
  });

  it.each([
    "Redact a PDF without Adobe Acrobat Pro",
    "Adobe's plans put redaction in Acrobat Pro and Acrobat Studio, not Acrobat Standard",
    "No plan named here",
    "Professional",
  ])("finds none in %j", (text) => {
    expect(namesPro(text)).toBe(false);
  });

  it("removes only the three exact phrases, case sensitive", () => {
    expect(withoutAdobePlans("Acrobat Pro, acrobat pro, Acrobat Studio")).toBe(
      " , acrobat pro,  ",
    );
  });
});
