import type { LucideIcon } from "lucide-react";
/**
 * Every word on the search pages, in one place. Spec 0024, *Feature design*,
 * INV-2: one typed, frozen record per page over a closed set, like
 * `PAGE_FINDINGS`, so a page added to `SEARCH_PAGES` without its words fails
 * `pnpm typecheck`.
 *
 * A search page claims only what the *Claim register* lists (INV-1). Each
 * sentence that says what RedactNest does with a document carries a comment
 * naming its register row and that row's source; a sentence about PDFs in
 * general (row G1) is a "can" sentence. Engine detail (hidden data, the page
 * warnings, refusals, exact conditions) lives on `/security`, linked, never
 * here. `tests/component/app/search-pages.test.tsx` holds the banned phrases
 * and the idea counts (AC-5, AC-6).
 *
 * Feature 38's pages add five rows (2026-12-10), each held to its own pages
 * (AC-19): L2, what RedactNest does not look for by itself (names, postal
 * addresses, web links), true while `DETECTOR_KINDS` holds no such kind,
 * which the search pages test pins; L3, that no picture can be picked, true
 * until rectangles (feature 14) ship; G2, one dated fact about another
 * product from its maker's own pages, opening "As of" `ADOBE_CHECKED`, never
 * in a head, card, alt file, More guides line or `/llms.txt` (AC-20, INV-6);
 * G3, practice and advice that says nothing about RedactNest ("often",
 * "may", "can", no figure and no named firm); and P1, the free cap with no
 * account, always with `config.freePageCap`, in one description alone.
 *
 * Each idea is said once in a page's content (AC-6, the home page's rule,
 * spec 0013 INV-11): upload in any form once, "in your browser" at most once,
 * removed then marked once, each in the element the *Page frames* table names
 * for it. The lead carries none of the three.
 *
 * The social card and its alt file carry each page's eyebrow and headline:
 * `scripts/make-brand.mjs` reads both from the built page
 * (`search-eyebrow` and the `h1`), so the picture says what the page says,
 * and `opengraph-image.alt.txt` holds `socialAlt` word for word
 * (`tests/unit/brand-files.test.ts`, AC-16, INV-4).
 */

import {
  ClipboardCopy,
  Eraser,
  Laptop,
  ListChecks,
  Search,
  ShieldCheck,
} from "lucide-react";

import { config } from "@/config";
import { DETECTOR_LABELS, lookedFor, lookedForFirst } from "@/lib/detectors";
import {
  BLACK_BOX_PATH,
  CV_PATH,
  ID_NUMBERS_PATH,
  REDACT_PDF_PATH,
  REMOVE_TEXT_PATH,
  WITHOUT_ACROBAT_PATH,
} from "@/lib/routes";
import type { PageKind } from "@/telemetry/events";
import type { CoverFigureProps, CoverPanel } from "@/ui/cover-figure";

/**
 * One of a search page's three cards (spec 0024, AC-3): an icon on its filled
 * tile, a title and one line (spec 0026, AC-11).
 */
export interface FeatureItem {
  readonly icon: LucideIcon;
  readonly title: string;
  readonly body: string;
  /**
   * The row M1 card only: it ends in a link to the security page's Check it
   * yourself section (the search brief of 2026-12-05, A6).
   */
  readonly checkIt?: true;
}

/**
 * The search pages, a closed set whose order is the footer's and the
 * sitemap's. Each word names a page in its record, its route and its count
 * (INV-5), so the list is held to `PageKind`: a search page with no telemetry
 * kind fails `pnpm typecheck` here (AC-12).
 */
export const SEARCH_PAGES = Object.freeze([
  "redact-pdf",
  "remove-text",
  "black-box",
  // Feature 38's guides (AC-18), after the three, in this order.
  "cv",
  "id-numbers",
  "without-acrobat",
] as const satisfies readonly PageKind[]);

export type SearchPageKind = (typeof SEARCH_PAGES)[number];

/**
 * One part of a page's answer section, in order: a paragraph, an ordered list
 * of checks, or the place where the page's own custom terms line stands
 * (`removeTextTermsLine`, `cvTermsLine`), which the template fills only with
 * billing on, passing `PRO_PLAN.name` (AC-8, AC-22).
 */
export type AnswerPart =
  | Readonly<{ kind: "paragraph"; text: string }>
  | Readonly<{ kind: "checks"; items: readonly string[] }>
  | Readonly<{ kind: "terms"; line: (planName: string) => string }>;

