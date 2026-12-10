import type { Metadata } from "next";

import { HOME_BAND_ID } from "@/lib/home-text";
import { SECURITY_CHANGES } from "@/lib/policy-changes";
import {
  PRIVACY_SECTIONS,
  SECURITY_SECTIONS,
  sectionId,
  TERMS_SECTIONS,
} from "@/lib/policy-sections";
import { HOME_PATH, PRIVACY_PATH, SECURITY_PATH, TERMS_PATH } from "@/lib/routes";
import { CoverFigure, type CoverPanel } from "@/ui/cover-figure";

import { NAV_TEXT } from "../site-nav";
import { ChangeList, ContactLink, LegalPage, SectionHeading } from "../legal-page";

/**
 * The security and how it works page. Spec 0018: the page that closes the
 * sale for HR, legal and healthcare buyers, describing the real implementation
 * with no claim the code does not support.
 *
 * Every claim meets AC-5's one rule. A claim about what RedactNest does with a
 * document holds in every case it covers, or it says what can happen ("can be
 * missed", "can stay in the file"); an absolute appears only behind a gate
 * every file passes, or for a step that does not exist. Limits are stated by
 * kind, at a buyer's level, and the exact cases stay in the specs. Each
 * paragraph and list item carries a source comment in AC-5's order: the AC or
 * INV, else a privacy claim (C1 to C16), else a named *Security model*,
 * *Consequences* or *Decision* bullet, else a dated measurement on a file in
 * `tests/fixtures` that spec 0018 records.
 *
 * Where the privacy policy, the terms, the home page's looks for and strips band or
 * the footer already says a thing, this page links to it and adds only the
 * mechanism or the limit that page leaves out (AC-6). It names no cap, size or
 * price as a number, and no word for the source repository (AC-9).
 *
 * Prerendered static in the legal pages' frame, with no client component and
 * no script of its own (AC-11), but the shared header's account slot on a
 * billing on build (spec 0026, child 0001, AC-25). It describes production in every build, as
 * the privacy policy does, so Pro and custom terms are named even with billing
 * off.
 */
export const dynamic = "force-static";

/** A section of another page, by its key, so a renamed heading keeps its link. */
const privacy = (key: keyof typeof PRIVACY_SECTIONS) =>
  `${PRIVACY_PATH}#${sectionId(key)}`;
const terms = (key: keyof typeof TERMS_SECTIONS) => `${TERMS_PATH}#${sectionId(key)}`;
const HOME_BAND = `${HOME_PATH}#${HOME_BAND_ID}`;

/** The two drawings: the same page, told apart only by what a copy gives (AC-8). */
const PAGE_LINES = Object.freeze([
  Object.freeze({ text: "Offer of employment" }),
  Object.freeze({ text: "Contact:", boxed: true as const }),
  Object.freeze({ text: "Role: Office manager" }),
]);

const COVER_PANELS: readonly CoverPanel[] = Object.freeze([
  Object.freeze({
    title: "A box drawn over the text",
    lines: PAGE_LINES,
    readsLabel: "A copy of the text gives",
    reads: "Contact: jane.doe@example.com",
  }),
  Object.freeze({
    title: "Removed, then marked",
    lines: PAGE_LINES,
    readsLabel: "A copy of the text gives",
    reads: "Contact:",
  }),
]);

/**
 * The description's absolutes, each behind a gate (spec 0018, AC-5): "never
 * uploaded" is the tool page's content security policy (`connect-src 'self'`)
 * with no endpoint of ours that takes document data (spec 0002, AC-3 as C5
 * amends it); "the text you tick is taken out of the page's drawing
 * instructions" is the self check's character part: no page, as the check
 * reads it, holds a character lying in a ticked item (spec 0004, INV-2 and
 * AC-13); "before any box is drawn" is the pass order (spec 0004's
 * *Decision* bullet "Box pass"); "every new file is checked" is the self
 * check, which no file leaves without passing (spec 0004, INV-2). Never
 * "removed from the file": the check reads what each page draws, not every
 * object in the file, and the eighth verify (2026-11-15) measured a ticked
 * value staying in the file's bytes when another object pointed to the
 * figure that held it (spec 0018, item 17).
 */
export const metadata: Metadata = {
  title: NAV_TEXT.security,
  description:
    "How RedactNest works: your PDF is processed in your browser and never uploaded, the text you tick is taken out of the page’s drawing instructions before any box is drawn, every new file is checked before you get it, and the limits are stated plainly.",
  // A self canonical on the layout's `metadataBase` (the search brief of
  // 2026-12-05, A5), as `/` and the search pages have.
  alternates: { canonical: SECURITY_PATH },
};

