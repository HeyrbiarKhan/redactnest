import { SearchPage, searchPageMetadata } from "../search-page";

/**
 * `/remove-contact-details-from-cv`, the search page for "remove contact
 * details from CV" and "blind CV PDF". Spec 0024, feature 38 (AC-18): one
 * shared template over its record in `src/lib/search-pages.ts`.
 *
 * Prerendered static (AC-1): no request time data, so it is built once and
 * served as a file under the standard content security policy.
 */
export const dynamic = "force-static";

export const metadata = searchPageMetadata("cv");

export default function RemoveContactDetailsFromCvPage() {
  return <SearchPage kind="cv" />;
}