export interface SearchPageText {
  /** From `src/lib/routes.ts`. */
  readonly path: string;
  /** The page's title, before the root template adds " · RedactNest". */
  readonly title: string;
  readonly description: string;
  readonly eyebrow: string;
  /** The page's one `h1`. */
  readonly headline: string;
  /** Its link in the footer's Guides group and in the other pages' More guides. */
  readonly navLabel: string;
  /**
   * The line under `navLabel` on the other pages' More guides cards: the
   * guide's own topic, claiming nothing (the owner's lines, 2026-11-25). The
   * arrow after it is drawn, not written.
   */
  readonly moreLine: string;
  /** Both buttons into the tool. */
  readonly primary: string;
  readonly lead: string;
  /** The trio, each title an `h2`. */
  readonly features: readonly FeatureItem[];
  /** The answer section's `h2`. */
  readonly answerTitle: string;
  readonly answer: readonly AnswerPart[];
  /** The drawing after the answer's parts, before the look over line: `black-box` only. */
  readonly figure: CoverFigureProps | null;
  /** The social card's alt text, `RedactNest. <eyebrow>. <headline>.` */
  readonly socialAlt: string;
}

const paragraph = (text: string): AnswerPart =>
  Object.freeze({ kind: "paragraph", text });

const checks = (items: readonly string[]): AnswerPart =>
  Object.freeze({ kind: "checks", items: Object.freeze([...items]) });

/** The place of a page's custom terms line, shown with billing on only (AC-22). */
const terms = (line: (planName: string) => string): AnswerPart =>
  Object.freeze({ kind: "terms", line });

/**
 * `/remove-text-from-pdf`'s one line about custom terms, rendered only with
 * billing on (AC-8). Row M6, the register's own wording: spec 0017, AC-1 (a
 * Pro visitor adds their own words, which RedactNest looks for beside the
 * detectors) and spec 0012, INV-8 (Pro promises only what it does today).
 * "Looks for", never "finds" (spec 0018, AC-5). It is the one sentence
 * besides the cap line that names a plan; the caller passes `PRO_PLAN.name`.
 */
export function removeTextTermsLine(planName: string): string {
  return `With ${planName} you can add your own words, such as names, and RedactNest looks for them too.`;
}

/**
 * `/remove-contact-details-from-cv`'s one line about custom terms, rendered
 * only with billing on (AC-8, AC-22). Row M6, the register's CV wording (added
 * 2026-12-10): spec 0017, AC-1 (a Pro visitor's own term is looked for beside
 * the detectors) and spec 0012, INV-8. "Looks for", never "finds" (spec 0018,
 * AC-5). The caller passes `PRO_PLAN.name`.
 */
export function cvTermsLine(planName: string): string {
  return `For a blind CV, with ${planName} you can add the candidate's name as your own term, and RedactNest looks for it too.`;
}

/*
 * The trio bodies more than one page carries, each said once here and shared,
 * never copied (*Page frames: feature 38*), so a reworded card rereads every
 * page that holds it.
 */

/**
 * Row M1, a rewording of "never uploaded to us or anyone else": the document
 * is opened and changed in the page's worker on the visitor's device (spec
 * 0002, INV-1; privacy claim C1; `/tool`'s `connect-src 'self'`). No upload
 * word: the card's title, "Nothing to upload", carries it (AC-6).
 */
export const NOTHING_TO_UPLOAD_BODY =
  "Your PDF is opened and changed on your own device, and no copy of it is sent to us or anyone else.";

/**
 * Rows M4 and M5: every item listed is yours to tick or leave, so a starting
 * tick is a suggestion (spec 0018, AC-7, What it looks for).
 */
export const CHOOSE_FROM_LIST_BODY =
  "You choose which listed items to remove. A tick at the start is only a suggestion.";

/**
 * Row M2: the selectable text you tick is taken out of the page, and the box
 * is drawn only after that (spec 0004, AC-13 and INV-2, removes first and
 * marks after; spec 0019, AC-12, as built: "selectable", "the page"). No
 * "then marked" here: the card's title, "Removed, then marked", carries it.
 */
export const REMOVED_THEN_MARKED_BODY =
  "The selectable text you tick is taken out of the page first. Only after that is a black box drawn where it was.";

/** Row M3, the register's own wording: the self check fails closed (spec 0004, INV-2). */
export const CHECKED_BODY =
  "Every page of the new file is checked. If the check fails, you get no file.";

/** The alt text `scripts/make-brand.mjs` writes beside each card (AC-16). */
const socialAltFor = (eyebrow: string, headline: string) =>
  `RedactNest. ${eyebrow}. ${headline}.`;

/** The "More guides" heading over the links to the other search pages (AC-3). */
export const MORE_GUIDES_TITLE = "More guides";

/**
 * The closing band's heading and line (the owner's port of `Guide.dc.html`,
 * 2026-11-25; spec 0026, AC-11). The heading claims nothing. The line is row
 * M1 in substance, as the cards' own device lines are: the document is opened
 * and changed in the page's worker on the visitor's device and no request
 * carries it (spec 0002, INV-1; privacy claim C1; `/tool`'s
 * `connect-src 'self'`). It repeats those cards' idea by the owner's read
 * (2026-11-25), and names no plan, so the cap line stays the one place a plan
 * is named (AC-8).
 */
