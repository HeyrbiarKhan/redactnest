import type { Metadata } from "next";

import {
  CLERK_PRODUCTION_ORIGIN,
  COMPLAINT_AUTHORITIES,
  OUTSIDE_SERVICES,
  POLAR_SERVICE,
} from "@/config/privacy";
import { LEGAL } from "@/lib/legal";
import { PRIVACY_CHANGES } from "@/lib/policy-changes";
import { PRIVACY_SECTIONS } from "@/lib/policy-sections";
import { PRIVACY_PATH } from "@/lib/routes";

import { ChangeList, ContactLink, LegalPage, SectionHeading } from "../legal-page";

import { RepresentativesBlock } from "./representatives-block";
import { ServicesSection } from "./services-section";

/**
 * The privacy policy. Spec 0011, AC-1, AC-3 and AC-6 to AC-9, with the claims
 * spec 0012 changed and added for accounts and Pro (AC-22), and the ones spec
 * 0016 changed and added for counts and error reports (AC-22).
 *
 * It makes only the claims in spec 0011's claims register as specs 0012 and
 * 0016 amend it (C1 to C16), each held by the test or gate the register names, and no
 * other claim about data (AC-7, INV-3). A change that weakens a claim's holder
 * changes this page and adds an entry to `PRIVACY_CHANGES` in the same change.
 * The comments name the claim each paragraph makes, so `/check verify` can
 * walk the register.
 *
 * Prerendered static, with no client component and no script of its own
 * (INV-7), but the shared header's account slot on a billing on build (spec
 * 0026, child 0001, AC-25). No cap is stated as a number and the source
 * repository is never named (INV-6). It describes production in every build, billing off
 * included, so Clerk's host is always its production address.
 */
export const dynamic = "force-static";

/** Where Clerk's cookies sit beside ours, as claim C6 names it. */
const CLERK_HOST = new URL(CLERK_PRODUCTION_ORIGIN).host;

export const metadata: Metadata = {
  title: LEGAL.privacyLabel,
  description:
    "What happens to your data on RedactNest: your document is processed only in your browser and never uploaded, nothing tracks you across sites, and only the sign in and account pages set cookies.",
  // A self canonical on the layout's `metadataBase` (the search brief of
  // 2026-12-05, A5), as `/` and the search pages have.
  alternates: { canonical: PRIVACY_PATH },
};

