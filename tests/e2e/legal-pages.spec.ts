import { resolve } from "node:path";

import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

import {
  PRIVACY_SECTIONS,
  SECURITY_SECTIONS,
  TERMS_SECTIONS,
} from "../../src/lib/policy-sections";

/**
 * The privacy policy and the terms of service, in a real browser. Spec 0011, AC-1
 * to AC-5, AC-18 and AC-19. The security page shares their frame and joins
 * every check they share (spec 0018, AC-1, AC-3, AC-4, AC-9 and AC-10).
 *
 * The component tests render both pages without styles or layout. These prove
 * what only a browser can: the shell and the metadata as Next.js serves them,
 * the footer's Legal nav on every page with real target sizes, the line under
 * the drop zone on `/tool`, axe with styles applied, reflow at 320 pixels and
 * at 200% text, and the leave warning through the footer's links.
 */

const PAGES = [
  {
    path: "/privacy",
    title: "Privacy policy",
    sections: Object.values(PRIVACY_SECTIONS),
  },
  {
    path: "/terms",
    title: "Terms of service",
    sections: Object.values(TERMS_SECTIONS),
  },
  {
    path: "/security",
    title: "Security",
    sections: Object.values(SECURITY_SECTIONS),
  },
] as const;

const EVERY_ROUTE = ["/", "/tool", "/privacy", "/terms", "/security"] as const;

/** Spec 0003, AC-18: the rule tags this product commits to. */
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** One address and one number, both found and ticked by default. */
const TEXT_PAGE = resolve("tests/fixtures/text-page.pdf");
const PHONE = "020 7946 0958";

const NOTICE =
  "By choosing a PDF you agree to the Terms of service. The Privacy policy explains what happens to your data.";

async function expectNoAxeViolations(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();

  expect(
    violations,
    violations
      .map(
        (violation) =>
          `${violation.id}: ${violation.help}\n${violation.nodes
            .map((node) => `  ${node.target.join(" ")}`)
            .join("\n")}`,
      )
      .join("\n"),
  ).toEqual([]);
}

/** Nothing scrolls sideways, which is what WCAG 1.4.10 asks at 320px. */
async function expectNoHorizontalScroll(page: Page): Promise<void> {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
}

/** At least 24 by 24 CSS pixels (WCAG 2.5.8). */
async function expectTarget(link: Locator): Promise<void> {
  const box = await link.boundingBox();
  expect(box?.width, "narrower than 24px").toBeGreaterThanOrEqual(24);
  expect(box?.height, "shorter than 24px").toBeGreaterThanOrEqual(24);
}

/** The ring from the global `:focus-visible` rule, as the browser drew it. */
async function expectFocusRing(target: Locator): Promise<void> {
  const ring = await target.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      ringed: element.matches(":focus-visible"),
      style: style.outlineStyle,
      width: style.outlineWidth,
      offset: style.outlineOffset,
    };
  });
  expect(ring).toEqual({ ringed: true, style: "solid", width: "2px", offset: "2px" });
}

