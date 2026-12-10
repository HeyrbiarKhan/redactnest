import { describe, expect, it } from "vitest";

import { DETECTOR_LABELS, lookedFor, lookedForFirst } from "@/lib/detectors";
import { DETECTOR_KINDS, type DetectorKind } from "@/worker/protocol";

/**
 * `lookedForFirst` leads with a page's own kinds and still names every
 * detector that exists, each once. Spec 0024, AC-21, with today's seven kinds
 * (no mock, so the two leads *Page frames: feature 38* writes out are read
 * here word for word).
 */

/** How often a noun stands in the sentence as a whole phrase. */
function timesNamed(sentence: string, noun: string): number {
  return sentence
    .split(/,\s+as well as\s+|,\s*|\s+and\s+/)
    .filter((part) => part === noun).length;
}

describe("lookedForFirst", () => {
  it("writes the CV page's kinds out word for word", () => {
    expect(lookedForFirst(["email", "phone"])).toBe(
      "email addresses and phone numbers, as well as dates, card numbers, IBANs, Social Security numbers and National Insurance numbers",
    );
  });

  it("writes the ID numbers page's kinds out word for word", () => {
    expect(lookedForFirst(["us-ssn", "uk-nino"])).toBe(
      "Social Security numbers and National Insurance numbers, as well as email addresses, phone numbers, dates, card numbers and IBANs",
    );
  });

  it("is the first part alone when no kind is left over", () => {
    const every = [...DETECTOR_KINDS] as unknown as readonly [
      DetectorKind,
      ...DetectorKind[],
    ];

    expect(lookedForFirst(every)).toBe(lookedFor("conjunction"));
    expect(lookedForFirst(every)).not.toContain("as well as");
  });

  it("joins a single first kind on its own before the rest", () => {
    expect(lookedForFirst(["date"])).toBe(
      "dates, as well as email addresses, phone numbers, card numbers, IBANs, Social Security numbers and National Insurance numbers",
    );
  });

  it.each([[["email", "phone"]], [["us-ssn", "uk-nino"]], [["iban"]]] as const)(
    "names every kind exactly once, leading with %j",
    (first) => {
      const sentence = lookedForFirst(first);

      for (const kind of DETECTOR_KINDS) {
        expect(timesNamed(sentence, DETECTOR_LABELS[kind].noun.other)).toBe(1);
      }
    },
  );

  it("throws on a kind listed twice", () => {
    expect(() => lookedForFirst(["email", "phone", "email"])).toThrow(/twice/);
  });

  it("refuses an empty list at the type level", () => {
    // Never called: `pnpm typecheck` fails here if an empty list is ever
    // allowed, since the directive then has no error to expect (AC-21).
    // @ts-expect-error: a lead must lead with at least one kind.
    const empty = () => lookedForFirst([]);
    expect(empty).toBeTypeOf("function");
  });
});