export const CLOSING_TITLE = "Ready to redact?";
export const CLOSING_LINE = "Your file stays on your device.";

/**
 * The sentence that ends every answer section (AC-7), and its link's words.
 * Row L1 ("look over the whole document"), spec 0018, AC-5 and AC-7, which
 * put that advice under the detection limits, so the link lands there:
 * `/security#what-it-can-miss`. "Listed", never "found": a value can be
 * missed (spec 0018, AC-5).
 */
export const LOOK_OVER_LINE =
  "Look over the whole document before you share the new file, not only what RedactNest listed and you ticked, and read";
export const LOOK_OVER_LINK_TEXT = "What it can miss";

const REDACT_PDF_EYEBROW = "Redact a PDF";
/** Carries the page's one upload (AC-6). */
const REDACT_PDF_HEADLINE = "Redact a PDF without uploading it";

const REMOVE_TEXT_EYEBROW = "Remove text from a PDF";
const REMOVE_TEXT_HEADLINE = "Take text out of a PDF, not just cover it";

const BLACK_BOX_EYEBROW = "Black box redaction";
const BLACK_BOX_HEADLINE = "A black box over text isn't redaction";

const CV_EYEBROW = "For recruiters";
const CV_HEADLINE = "Take contact details off a CV before it reaches a client";

const ID_NUMBERS_EYEBROW = "ID numbers";
/**
 * The page's own title, the owner's call (2026-12-11): the longer "Redact a
 * Social Security or National Insurance number in a PDF" wrapped the social
 * card to four lines and crowded the logo (spec 0024, task 21).
 */
const ID_NUMBERS_HEADLINE = "Redact an SSN or National Insurance number in a PDF";

const WITHOUT_ACROBAT_EYEBROW = "Without Acrobat";
const WITHOUT_ACROBAT_HEADLINE = "Redact a PDF without Adobe Acrobat Pro";

/**
 * The month and year the G2 sentence on `/redact-pdf-without-acrobat` was last
 * read on Adobe's own pages (row G2, AC-20, INV-6). The sentence opens on it,
 * so the page says how old its one fact about another product is. Read again
 * on the day the page merges and every three months after (the scope's dated
 * re-check row): if either half of the sentence no longer holds, the whole
 * sentence goes, and any rewording is a register change first.
 */
export const ADOBE_CHECKED = "December 2026";

/**
 * `/black-box-redaction`'s drawing: one made up page, the same in both
 * panels, told apart only by what a copy of its text gives (spec 0018, AC-8).
 * Its own words, not `/security`'s.
 */
const BLACK_BOX_LINES = Object.freeze([
  Object.freeze({ text: "Patient referral" }),
  Object.freeze({ text: "Name:", boxed: true as const }),
  Object.freeze({ text: "Clinic: Outpatients" }),
]);

const BLACK_BOX_PANELS: readonly CoverPanel[] = Object.freeze([
  /** Row G1: a box laid over text, which a copy gives back (spec 0006). */
  Object.freeze({
    title: "A box drawn over the text",
    lines: BLACK_BOX_LINES,
    readsLabel: "A copy of the page's text gives",
    reads: "Name: Sam Taylor",
  }),
  /**
   * Row M2, and the page's one removed then marked (AC-6): spec 0004, AC-13
   * and INV-2, the self check's text part.
   */
  Object.freeze({
    title: "Removed, then marked",
    lines: BLACK_BOX_LINES,
    readsLabel: "A copy of the page's text gives",
    reads: "Name:",
  }),
]);