for (const { path, title, sections } of PAGES) {
  test.describe(`${path}`, () => {
    /** covers: AC-1, AC-3 */
    test("has the shell, one h1, and the outline's h2 sections in order", async ({
      page,
    }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);

      await expect(page).toHaveTitle(`${title} · RedactNest`);
      await expect(page.getByRole("banner")).toHaveCount(1);
      await expect(page.getByRole("contentinfo")).toHaveCount(1);
      await expect(page.locator("main")).toHaveAttribute("id", "main");
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
      await expect(page.locator("main h2")).toHaveText([...sections]);

      // The way into the tool is a real page load (spec 0003, INV-10).
      const button = page.getByRole("banner").getByRole("link", { name: "Try it free" });
      await expect(button).toHaveAttribute("href", "/tool");
    });

    /** covers: AC-3. Its own description, and nothing asking to stay unindexed. */
    /**
     * Spec 0013, AC-25. The On this page list: the sections in order, each
     * link landing on its heading, beside a text column no wider than 44rem
     * from lg, and above it below.
     */
    test("lists its sections under On this page, beside the text from lg", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto(path);

      const nav = page.getByRole("navigation", { name: "On this page" });
      const links = nav.getByRole("link");
      await expect(links).toHaveText([...sections]);
      for (const link of await links.all()) {
        const href = (await link.getAttribute("href")) ?? "";
        await expect(page.locator(`main h2${href}`)).toHaveText(
          (await link.textContent()) ?? "",
        );
      }

      const text = page
        .locator("main h2")
        .first()
        .locator("xpath=ancestor::div[contains(@class, 'max-w-narrow')][1]");
      const column = await text.boundingBox();
      expect(column?.width ?? Infinity).toBeLessThanOrEqual(44 * 16);
      const list = await nav.boundingBox();
      expect((list?.x ?? 0) + (list?.width ?? 0)).toBeLessThanOrEqual(column?.x ?? 0);

      await links.last().click();
      await expect(page).toHaveURL(
        new RegExp(`${(await links.last().getAttribute("href")) ?? ""}$`),
      );
      await expect(page.locator("main h2").last()).toBeInViewport();
    });

    test("puts On this page above the text below lg", async ({ page }) => {
      await page.setViewportSize({ width: 768, height: 900 });
      await page.goto(path);

      const list = await page
        .getByRole("navigation", { name: "On this page" })
        .boundingBox();
      const first = await page.locator("main h2").first().boundingBox();
      expect((list?.y ?? 0) + (list?.height ?? 0)).toBeLessThanOrEqual(first?.y ?? 0);
    });

    /**
     * Spec 0013, AC-25. From lg the list stays in view while the text scrolls,
     * 1.5rem from the top, in its own column; on a short window it scrolls
     * inside itself, with room for every focus ring. Below lg, and at 200%
     * text, it scrolls away with the page.
     */
    test("keeps On this page in view from lg as the text scrolls", async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto(path);
      const nav = page.getByRole("navigation", { name: "On this page" });
      const style = () =>
        nav.evaluate((element) => {
          const computed = getComputedStyle(element);
          return {
            position: computed.position,
            top: computed.top,
            maxHeight: computed.maxHeight,
            overflowY: computed.overflowY,
          };
        });

      expect(await style()).toEqual({
        position: "sticky",
        top: "24px",
        maxHeight: `${800 - 48}px`,
        overflowY: "auto",
      });

      // A heading mid page, where the list is stuck. At the very end of a long
      // page its column ends and the list rides up with it, as sticky does, so
      // the last heading measures the page's length, not the sticking: the
      // footer gaining a link row (spec 0018, AC-2) moved that by 14 pixels on
      // the privacy policy.
      const headings = page.locator("main h2");
      const middle = headings.nth(Math.floor((await headings.count()) / 2));
      await middle.evaluate((heading) => {
        heading.scrollIntoView({ behavior: "instant", block: "start" });
      });
      const stuck = await nav.boundingBox();
      expect(stuck?.y).toBeCloseTo(24, 0);
      // Beside the text, never over it.
      const column = await middle.boundingBox();
      expect((stuck?.x ?? 0) + (stuck?.width ?? 0)).toBeLessThanOrEqual(column?.x ?? 0);

      // At the very end it is still wholly in view.
      await headings.last().evaluate((heading) => {
        heading.scrollIntoView({ behavior: "instant", block: "start" });
      });
      expect((await nav.boundingBox())?.y ?? -1).toBeGreaterThanOrEqual(0);

      await page.setViewportSize({ width: 900, height: 800 });
      expect((await style()).position).toBe("static");

      // 200% text in the same window: one column, the list above the text.
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      expect((await style()).position).toBe("static");
      const list = await nav.boundingBox();
      const first = await page.locator("main h2").first().boundingBox();
      expect((list?.y ?? 0) + (list?.height ?? 0)).toBeLessThanOrEqual(first?.y ?? 0);
    });

    /**
     * Spec 0013, AC-25, since the footer grew to six guides (spec 0024,
     * feature 38). At the page's end the footer pushes the list up: the list
     * uses all the room above the footer, so it rides no higher than it must,
     * and never lies over the footer. The window is short enough that the
     * footer always pushes it, whatever the page's section count.
     */
    test("rests On this page on the footer's edge at the page's end, never over it", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1280, height: 600 });
      await page.goto(path);
      await page.evaluate(() =>
        window.scrollTo({
          top: document.documentElement.scrollHeight,
          behavior: "instant",
        }),
      );

      const nav = await page
        .getByRole("navigation", { name: "On this page" })
        .boundingBox();
      const footer = await page.getByRole("contentinfo").boundingBox();
      if (nav === null || footer === null) throw new Error("Nothing to measure");
      // Pushed up, or this would measure nothing.
      expect(nav.y).toBeLessThan(24);
      expect(Math.abs(footer.y - (nav.y + nav.height))).toBeLessThanOrEqual(1);
    });

    test("scrolls the list inside itself on a short window, clipping no focus ring", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1280, height: 300 });
      await page.goto(path);
      const nav = page.getByRole("navigation", { name: "On this page" });

      const overflows = await nav.evaluate(
        (element) => element.scrollHeight > element.clientHeight,
      );
      expect(overflows).toBe(true);

      const links = nav.getByRole("link");
      await links.first().focus();
      for (const link of await links.all()) {
        await expect(link).toBeFocused();
        // The ring is 2 pixels offset by 2, so 4 pixels round the link must
        // sit inside the list's scroll box.
        const clear = await link.evaluate((element) => {
          const box = element.getBoundingClientRect();
          const list = element.closest("nav")?.getBoundingClientRect();
          if (!list) return false;
          return (
            box.left - 4 >= list.left &&
            box.right + 4 <= list.right &&
            box.top - 4 >= list.top &&
            box.bottom + 4 <= list.bottom
          );
        });
        expect(clear, (await link.textContent()) ?? "").toBe(true);
        await page.keyboard.press("Tab");
      }
    });

    test("lands each heading 1.5rem below the top, and glides only without reduced motion", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(path);
      const behaviour = () =>
        page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior);

      // Reduced motion: the jump is instant, so the landing can be read at once.
      expect(await behaviour()).toBe("auto");
      const link = page
        .getByRole("navigation", { name: "On this page" })
        .getByRole("link")
        .nth(1);
      const href = (await link.getAttribute("href")) ?? "";
      await link.click();
      const heading = await page.locator(`main h2${href}`).boundingBox();
      expect(heading?.y).toBeCloseTo(24, 0);

      await page.emulateMedia({ reducedMotion: "no-preference" });
      expect(await behaviour()).toBe("smooth");
    });

    test("is indexable, with its own description", async ({ page }) => {
      await page.goto(path);

      await expect(page.locator('meta[name="description"]')).toHaveAttribute(
        "content",
        /\S/,
      );
      await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
    });

    /** covers: AC-2 */
    test("dates Last updated and every change in a machine readable time", async ({
      page,
    }) => {
      await page.goto(path);

      const updated = page.getByTestId("last-updated");
      await expect(updated).toHaveText(/^Last updated \d{1,2} [A-Z][a-z]+ \d{4}$/);
      const newest = await updated.locator("time").getAttribute("datetime");
      expect(newest).toMatch(/^\d{4}-\d{2}-\d{2}$/);

      const entries = page.getByTestId("changes").getByRole("listitem");
      await expect(entries.first().locator("time")).toHaveAttribute(
        "datetime",
        newest ?? "",
      );
      for (const entry of await entries.all()) {
        await expect(entry).toHaveText(/^\d{1,2} [A-Z][a-z]+ \d{4}: \S/);
      }
    });

    /** covers: AC-18 */
    test("axe reports nothing", async ({ page }) => {
      await page.goto(path);

      await expectNoAxeViolations(page);
    });

    /** covers: AC-18. h1, then h2 and h3, never skipping a level. */
    test("never skips a heading level", async ({ page }) => {
      await page.goto(path);

      const levels = await page
        .locator("h1, h2, h3, h4, h5, h6")
        .evaluateAll((headings) =>
          headings.map((heading) => Number(heading.tagName.slice(1))),
        );
      expect(levels[0]).toBe(1);
      for (const [index, level] of levels.entries()) {
        if (index > 0) expect(level).toBeLessThanOrEqual(levels[index - 1] + 1);
      }
    });

    /** covers: AC-18. Underlined, and ringed when a keyboard lands on each one. */
    test("underlines every link in the text, and rings each as Tab reaches it", async ({
      page,
    }) => {
      await page.goto(path);

      const links = await page.locator("main a").all();
      expect(links.length).toBeGreaterThan(0);
      for (const link of links) {
        expect(
          await link.evaluate((element) => getComputedStyle(element).textDecorationLine),
        ).toContain("underline");
      }

      // From the top of main, each Tab lands on the next link in the text,
      // so every link is proved reachable in reading order and ringed there,
      // the services list and the contact included.
      await page.locator("main").focus();
      for (const link of links) {
        await page.keyboard.press("Tab");
        await expect(link).toBeFocused();
        await expectFocusRing(link);
      }
    });

    /** covers: AC-18 */
    test("needs no sideways scroll at 320 CSS pixels", async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(path);

      await expectNoHorizontalScroll(page);
    });

    /** covers: AC-18. WCAG 1.4.4 at an ordinary desktop width. */
    test("clips nothing with the root font size doubled", async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto(path);
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });

      await expectNoHorizontalScroll(page);
    });

    /**
     * covers: AC-19, INV-6. No cap as a number, and no word for the source
     * repository. The terms' 12 months and US$100 are not limits on the visitor.
     */
    test("states no cap as a number and never mentions the repository", async ({
      page,
    }) => {
      await page.goto(path);
      const text = (await page.getByRole("main").textContent()) ?? "";

      expect(text).not.toMatch(/repositor|github|commit/i);
      expect(text).not.toMatch(/\d[\d,.]*\s*(pages?|MB|megabytes?)\b/i);
      expect(text).not.toMatch(/\b(pages?|MB)\s*\d/i);
    });
  });
}

