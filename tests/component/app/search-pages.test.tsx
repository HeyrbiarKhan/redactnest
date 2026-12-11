/**
 * The search pages, as rendered. Spec 0024, AC-1 to AC-8.
 *
 * Each page is a plain server component over its record in
 * `src/lib/search-pages.ts`, so it renders here as it does at build. This
 * holds the frame and its order, the headings, the links, the claims (the
 * shared banned phrases over each page's content, title and description), the
 * idea counts, and the cap line with billing on and off (`config` mocked,
 * because the Playwright build runs with billing on). `next/link` throws here
 * if a page ever reaches for it. The browser suites hold the head as served,
 * axe with styles, 320 pixels, 200% text and forced colours.
 */

import { existsSync } from "node:fs";
import { join } from "node:path";

import { render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import * as blackBox from "@/app/black-box-redaction/page";
import * as redactPdf from "@/app/redact-pdf/page";
import * as idNumbers from "@/app/redact-id-numbers-in-pdf/page";
import * as withoutAcrobat from "@/app/redact-pdf-without-acrobat/page";
import * as cv from "@/app/remove-contact-details-from-cv/page";
import * as removeText from "@/app/remove-text-from-pdf/page";
import { SearchPage, searchPageMetadata } from "@/app/search-page";
import { config } from "@/config";
import { lookedFor, lookedForFirst } from "@/lib/detectors";
import { capLine } from "@/lib/home-text";
import { LEGAL } from "@/lib/legal";
import { FREE_PLAN, PRO_PLAN } from "@/lib/plans";
import { TOOL_PATH } from "@/lib/routes";
import {
  ADOBE_CHECKED,
  CHECKED_BODY,
  CHOOSE_FROM_LIST_BODY,
  CLOSING_LINE,
  CLOSING_TITLE,
  cvTermsLine,
  LOOK_OVER_LINE,
  LOOK_OVER_LINK_TEXT,
  MORE_GUIDES_TITLE,
  NOTHING_TO_UPLOAD_BODY,
  otherSearchPages,
  removeTextTermsLine,
  SEARCH_PAGE_TEXT,
  SEARCH_PAGES,
  type SearchPageKind,
} from "@/lib/search-pages";
import { DETECTOR_KINDS } from "@/worker/protocol";

import { expectNoAxeViolations } from "../../setup/component";
import {
  CLAIM_BANNED_PHRASES,
  MARKETING_BANNED_PHRASES,
  phrasePattern,
} from "../../support/claim-phrases";
import { namesPro } from "../../support/plan-names";

const mocks = vi.hoisted(() => ({ billingEnabled: true }));

// Every other value is the real config; whether billing is on is the test's.
vi.mock("@/config", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/config")>();
  return {
    ...actual,
    config: {
      ...actual.config,
      get billingEnabled() {
        return mocks.billingEnabled;
      },
    },
  };
});

vi.mock("next/link", () => ({
  default: () => {
    throw new Error("next/link prefetches. A search page's links must be plain.");
  },
}));

afterEach(() => {
  mocks.billingEnabled = true;
});

/** Each page's route module, so a page added to `SEARCH_PAGES` without one fails typecheck. */
const ROUTES: Readonly<Record<SearchPageKind, typeof redactPdf>> = Object.freeze({
  "redact-pdf": redactPdf,
  "remove-text": removeText,
  "black-box": blackBox,
  cv,
  "id-numbers": idNumbers,
  "without-acrobat": withoutAcrobat,
});

/** The answer's parts as rendered: a paragraph's words, or a list's items. */
function renderedParts(kind: SearchPageKind, billingEnabled: boolean): string[][] {
  return SEARCH_PAGE_TEXT[kind].answer.flatMap((part) => {
    switch (part.kind) {
      case "paragraph":
        return [[part.text]];
      case "checks":
        return [[...part.items]];
      case "terms":
        return billingEnabled ? [[part.line(PRO_PLAN.name)]] : [];
    }
  });
}

/** The page's own custom terms line with billing on, or none where its frame holds no slot. */
function termsLineOf(kind: SearchPageKind): string | null {
  const slot = SEARCH_PAGE_TEXT[kind].answer.find((part) => part.kind === "terms");
  return slot?.kind === "terms" ? slot.line(PRO_PLAN.name) : null;
}

/** Every page's own custom terms line, as it reads with billing on (AC-8, AC-22). */
const TERMS_LINES: readonly string[] = Object.freeze([
  removeTextTermsLine(PRO_PLAN.name),
  cvTermsLine(PRO_PLAN.name),
]);

/**
 * What each lead that names the detectors says of them, in `SEARCH_PAGES`
 * order: `lookedFor` on the first pages, `lookedForFirst` with the page's own
 * kinds and place words on feature 38's (AC-21, *Page frames: feature 38*).
 */