export default function PrivacyPage() {
  return (
    <LegalPage
      title={LEGAL.privacyLabel}
      changes={PRIVACY_CHANGES}
      sections={PRIVACY_SECTIONS}
    >
      <section>
        <SectionHeading sections={PRIVACY_SECTIONS} name="whoWeAre" />
        {/* AC-6 */}
        <p>
          {LEGAL.operatorLine}, runs this website and the redaction tool on it.{" "}
          {LEGAL.soldThroughLine} In this policy, “we”, “us” and “our” mean RedactNest.
        </p>
        <p>
          We are the controller for the little personal data this site involves. A
          controller is the one who decides how personal data is used, and why.
        </p>
        <p>
          You can reach us about anything on this page at <ContactLink />.
        </p>
        <RepresentativesBlock decision={LEGAL.representatives} />
      </section>

      <section>
        <SectionHeading sections={PRIVACY_SECTIONS} name="yourDocuments" />
        {/* C1 */}
        <p>
          When you choose a PDF, it is opened and processed only in your browser, on your
          own device. It is never uploaded to us or to anyone else.
        </p>
        <p>
          The tool page is locked so that your browser itself refuses to let it connect to
          any other site.
        </p>
        {/* C2 */}
        <p>
          We never store your document, and nothing about it is saved in your browser’s
          storage.
        </p>
        {/* C3, as specs 0017 and 0026 (child 0002, AC-56) change it */}
        <p>
          What RedactNest finds in your document, the words around each item it finds, the
          pictures of your pages it shows you, the names, numbers or phrases you type for
          it to find, and your file’s name all stay on your device.
        </p>
        {/* C4 */}
        <p>
          When you close the page or start over, the document is gone from the page’s
          memory.
        </p>
        {/* C5, as spec 0016 and spec 0026 (child 0001, AC-21 and AC-28) change it */}
        <p>
          Apart from loading the page and its own files, the tool page asks our server
          which plan applies to you, and tells it counts of what happened (see Counts and
          error reports). The plan question carries your sign in cookie if you have one.
          The counts carry no cookie, and neither carries anything about your document. To
          answer the plan question, our server checks your sign in cookie itself and, when
          it shows you are signed in, asks Polar whether you hold Pro, sending your
          account id and nothing else. When you are signed in, the answer also holds your
          email address, so the header can show who is signed in (see Your account).
        </p>
        <p>
          The cleaned file is saved wherever your browser saves downloads. We cannot see,
          recover or delete your documents, because we never have them.
        </p>
      </section>

      <section>
        <SectionHeading sections={PRIVACY_SECTIONS} name="yourAccount" />
        <p>You can use the tool without an account. You need one only to buy Pro.</p>
        {/* C12 */}
        <p>
          Your account holds your email address and nothing else. There is no name and no
          password: you sign in with a code sent to that address. Clerk, our sign in
          provider, keeps it for us until you delete the account, which you can do in
          Account. Clerk also records details of each sign in, listed under Services we
          use.
        </p>
        {/* C5 for the header, spec 0026 child 0001, AC-19, AC-21 and AC-28 */}
        <p>
          When you have signed in, the header on every page shows your email address and
          your plan. To know whether to show them, the page reads, in your browser, the
          cookie Clerk keeps with the time you last signed in. Only when that cookie says
          you signed in does the page ask our server which plan applies to you, the same
          question the tool page asks. Our server answers with your plan and your email
          address, and sends them only to your own browser, to show in the header. We
          never store, log or send that address anywhere else. If you have not signed in,
          the page asks nothing.
        </p>
        {/* AC-21's two limits, stated (AC-28) */}
        <p>
          The address comes from Clerk’s sign in token, the cookie that keeps you signed
          in, which now holds your email address. Your browser sends that cookie to our
          site with every request, as it always has. The token is renewed only on the sign
          in and account pages, so the address the header shows can be up to 7 days old.
        </p>
        <p>
          We use your email address to sign you in, to show you who is signed in, and to
          run your Pro subscription. Our legal basis is the contract between us (Article
          6(1)(b) of the UK GDPR and the EU GDPR).
        </p>
        {/* AC-11 of spec 0012 */}
        <p>
          When you delete your account, we delete it at Clerk and delete your customer
          record at Polar. Polar still keeps the records tax law requires.
        </p>
        {/* C6, as spec 0026 (child 0001, AC-28) changes it */}
        <p>
          No page on this site sets a cookie, except the sign in and account pages. There,
          Clerk sets the cookies that sign in needs, on our site and on {CLERK_HOST}, its
          address for us. Its sign in token also holds your email address, for the header.
          On that address, Cloudflare, the network Clerk uses, also sets cookies that
          protect sign in from abuse. All of them are strictly necessary for signing in
          and keeping it secure. Every other page only reads, in your browser, the one
          with the time you last signed in, and sets nothing.
        </p>
        <p>
          Nothing else sets a cookie on our site or on {CLERK_HOST}, and we set none of
          our own. Polar’s checkout and billing pages are Polar’s own site, not ours: any
          cookies there are set by Polar or the services it uses, not by us.
        </p>
      </section>

      <section>
        <SectionHeading sections={PRIVACY_SECTIONS} name="payments" />
        {/* C13 */}
        <p>{LEGAL.merchantLine}</p>
        <p>
          A merchant of record is the seller in law: Polar sells Pro to you, works out the
          tax and sends your receipts. We never see your card: Polar’s payment processor,
          Stripe, takes your card details.
        </p>
        <p>
          When you start to subscribe, before you pay, we send Polar your account id and
          email address, so your payment is tied to your account. Polar keeps that
          customer record even if you leave checkout, until you delete your account.
        </p>
        <p>
          From Polar we learn only whether you hold Pro, when your subscription renews or
          ends, and whether it already knows your email address.
        </p>
        <p>
          Polar handles your details for us as our processor, as its privacy policy and
          data processing agreement say. As merchant of record, it also uses your billing
          details for fraud protection and security, and keeps the records tax law
          requires, under <a href={POLAR_SERVICE.policyUrl}>Polar’s own privacy policy</a>
          . Our legal basis for sending Polar your details is the contract between us, as
          for your account.
        </p>
      </section>

      <section>
        <SectionHeading sections={PRIVACY_SECTIONS} name="whatWeReceive" />
        {/* C10 */}
        <p>
          Like every website, this one reaches you through a host. Whenever your browser
          asks for a page or a file, our host records standard request data: your IP
          address, your browser and device type, the page or file asked for, and the time.
        </p>
        <p>
          This is used to deliver the site and keep it working and secure. Our legal basis
          is our legitimate interest in doing that (Article 6(1)(f) of the UK GDPR and the
          EU GDPR). A browser cannot load a page without sending its IP address, so this
          data is needed for you to load a page at all.
        </p>
        {/* The one day is the logs Vercel keeps for us. What Vercel keeps for
            itself is its own, under its privacy notice (spec 0011, Launch
            readiness step 6). */}
        <p>
          The logs our host keeps for us are deleted after one day. Our host also keeps
          what it uses for itself, such as for platform security, under its own privacy
          policy (see Services we use). We keep no copy of this data, and we do not try to
          identify you from it.
        </p>
      </section>

      <section>
        <SectionHeading sections={PRIVACY_SECTIONS} name="countsAndReports" />
        {/* C14, as spec 0017 changes it */}
        <p>
          We count page visits, documents opened and redacted, refusals and steps toward
          Pro, by kind and in ranges: for example, 2 to 5 email addresses found, or how
          many custom terms were used. A count never holds your document, its name, its
          words, the details found in it, such as the email addresses themselves, or the
          terms you type. It carries no id and no cookie, so the counts Umami holds cannot
          be tied to each other or to you.
        </p>
        <p>
          Our server passes the counts to Umami. Umami never receives your IP address or
          browser details, because the counts come from our server, not from your browser.
          It keeps them for the time its entry under Services we use states.
        </p>
        {/* C15 */}
        <p>
          When something breaks, our server tells Sentry what kind of failure happened and
          where. Never an error message, your document or anything about you. Sentry keeps
          each report for the time its entry under Services we use states.
        </p>
        {/* C16 */}
        <p>
          If your browser sends Global Privacy Control or Do Not Track, it sends no
          counts, and our server counts nothing for it. Failure reports still go, because
          they say nothing about you.
        </p>
        <p>
          We use the counts and reports to keep the service working and to improve it. Our
          legal basis is our legitimate interest in doing that (Article 6(1)(f) of the UK
          GDPR and the EU GDPR).
        </p>
      </section>

      <section>
        <SectionHeading sections={PRIVACY_SECTIONS} name="whatWeDoNotDo" />
        <ul>
          {/* C6, word for word (spec 0012, *Policy and terms changes*) */}
          <li>
            No page sets a cookie except the sign in and account pages, and we set none of
            our own (see Your account).
          </li>
          {/* C7, as spec 0016 changes it */}
          <li>
            No advertising, no tracking across sites, and no cookies for analytics. We
            count what happens on the site and report when our code fails (see Counts and
            error reports). The only script from anyone else is Clerk’s, on the sign in
            and account pages.
          </li>
          {/* C8 */}
          <li>Our own code keeps no logs.</li>
          {/* C9 */}
          <li>
            Fonts and files come from our own site, so loading a page tells no one else
            that you visited. The sign in and account pages are the exception: they load
            Clerk’s sign in.
          </li>
          {/* C11 */}
          <li>
            We do not sell your data, share it for advertising, combine it with anything
            else, or make automated decisions about you. There is no profiling.
          </li>
        </ul>
      </section>

      <section>
        <SectionHeading sections={PRIVACY_SECTIONS} name="services" />
        {/* AC-8 */}
        <p>These are the outside services involved in running RedactNest.</p>
        <ServicesSection services={OUTSIDE_SERVICES} />
      </section>

      <section>
        <SectionHeading sections={PRIVACY_SECTIONS} name="transfers" />
        <p>
          We operate from {LEGAL.country}, and the services above process data in the
          places listed for each. When personal data leaves the UK or the EU, it is
          protected like this:
        </p>
        <ul>
          {OUTSIDE_SERVICES.map((service) => (
            <li key={service.name}>
              {service.name}. Where: {service.location}. Safeguard: {service.safeguard}.
            </li>
          ))}
        </ul>
        <p>
          The Data Privacy Framework is an agreement under which certified US companies
          promise to protect personal data to the EU’s standard, and its UK Extension does
          the same for data from the UK. Standard contractual clauses are contract terms,
          approved by the European Commission, that bind the receiver to protect the data,
          and the UK’s International Data Transfer Addendum makes them work for data from
          the UK.
        </p>
      </section>

      <section>
        <SectionHeading sections={PRIVACY_SECTIONS} name="yourRights" />
        {/* AC-9: the six rights. */}
        <p>Under the UK GDPR and the EU GDPR you have the right to:</p>
        <ul>
          <li>access the personal data we hold about you</li>
          <li>have it corrected if it is wrong</li>
          <li>have it erased</li>
          <li>restrict how it is used</li>
          <li>object to how it is used</li>
          <li>receive it in a form you can take elsewhere (portability)</li>
        </ul>
        <p>
          Without an account, the only personal data involved is our host’s request data.
          The logs it keeps for us are deleted after one day, and we cannot link them to
          you, so most requests will find nothing, and if that happens we will tell you.
          What our host keeps for itself follows its own privacy policy. With an account,
          Account shows your email address and lets you delete the account, and we can
          help with anything else.
        </p>
        <p>
          To ask, write to <ContactLink />. We will reply within one month, and there is
          no fee.
        </p>
      </section>

      <section>
        <SectionHeading sections={PRIVACY_SECTIONS} name="complaints" />
        <p>
          If you are unhappy with how we handle your data, please tell us first at{" "}
          <ContactLink />. You also have the right to complain to a data protection
          authority:
        </p>
        <ul>
          <li>
            in the UK, the{" "}
            <a href={COMPLAINT_AUTHORITIES.uk.url}>{COMPLAINT_AUTHORITIES.uk.name}</a>{" "}
            (ICO)
          </li>
          <li>
            in the EU, your own country’s data protection authority, found on the{" "}
            <a href={COMPLAINT_AUTHORITIES.eu.url}>{COMPLAINT_AUTHORITIES.eu.name}</a>
          </li>
        </ul>
      </section>

      <section>
        <SectionHeading sections={PRIVACY_SECTIONS} name="children" />
        <p>
          RedactNest is not aimed at children. The tool asks no one for personal details,
          and an account asks only for an email address.
        </p>
      </section>

      <section>
        <SectionHeading sections={PRIVACY_SECTIONS} name="links" />
        <p>
          This page links to other sites, such as the services’ own privacy policies and
          the data protection authorities above. Their own privacy policies apply there,
          not this one.
        </p>
      </section>

      <section>
        <SectionHeading sections={PRIVACY_SECTIONS} name="changes" />
        <p>
          When we change this policy, we update the date at the top and add a line below
          saying what changed.
        </p>
        <ChangeList changes={PRIVACY_CHANGES} />
      </section>
    </LegalPage>
  );
}