/** AC-4. The footer's Legal nav, on every page, before the licence notice. */
test.describe("the footer's Legal nav", () => {
  for (const path of EVERY_ROUTE) {
    test(`is on ${path}, before the licence notice, with two plain links`, async ({
      page,
    }) => {
      await page.goto(path);
      const footer = page.getByRole("contentinfo");
      const nav = footer.getByRole("navigation", { name: "Legal" });

      const links = nav.getByRole("link");
      await expect(links).toHaveText(["Privacy policy", "Terms of service"]);
      await expect(links.nth(0)).toHaveAttribute("href", "/privacy");
      await expect(links.nth(1)).toHaveAttribute("href", "/terms");
      for (const link of await links.all()) {
        await expect(link).not.toHaveAttribute("target", /.*/);
        await expectTarget(link);
      }

      // The licence notice is still the footer's one paragraph, after the nav.
      await expect(footer.locator("p")).toHaveCount(1);
      const navFirst = await nav.evaluate((element) => {
        const notice = element.closest("footer")?.querySelector("p");
        return Boolean(
          notice &&
          element.compareDocumentPosition(notice) & Node.DOCUMENT_POSITION_FOLLOWING,
        );
      });
      expect(navFirst).toBe(true);
    });

    test(`wraps on ${path} at 320 CSS pixels with no sideways scroll`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(path);

      await expectNoHorizontalScroll(page);
      for (const link of await page.getByRole("contentinfo").getByRole("link").all()) {
        await expectTarget(link);
      }
    });
  }

  /** covers: AC-4. Following a footer link is a real page load, so it lands. */
  test("each link opens its page in the same tab", async ({ page }) => {
    for (const { title } of PAGES) {
      await page.goto("/");
      await page.getByRole("contentinfo").getByRole("link", { name: title }).click();
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
    }
  });

  /**
   * covers: AC-4. A plain link in the same tab is a real page load, so spec
   * 0007's leave warning still guards ticked work on `/tool`.
   */
  test("following the Privacy policy link from ticked work brings the leave warning", async ({
    page,
  }) => {
    await page.goto("/tool");
    await page.getByTestId("file-input").setInputFiles(TEXT_PAGE);
    // A 10 MB WebAssembly payload has to arrive and compile first.
    await expect(page.getByRole("checkbox", { name: PHONE })).toBeChecked({
      timeout: 60_000,
    });
    await page.getByRole("checkbox", { name: PHONE }).click();

    const asked: string[] = [];
    page.on("dialog", async (dialog) => {
      asked.push(dialog.type());
      await dialog.dismiss();
    });
    await page
      .getByRole("contentinfo")
      .getByRole("link", { name: "Privacy policy" })
      .click();

    await expect.poll(() => asked).toEqual(["beforeunload"]);
    await expect(page).toHaveURL(/\/tool$/);
    await expect(page.getByRole("checkbox", { name: PHONE })).not.toBeChecked();
  });

  /** covers: AC-4 */
  for (const path of ["/", "/tool"] as const) {
    test(`axe reports nothing on ${path} with the nav in place`, async ({ page }) => {
      await page.goto(path);

      await expectNoAxeViolations(page);
    });
  }
});

