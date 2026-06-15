import Link from 'next/link';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy — JobAI',
  description: 'How JobAI collects, uses, and protects your personal data.',
};

const LAST_UPDATED = 'May 9, 2026';

const SECTIONS = [
  {
    id: 'information-we-collect',
    title: '1. Information We Collect',
    content: (
      <>
        <p>
          We collect information you provide directly: your email address, full name, professional
          profile (skills, experience, education), and any cover letters you generate. We also
          collect basic usage data — pages visited, features used, and error events — via PostHog
          analytics to improve the product.
        </p>
        <ul>
          <li>Account credentials (email + bcrypt-hashed password)</li>
          <li>Professional profile data: skills, experience history, education, desired role</li>
          <li>AI-generated proposals you save within the platform</li>
          <li>Application tracking entries (job stage, notes, timestamps)</li>
          <li>Anonymised usage analytics (page views, feature interactions, error events)</li>
        </ul>
      </>
    ),
  },
  {
    id: 'how-we-use',
    title: '2. How We Use Your Information',
    content: (
      <ul>
        <li>To power the AI job-matching algorithm and score job relevance against your profile</li>
        <li>To generate personalised AI cover letter drafts on your explicit request</li>
        <li>To maintain your application tracker across sessions</li>
        <li>To authenticate you securely via JSON Web Tokens (memory-only access tokens + httpOnly refresh cookies)</li>
        <li>To improve product quality through anonymised, aggregated usage analytics</li>
        <li>To send transactional communications (e.g., password reset) when necessary</li>
      </ul>
    ),
  },
  {
    id: 'data-storage',
    title: '3. Data Storage and Security',
    content: (
      <>
        <p>
          Your data is stored in a MongoDB Atlas cluster hosted in a secure cloud environment.
          Passwords are hashed with bcrypt (cost factor 12) — we never store plaintext passwords.
          Refresh tokens are stored as SHA-256 hashes only; raw tokens never persist in our database.
        </p>
        <p>
          We apply industry-standard protections: TLS in transit, HTTP security headers via Helmet,
          strict CORS allow-listing, rate limiting on authentication and AI-generation endpoints,
          and MongoDB TTL indexes that auto-delete cached job listings after 6–24 hours.
        </p>
      </>
    ),
  },
  {
    id: 'third-parties',
    title: '4. Third-Party Services',
    content: (
      <>
        <p>We integrate with the following third parties to deliver the service:</p>
        <ul>
          <li><strong>Adzuna, Remotive, The Muse, Arbeitnow</strong> — job listing data. Your search queries are sent to these APIs to retrieve results.</li>
          <li><strong>Groq (LLaMA 3.3)</strong> — AI cover letter generation. Your profile and job details are sent to Groq only when you explicitly request a proposal.</li>
          <li><strong>PostHog</strong> — anonymised product analytics. No personally identifiable search queries are forwarded.</li>
          <li><strong>Railway / Vercel</strong> — cloud infrastructure hosting this application.</li>
          <li><strong>MongoDB Atlas</strong> — managed database hosting with encryption at rest.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'data-retention',
    title: '5. Data Retention',
    content: (
      <p>
        Cached job listings are automatically deleted after 6–24 hours via a MongoDB TTL index.
        Your profile, proposals, and application tracker entries are retained until you delete
        your account. You may request deletion at any time by contacting us at the address below.
        Upon confirmed deletion, all personal data is removed within 30 days.
      </p>
    ),
  },
  {
    id: 'your-rights',
    title: '6. Your Rights',
    content: (
      <>
        <p>Depending on your jurisdiction, you may have the right to:</p>
        <ul>
          <li>Access the personal data we hold about you</li>
          <li>Request correction of inaccurate data</li>
          <li>Request deletion of your data ("right to be forgotten")</li>
          <li>Object to or restrict processing of your data</li>
          <li>Data portability (receiving a machine-readable copy of your data)</li>
        </ul>
        <p>
          To exercise any of these rights, contact us at{' '}
          <a href="mailto:privacy@jobai.app">privacy@jobai.app</a>. We will respond within 30 days.
        </p>
      </>
    ),
  },
  {
    id: 'cookies',
    title: '7. Cookies',
    content: (
      <p>
        We use a single httpOnly, Secure cookie to store your refresh token for session management.
        We do not use tracking cookies, advertising cookies, or third-party marketing pixels.
        Analytics data is collected via PostHog using a server-side approach that does not rely on
        third-party cookies.
      </p>
    ),
  },
  {
    id: 'changes',
    title: '8. Changes to This Policy',
    content: (
      <p>
        We may update this Privacy Policy from time to time. We will notify you of material
        changes by updating the &quot;Last updated&quot; date above and, where appropriate, notifying you
        via email or an in-application notice.
      </p>
    ),
  },
  {
    id: 'contact',
    title: '9. Contact',
    content: (
      <p>
        Questions about this policy? Contact us at{' '}
        <a href="mailto:privacy@jobai.app">privacy@jobai.app</a>. We aim to respond within 2
        business days.
      </p>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-canvas text-ink">

      {/* ── Sticky header ──────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-20 border-b border-edge/70 bg-canvas/90 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-6">
          <Link
            href="/"
            className="flex items-center gap-2 text-[13px] font-semibold text-ink-secondary transition-colors hover:text-brand"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M10 12L6 8l4-4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Back to JobAI
          </Link>
          <nav className="flex items-center gap-5">
            <Link href="/privacy" className="text-[12.5px] font-semibold text-brand">Privacy</Link>
            <Link href="/terms" className="text-[12.5px] text-ink-tertiary transition-colors hover:text-ink">Terms</Link>
          </nav>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-6 py-12 lg:grid lg:grid-cols-[220px_1fr] lg:gap-12 xl:gap-16">

        {/* ── Sticky TOC (desktop) ──────────────────────────────────────────────── */}
        <aside className="hidden lg:block">
          <div className="sticky top-[88px]">
            <p className="mb-3 text-[10.5px] font-bold uppercase tracking-[0.12em] text-ink-tertiary">
              Contents
            </p>
            <nav className="flex flex-col gap-0.5">
              {SECTIONS.map((s) => (
                <a
                  key={s.id}
                  href={`#${s.id}`}
                  className="rounded-md px-2.5 py-1.5 text-[12.5px] text-ink-secondary transition-colors hover:bg-surface hover:text-brand"
                >
                  {s.title}
                </a>
              ))}
            </nav>

            <div className="mt-8 rounded-xl border border-brand/20 bg-brand/[0.05] p-4">
              <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-brand">
                Questions?
              </p>
              <p className="text-[12px] leading-relaxed text-ink-secondary">
                Reach us any time at{' '}
                <a
                  href="mailto:privacy@jobai.app"
                  className="font-medium text-brand transition-colors hover:text-brand-accent"
                >
                  privacy@jobai.app
                </a>
              </p>
            </div>
          </div>
        </aside>

        {/* ── Main content ─────────────────────────────────────────────────────── */}
        <main className="min-w-0">
          {/* Page hero */}
          <div className="mb-10 border-b border-edge pb-8">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-brand/25 bg-brand/[0.07] px-3 py-1">
              <span className="h-1.5 w-1.5 rounded-full bg-brand" />
              <span className="text-[11.5px] font-semibold text-brand">Legal</span>
            </div>
            <h1
              className="text-[32px] font-black tracking-tight text-ink"
              style={{ fontFamily: 'Montserrat, var(--font-montserrat)' }}
            >
              Privacy Policy
            </h1>
            <p className="mt-2 text-[13.5px] text-ink-secondary">
              We believe in radical transparency about how your data is used. This policy covers
              everything we collect, why we collect it, and how you can control it.
            </p>
            <p className="mt-3 text-[12px] text-ink-tertiary">
              Last updated: <time dateTime="2026-05-09">{LAST_UPDATED}</time>
            </p>
          </div>

          {/* Sections */}
          <div className="space-y-10">
            {SECTIONS.map((s) => (
              <section key={s.id} id={s.id} className="scroll-mt-24">
                <h2
                  className="mb-4 text-[15px] font-bold text-ink"
                  style={{ fontFamily: 'Montserrat, var(--font-montserrat)' }}
                >
                  {s.title}
                </h2>
                <div className="prose-legal">{s.content}</div>
              </section>
            ))}
          </div>

          {/* Footer note */}
          <div className="mt-12 rounded-xl border border-edge bg-surface px-6 py-5">
            <p className="text-[12.5px] leading-relaxed text-ink-secondary">
              This Privacy Policy was last updated on {LAST_UPDATED}. If you have questions or
              concerns about how your data is handled, please reach out to us at{' '}
              <a href="mailto:privacy@jobai.app" className="font-medium text-brand hover:text-brand-accent transition-colors">
                privacy@jobai.app
              </a>
              . We&apos;re a small team and will respond personally within 2 business days.
            </p>
          </div>
        </main>
      </div>

      {/* ── Footer ────────────────────────────────────────────────────────────── */}
      <footer className="border-t border-edge py-8 text-center">
        <p className="text-[12px] text-ink-tertiary">
          &copy; {new Date().getFullYear()} JobAI.{' '}
          <Link href="/terms" className="transition-colors hover:text-ink">Terms of Service</Link>
          {' · '}
          <Link href="/privacy" className="transition-colors hover:text-ink">Privacy Policy</Link>
        </p>
      </footer>

    </div>
  );
}
