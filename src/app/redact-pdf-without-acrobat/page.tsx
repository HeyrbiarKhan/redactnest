import { SearchPage, searchPageMetadata } from "../search-page";

/**
 * `/redact-pdf-without-acrobat`, the search page for "redact PDF without
 * Acrobat Pro". Spec 0024, feature 38 (AC-18): one shared template over its
 * record in `src/lib/search-pages.ts`.
 *
 * Prerendered static (AC-1): no request time data, so it is built once and
 * served as a file under the standard content security policy.
 */
export const dynamic = "force-static";

export const metadata = searchPageMetadata("without-acrobat");

export default function RedactPdfWithoutAcrobatPage() {
  return <SearchPage kind="without-acrobat" />;
}
