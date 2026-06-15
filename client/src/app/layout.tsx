import type { Metadata } from 'next';
import { DM_Sans, Montserrat, JetBrains_Mono } from 'next/font/google';
import { ToastContainer } from '@/components/ui/Toast';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ResumePreviewModal } from '@/components/profile/ResumePreviewModal';
import { AuthProvider } from '@/components/auth/AuthProvider';
import { PostHogProvider } from '@/components/providers/PostHogProvider';
import './globals.css';

// ─── Fonts ────────────────────────────────────────────────────────────────────

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-dm-sans',
  display: 'swap',
  axes: ['opsz'],
});

const montserrat = Montserrat({
  subsets: ['latin'],
  variable: '--font-montserrat',
  display: 'swap',
  weight: ['600', '700', '800', '900'],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});

// ─── Metadata ─────────────────────────────────────────────────────────────────

export const metadata: Metadata = {
  title: {
    default: 'JobAI — Find your next role, faster',
    template: '%s · JobAI',
  },
  description:
    'Match your skills to thousands of jobs, generate AI cover letters, and track every application — all in one place.',
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'),
};

// ─── Dark-mode init script (prevents FOUC) ───────────────────────────────────
// Runs synchronously before React hydration so no flash of wrong theme.

const THEME_INIT_SCRIPT = `
(function(){
  try {
    var t = localStorage.getItem('theme');
    var d = window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (t === 'dark' || (!t && d)) {
      document.documentElement.classList.add('dark');
    }
  } catch(e){}
})();
`;

// ─── Root Layout ──────────────────────────────────────────────────────────────

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${dmSans.variable} ${montserrat.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      {/* Inline dark-mode init — must run before paint */}
      <head>
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>

      <body className="min-h-screen bg-canvas text-ink antialiased font-sans">
        <PostHogProvider>
          <AuthProvider>
            {children}
          </AuthProvider>
          <ToastContainer />
          <ConfirmDialog />
          <ResumePreviewModal />
        </PostHogProvider>
      </body>
    </html>
  );
}
