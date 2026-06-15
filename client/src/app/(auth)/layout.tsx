import Link from 'next/link';
import { Sparkles, Zap, Shield, BarChart3 } from 'lucide-react';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

const FEATURES = [
  {
    icon: Sparkles,
    title: 'AI-powered matching',
    desc: 'Skills-based relevance scores across thousands of live listings in real time.',
  },
  {
    icon: Zap,
    title: 'Instant cover letters',
    desc: 'LLaMA 3.3 generates tailored proposals in seconds — three tones, zero effort.',
  },
  {
    icon: BarChart3,
    title: 'Kanban application tracker',
    desc: 'Drag-and-drop pipeline from Saved through Offered. Never lose track.',
  },
  {
    icon: Shield,
    title: 'Profile-driven scoring',
    desc: 'The more you add, the better the match. Scores improve automatically.',
  },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-[100dvh] bg-canvas dark:bg-canvas">

      {/* ── LEFT BRANDING PANEL (desktop only) ───────────────────────────── */}
      <div
        className="relative hidden overflow-hidden lg:flex lg:w-[45%] xl:w-[42%] flex-col justify-between p-12 xl:p-14"
        style={{ background: 'linear-gradient(155deg, #1a0035 0%, #2e0060 30%, #4a0090 60%, #1a0050 100%)' }}
      >
        {/* Dot-grid texture */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(circle, rgba(255,255,255,0.12) 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        />

        {/* Ambient glow orbs */}
        <div className="pointer-events-none absolute -top-32 -right-32 h-[500px] w-[500px] rounded-full bg-purple-400/[0.08] blur-[120px]" />
        <div className="pointer-events-none absolute -bottom-48 -left-24 h-[400px] w-[400px] rounded-full bg-violet-600/[0.12] blur-[100px]" />
        <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[300px] w-[300px] rounded-full bg-indigo-500/[0.06] blur-[80px]" />

        {/* Noise grain overlay */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
          }}
        />

        {/* ── Logo ── */}
        <div className="relative z-10">
          <Link href="/" className="inline-flex items-center gap-2.5 focus-visible:outline-none">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 backdrop-blur-sm border border-white/15">
              <Sparkles className="h-4 w-4 text-white" strokeWidth={2} />
            </div>
            <span
              className="text-[17px] font-bold tracking-tight text-white"
              style={{ fontFamily: 'Montserrat, var(--font-montserrat)' }}
            >
              Job<span style={{ color: '#94e022' }}>AI</span>
            </span>
          </Link>
        </div>

        {/* ── Headline + features ── */}
        <div className="relative z-10 space-y-10">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-3 py-1 backdrop-blur-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-[#94e022]" />
              <span className="text-[11.5px] font-medium text-white/70 tracking-wide">
                AI-native job search
              </span>
            </div>

            <h2
              className="text-[34px] xl:text-[38px] font-black leading-[1.12] tracking-tight text-white"
              style={{ fontFamily: 'Montserrat, var(--font-montserrat)' }}
            >
              Your career,<br />
              <span
                className="bg-clip-text text-transparent"
                style={{
                  backgroundImage: 'linear-gradient(90deg, #c084fc, #94e022, #60a5fa)',
                }}
              >
                powered by AI.
              </span>
            </h2>
            <p className="mt-4 max-w-[340px] text-[14px] leading-relaxed text-white/50">
              Match jobs to your skills, generate tailored cover letters, and track every
              application — all in one beautifully designed workspace.
            </p>
          </div>

          <ul className="space-y-4">
            {FEATURES.map((f) => (
              <li key={f.title} className="flex items-start gap-3.5">
                <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-white/[0.08] border border-white/10 backdrop-blur-sm">
                  <f.icon className="h-3.5 w-3.5" strokeWidth={1.75} style={{ color: '#94e022' }} />
                </div>
                <div>
                  <p className="text-[13px] font-semibold text-white/90 leading-tight">{f.title}</p>
                  <p className="mt-0.5 text-[12px] leading-relaxed text-white/40">{f.desc}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* ── Footer ── */}
        <div className="relative z-10 flex items-center justify-between">
          <p className="text-[11px] text-white/20">
            © {new Date().getFullYear()} JobAI
          </p>
          <div className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[#94e022] shadow-[0_0_6px_#94e022]" />
            <span className="text-[11px] text-white/30">All systems operational</span>
          </div>
        </div>
      </div>

      {/* ── RIGHT FORM PANEL ─────────────────────────────────────────────── */}
      <div className="relative flex flex-1 flex-col bg-canvas dark:bg-canvas">

        {/* Subtle right-panel ambient glow (dark mode) */}
        <div className="pointer-events-none absolute inset-0 dark:block hidden overflow-hidden">
          <div className="absolute top-0 right-0 h-72 w-72 rounded-full bg-brand/[0.04] blur-[100px]" />
          <div className="absolute bottom-0 left-0 h-56 w-56 rounded-full bg-violet-600/[0.03] blur-[80px]" />
        </div>

        {/* Mobile-only top bar */}
        <nav className="relative flex h-14 items-center border-b border-edge px-5 lg:hidden">
          <Link href="/" className="flex items-center gap-2 focus-visible:outline-none">
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-brand-gradient">
              <Sparkles className="h-3 w-3 text-white" strokeWidth={2} />
            </div>
            <span
              className="text-[14px] font-bold tracking-tight text-ink"
              style={{ fontFamily: 'Montserrat, var(--font-montserrat)' }}
            >
              Job<span className="text-brand">AI</span>
            </span>
          </Link>
          <div className="ml-auto"><ThemeToggle /></div>
        </nav>

        {/* Desktop theme toggle */}
        <div className="absolute right-5 top-5 z-10 hidden lg:block">
          <ThemeToggle />
        </div>

        {/* Centered form */}
        <main className="relative flex flex-1 items-center justify-center px-5 py-12">
          <div className="w-full max-w-[360px] animate-fade-in">
            {children}
          </div>
        </main>

        {/* Bottom strip */}
        <footer className="relative hidden h-11 items-center justify-center border-t border-edge lg:flex">
          <p className="text-[11.5px] text-ink-tertiary">
            © {new Date().getFullYear()} JobAI ·{' '}
            <Link href="/privacy" className="transition-colors hover:text-ink-secondary underline underline-offset-2">Privacy</Link>
            {' · '}
            <Link href="/terms" className="transition-colors hover:text-ink-secondary underline underline-offset-2">Terms</Link>
          </p>
        </footer>
      </div>
    </div>
  );
}