/**
 * Spec 0018, AC-6 and AC-8. What only a browser shows on the security page:
 * the drawing pairs and stacks by the room it has, its box keeps a colour of
 * its own in forced colours, and each link to another page's section lands on
 * a heading there.
 */
test.describe("the security page's drawing and links", () => {
  /** How many columns the drawing's panels take. */
  async function drawingColumns(page: Page): Promise<number> {
    return page
      .locator("main figure > div")
      .evaluate(
        (grid) =>
          getComputedStyle(grid).gridTemplateColumns.split(" ").filter(Boolean).length,
      );
  }

  test("pairs the panels at 1280 pixels, and stacks them at 200% text and at 320", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/security");
    expect(await drawingColumns(page)).toBe(2);

    await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
    expect(await drawingColumns(page)).toBe(1);
    await expectNoHorizontalScroll(page);

    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/security");
    expect(await drawingColumns(page)).toBe(1);
    await expectNoHorizontalScroll(page);
  });

  // `/black-box-redaction` draws the same figure (spec 0024, AC-13).
  for (const path of ["/security", "/black-box-redaction"]) {
    test(`keeps the box in a colour apart from its page in forced colours on ${path}`, async ({
      page,
    }) => {
      await page.emulateMedia({ forcedColors: "active", colorScheme: "dark" });
      await page.goto(path);

      const colours = await page
        .getByTestId("cover-box")
        .first()
        .evaluate((box) => ({
          box: getComputedStyle(box).color,
          page: getComputedStyle(box.closest("[data-testid='cover-drawing']") ?? box)
            .backgroundColor,
        }));
      expect(colours.box).not.toBe(colours.page);
      expect(colours.box).not.toBe("rgba(0, 0, 0, 0)");
    });
  }

  test("lands every link to another page's section on a heading there", async ({
    page,
  }) => {
    await page.goto("/security");
    const nav = page.getByRole("navigation", { name: "On this page" });
    const hrefs = await page.locator("main a[href*='#']").evaluateAll(
      (links, list) => {
        return links
          .filter((link) => !list || !list.contains(link))
          .map((link) => link.getAttribute("href") ?? "");
      },
      await nav.elementHandle(),
    );
    const targets = [...new Set(hrefs.filter((href) => !href.startsWith("#")))];
    expect(targets.length).toBeGreaterThan(0);

    for (const href of targets) {
      // A fresh document each time, as following the link from /security
      // gives. Two targets on one page in a row (What we do not do, then What
      // we receive) would otherwise be a same document hop, which a visitor
      // never makes from here.
      await page.goto("about:blank");
      await page.goto(href);
      const id = href.split("#")[1] ?? "";
      await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
      await expect(page.locator(`h2[id="${id}"]`), href).toBeInViewport();
    }
  });
});