const LEAD_DETECTORS: Readonly<Partial<Record<SearchPageKind, string>>> = Object.freeze({
  "redact-pdf": `looks for ${lookedFor("conjunction")} in your PDF`,
  "remove-text": `looks for ${lookedFor("conjunction")} in your PDF`,
  cv: `In a CV, RedactNest looks for ${lookedForFirst(["email", "phone"])}, and lists`,
  "id-numbers": `RedactNest looks for ${lookedForFirst(["us-ssn", "uk-nino"])} in your PDF, and lists`,
  "without-acrobat": `looks for ${lookedFor("conjunction")} in your PDF`,
});

/**
 * Where AC-19 lets each new register row stand, by its sentence's words:
 * L2 (what RedactNest does not look for by itself) and L3 (no way to pick a
 * picture) in a page's content. Each pattern is the row's own wording, so a
 * line placed anywhere else fails by name.
 */
const ROW_PLACES = Object.freeze([
  { row: "L2", pattern: /\bdoesn't look for names\b/, kinds: ["cv", "without-acrobat"] },
  { row: "L3", pattern: /\bno way to pick a (?:picture|photo)\b/, kinds: ["cv"] },
] as const satisfies readonly {
  row: string;
  pattern: RegExp;
  kinds: readonly SearchPageKind[];
}[]);

/** Whether a page's answer holds the terms line's place (AC-8). */
const hasTermsLine = (kind: SearchPageKind) =>
  SEARCH_PAGE_TEXT[kind].answer.some((part) => part.kind === "terms");

/** The page's content, where every claim and every counted idea lives (AC-3). */
function content() {
  return screen.getByTestId("search-page");
}

/**
 * The content's words, each text node apart, since `textContent` runs a
 * heading into the paragraph after it ("uploadYour"), which hides a whole word
 * from the counts and the banned phrases.
 */
function contentText(): string {
  const walker = document.createTreeWalker(content(), NodeFilter.SHOW_TEXT);
  const words: string[] = [];
  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    words.push(node.textContent ?? "");
  }
  return words.join(" ").replace(/\s+/g, " ");
}

/** How often a pattern occurs in the page's content. */
function countIn(text: string, pattern: RegExp): number {
  return [...text.matchAll(new RegExp(pattern.source, "gi"))].length;
}

/**
 * The three ideas AC-6 counts, as their words can be written: upload in any
 * form, "in your browser", and removed then marked (in the register's two
 * allowed wordings, row M2).
 */
const UPLOAD = /\bupload(?:s|ed|ing)?\b/;
const IN_YOUR_BROWSER = /\bin\s+your\s+browser\b/;
const REMOVED_THEN_MARKED =
  /\b(?:removed|taken\s+out\s+of\s+the\s+page),\s+then\s+marked\b/;