export default function SecurityPage() {
  return (
    <LegalPage
      title={NAV_TEXT.security}
      current="security"
      changes={SECURITY_CHANGES}
      sections={SECURITY_SECTIONS}
    >
      <section>
        <SectionHeading sections={SECURITY_SECTIONS} name="inYourBrowser" />
        {/* Spec 0002, INV-1 (the document inside the worker, MuPDF's parsed
            copies in its heap) and AC-6. No "only": the checklist's context
            and the checked output reach the page, each said where it belongs. */}
        <p>
          When you choose a PDF, the tool page hands it to a background worker (a Web
          Worker), which holds the document while you work on it. The PDF engine, MuPDF
          built for the browser, runs inside that worker too.
        </p>
        {/* Spec 0026 child 0002, AC-56: three things. AC-37, AC-48 and AC-50
            (from `lg`, while reviewing, the worker draws a page and sends it
            with a display box for each row whose id is in its target map, the
            rows that can be ticked). AC-51 and AC-52 ("no step" names steps
            that do not exist: no URL, storage, request or canvas export,
            held by lint in every zone and by `network-list.spec.ts`), and
            spec 0026 AC-14 (the tool page's policy is unchanged). Spec 0002,
            INV-2, as child 0002 amends it: no request type holds a box or a
            rectangle (`protocol.test.ts`), so "always" sits behind a gate
            every run passes. */}
        <p>
          On a wide screen, while you review, the worker also draws pictures of your pages
          for the tool page to show, with a box where each item you can tick sits. No step
          of the page puts those pictures or boxes in a link or sends them anywhere, and
          the tool page’s content security policy lets it reach only its own server.
          Nothing the page draws goes back to the worker, so a removal is always worked
          out from the worker’s own copy of your document.
        </p>
        {/* Spec 0001's *Consequences* bullet "`'unsafe-inline'` on the tool
            route" (the page is rendered static, so no server is in its path)
            and spec 0002, INV-1 (the document exists only inside the worker),
            which together say no server of ours reads it; C1 and C5 linked,
            not restated. */}
        <p>
          The tool page is a fixed file, so no server of ours takes part in reading your
          document. What the page does ask our own server, and what that carries, is in
          the privacy policy’s{" "}
          <a href={privacy("yourDocuments")}>{PRIVACY_SECTIONS.yourDocuments}</a>.
        </p>

        <h3>When it ends</h3>
        {/* Spec 0002, AC-5a, AC-5b and INV-6, and its *Security model* bullet
            "The two endings are not equally strong". "Once that session has
            ended" rather than "from then on", because a run under way finishes
            its step before the session ends. "At once" is the worker's
            termination (AC-5b). "Nothing in the page can reach" names a step
            that does not exist: the page keeps no reference to a replaced
            document (AC-5a). "Only released" is the limit, not a promise. */}
        <p>
          Leaving the page, closing the tab or pressing Start over stops the worker, and
          its memory goes back to your browser at once. Opening a second document ends the
          first one’s session. Once that session has ended, nothing in the page can reach
          the first document, though its memory is only released for reuse until you leave
          the page or start over.
        </p>
        {/* Spec 0002, AC-4 and INV-7 (released once the download is handed
            to the browser); spec 0004, AC-20 (dropped sooner on a tick change,
            start over, a replacement, a lost worker or leaving the page), so
            "only until": keeping the copy past the handover is a step that
            does not exist (INV-7). */}
        <p>The cleaned copy waits in the page only until you download it.</p>
        {/* Spec 0026 child 0002, AC-47 (every way out of the preview runs one
            cleanup that gives each canvas nothing, and every picture the page
            drops is closed) and AC-53 (after Start over and after a second
            document opens, no canvas holds a picture, in a real browser). The
            four endings are AC-37's: `complete`, Start over, another PDF and
            leaving the page. */}
        <p>
          The page lets go of the pictures of your pages when the review ends: when a run
          finishes, when you start over or open another PDF, and when you leave the page.
        </p>
        {/* Spec 0002, AC-11, and its *Security model* bullet "The `File` handle
            is worth naming". "Stores nothing new" sits behind spec 0002, INV-3:
            no storage is ever written, held by lint in every zone and by
            `tests/e2e/privacy.spec.ts` in a real browser. */}
        <p>
          Until the session ends, the page also keeps a handle to the file you chose, so
          it can read that one file again without asking. It stores nothing new: the file
          is already on your device, where you chose it.
        </p>

        <h3>What no website can control</h3>
        {/* Spec 0018, AC-7 (what no website controls), and spec 0002's
            *Security model* bullet "What this design does not control" (the
            four things). */}
        <p>
          Some things on your device are beyond any website, RedactNest included: your
          operating system moving memory to disk (swap or page files), your browser
          keeping memory or crash reports of its own, a browser extension that can read
          the page, and what is kept on your own disk.
        </p>
      </section>

      <section>
        <SectionHeading sections={SECURITY_SECTIONS} name="removedNotCovered" />
        {/* Spec 0004's *Security model* bullet "Text that no detector matched
            passes through as it is" (text under a black rectangle is still in
            the file, a fake redaction), and spec 0018, AC-8, whose drawing
            shows a copy giving the words back. */}
        <p>
          Drawing a black box over words hides them from your eyes, not from the file. The
          words are still there underneath, so copying the text brings them back.
        </p>
        {/* Spec 0018, AC-8, and the *Page design* bullet "The drawing" it
            points to (the panels' words and the caption). The caption's "only"
            tells the two drawn panels apart in the drawing's own terms, what a
            copy of each gives, and claims nothing about a document; never
            "took the words out of the file" (the eighth verify,
            2026-11-15). */}
        <CoverFigure
          panels={COVER_PANELS}
          caption="Both pages look the same. Only the second leaves the address out of a copy of its text."
        />
        {/* Spec 0019, AC-14; spec 0004, AC-4 (the text removed), and its
            *Decision* bullets "Box pass" (the box drawn last) and "Self check
            method: compare, never sample" (the box a filled path, not text).
            "Each item you ticked" and "nothing in it to copy" sit behind the
            self check's character part, which every file passes: no page, as
            the check reads it, holds a ticked character or any character
            under a box (spec 0004, INV-2, INV-10 and AC-13). The check reads
            the text each page draws, not every object in the file, so the
            line says "the text the page draws", never "the file": the
            original of a figure another page still draws keeps what that
            page shows, which the next paragraph says. */}
        <p>
          RedactNest works the other way round: removed, then marked. It takes each item
          you ticked out of the text the page draws (its drawing instructions, the part of
          the file that says what text goes where), then draws the black box where it was.
          The box is a filled shape, not text, so there is nothing in it to copy.
        </p>
        {/* Spec 0004's *Decision* bullets "Padded area" and "Padded pass", and
            its *Security model* bullets "Covered line art is removed across the
            padded area" and "Scan ink further from the OCR text". "Each" sits
            behind the self check's pixel part: every picture it sees under a
            removed item is blank there, or no file leaves (spec 0004, AC-13
            and INV-15). No colour is named: blank is white, or unpainted for a
            stencil picture (AC-13). The reach past the edges is the pass's own
            area, the same on every item ("Padded area"). The last two lines
            are spec 0019, AC-14 and AC-5. MuPDF redacts a figure or picture
            into a new copy, which the page draws. "Fails any file holding a
            figure or picture that no page's drawing instructions reach" is the
            structure check, which every file passes: it fails any object the
            walk from the catalog does not reach, and any resource entry the
            drawing streams owning its dictionary never name (*Resource use*),
            so a figure or picture left in the file is one those streams name,
            directly or through what they use (a soft mask's group, an image's
            mask, a Type 3 font's glyph procedures). Name, not draw, so the
            original copy's line is the gate's "can" line, never "only where a
            page still draws it". Its "only" rests on two gates every file
            passes: that reachability (spec 0019, AC-5), and spec 0020's glyph
            rule, which refuses at open and again before the passes any file
            in which something a Type 3 font's glyphs draw names a form,
            picture or tiling pattern something outside every Type 3 font also
            reaches, or shows text (spec 0020, AC-5 and AC-6), with the check
            failing text below a glyph on the written bytes (AC-7). So a font
            character is never where an original copy stays. "On another page
            where you ticked nothing" is one way it happens: a figure two pages
            share keeps its original for the page that still draws it. The
            font character case once named here, measured 2026-11-15 and
            closed with the line's clause, is spec 0020 (its *Summary* and
            AC-8). As built: "a figure or picture they do not reach", where "an object
            they do not reach" read wider than the gate, since the catalog and
            each page's own dictionary are objects no drawing reaches; then,
            after the verify, the check first and the original copy as its
            "can" line, where "stays only where a page's drawing instructions
            still reach it, such as another page" read as though the original
            were always drawn somewhere. The six `kept-*.pdf` fixtures fail on
            main and pass now (AC-4), and fail the check with the prune skipped
            (AC-6). Never "untouched", which reads as harmless (the review on a
            fresh model, 2026-11-15). */}
        <p>
          Under each removed item it also blanks the pictures MuPDF reports there, over an
          area reaching a little past the item’s edges, and small drawn marks lying wholly
          inside that area, such as an underline, can go with it. Ink of a scanned page
          lying further out than that can stay visible. The check fails any file holding a
          figure or picture that no page’s drawing instructions reach, directly or through
          what they use. So the original copy of a figure or picture it redacts can stay
          only where a page’s instructions still reach it, such as on another page where
          you ticked nothing.
        </p>
        {/* Spec 0004, INV-5 (every setting written out), its *Decision*
            bullet "Redaction settings are explicit at the call site", whose
            line "All twelve arguments are written out" gives the reason, INV-13
            and AC-13. INV-13 is about the content stream, so the line says
            drawing instructions: the box pass adds to the page through
            MuPDF. "Every setting" is INV-5, all four arguments written at each
            call in `src/engine/passes.ts`. "Never edits" names a step that
            does not exist (INV-13). "Stops the run" is the self check: a
            ticked character still on a page, as the check reads it, fails it
            (AC-13). */}
        <p>
          MuPDF does the removing, with every setting spelled out rather than left to its
          defaults, so a change in the engine’s defaults cannot quietly change what is
          removed. RedactNest never edits a page’s drawing instructions itself, and a
          ticked item MuPDF cannot remove stops the run.
        </p>
      </section>

      <section>
        <SectionHeading sections={SECURITY_SECTIONS} name="theCheck" />
        {/* Spec 0004, INV-2 and AC-13 (three parts: the text of every page,
            the pictures under each target, the file's structure). This is the
            gate itself: every file passes it or does not leave. */}
        <p>
          Before you get a file, RedactNest opens the new file again, from the exact bytes
          you will download, and checks three things:
        </p>
        <ul>
          {/* Spec 0004, INV-2 and AC-13; spec 0006, AC-16 (a character wholly
              inside the visible area stays where it was, one crossing its edge
              may go or stay) and AC-17 (none centred outside survives). The
              check compares against the page after the trim, so "wholly". It
              skips whitespace, so "spaces aside". It counts a character as
              ticked by where it lies (inside a ticked item, on its line), not
              by which row held it, and fails on any character under a box
              (spec 0004, INV-10), so "lying in an item you ticked". Every
              "every" and "none" here is the check's own rule. It reads only
              text the page holds as text, so "selectable": a scan's words are
              a picture, and its ink beside a ticked item can be blanked with
              the item (spec 0004's *Decision* bullet "Padded area"; spec 0019,
              AC-14, as built, measured 2026-11-15 on the fixture script's
              Tesseract style scan with its lines 14.4 and 13 pt apart, where
              ink of the line above went and the run passed), and a picture's
              part beyond the visible edge can stay (spec 0006, AC-15). The
              blanking line and the Pages list say both. */}
          <li>
            Selectable text, spaces aside: for each page’s visible area, every character
            wholly inside it is still there, in its place, except those lying in an item
            you ticked, and none lying in one is left. Outside the visible area, none is
            left at all, and a character crossing the page’s edge can go with what lies
            outside it. It reads the pages twice, the second time ignoring replacement
            text (the words a copy gives instead of what is drawn).
          </li>
          {/* Spec 0004, AC-13 (a picture it cannot decode counts as not blank)
              and INV-15, and its *Security model* bullet "The pixel check sees
              the images structured text reports". */}
          <li>
            Pictures: the pictures the check sees under each removed item are blank there,
            and a picture it cannot decode counts as not blank. A picture drawn only as a
            repeating pattern, or used only as a soft mask (to fade or shape something
            else), can escape both the blanking and this check.
          </li>
          {/* Spec 0019, AC-1, AC-2, AC-5 and AC-14; spec 0004, AC-13 and INV-3.
              What the check does, then one "can" line, so no absolute rests on
              anything but the structure check's own rules, which every file
              passes or does not leave. "A single version" is the version
              count. "Follows the file from its starting point" is the walk
              from the trailer's `/Root`; "any object is left unreached" is
              reachability, over every numbered object. "Any attached file" is
              an embedded file stream, a file specification or a dictionary
              holding `/EF`, anywhere, reached or not. "An entry that is not on
              the fixed list for its kind" is the role lists (`ROLES`, with
              `CATALOG_KEYS`, `PAGE_KEYS` and `TRAILER_KEYS`), at any depth;
              "such as entries a program adds" is one kind of such an entry,
              held on `tests/fixtures/kept-program-keys.pdf` (AC-4), never a
              claim that every entry a program adds is off the lists. "Almost
              every entry on those lists": a role's list is what MuPDF needs
              to draw it, less every key that carries data (*Role table*), but
              the lists also keep the catalog's `/Lang` when it reads as a
              language tag and holds nothing ticked (spec 0021), a property
              list's `/ActualText` and `/MCID`, and a resource dictionary's
              `/Properties` and `/ProcSet`, which no page needs to draw. The
              "can" line is spec 0019's *Security model* row on spec 0004 and
              its *Consequences* bullet "The names and numbers on listed keys
              leave as written": the walk holds keys and strings to lists, and
              no name. Measured 2026-11-15 (the verify, run again by /debug on
              9a7e999) on a document built in a scratch test, nothing ticked,
              the check passing: the names a file gives its fonts, pictures,
              graphics states, colour spaces and property lists in a page's
              resources, a Type 3 font's glyph names, a spot colour's name and
              a font's `/BaseFont` all stayed as written. As built after the
              verify: "every object in it, and every key on each, comes from a
              fixed list ... Anything else ... fails the check" read as though
              those names were held too. "Can stay", never "stay": the open
              steps verify (2026-11-15) measured a name going with what it
              named, on documents built in a scratch test (a font entry no
              drawing uses, a font whose only text is ticked, a picture wholly
              under a ticked value), so the limit is a "can" line as spec
              0018's AC-5 writes one. The "can" line spec 0018 kept here
              for hidden data is gone: each measurement behind it (spec 0018,
              items 13, 15 and 17) is now a `kept-*.pdf` fixture that fails on
              main, passes now and fails the check with the prune skipped
              (spec 0019, AC-4, AC-6). */}
          <li>
            Structure: the file holds a single version. The check follows the file from
            its starting point, and fails it if any object is left unreached, if any
            attached file is in it, or if an object holds an entry that is not on the
            fixed list for its kind (a font, a picture, a colour and so on), such as
            entries a program adds to the file’s objects for its own use. Almost every
            entry on those lists is one a page needs to draw. Names a file chooses, such
            as those it gives its fonts, pictures and colours, are held to no list: they
            can stay as written, and can carry words.
          </li>
        </ul>
        {/* Spec 0004, AC-14 (no output, one kind); spec 0007, AC-16 (each
            kind's words, so the reason is plain). "No file, only a plain
            reason" is that gate: a failed check returns no bytes (INV-2). */}
        <p>
          If any part fails, you get no file, only a plain reason. RedactNest stops rather
          than hand you a file the check could not vouch for.
        </p>
      </section>

      <section>
        <SectionHeading sections={SECURITY_SECTIONS} name="hiddenData" />
        {/* The band linked, not restated (spec 0018, AC-6): a plain pointer
            that says only that the home page lists the kinds, with no claim
            of its own. What the check does is said once, in the structure item
            under The check on every file, so the pointer never says "looks
            for" (the review on a fresh model, 2026-11-15). Never "strips": an
            attachment a kept object points to stays while it is reported
            stripped (the eighth verify, 2026-11-15, measured on
            `tests/fixtures/metadata.pdf`); nor "where the PDF format keeps
            it", "whenever a file carries it" or "from the file's own
            structure" (the seventh verify). */}
        <p>
          The home page lists the <a href={HOME_BAND}>kinds of hidden data</a>.
        </p>
        {/* Spec 0025, AC-1, AC-2, AC-3, AC-4 and AC-8, its AC-11 words. The
            first sentence's absolute rests on the self check, a gate every
            file passes: it fails any output whose JPEG or JPEG 2000 picture,
            one the reader takes apart, still holds a part off the kept lists
            (AC-8). The limit is stated by kind, never by exact condition
            (spec 0018, AC-5): a picture written inline or under a chain of
            filters (AC-1), and every container the reader leaves as stored
            (AC-4), keeps its stored bytes. The profile stays when the
            dictionary names no colour space, and a JPEG 2000 colour
            specification is kept whole (AC-2, AC-3). */}
        <p>
          For each JPEG and JPEG 2000 picture it can take apart, RedactNest keeps only the
          parts on a fixed list chosen for drawing it, and the check fails any file in
          which such a picture still holds a part it would drop. Details stored inside a
          picture’s own data, such as a photo’s camera details, location, captions and
          comments, can stay in a picture it leaves as stored, such as one written inside
          a page’s drawing instructions, one stored under more than one kind of
          compression, or any other picture stored or laid out in a way it does not safely
          take apart. A colour profile the picture needs to draw its colours stays.
        </p>
        {/* Spec 0019, AC-1, AC-5 and AC-14; spec 0004, AC-7, its *Feature
            design* sentence "Stripped and never reported", and its
            *Consequences* bullet "The output is plainer than the source, by
            design". "Strips" sits behind the self check's structure part,
            which every file passes, wherever in the file each was reached
            from: the identifier by `TRAILER_KEYS`; page labels, viewer
            preferences and an opening action by `CATALOG_KEYS`; other
            automatic actions by the role lists, since no role keeps `/A` or
            `/AA`, and by `PAGE_KEYS`; links by `PAGE_KEYS`, since no page
            keeps `/Annots`; and tags by `CATALOG_KEYS` (no structure tree) and
            the role lists (no `/StructParent` or `/StructParents`). "Does not
            report these four" names a step that does not exist:
            `SANITIZED_KINDS` has no kind for any of them (`takeInventory`'s
            header in `src/engine/inventory.ts`,
            `tests/unit/redaction-inventory.test.ts`). Links and tags are left
            out of that clause, since they are reported, as `annotations` and
            as `accessibility-tags` (the review on a fresh model, 2026-11-15).
            Entries a program adds for its own use are named once, in the
            structure item above (spec 0018, AC-5, said once). */}
        <p>
          That list leaves some things out. RedactNest also strips the file’s identifier,
          page labels, viewer preferences and automatic actions that are not scripts, and
          does not report these four. Links and accessibility tags are stripped too, so
          links in the cleaned copy no longer work and screen readers read it less well.
        </p>

        <h3>Notes and attachments</h3>
        {/* Spec 0018, AC-6: the band's note says how comments and form fields
            are flattened and what goes with them (a note's hidden text and any
            attached file, held by spec 0019's structure check, AC-5), so the
            pointer names that subject and never the fact, and this paragraph
            adds only what is its own. "Taken off the page" sits behind the self
            check's structure part, which every file passes: no page keeps
            `/Annots` (`PAGE_KEYS`), and no object the walk from the catalog
            does not reach is left (spec 0019, AC-5), held on
            `tests/fixtures/kept-annotations.pdf`, where a font points at the
            page's annotations (AC-4). "Can keep" is the measurement spec 0018's
            AC-7 records (`tests/fixtures/metadata.pdf`, 2026-11-14, a run with
            nothing ticked: both icons still drawn); one fixture measured, so
            the icon is a "can" line. As built: spec 0019's AC-14 gave "with what
            it held, the note's text or the attached file", which restated the
            band's note. */}
        <p>
          The home page notes{" "}
          <a href={HOME_BAND}>
            how comments and form fields are flattened, and what goes with them
          </a>
          . A sticky note or a file attachment is taken off the page, though one that
          shows as an icon can keep that icon as a mark on the page.
        </p>

        <h3>Passwords and fonts</h3>
        <ul>
          {/* Spec 0004, AC-10 (a file with an owner password is redacted, the
              output unencrypted with no permission restrictions), and its
              *Security model* bullet "Owner password restrictions are removed
              on purpose". "Not refused for that" names a step that does not
              exist: the open refuses only a file that needs a password to open
              (`src/engine/open.ts`). "No restriction" sits behind the self
              check, which fails an output whose trailer holds `/Encrypt`
              (AC-13). */}
          <li>
            A file that opens without a password but restricts what you can do with it is
            not refused for that, and the cleaned copy carries no restriction. That is on
            purpose: you already hold the content, and the restriction protects nothing
            from you.
          </li>
          {/* Spec 0004's *Security model* bullet "Embedded fonts keep the shapes
              of removed characters" (an inventory of which characters existed,
              and in some files part of the order they first appeared in, as
              feature 30 reworded it on 2026-11-18). This line says nothing
              about order, so it promises no more than that bullet. */}
          <li>
            A font in the file can still hold the shapes of characters that were removed.
            That can tell someone which characters the document used.
          </li>
        </ul>
      </section>

      <section>
        {/* Spec 0019, AC-14: the heading reads "What it looks for", since
            "finds" with no "can" would claim every value is found. Its key
            stays, so `sectionId` keeps its `id` `what-it-finds` and a link
            anyone shared to it still lands. */}
        <SectionHeading sections={SECURITY_SECTIONS} name="whatItFinds" />
        {/* Spec 0005, AC-14 (names and addresses not looked for: no such
            detector exists, a step that does not exist); spec 0017, AC-1 (the
            custom terms panel). That terms come with Pro is said once, under
            Plans. */}
        <p>
          RedactNest looks for the{" "}
          <a href={HOME_BAND}>kinds of detail the home page lists</a>. It does not look
          for names or postal addresses, and you can add those as custom terms.
        </p>
        {/* Spec 0005, AC-8 (a match the find step can tell the engine would
            refuse starts unticked and cannot be ticked), AC-10 and AC-13. That
            a row you can tick can still stop the run (spec 0005, AC-6) is said
            once, under When it stops instead. "Any row except" names a step
            that does not exist: the session refuses a tick only on a blocked
            match (`tick-toggled` and `ticks-set` in `src/lib/session.ts`). The rows hold still
            while a run works (spec 0007, AC-7's rule for select all, which the
            checklist applies to every row), so "while no run is under
            way". */}
        <p>
          Each find is a row with a box. A row’s starting tick is a suggestion. While no
          run is under way, you can tick or untick any row except one RedactNest can tell,
          while reading, that it cannot remove safely.
        </p>

        <h3>Custom terms</h3>
        {/* Spec 0017, AC-29 and INV-5 (no pattern is built from a term, so a
            term is plain words: "never" names a step that does not exist), AC-7 (case and accents folded) and AC-8
            (spacing and line breaks match one space); C3 linked, not
            restated. */}
        <p>
          A custom term is plain words, never a pattern or a wildcard. It matches its
          words through many differences of writing, such as case, accents, spacing and
          line breaks, but not all. What happens to the terms you type is in{" "}
          <a href={privacy("yourDocuments")}>{PRIVACY_SECTIONS.yourDocuments}</a>.
        </p>
      </section>

      <section>
        <SectionHeading sections={SECURITY_SECTIONS} name="whatItCanMiss" />
        {/* Spec 0005's *Consequences* bullet "Rule based detection misses
            whatever does not look like its pattern". Each line below says what
            can be missed. */}
        <p>
          RedactNest goes by what the text looks like; it does not understand the
          document.
        </p>
        <ul>
          {/* Spec 0005, AC-4 (other wraps not found, no match across text
              blocks), and its *Consequences* bullet "A value wrapped mid word
              or at a hyphen is missed" (an email wrapped at a dot lists only
              the part after the break). For a term: spec 0017, AC-8 (an exact
              match is the folded term equal to the folded page, only a run of
              whitespace or a break standing for a space) and AC-11 (the spaced
              reading removes only separators), so other text between a term's
              parts in reading order keeps them apart on one page; AC-33 (text
              drawn between the parts keeps them apart across a page break) and
              its *Consequences* bullet "Known misses, recorded". A term is read
              across line and block breaks (AC-9), so only text between is
              named for it: measured on `tests/fixtures/detect-wraps.pdf`, a
              term split across its two columns is matched (the sixth verify,
              2026-11-15). */}
          <li>
            A value broken up across lines, columns, table cells or pages can be missed,
            or found only in part. A term with other text between its parts, on one page
            or across pages, can be missed.
          </li>
          {/* Spec 0005, AC-20, AC-21 and AC-23; spec 0014, AC-3 (a plain digit
              glued after a date, listed as an unticked phone row); spec 0017,
              AC-10, and its *Consequences* bullet "Known misses, recorded" (an
              all capitals word glued to the next). */}
          <li>
            One joined to other letters, digits or words can be missed, found only in
            part, or listed unticked.
          </li>
          {/* Spec 0005, AC-2 and AC-19, and its *Consequences* bullet "Rule based
              detection misses whatever does not look like its pattern" (another
              region's national number, a non English month) and its bullet "A
              phone number written in decimal digits other than ASCII `0` to `9`
              is found only when it is written with a `+`" (another script);
              spec 0015's *Consequences* bullet "Still missed" (number
              words). */}
          <li>
            One written in a format, language or script RedactNest does not read, such as
            a phone number in another country’s own format, or a date written in words or
            with its month in another language, can be missed.
          </li>
          {/* Spec 0005's *Consequences* bullets "Reading cards out of a longer
              run lists false cards" and "An IBAN glued at its end can be read out
              of a longer code" (checks passing by chance), and "Two cards side by
              side on one run can share one row". */}
          <li>
            Something that is not sensitive can be listed, and two card numbers side by
            side can share one row, so they stay or go together.
          </li>
        </ul>
        {/* Spec 0018, AC-5 (look over the document); the terms' Checking the
            result is your job linked, not restated. */}
        <p>
          So look over the whole document before you share it, not only what was found and
          ticked (see the terms’{" "}
          <a href={terms("checkingTheResult")}>{TERMS_SECTIONS.checkingTheResult}</a>).
        </p>
      </section>

      <section>
        <SectionHeading sections={SECURITY_SECTIONS} name="pagesItCannotRead" />
        {/* Spec 0004's *Security model* bullet "Text drawn as vector outlines,
            or shown only as pixels". "Does not read" names a step that does
            not exist: RedactNest has no text recognition. */}
        <p>
          RedactNest does not read words that exist only as a picture, so it cannot find
          them.
        </p>
        {/* Spec 0006, INV-9, and its *Consequences* bullet "The heuristic
            findings will misfire sometimes" (each errs toward saying too much;
            the small print is its 0.5 pt legal line). */}
        <p>
          RedactNest’s page warnings rely on rules of thumb, so they can miss a page, and
          can warn about one that is fine, such as a page with a brochure photo or a line
          of very small print.
        </p>
        {/* Spec 0018, AC-7 (the Pages line: one list of what can stay or be
            misjudged). Each item below names its own source. */}
        <p>Some things can stay in the file, or be misjudged:</p>
        <ul>
          {/* Spec 0008, AC-1 and AC-9. */}
          <li>
            When a scan carries text from recognition (OCR) run by another tool,
            RedactNest can treat the picture as read and work from that text alone, so
            words the recognition missed or misread can stay in the picture.
          </li>
          {/* Spec 0010, AC-7, and its *Decision* bullets "MRC pieces and a photo
              pasted before OCR are recorded limits" and "Dense vertical OCR is a
              recorded limit". */}
          <li>
            It can name a scan as a picture it cannot read although recognised text lies
            over it.
          </li>
          {/* Spec 0006, AC-15. */}
          <li>
            The part of a picture beyond the page’s visible edge can stay in the file.
          </li>
          {/* Spec 0006, AC-7. */}
          <li>Text a clip hides completely can stay in the file without a row.</li>
          {/* Spec 0006, AC-14. */}
          <li>Drawings outside the visible area can stay in the file.</li>
          {/* Spec 0019, AC-9, AC-10 and AC-14. "Can stay" is AC-10's pin on
              `tests/fixtures/marked-descriptions.pdf`: a run keeps the `/Alt`
              around a ticked value and the `/ActualText` around a shape.
              "Looks for them" is the scan at open over every drawing stream
              the walk names for each page (`src/engine/marked.ts`), and "warns
              about each page where it finds some" sits behind `FINDING_TONE`,
              a record over every finding in `src/lib/page-findings.ts` that
              gives `marked-descriptions` the warning tone and its line. As
              built: never "any page that may have them", since the scan counts
              a description only when it is written as a string (AC-9), so one
              written another way can stay with no warning. */}
          <li>
            Descriptions written into a page, such as alternate text for screen readers,
            can stay in the file, even around text you tick. RedactNest looks for them and
            warns about each page where it finds some.
          </li>
        </ul>

        <h3>Fake redactions in files you receive</h3>
        {/* Spec 0006, AC-6 (text under a cover), AC-7 (text a viewer does not
            show) and INV-9 (the search can miss). "When it finds some, it warns
            you" sits behind two records over every finding in
            `src/lib/page-findings.ts` (`FINDING_TONE` and the finding lines):
            both findings are warnings with words of their own, a finding
            without its line fails `pnpm typecheck`, and both lines say the
            text is still in the file. */}
        <p>
          RedactNest looks for text under a box or picture drawn over it, and for text you
          cannot see, such as text the same colour as the page. When it finds some, it
          warns you that the text is still in the file. This search can miss hidden text,
          so a file you received can still hold words that look covered, with no warning.
        </p>
      </section>

      <section>
        <SectionHeading sections={SECURITY_SECTIONS} name="whenItStops" />
        {/* Spec 0004, AC-1 to AC-3, with spec 0007, AC-16 (the `corrupt`
            kind's words: the file may be damaged); spec 0007, AC-17 (a file
            that needs a password is refused, and the page never asks for one);
            spec 0006, AC-10 (no page it can read). Each is a refusal the engine
            makes on every file it judges that way, in the open's fixed order
            (`src/engine/open.ts`). "Never its name" names a step that does not
            exist: the name is never consulted (spec 0004, INV-4). */}
        <p>
          At open, RedactNest refuses, among others, a file that is not a PDF (judged by
          its contents, never its name), one too damaged to open, one that needs a
          password (RedactNest does not take passwords), one with layers a viewer can
          switch on and off, and a file in which it finds no page it can read.
        </p>
        {/* Spec 0004, AC-26 to AC-29; spec 0005, AC-8. That the row cannot be
            ticked is said once, under What it looks for. "The row says" sits behind
            `BLOCKED_REASON_TEXT`, a record over every reason a match is
            blocked for, each line ending "will stay in the file". */}
        <p>
          Some items cannot be removed safely, such as text set at an angle or inside
          replacement text. Where RedactNest can tell while reading, the row says the item
          will stay in the file.
        </p>
        {/* Spec 0007, AC-14 (a refused run keeps every tick, with its reason
            and no output); spec 0005, AC-6 (the self check can still refuse a
            run of rows that could be ticked); spec 0004, AC-13 and AC-26, and
            its *Security model* bullets "A document with a text object that is
            positioned with `Td`" (some files stop every run) and "A text
            watermark that crosses a target" (a stop met only while
            removing). "No file" is spec 0004, AC-14, on every failed run. "Your
            ticks are kept" is the session's `failed` edge out of a run, which
            every refused run takes (spec 0007, AC-14 and INV-1). A worker lost
            during a run is not a refusal and its ticks do not survive it
            (AC-14's last sentence), so the last line says so. The review starts
            over only on the lost state's Try again (`retry` in
            `src/lib/session.ts`, which reopens at `opening` with no ticks and
            no matches), never by itself (the sixth verify, 2026-11-15). */}
        <p>
          Otherwise the run stops with a plain reason and no file, and your ticks are
          kept: a row you could tick can still stop the run, for something RedactNest
          meets only while removing. Some files stop every run. A run can also end because
          the engine itself was lost. The review then starts over, without your ticks,
          when you press Try again.
        </p>
      </section>

      <section>
        <SectionHeading sections={SECURITY_SECTIONS} name="plans" />
        {/* C5, linked, not restated. */}
        <p>
          How the tool page learns which plan applies to you, and what that question
          carries, is in{" "}
          <a href={privacy("yourDocuments")}>{PRIVACY_SECTIONS.yourDocuments}</a>.
        </p>
        {/* Spec 0012, AC-13 (Pro's longer documents) and INV-8 as spec 0017's
            AC-26 amends it (only what Pro does today, custom terms among it, so
            no support is promised); spec 0017, INV-2 (terms honesty based, like
            the cap); spec 0001's *Consequences* bullet "The paywall is not
            enforceable" (client side code and published source); spec 0012's
            *Consequences* bullet "The paywall stays unenforceable" (not a
            lock). */}
        <p>
          The page limit relies on honesty. It is applied in your own browser, by code
          anyone can read, so someone determined could lift it. Pro gives you longer
          documents and custom terms, not a lock, and custom terms rely on honesty in the
          same way.
        </p>
      </section>

      <section>
        <SectionHeading sections={SECURITY_SECTIONS} name="logsAndCounts" />
        {/* Spec 0002's *Security model* bullet "Audit logging, stated
            plainly". "No record" sits behind three gates: the tool page's
            content security policy (`connect-src 'self'`), no endpoint of ours
            that takes document data (spec 0002, AC-3 as C5 amends it), and
            every log, count and error payload typed as kinds and numbers with
            no free string (spec 0002, INV-4, held by
            `tests/unit/loggable.test.ts`). */}
        <p>
          On purpose, there is no record of your document or its words, because such a
          record would recreate the very exposure RedactNest exists to remove.
        </p>
        {/* Spec 0004, AC-24 (never reaches the console), and its *Decision*
            bullet "MuPDF's log is silenced once, right after the engine loads"
            (its warnings can quote document detail); C8 and C10 linked, not
            restated. "Thrown away" is the callback `silenceEngineLog` installs
            on every engine load, before a document is opened. */}
        <p>
          MuPDF’s own messages, which can quote a document, are thrown away inside the
          worker as the engine loads. Whether our own code writes a log is in{" "}
          <a href={privacy("whatWeDoNotDo")}>{PRIVACY_SECTIONS.whatWeDoNotDo}</a>, and
          what our host keeps is in{" "}
          <a href={privacy("whatWeReceive")}>{PRIVACY_SECTIONS.whatWeReceive}</a>.
        </p>
        {/* C7 (the only outside script) and C14 to C16, linked, not
            restated. */}
        <p>
          What we count, what a failure report holds and what neither ever holds is in{" "}
          <a href={privacy("countsAndReports")}>{PRIVACY_SECTIONS.countsAndReports}</a>,
          and which outside scripts run on our pages is in{" "}
          <a href={privacy("whatWeDoNotDo")}>{PRIVACY_SECTIONS.whatWeDoNotDo}</a>.
        </p>
      </section>

      <section>
        <SectionHeading sections={SECURITY_SECTIONS} name="checkIt" />
        {/* Spec 0009, AC-1 and AC-4. "Every page": the root layout draws the
            footer on every route (`src/app/layout.tsx`), and a build whose
            link is not the built version's fails (AC-4 to AC-6). */}
        <p>
          The foot of every page links to the source code for the version you are using.
        </p>
        {/* Spec 0002, AC-3 as C5 amends it, and spec 0004, AC-21 (what the
            tool page asks our server); C1 and C5 linked. Developer tools come
            first, because requests made as the page loads are listed only if
            the panel is already open. "Every request" is what the browser's
            own panel does, not a claim about RedactNest. */}
        <p>
          Your browser can show you the rest. Open its developer tools, then load the tool
          page and redact a file, and the network panel lists every request the page
          sends, so you can check what{" "}
          <a href={privacy("yourDocuments")}>{PRIVACY_SECTIONS.yourDocuments}</a> says.
        </p>
        {/* Spec 0011, AC-16. */}
        <p>
          If you find RedactNest doing something this page says it does not, please write
          to <ContactLink />.
        </p>
      </section>

      <section>
        <SectionHeading sections={SECURITY_SECTIONS} name="changes" />
        {/* Spec 0011, AC-2, which this page takes through spec 0018, AC-3. */}
        <p>
          When we change this page, we update the date at the top and add a line below
          saying what changed.
        </p>
        <ChangeList changes={SECURITY_CHANGES} />
      </section>
    </LegalPage>
  );
}