/** AC-5. The line under the drop zone on `/tool`. */
test.describe("the terms notice on /tool", () => {
  test("reads in full under the drop zone, outside the live region, with two links", async ({
    page,
  }) => {
    await page.goto("/tool");
    const notice = page.getByTestId("terms-notice");

    await expect(notice).toHaveText(NOTICE);
    await expect(notice.getByRole("link")).toHaveText([
      "Terms of service",
      "Privacy policy",
    ]);
    await expect(notice.getByRole("link", { name: "Terms of service" })).toHaveAttribute(
      "href",
      "/terms",
    );
    await expect(notice.getByRole("link", { name: "Privacy policy" })).toHaveAttribute(
      "href",
      "/privacy",
    );
    for (const link of await notice.getByRole("link").all()) {
      await expect(link).not.toHaveAttribute("target", /.*/);
      await expectTarget(link);
    }

    const placed = await notice.evaluate((element) => ({
      afterZone:
        element.previousElementSibling?.getAttribute("data-testid") === "drop-area",
      inLiveRegion: element.closest("[aria-live]") !== null,
    }));
    expect(placed).toEqual({ afterZone: true, inLiveRegion: false });
  });

  /** covers: AC-5. Small text in the muted colour. */
  test("is small and muted", async ({ page }) => {
    await page.goto("/tool");

    const style = await page.getByTestId("terms-notice").evaluate((element) => ({
      size: getComputedStyle(element).fontSize,
      colour: getComputedStyle(element).color,
    }));
    expect(style.size).toBe("14px");
    // `ink-muted`, #52525b (spec 0026, AC-1).
    expect(style.colour).toBe("rgb(82, 82, 91)");
  });

  test("goes once the file bar replaces the drop zone", async ({ page }) => {
    await page.goto("/tool");
    await page.getByTestId("file-input").setInputFiles(TEXT_PAGE);

    await expect(page.getByTestId("file-bar")).toBeVisible();
    await expect(page.getByTestId("terms-notice")).toHaveCount(0);
  });
});

/**
 * Spec 0013, AC-25. Smooth scrolling is the legal pages' alone: every other
 * page jumps to an anchor as before, and `/tool`'s focus moves stay instant.
 */
test.describe("smooth scrolling elsewhere", () => {
  for (const path of ["/", "/tool", "/pricing"]) {
    test(`stays off on ${path}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.goto(path);

      expect(
        await page.evaluate(
          () => getComputedStyle(document.documentElement).scrollBehavior,
        ),
      ).toBe("auto");
      await expect(page.locator("main[data-smooth-scroll]")).toHaveCount(0);
    });
  }
});