export const SEARCH_PAGE_TEXT: Readonly<Record<SearchPageKind, SearchPageText>> =
  Object.freeze({
    "redact-pdf": Object.freeze({
      path: REDACT_PDF_PATH,
      title: "Redact a PDF online, free and without uploading",
      /**
       * The head: rows M1 ("in your browser"; privacy claim C1, `/tool`'s
       * `connect-src 'self'`), M4 ("looks for", spec 0005 and spec 0018,
       * AC-5) and M2 ("the selectable text you tick is taken out of the
       * page"; spec 0004, AC-13 and INV-2, spec 0019, AC-12). Pinned word for
       * word by *Page frames*.
       */
      description:
        "Redact a PDF in your browser. RedactNest looks for details such as email addresses and phone numbers, and the selectable text you tick is taken out of the page.",
      eyebrow: REDACT_PDF_EYEBROW,
      headline: REDACT_PDF_HEADLINE,
      navLabel: "Redacting a PDF",
      /** The page's topic, how redacting works: no claim about a file. */
      moreLine: "See how redacting works here",
      primary: "Redact a PDF now",
      /**
       * Row M4: what RedactNest looks for, with `lookedFor()`, so the page
       * names exactly the detectors that exist, and that it lists what it
       * finds for you to choose from (spec 0005; spec 0018, AC-5: "looks
       * for", never "finds" as an outcome). None of upload, "in your browser"
       * or removed then marked (AC-6).
       */
      lead: `RedactNest looks for ${lookedFor("conjunction")} in your PDF, and lists what it finds for you to choose from.`,
      features: Object.freeze<readonly FeatureItem[]>([
        Object.freeze({
          icon: Laptop,
          /** The page's one "in your browser" (AC-6). */
          title: "Stays in your browser",
          /**
           * Row M1 in substance: the document is opened and changed inside
           * the page's worker on the visitor's device (spec 0002, INV-1;
           * privacy claim C1). No upload word: the headline carries it.
           */
          body: "RedactNest opens and changes your PDF on your own device, inside this tab.",
          /**
           * Ends in the link to the security page's way to check it yourself
           * (the search brief of 2026-12-05, A6): the proof sits inside the
           * M1 card, so no new sentence repeats the upload idea (AC-6).
           */
          checkIt: true,
        }),
        Object.freeze({
          icon: ListChecks,
          title: "You choose from a list",
          /** Rows M4 and M5 (`CHOOSE_FROM_LIST_BODY`). */
          body: CHOOSE_FROM_LIST_BODY,
        }),
        Object.freeze({
          icon: ShieldCheck,
          title: "Checked before you download",
          /** Row M3 (`CHECKED_BODY`). */
          body: CHECKED_BODY,
        }),
      ]),
      answerTitle: "What redacting a PDF should do",
      answer: Object.freeze([
        /**
         * Row G1, PDFs in general and never RedactNest: a box drawn over text
         * can leave the words in the file (spec 0006, covered text), always a
         * "can" sentence. The first sentence says what redaction is for, and
         * claims nothing about any tool.
         */
        paragraph(
          "Redacting a PDF should take the words out, not only hide them. A box drawn over text can leave the words in the file, where they can still be copied or found.",
        ),
        /**
         * Row M2, and the page's one removed then marked (AC-6), here since
         * this trio does not carry it: the self check's text part, which
         * reads what each page draws, so "selectable" and "the page", never
         * "the file" (spec 0004, AC-13 and INV-2; spec 0019, AC-12, as
         * built). Removed first, then marked (spec 0004's Follow-up).
         */
        paragraph(
          "In RedactNest, the selectable text you tick is taken out of the page, then marked where it was.",
        ),
        /**
         * Row L1: words that exist only as a picture are not read, because
         * text recognition is a step that does not exist (spec 0018, AC-5 and
         * AC-7), so they can stay.
         */
        paragraph(
          "Words that are only part of a picture, such as a scan with no selectable text, are not read, so they can stay in the new file.",
        ),
      ]),
      figure: null,
      socialAlt: socialAltFor(REDACT_PDF_EYEBROW, REDACT_PDF_HEADLINE),
    }),
    "remove-text": Object.freeze({
      path: REMOVE_TEXT_PATH,
      title: "Remove text from a PDF, not just cover it",
      /**
       * The head: rows M5 ("tick what to remove"; spec 0018, AC-7) and M2
       * ("the selectable text ... out of the page, then marks where it was";
       * spec 0004, AC-13 and INV-2, spec 0019, AC-12), after a G1 clause
       * about covering in general. Pinned word for word by *Page frames*.
       */
      description:
        "Take text out of a PDF instead of only covering it: tick what to remove, and RedactNest takes the selectable text out of the page, then marks where it was.",
      eyebrow: REMOVE_TEXT_EYEBROW,
      headline: REMOVE_TEXT_HEADLINE,
      navLabel: "Removing text from a PDF",
      /** The page's own headline, shortened: its topic, no claim (row G1). */
      moreLine: "Take text out, not just cover it",
      primary: "Remove text from a PDF",
      /**
       * Row M4, as on `/redact-pdf`: what RedactNest looks for, with
       * `lookedFor()`, and that you choose from its list, so this page never
       * reads as removing any text you pick (*Page frames*; spec 0005; spec
       * 0018, AC-5). None of upload, "in your browser" or removed then marked
       * (AC-6).
       */
      lead: `RedactNest looks for ${lookedFor("conjunction")} in your PDF and lists what it finds. You choose which of those to take out.`,
      features: Object.freeze<readonly FeatureItem[]>([
        Object.freeze({
          icon: Eraser,
          /** The page's one removed then marked (AC-6). */
          title: "Removed, then marked",
          /** Row M2 (`REMOVED_THEN_MARKED_BODY`). */
          body: REMOVED_THEN_MARKED_BODY,
        }),
        Object.freeze({
          icon: Laptop,
          /** The page's one upload (AC-6). */
          title: "Nothing to upload",
          /** Row M1 (`NOTHING_TO_UPLOAD_BODY`). */
          body: NOTHING_TO_UPLOAD_BODY,
          /**
           * Ends in the link to the security page's way to check it yourself
           * (the search brief of 2026-12-05, A6): the proof sits inside the
           * M1 card, so no new sentence repeats the upload idea (AC-6).
           */
          checkIt: true,
        }),
        Object.freeze({
          icon: ShieldCheck,
          title: "Checked before you download",
          /** Row M3 (`CHECKED_BODY`). */
          body: CHECKED_BODY,
        }),
      ]),
      answerTitle: "What removing text means",
      answer: Object.freeze([
        /**
         * Row G1, PDFs in general and never RedactNest: a page draws its
         * text with instructions, and a patch or a box laid over the words
         * can leave them (spec 0006, covered text), always a "can" sentence.
         */
        paragraph(
          "A PDF draws its text with instructions written into each page. A white patch or a black box laid over the words can leave those instructions in place, so the text can still be copied or found.",
        ),
        /**
         * Row M2's mechanism only, never "removed, then marked" again (AC-6,
         * the trio carries it): the ticked selectable text is taken out of
         * what the page draws, which the self check's text part reads (spec
         * 0004, AC-13 and INV-2; spec 0019, AC-12, as built: "the page",
         * never "the file").
         */
        paragraph(
          "RedactNest takes the selectable text you tick out of those instructions, so the page no longer draws it.",
        ),
        /** Row M6, billing on only (AC-8): `removeTextTermsLine`. */
        terms(removeTextTermsLine),
        /**
         * Row L1: words that exist only as a picture are not read, because
         * text recognition is a step that does not exist (spec 0018, AC-5 and
         * AC-7), so they can stay.
         */
        paragraph(
          "Words that exist only as a picture, such as in a scan with no selectable text, are not read, so they can stay in the new file.",
        ),
      ]),
      figure: null,
      socialAlt: socialAltFor(REMOVE_TEXT_EYEBROW, REMOVE_TEXT_HEADLINE),
    }),
    "black-box": Object.freeze({
      path: BLACK_BOX_PATH,
      title: "Check a redacted PDF: why a box isn't enough",
      /**
       * The head: row G1 only, PDFs in general ("can leave the words",
       * "can still reach them"; spec 0006, covered text). Pinned word for
       * word by *Page frames*.
       */
      description:
        "A box drawn over text can leave the words in the PDF, where copy and paste or search can still reach them. How to check a file, and what real redaction does.",
      eyebrow: BLACK_BOX_EYEBROW,
      headline: BLACK_BOX_HEADLINE,
      navLabel: "Black box redaction",
      /** The page's topic, a question about PDFs in general (row G1). */
      moreLine: "Why a box isn't enough",
      primary: "Redact a PDF properly",
      /**
       * Names the page's subject and claims nothing, so the copy and search
       * risks stay said once, in the trio (spec 0024, AC-6). It says none of
       * upload, "in your browser" or removed then marked.
       */
      lead: "Before you share a PDF that looks redacted, here is how to check it, and what real redaction does.",
      features: Object.freeze<readonly FeatureItem[]>([
        Object.freeze({
          icon: ClipboardCopy,
          /** The page's one copy and paste risk (AC-6), row G1. */
          title: "Copy and paste can reveal it",
          /**
           * Row G1, why: a box is a shape of its own on top of the page, so
           * the text under it can stay (spec 0006, covered text). Neither
           * risk again.
           */
          body: "A box is a separate shape drawn on top of the page. It changes what you see, and the text below it can stay as it was.",
        }),
        Object.freeze({
          icon: Search,
          /** The page's one search risk (AC-6), row G1. */
          title: "Search can find it",
          /**
           * Row G1, why: a viewer works with the text the file holds, not
           * the picture on screen, a "can" sentence about PDFs in general.
           */
          body: "A PDF viewer works with the text the file holds, not with what you see on screen, so a box on top can leave that text within reach.",
        }),
        Object.freeze({
          icon: Laptop,
          /** The page's one upload (AC-6). */
          title: "Nothing to upload",
          /**
           * Row M1, a rewording of "never uploaded to us or anyone else"
           * (spec 0002, INV-1; privacy claim C1; `/tool`'s
           * `connect-src 'self'`). No upload word: the title carries it.
           */
          body: "RedactNest opens and changes your PDF on your own device, and no copy of it is sent to us or anyone else.",
          /**
           * Ends in the link to the security page's way to check it yourself
           * (the search brief of 2026-12-05, A6): the proof sits inside the
           * M1 card, so no new sentence repeats the upload idea (AC-6).
           */
          checkIt: true,
        }),
      ]),
      answerTitle: "How to check a redacted PDF",
      answer: Object.freeze([
        /**
         * Row G1: checks a reader can run on any file with any viewer, each
         * an "if" or a "can" about PDFs in general, naming no risk again
         * (AC-6) and nothing RedactNest does.
         */
        checks([
          "Select the text across a box, copy it, and paste it somewhere plain, such as a new note. If words appear, they are still in the file.",
          "Search the file for a word that should be gone, such as a name under a box. If the viewer stops on it, that word is still there.",
          "Open the file in a second PDF viewer. Viewers draw pages in their own way, and one can show what another hides.",
        ]),
      ]),
      /**
       * Rows G1 (the first panel) and M2 (the second panel and the caption),
       * as each panel's comment says. The caption tells the panels apart in
       * the drawing's own terms, what a copy of each gives, and claims
       * nothing about a file (spec 0018, AC-8, worded as `/security` words
       * its own; spec 0019, AC-12).
       */
      figure: Object.freeze({
        panels: BLACK_BOX_PANELS,
        caption:
          "The two pages look alike. Only on the second is the name left out of a copy of its text.",
      }),
      socialAlt: socialAltFor(BLACK_BOX_EYEBROW, BLACK_BOX_HEADLINE),
    }),
    cv: Object.freeze({
      path: CV_PATH,
      title: "Remove contact details from a CV or resume PDF",
      /**
       * The head: rows M4 ("looks for", spec 0005; spec 0018, AC-5: never
       * "finds" as an outcome) and M5 (each one listed for you to tick, spec
       * 0018, AC-7), after a sentence that says what the page is for. Pinned
       * word for word by *Page frames: feature 38*.
       */
      description:
        "Take email addresses and phone numbers off a CV or resume before it goes to a client. RedactNest looks for them and lists each one it finds for you to tick.",
      eyebrow: CV_EYEBROW,
      headline: CV_HEADLINE,
      navLabel: "Contact details on a CV",
      /** The guide's own topic, claiming nothing. */
      moreLine: "Before a CV goes to a client",
      primary: "Redact a CV now",
      /**
       * Row M4: what RedactNest looks for, its page's kinds first with
       * `lookedForFirst`, so the lead still names every detector that exists
       * (AC-21; spec 0005; spec 0018, AC-5). None of upload, "in your
       * browser" or removed then marked (AC-6).
       */
      lead: `In a CV, RedactNest looks for ${lookedForFirst(["email", "phone"])}, and lists each one it finds for you to tick.`,
      features: Object.freeze<readonly FeatureItem[]>([
        Object.freeze({
          icon: Laptop,
          /** The page's one upload (AC-6). */
          title: "Nothing to upload",
          /** Row M1 (`NOTHING_TO_UPLOAD_BODY`), as on `/remove-text-from-pdf`. */
          body: NOTHING_TO_UPLOAD_BODY,
          /** Ends in the link to the security page's Check it yourself (A6). */
          checkIt: true,
        }),
        Object.freeze({
          icon: ListChecks,
          title: "You choose from a list",
          /**
           * Rows M4 and M5: RedactNest lists what its detectors find for the
           * visitor to choose from, and a starting tick is a suggestion
           * (spec 0005; spec 0018, AC-5 and AC-7). Pinned by the frame.
           */
          body: "RedactNest lists the email addresses and phone numbers it finds in the CV for you to choose from. A tick at the start is only a suggestion.",
        }),
        Object.freeze({
          icon: ShieldCheck,
          title: "Checked before you download",
          /** Row M3 (`CHECKED_BODY`). */
          body: CHECKED_BODY,
        }),
      ]),
      answerTitle: "What to take off a CV before you send it",
      answer: Object.freeze([
        /**
         * Row G3, practice and never RedactNest: what agencies often do, with
         * no figure and no named firm. Held by the owner's read (task 24).
         */
        paragraph(
          "Agencies often take a candidate's email address and phone number off a CV before sending it to a client, so the client comes back through the agency.",
        ),
        /**
         * Row M2, and the page's one removed then marked (AC-6): the self
         * check's text part, which reads what each page draws, so
         * "selectable" and "the page", never "the file" (spec 0004, AC-13 and
         * INV-2; spec 0019, AC-12, as built).
         */
        paragraph(
          "In RedactNest, the selectable text you tick is taken out of the page, then marked where it was.",
        ),
        /**
         * Row L2, the register's own wording: no detector for names, postal
         * addresses or web links (spec 0005, AC-14, the coverage note;
         * `DETECTOR_KINDS`, pinned by the search pages test, AC-19). "By
         * itself", because a Pro visitor's own term can be a name.
         */
        paragraph("It doesn't look for names, postal addresses or web links by itself."),
        /** Row M6, billing on only (AC-8, AC-22): `cvTermsLine`. */
        terms(cvTermsLine),
        /**
         * Row L1: words that exist only as a picture are not read, because
         * text recognition is a step that does not exist (spec 0018, AC-5 and
         * AC-7), so they can stay.
         */
        paragraph(
          "A CV that is only a scan, with no selectable text, is not read, so its details can stay in the new file.",
        ),
        /**
         * Row L3, then G3 advice: there is no way to pick a picture, a step
         * that does not exist (spec 0018's rule for an absolute); feature 14
         * (rectangles) rereads this line before it ships. The advice
         * suggests, never promises.
         */
        paragraph(
          "There is no way to pick a photo to remove, so take a photo out of the CV before you make the PDF.",
        ),
      ]),
      figure: null,
      socialAlt: socialAltFor(CV_EYEBROW, CV_HEADLINE),
    }),
    "id-numbers": Object.freeze({
      path: ID_NUMBERS_PATH,
      title: "Redact an SSN or National Insurance number in a PDF",
      /**
       * The head: rows M4 ("looks for", named `DETECTOR_LABELS`; spec 0005;
       * spec 0018, AC-5) and M5 (you tick which to take out; spec 0018,
       * AC-7). The two detectors' labels name their countries for search,
       * while the lead shares `lookedFor`'s nouns (*Page frames: feature 38*).
       */
      description: `RedactNest looks for ${DETECTOR_LABELS["us-ssn"].label} and ${DETECTOR_LABELS["uk-nino"].label} in your PDF and lists each one it finds, so you can tick which to take out.`,
      eyebrow: ID_NUMBERS_EYEBROW,
      headline: ID_NUMBERS_HEADLINE,
      navLabel: "ID numbers in a PDF",
      /** The guide's own topic, claiming nothing. */
      moreLine: "Social Security and National Insurance numbers",
      primary: "Redact a PDF now",
      /**
       * Row M4: what RedactNest looks for, its page's kinds first with
       * `lookedForFirst`, so the lead still names every detector that exists
       * (AC-21; spec 0005; spec 0018, AC-5). None of upload, "in your
       * browser" or removed then marked (AC-6).
       */
      lead: `RedactNest looks for ${lookedForFirst(["us-ssn", "uk-nino"])} in your PDF, and lists each one it finds for you to tick.`,
      features: Object.freeze<readonly FeatureItem[]>([
        Object.freeze({
          icon: Laptop,
          /** The page's one upload (AC-6). */
          title: "Nothing to upload",
          /** Row M1 (`NOTHING_TO_UPLOAD_BODY`), as on the CV page. */
          body: NOTHING_TO_UPLOAD_BODY,
          /** Ends in the link to the security page's Check it yourself (A6). */
          checkIt: true,
        }),
        Object.freeze({
          icon: Eraser,
          /** The page's one removed then marked (AC-6). */
          title: "Removed, then marked",
          /** Row M2 (`REMOVED_THEN_MARKED_BODY`), as on `/remove-text-from-pdf`. */
          body: REMOVED_THEN_MARKED_BODY,
        }),
        Object.freeze({
          icon: ShieldCheck,
          title: "Checked before you download",
          /** Row M3 (`CHECKED_BODY`). */
          body: CHECKED_BODY,
        }),
      ]),
      answerTitle: "Before you share a payslip, tax form or HR letter",
      answer: Object.freeze([
        /**
         * Row G3 (what documents often carry, never RedactNest), then row G1
         * (PDFs in general: a box can leave the number, spec 0006, covered
         * text), each a "can" or "often" sentence.
         */
        paragraph(
          "Payslips, tax forms and HR letters often carry a Social Security or National Insurance number. A box drawn over it can leave the number in the file, where it can still be copied or found.",
        ),
        /**
         * Row M5: every listed number is yours to tick or leave, so a
         * starting tick is a suggestion (spec 0018, AC-7).
         */
        paragraph(
          "You choose which listed numbers to remove, and a tick at the start is only a suggestion.",
        ),
        /**
         * Row L1: words that exist only as a picture are not read, because
         * text recognition is a step that does not exist (spec 0018, AC-5 and
         * AC-7), so they can stay.
         */
        paragraph(
          "Numbers that are only part of a picture, such as in a scan with no selectable text, are not read, so they can stay in the new file.",
        ),
      ]),
      figure: null,
      socialAlt: socialAltFor(ID_NUMBERS_EYEBROW, ID_NUMBERS_HEADLINE),
    }),
    "without-acrobat": Object.freeze({
      path: WITHOUT_ACROBAT_PATH,
      /** Names Acrobat Pro only to say what the page is about (row G2). */
      title: "Redact a PDF without Adobe Acrobat Pro",
      /**
       * The head: rows M1 ("in your browser"; privacy claim C1, `/tool`'s
       * `connect-src 'self'`) and P1, the free cap with no account, always
       * with `config.freePageCap` and never "free" alone: an anonymous
       * visitor gets the free tier and `/tool` asks no sign in, with billing
       * on or off (spec 0012, INV-1, INV-5 and AC-20). The one place P1
       * stands (AC-8, AC-19). No fact about Adobe's plans (AC-20, INV-6).
       * Pinned word for word by *Page frames: feature 38*.
       */
      description: `Redact a PDF in your browser without Acrobat Pro: free for up to ${config.freePageCap} pages a document, with no account.`,
      eyebrow: WITHOUT_ACROBAT_EYEBROW,
      headline: WITHOUT_ACROBAT_HEADLINE,
      navLabel: "Without Acrobat",
      /** The guide's own topic, claiming nothing and naming no price (*Page frames: feature 38*). */
      moreLine: "If you don't have Acrobat",
      primary: "Redact a PDF now",
      /**
       * Row M4, as on `/redact-pdf`: what RedactNest looks for, with
       * `lookedFor()`, and that it lists each one for you to tick (spec 0005;
       * spec 0018, AC-5 and AC-7). None of upload, "in your browser" or
       * removed then marked (AC-6).
       */
      lead: `RedactNest looks for ${lookedFor("conjunction")} in your PDF, and lists each one it finds for you to tick.`,
      features: Object.freeze<readonly FeatureItem[]>([
        Object.freeze({
          icon: ListChecks,
          title: "You choose from a list",
          /**
           * Rows M4 and M5 (`CHOOSE_FROM_LIST_BODY`), as on `/redact-pdf`, in
           * place of the brief's "Free up to {cap} pages" card, which
           * repeated the hero's cap line.
           */
          body: CHOOSE_FROM_LIST_BODY,
        }),
        Object.freeze({
          icon: Laptop,
          /** The page's one upload (AC-6). */
          title: "Nothing to upload",
          /** Row M1 (`NOTHING_TO_UPLOAD_BODY`), as on the CV page. */
          body: NOTHING_TO_UPLOAD_BODY,
          /** Ends in the link to the security page's Check it yourself (A6). */
          checkIt: true,
        }),
        Object.freeze({
          icon: ShieldCheck,
          title: "Checked before you download",
          /** Row M3 (`CHECKED_BODY`). */
          body: CHECKED_BODY,
        }),
      ]),
      answerTitle: "What you get, and what you don't",
      answer: Object.freeze([
        /**
         * Row G2, the one dated fact about another product, from its maker's
         * own pages, opening "As of" `ADOBE_CHECKED` (AC-20, INV-6). Each
         * half has its own source, both read by the owner on 2026-12-11:
         * - "Adobe's plans put redaction in Acrobat Pro and Acrobat Studio,
         *   not Acrobat Standard": Adobe's pricing page,
         *   adobe.com/acrobat/pricing.
         * - "Adobe's own FAQ lists redaction tools among what you gain by
         *   moving from Acrobat Standard to Acrobat Pro": Adobe's Acrobat
         *   overview FAQ.
         * No comparison of quality. If either half stops holding, the whole
         * sentence goes and the M2 sentence opens the answer; a rewording is
         * a register change first.
         */
        paragraph(
          `As of ${ADOBE_CHECKED}, Adobe's plans put redaction in Acrobat Pro and Acrobat Studio, not Acrobat Standard, and Adobe's own FAQ lists redaction tools among what you gain by moving from Acrobat Standard to Acrobat Pro.`,
        ),
        /**
         * Row M2, and the page's one removed then marked (AC-6): the self
         * check's text part, which reads what each page draws, so
         * "selectable" and "the page", never "the file" (spec 0004, AC-13 and
         * INV-2; spec 0019, AC-12, as built).
         */
        paragraph(
          "In RedactNest, the selectable text you tick is taken out of the page, then marked where it was.",
        ),
        /**
         * Row L1 (words that exist only as a picture are not read, because
         * text recognition is a step that does not exist; spec 0018, AC-5 and
         * AC-7), row L2 naming two of its three (no detector for names or
         * postal addresses; spec 0005, AC-14; `DETECTOR_KINDS`, pinned by the
         * search pages test, AC-19; "by itself", since a Pro visitor's own
         * term can be a name), then row G3: what another kind of tool can do,
         * naming no product. Held by the owner's read (task 24).
         */
        paragraph(
          "Words that are only part of a picture, such as a scan with no selectable text, are not read, and RedactNest doesn't look for names or postal addresses by itself. A desktop tool with text recognition can read a scan's words.",
        ),
      ]),
      figure: null,
      socialAlt: socialAltFor(WITHOUT_ACROBAT_EYEBROW, WITHOUT_ACROBAT_HEADLINE),
    }),
  });

/**
 * The search pages other than `kind`, in `SEARCH_PAGES` order: the close's
 * More guides list (AC-3).
 */
export function otherSearchPages(kind: SearchPageKind): readonly SearchPageKind[] {
  return Object.freeze(SEARCH_PAGES.filter((other) => other !== kind));
}