describe.each(SEARCH_PAGES)("%s", (kind) => {
  const text = SEARCH_PAGE_TEXT[kind];
  const Page = ROUTES[kind].default;

  /** covers: AC-1 */
  it("is prerendered static", () => {
    expect(ROUTES[kind].dynamic).toBe("force-static");
  });

  /** covers: AC-1, AC-3, AC-4 */
  it("renders inside the shell: the header's Try it free, then main", () => {
    render(<Page />);

    expect(
      within(screen.getByRole("banner")).getByRole("link", { name: "Try it free" }),
    ).toHaveAttribute("href", TOOL_PATH);
    const main = screen.getByRole("main");
    expect(main).toHaveAttribute("id", "main");
    expect(main).toContainElement(content());
  });

  /** covers: AC-3 */
  it("sets the hero in order: eyebrow, the one h1, lead, the button, the cap line", () => {
    render(<Page />);

    const eyebrow = screen.getByTestId("search-eyebrow");
    const headline = screen.getByRole("heading", { level: 1 });
    const lead = within(content()).getByText(text.lead);
    const [button] = within(content()).getAllByRole("link", { name: text.primary });
    const caps = screen.getByTestId("search-caps");

    expect(eyebrow).toHaveTextContent(text.eyebrow);
    expect(headline).toHaveTextContent(text.headline);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    const order = [eyebrow, headline, lead, button, caps];
    for (let index = 1; index < order.length; index += 1) {
      expect(
        order[index - 1].compareDocumentPosition(order[index]) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    }
  });

  /**
   * covers: AC-3, as the owner's port of `Guide.dc.html` amends it
   * (2026-11-25): the trio, the answer, More guides, then the closing band,
   * with no skipped level. The cards stand in for the tool's steps.
   */
  it("walks its h2s in the frame's order", () => {
    render(<Page />);

    const others = otherSearchPages(kind);
    expect(
      within(content())
        .getAllByRole("heading", { level: 2 })
        .map((heading) => heading.textContent),
    ).toEqual([
      ...text.features.map((feature) => feature.title),
      text.answerTitle,
      ...(others.length > 0 ? [MORE_GUIDES_TITLE] : []),
      CLOSING_TITLE,
    ]);
    expect(screen.queryAllByRole("heading", { level: 4 })).toHaveLength(0);
    // The header and footer hold no heading, so the page's levels are its own.
    expect(within(content()).queryAllByRole("heading", { level: 3 })).toHaveLength(0);
  });

  /**
   * covers: AC-3, AC-4, as the owner's port of `Guide.dc.html` amends them
   * (2026-11-25). The closing band: its heading and line from the record, and
   * the page's button again, last in the band.
   */
  it("closes on the band: its heading, its line, then the page's button", () => {
    render(<Page />);

    const band = screen
      .getByRole("heading", { level: 2, name: CLOSING_TITLE })
      .closest("section");
    if (band === null) throw new Error("The closing band sits in no section");
    expect(band).toHaveAttribute("data-band", "accent");
    expect(within(band as HTMLElement).getByText(CLOSING_LINE)).toBeInTheDocument();
    const links = within(band as HTMLElement).getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual([text.primary]);
    expect(links[0]).toHaveAttribute("href", TOOL_PATH);
  });

  /** covers: AC-4. Both ways into the tool are plain links, the page's own words. */
  it("offers the tool twice as a real page load, named by its primary words", () => {
    render(<Page />);

    const buttons = within(content()).getAllByRole("link", { name: text.primary });
    expect(buttons).toHaveLength(2);
    for (const button of buttons) {
      expect(button.tagName).toBe("A");
      expect(button).toHaveAttribute("href", TOOL_PATH);
      expect(button).not.toHaveAttribute("target");
    }
  });

  /** covers: AC-3, AC-4. The close links the other search pages, plain, in order. */
  it("links the other search pages under More guides, or holds none while it is alone", () => {
    render(<Page />);

    const others = otherSearchPages(kind);
    if (others.length === 0) {
      expect(screen.queryByRole("heading", { name: MORE_GUIDES_TITLE })).toBeNull();
      return;
    }
    const section = screen
      .getByRole("heading", { level: 2, name: MORE_GUIDES_TITLE })
      .closest("section");
    if (section === null) throw new Error("More guides sits in no section");
    // Each card's name, then its line, a space apart in the link's name.
    const links = within(section).getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual(
      others.map(
        (other) =>
          `${SEARCH_PAGE_TEXT[other].navLabel} ${SEARCH_PAGE_TEXT[other].moreLine}`,
      ),
    );
    expect(links.map((link) => link.getAttribute("href"))).toEqual(
      others.map((other) => SEARCH_PAGE_TEXT[other].path),
    );
  });

  /** covers: AC-7. The answer ends on the look over sentence, its link to What it can miss. */
  it("ends the answer on the look over line, its link landing on What it can miss", () => {
    render(<Page />);

    const section = screen
      .getByRole("heading", { level: 2, name: text.answerTitle })
      .closest("section");
    if (section === null) throw new Error("The answer sits in no section");
    // The answer's own column: its parts and the figure where there is one;
    // then, after it, the look over line in its warning callout (spec 0026,
    // AC-11).
    const column = section.querySelector("section");
    if (column === null) throw new Error("The answer has no column");
    const children = [...column.children];
    const callout = within(section as HTMLElement).getByTestId("look-over");
    expect(
      column.compareDocumentPosition(callout) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    const last = callout.querySelector("p");
    if (last === null) throw new Error("The callout holds no line");
    expect(last.textContent).toBe(`${LOOK_OVER_LINE} ${LOOK_OVER_LINK_TEXT}.`);
    const link = within(last as HTMLElement).getByRole("link", {
      name: LOOK_OVER_LINK_TEXT,
    });
    expect(link).toHaveAttribute("href", "/security#what-it-can-miss");
    expect(link).not.toHaveAttribute("target");
    // Every answer part, in order, before it, then the figure on its page alone.
    const parts = children.filter((child) => child.tagName !== "FIGURE");
    expect(
      parts.map((part) =>
        part.tagName === "OL"
          ? [...part.querySelectorAll("li")].map((item) => item.textContent)
          : [part.textContent],
      ),
    ).toEqual(renderedParts(kind, true));
    const figures = children.filter((child) => child.tagName === "FIGURE");
    expect(figures).toHaveLength(text.figure === null ? 0 : 1);
    if (text.figure !== null) {
      expect(children.indexOf(figures[0])).toBe(children.length - 1);
    }
  });

  /** covers: AC-3, AC-5, AC-13. The figure's words reach assistive technology, its drawings do not. */
  it("draws the figure only where the frame names it, its words in the record", () => {
    render(<Page />);

    const figure = within(content()).queryByRole("figure");
    if (text.figure === null) {
      expect(figure).toBeNull();
      return;
    }
    if (figure === null) throw new Error("The figure is missing");
    expect(figure.querySelector("figcaption")).toHaveTextContent(text.figure.caption);
    for (const panel of text.figure.panels) {
      expect(within(figure).getByText(panel.title)).toBeInTheDocument();
    }
    for (const drawing of within(figure).getAllByTestId("cover-drawing")) {
      expect(drawing).toHaveAttribute("aria-hidden", "true");
    }
  });

  /**
   * covers: AC-8, AC-22. The terms line names Pro with billing on, on the
   * page whose frame holds it, and it is that page's own line.
   */
  it("shows the custom terms line with billing on only, where the frame holds it", () => {
    render(<Page />);

    for (const line of TERMS_LINES) {
      expect(contentText().includes(line)).toBe(termsLineOf(kind) === line);
    }
  });

  it("drops the custom terms line with billing off", () => {
    mocks.billingEnabled = false;
    render(<Page />);

    for (const line of TERMS_LINES) {
      expect(contentText()).not.toContain(line);
    }
  });

  /** covers: AC-3. The trio's words are the record's. */
  it("says the trio's words", () => {
    render(<Page />);

    for (const feature of text.features) {
      expect(within(content()).getByText(feature.body)).toBeInTheDocument();
    }
  });

  /**
   * covers: AC-18, *Page frames: feature 38* (`checkIt`), and the search brief
   * of 2026-12-05, A6. The card that says the document stays on the device,
   * and no other, sends the reader to the section that shows how to check it.
   */
  it("links Check it yourself once, from the card about the visitor's device", () => {
    render(<Page />);

    const link = within(content()).getByRole("link", { name: "Check it yourself" });
    expect(link).toHaveAttribute("href", "/security#check-it");
    expect(link).not.toHaveAttribute("target");
    const card = link.closest("li");
    if (card === null) throw new Error("The link sits in no card");
    expect(within(card).getByRole("heading", { level: 2 })).toHaveTextContent(
      /^(?:Nothing to upload|Stays in your browser)$/,
    );
  });

  /** covers: AC-5. No banned phrase in the content, the title or the description. */
  it.each([...CLAIM_BANNED_PHRASES, ...MARKETING_BANNED_PHRASES])(
    "never says %s",
    (phrase) => {
      render(<Page />);

      for (const words of [contentText(), text.title, text.description]) {
        expect(words).not.toMatch(phrasePattern(phrase));
      }
    },
  );

  /** covers: AC-6. Each idea once, in the element the frame names for it. */
  it("says upload once, in your browser at most once, and removed then marked once", () => {
    render(<Page />);

    const words = contentText();
    expect(countIn(words, UPLOAD)).toBe(1);
    expect(countIn(words, IN_YOUR_BROWSER)).toBeLessThanOrEqual(1);
    expect(countIn(words, REMOVED_THEN_MARKED)).toBe(1);
    // The lead carries none of the three (*Page frames*).
    for (const idea of [UPLOAD, IN_YOUR_BROWSER, REMOVED_THEN_MARKED]) {
      expect(countIn(text.lead, idea)).toBe(0);
    }
  });

  /** covers: AC-8. The cap line from config, both plans with billing on. */
  it("shows the cap line from config, naming both plans with billing on", () => {
    render(<Page />);

    expect(screen.getByTestId("search-caps")).toHaveTextContent(
      capLine(true, config.freePageCap, config.maxPages),
    );
  });

  /** covers: AC-8. With billing off, the one cap and no plan anywhere. */
  it("names one cap and no plan with billing off", () => {
    mocks.billingEnabled = false;
    render(<Page />);

    expect(screen.getByTestId("search-caps")).toHaveTextContent(
      capLine(false, config.freePageCap, config.maxPages),
    );
    expect(contentText()).not.toMatch(new RegExp(`\\b${FREE_PLAN.name}\\b`));
    // Adobe's plan names are not ours (AC-8, as feature 38 amends it).
    expect(namesPro(contentText())).toBe(false);
  });

  /** covers: AC-8. With billing on, no sentence but the cap line and the terms line names a plan. */
  it("names a plan nowhere but the cap line and the terms line with billing on", () => {
    render(<Page />);

    const caps = screen.getByTestId("search-caps").textContent ?? "";
    const rest = TERMS_LINES.reduce(
      (words, line) => words.replace(line, ""),
      contentText().replace(caps, ""),
    );
    expect(rest).not.toMatch(new RegExp(`\\b${FREE_PLAN.name}\\b`));
    expect(namesPro(rest)).toBe(false);
  });

  /** covers: AC-2. The head's words, each from the record. */
  it("exports its head: title, description, canonical, Open Graph and the large card", () => {
    expect(ROUTES[kind].metadata).toEqual(searchPageMetadata(kind));
    expect(searchPageMetadata(kind)).toEqual({
      title: text.title,
      description: text.description,
      alternates: { canonical: text.path },
      openGraph: {
        title: text.title,
        description: text.description,
        url: text.path,
        type: "website",
        siteName: LEGAL.tradingName,
      },
      twitter: {
        card: "summary_large_image",
        title: text.title,
        description: text.description,
      },
    });
  });

  /** covers: AC-13, in jsdom: no colour and no layout, so those rules are the browser's. */
  it("has no axe violations", async () => {
    const { container } = render(<Page />);

    await expectNoAxeViolations(container);
  });
});

/**
 * covers: AC-6. `/black-box-redaction` says each G1 risk once, as a risk: the
 * trio's titles carry them, and the checks and the lead name neither again.
 */
describe("black-box's risks", () => {
  const COPY_RISK = /\bcopy\s+and\s+paste\s+can\b/;
  const SEARCH_RISK = /\bsearch\s+can\b/;
  // The other pages' way of saying both risks at once.
  const BOTH_RISKS = /\bcan\s+still\s+be\s+copied\s+or\s+found\b/;

  it("says copy and paste can reveal it once, and search can find it once", () => {
    render(<blackBox.default />);

    const words = contentText();
    expect(countIn(words, COPY_RISK)).toBe(1);
    expect(countIn(words, SEARCH_RISK)).toBe(1);
    expect(countIn(words, BOTH_RISKS)).toBe(0);
  });

  it("keeps both risks out of the lead", () => {
    const { lead } = SEARCH_PAGE_TEXT["black-box"];

    for (const risk of [COPY_RISK, SEARCH_RISK, BOTH_RISKS]) {
      expect(countIn(lead, risk)).toBe(0);
    }
  });
});

/** covers: AC-19. Each new register row stands only on the pages AC-19 names. */
describe.each(ROW_PLACES)("row $row", ({ pattern, kinds }) => {
  it.each(SEARCH_PAGES)("%s: says it only where AC-19 lets it", (kind) => {
    const Page = ROUTES[kind].default;
    render(<Page />);

    const { title, description } = SEARCH_PAGE_TEXT[kind];
    const said = [contentText(), title, description].some((words) => pattern.test(words));
    expect(said).toBe((kinds as readonly SearchPageKind[]).includes(kind));
  });
});

/**
 * Row P1, the free cap with no account, by its sentence's words (AC-19): it
 * stands in `/redact-pdf-without-acrobat`'s description and nowhere else, not
 * even that page's own content or title.
 */
const P1 = /\bfree for up to \d+ pages a document, with no account\b/;

/** covers: AC-8, AC-19. P1 sits only in this page's description. */
describe.each(SEARCH_PAGES)("row P1 on %s", (kind) => {
  it("stands in the description only where AC-19 lets it", () => {
    const Page = ROUTES[kind].default;
    render(<Page />);

    const { title, description } = SEARCH_PAGE_TEXT[kind];
    expect(P1.test(contentText())).toBe(false);
    expect(P1.test(title)).toBe(false);
    expect(P1.test(description)).toBe(kind === "without-acrobat");
  });
});

/**
 * covers: AC-8, AC-19. A visitor with no account gets the free cap whether
 * billing is on or off, so the description states it on every build, with
 * the cap from `config` and never a literal.
 */
describe("/redact-pdf-without-acrobat's description", () => {
  it.each([true, false])("states the free cap from config with billing %s", (billing) => {
    mocks.billingEnabled = billing;

    expect(searchPageMetadata("without-acrobat").description).toContain(
      `free for up to ${config.freePageCap} pages a document, with no account.`,
    );
  });
});

/**
 * covers: AC-8. "Free" as a whole word stands in none of feature 38's pages'
 * content or heads (the cap line excepted) and in no More guides line, except
 * the P1 description; `/redact-pdf`'s older, indexed title keeps its "free".
 */
describe("the word free", () => {
  const FREE = /\bfree\b/i;

  it.each(["cv", "id-numbers", "without-acrobat"] as const)(
    "%s: says it nowhere but the cap line and the P1 description",
    (kind) => {
      const Page = ROUTES[kind].default;
      render(<Page />);

      const caps = screen.getByTestId("search-caps").textContent ?? "";
      const { title, description } = SEARCH_PAGE_TEXT[kind];
      expect(contentText().replace(caps, "")).not.toMatch(FREE);
      expect(title).not.toMatch(FREE);
      expect(description.replace(P1, "")).not.toMatch(FREE);
    },
  );

  it("is in no More guides line or nav label", () => {
    for (const kind of SEARCH_PAGES) {
      expect(SEARCH_PAGE_TEXT[kind].moreLine).not.toMatch(FREE);
      expect(SEARCH_PAGE_TEXT[kind].navLabel).not.toMatch(FREE);
    }
  });

  it("stays in /redact-pdf's title", () => {
    expect(SEARCH_PAGE_TEXT["redact-pdf"].title).toMatch(FREE);
  });
});

/**
 * covers: AC-20, INV-6. The one fact about Adobe's plans (row G2) opens
 * `/redact-pdf-without-acrobat`'s answer, dated by `ADOBE_CHECKED`, and its
 * plan names reach no head, alt file, nav label or More guides line on any
 * page, nor any other sentence.
 */
describe("row G2", () => {
  const G2_NAMES = ["Acrobat Standard", "Acrobat Studio"] as const;
  const [opening] = SEARCH_PAGE_TEXT["without-acrobat"].answer;
  const g2 = opening?.kind === "paragraph" ? opening.text : "";

  it("opens the answer, as of the month Adobe's pages were read", () => {
    expect(ADOBE_CHECKED).toMatch(
      /^(?:January|February|March|April|May|June|July|August|September|October|November|December) \d{4}$/,
    );
    expect(g2.startsWith(`As of ${ADOBE_CHECKED}, `)).toBe(true);
    for (const name of G2_NAMES) expect(g2).toContain(name);
  });

  it.each(SEARCH_PAGES)(
    "%s: names Adobe's other plans only in the G2 sentence",
    (kind) => {
      const Page = ROUTES[kind].default;
      render(<Page />);

      const { title, description, socialAlt, navLabel, moreLine } =
        SEARCH_PAGE_TEXT[kind];
      const rest = contentText().replace(g2, "");
      for (const name of G2_NAMES) {
        for (const words of [rest, title, description, socialAlt, navLabel, moreLine]) {
          expect(words).not.toContain(name);
        }
      }
      expect(rest).not.toMatch(/\bAs of\b/);
    },
  );
});

/**
 * covers: AC-22. With billing off the CV page's terms slot is empty, so its
 * answer reads straight on: the L2 line, then the L1 line.
 */
describe("the CV page with billing off", () => {
  it("drops cvTermsLine and reads the L2 line straight into the L1 line", () => {
    mocks.billingEnabled = false;
    render(<cv.default />);

    const section = screen
      .getByRole("heading", { level: 2, name: SEARCH_PAGE_TEXT.cv.answerTitle })
      .closest("section");
    const column = section?.querySelector("section");
    if (column === null || column === undefined)
      throw new Error("The answer has no column");
    const lines = [...column.children].map((child) => child.textContent);
    const l2 = lines.findIndex((line) => line?.startsWith("It doesn't look for names"));
    expect(l2).toBeGreaterThan(-1);
    expect(lines[l2 + 1]).toMatch(/^A CV that is only a scan/);
    expect(lines).not.toContain(cvTermsLine(PRO_PLAN.name));
  });
});

/**
 * Feature 38's pages as *Page frames: feature 38* writes them, word for word,
 * with billing on. Typed here and never read from the record, so a reworded
 * claim fails until the frame in spec 0024 changes first (INV-1; for the G2
 * sentence, AC-20). `ADOBE_CHECKED` alone is the record's: task 25 and the
 * scope's re-check row move that month, and nothing else in the sentence.
 */
const FRAMES = Object.freeze({
  cv: {
    breadcrumb: "Guides / For recruiters",
    headline: "Take contact details off a CV before it reaches a client",
    lead: "In a CV, RedactNest looks for email addresses and phone numbers, as well as dates, card numbers, IBANs, Social Security numbers and National Insurance numbers, and lists each one it finds for you to tick.",
    trio: [
      [
        "Nothing to upload",
        "Your PDF is opened and changed on your own device, and no copy of it is sent to us or anyone else.",
      ],
      [
        "You choose from a list",
        "RedactNest lists the email addresses and phone numbers it finds in the CV for you to choose from. A tick at the start is only a suggestion.",
      ],
      [
        "Checked before you download",
        "Every page of the new file is checked. If the check fails, you get no file.",
      ],
    ],
    answerTitle: "What to take off a CV before you send it",
    answer: [
      "Agencies often take a candidate's email address and phone number off a CV before sending it to a client, so the client comes back through the agency.",
      "In RedactNest, the selectable text you tick is taken out of the page, then marked where it was.",
      "It doesn't look for names, postal addresses or web links by itself.",
      "For a blind CV, with Pro you can add the candidate's name as your own term, and RedactNest looks for it too.",
      "A CV that is only a scan, with no selectable text, is not read, so its details can stay in the new file.",
      "There is no way to pick a photo to remove, so take a photo out of the CV before you make the PDF.",
    ],
  },
  "id-numbers": {
    breadcrumb: "Guides / ID numbers",
    headline: "Redact an SSN or National Insurance number in a PDF",
    lead: "RedactNest looks for Social Security numbers and National Insurance numbers, as well as email addresses, phone numbers, dates, card numbers and IBANs in your PDF, and lists each one it finds for you to tick.",
    trio: [
      [
        "Nothing to upload",
        "Your PDF is opened and changed on your own device, and no copy of it is sent to us or anyone else.",
      ],
      [
        "Removed, then marked",
        "The selectable text you tick is taken out of the page first. Only after that is a black box drawn where it was.",
      ],
      [
        "Checked before you download",
        "Every page of the new file is checked. If the check fails, you get no file.",
      ],
    ],
    answerTitle: "Before you share a payslip, tax form or HR letter",
    answer: [
      "Payslips, tax forms and HR letters often carry a Social Security or National Insurance number. A box drawn over it can leave the number in the file, where it can still be copied or found.",
      "You choose which listed numbers to remove, and a tick at the start is only a suggestion.",
      "Numbers that are only part of a picture, such as in a scan with no selectable text, are not read, so they can stay in the new file.",
    ],
  },
  "without-acrobat": {
    breadcrumb: "Guides / Without Acrobat",
    headline: "Redact a PDF without Adobe Acrobat Pro",
    lead: "RedactNest looks for email addresses, phone numbers, dates, card numbers, IBANs, Social Security numbers and National Insurance numbers in your PDF, and lists each one it finds for you to tick.",
    trio: [
      [
        "You choose from a list",
        "You choose which listed items to remove. A tick at the start is only a suggestion.",
      ],
      [
        "Nothing to upload",
        "Your PDF is opened and changed on your own device, and no copy of it is sent to us or anyone else.",
      ],
      [
        "Checked before you download",
        "Every page of the new file is checked. If the check fails, you get no file.",
      ],
    ],
    answerTitle: "What you get, and what you don't",
    answer: [
      `As of ${ADOBE_CHECKED}, Adobe's plans put redaction in Acrobat Pro and Acrobat Studio, not Acrobat Standard, and Adobe's own FAQ lists redaction tools among what you gain by moving from Acrobat Standard to Acrobat Pro.`,
      "In RedactNest, the selectable text you tick is taken out of the page, then marked where it was.",
      "Words that are only part of a picture, such as a scan with no selectable text, are not read, and RedactNest doesn't look for names or postal addresses by itself. A desktop tool with text recognition can read a scan's words.",
    ],
  },
} as const);

/** covers: AC-18 to AC-20, AC-22, INV-1. Each frame's words, as a visitor reads them. */
describe.each(["cv", "id-numbers", "without-acrobat"] as const)(
  "%s's frame, word for word",
  (kind) => {
    const frame = FRAMES[kind];
    const Page = ROUTES[kind].default;

    it("opens on the frame's breadcrumb, headline and lead", () => {
      render(<Page />);

      expect(screen.getByTestId("search-eyebrow").closest("p")?.textContent).toBe(
        frame.breadcrumb,
      );
      expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(frame.headline);
      expect(within(content()).getByText(frame.lead)).toBeInTheDocument();
    });

    it("gives the frame's three cards, in order", () => {
      render(<Page />);

      const cards = within(screen.getByTestId("search-cards")).getAllByRole("listitem");
      expect(
        cards.map((card) => [
          within(card).getByRole("heading", { level: 2 }).textContent,
          card.querySelector("p")?.textContent,
        ]),
      ).toEqual(frame.trio);
    });

    it("answers in the frame's sentences, in order", () => {
      render(<Page />);

      const column = screen
        .getByRole("heading", { level: 2, name: frame.answerTitle })
        .closest("section")
        ?.querySelector("section");
      if (!column) throw new Error("The answer has no column");
      expect([...column.children].map((part) => part.textContent)).toEqual(frame.answer);
    });
  },
);

describe("otherSearchPages", () => {
  /** covers: AC-3. The close links every other page, in footer order, never itself. */
  it.each(SEARCH_PAGES)("%s: lists every other page in SEARCH_PAGES order", (kind) => {
    expect(otherSearchPages(kind)).toEqual(
      SEARCH_PAGES.filter((other) => other !== kind),
    );
  });

  it("returns a frozen list", () => {
    expect(Object.isFrozen(otherSearchPages("redact-pdf"))).toBe(true);
  });
});

describe("the records", () => {
  /**
   * covers: AC-19. Row L2 says RedactNest does not look for names, postal
   * addresses or web links by itself, and each feature 38 lead names its
   * page's kinds first. Both are true only of today's seven detectors. A new
   * detector fails this pin first: reread every L2 line and each lead's
   * first kinds before changing it, never after.
   */
  it("pins the detectors the L2 lines and the leads were written against", () => {
    expect(DETECTOR_KINDS).toEqual([
      "email",
      "phone",
      "date",
      "card",
      "iban",
      "us-ssn",
      "uk-nino",
    ]);
  });

  /**
   * covers: AC-3, AC-21, row M4 (verify step 21). A lead that says what
   * RedactNest looks for names exactly the detectors that exist, as the
   * tool's coverage note does, so a detector added or dropped changes the
   * page with it: through `lookedFor`, or through `lookedForFirst` with the
   * page's own kinds first and its own place words.
   */
  it("name the detectors through lookedFor or lookedForFirst wherever a lead says what RedactNest looks for", () => {
    const naming = SEARCH_PAGES.filter((kind) =>
      SEARCH_PAGE_TEXT[kind].lead.includes("looks for"),
    );

    expect(naming).toEqual(Object.keys(LEAD_DETECTORS));
    for (const kind of naming) {
      expect(SEARCH_PAGE_TEXT[kind].lead).toContain(LEAD_DETECTORS[kind]);
    }
  });

  /**
   * covers: AC-21, *Page frames: feature 38*. The trio bodies one page takes
   * from another are the shared constants, never a copy.
   */
  it("give the CV page the shared trio bodies", () => {
    const bodies = SEARCH_PAGE_TEXT.cv.features.map((feature) => feature.body);

    expect(bodies[0]).toBe(NOTHING_TO_UPLOAD_BODY);
    expect(bodies[2]).toBe(CHECKED_BODY);
    expect(SEARCH_PAGE_TEXT["remove-text"].features[1]?.body).toBe(
      NOTHING_TO_UPLOAD_BODY,
    );
  });

  /** covers: *Page frames: feature 38*. `/redact-pdf-without-acrobat`'s trio, all shared. */
  it("give /redact-pdf-without-acrobat the shared trio bodies", () => {
    expect(
      SEARCH_PAGE_TEXT["without-acrobat"].features.map((feature) => feature.body),
    ).toEqual([CHOOSE_FROM_LIST_BODY, NOTHING_TO_UPLOAD_BODY, CHECKED_BODY]);
  });

  /** covers: AC-1. Each record's path is the route folder that serves it. */
  it.each(SEARCH_PAGES)("%s: its path has a page under src/app", (kind) => {
    const { path } = SEARCH_PAGE_TEXT[kind];

    expect(path).toMatch(/^\/[a-z-]+$/);
    expect(existsSync(join(process.cwd(), "src/app", path, "page.tsx"))).toBe(true);
  });

  /** covers: AC-3, AC-9. No two pages share a path, title, nav label, eyebrow or headline. */
  it("give each page its own path, title, nav label, eyebrow and headline", () => {
    for (const field of ["path", "title", "navLabel", "eyebrow", "headline"] as const) {
      const values = SEARCH_PAGES.map((kind) => SEARCH_PAGE_TEXT[kind][field]);
      expect(new Set(values).size).toBe(SEARCH_PAGES.length);
    }
  });

  /** covers: AC-16. The card's alt text is the eyebrow and the headline. */
  it.each(SEARCH_PAGES)(
    "%s: socialAlt reads RedactNest, the eyebrow, the headline",
    (kind) => {
      const { eyebrow, headline, socialAlt } = SEARCH_PAGE_TEXT[kind];

      expect(socialAlt).toBe(`RedactNest. ${eyebrow}. ${headline}.`);
    },
  );

  /**
   * covers: AC-3, AC-8, AC-22. The frame puts a terms line on remove-text and
   * the CV page, each its own, and the figure on black-box alone.
   */
  it("hold the terms lines on remove-text and cv alone and the figure on black-box alone", () => {
    expect(SEARCH_PAGES.filter(hasTermsLine)).toEqual(["remove-text", "cv"]);
    expect(termsLineOf("remove-text")).toBe(removeTextTermsLine(PRO_PLAN.name));
    expect(termsLineOf("cv")).toBe(cvTermsLine(PRO_PLAN.name));
    expect(SEARCH_PAGES.filter((kind) => SEARCH_PAGE_TEXT[kind].figure !== null)).toEqual(
      ["black-box"],
    );
  });

  it("are frozen", () => {
    expect(Object.isFrozen(SEARCH_PAGES)).toBe(true);
    expect(Object.isFrozen(SEARCH_PAGE_TEXT)).toBe(true);
    for (const kind of SEARCH_PAGES) {
      expect(Object.isFrozen(SEARCH_PAGE_TEXT[kind])).toBe(true);
    }
  });

  it("render through one template", () => {
    for (const kind of SEARCH_PAGES) {
      const { unmount } = render(<SearchPage kind={kind} />);
      expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
        SEARCH_PAGE_TEXT[kind].headline,
      );
      unmount();
    }
  });
});
