import { SearchPage, searchPageMetadata } from "../search-page";

/**
 * `/redact-id-numbers-in-pdf`, the search page for "redact social security
 * number in PDF" and "redact National Insurance number". Spec 0024, feature
 * 38 (AC-18): one shared template over its record in
 * `src/lib/search-pages.ts`.
 *
 * Prerendered static (AC-1): no request time data, so it is built once and
 * served as a file under the standard content security policy.
 */
export const dynamic = "force-static";

export const metadata = searchPageMetadata("id-numbers");

export default function RedactIdNumbersInPdfPage() {
  return <SearchPage kind="id-numbers" />;
}
