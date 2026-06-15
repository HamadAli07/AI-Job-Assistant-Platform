'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Sparkles, ArrowRight, Check, Menu, X,
  Briefcase, FileText, LayoutList, BarChart3, Zap, Shield,
  ChevronRight, ArrowUpRight,
} from 'lucide-react';
import {
  motion, useScroll, useTransform,
  useMotionValue, useSpring,
  AnimatePresence, useInView,
} from 'framer-motion';
import { useAuthStore } from '@/store/authStore';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { cn } from '@/lib/utils';

// ─── Constants ────────────────────────────────────────────────────────────────

const EASE = [0.16, 1, 0.3, 1] as const;
const EASE_Q = [0.25, 1, 0.5, 1] as const;

// ─── Shared helpers ───────────────────────────────────────────────────────────

function FadeUp({
  children, delay = 0, className = '', once = true,
}: { children: React.ReactNode; delay?: number; className?: string; once?: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once, margin: '-60px' }}
      transition={{ duration: 0.75, delay, ease: EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-brand/25 bg-info-bg/60 px-3.5 py-1 dark:bg-info-bg/30">
      <Sparkles className="h-3 w-3 text-brand" strokeWidth={2} />
      <span className="text-[12px] font-semibold tracking-wide text-brand">{children}</span>
    </div>
  );
}

// ─── Cursor glow ──────────────────────────────────────────────────────────────

function CursorGlow() {
  const x = useMotionValue(-600);
  const y = useMotionValue(-600);
  const sx = useSpring(x, { damping: 28, stiffness: 100 });
  const sy = useSpring(y, { damping: 28, stiffness: 100 });
  const bg = useTransform(
    [sx, sy],
    ([cx, cy]: number[]) =>
      `radial-gradient(550px circle at ${cx}px ${cy}px, rgba(118,34,215,0.065) 0%, transparent 70%)`,
  );

  useEffect(() => {
    const h = (e: MouseEvent) => { x.set(e.clientX); y.set(e.clientY); };
    window.addEventListener('mousemove', h);
    return () => window.removeEventListener('mousemove', h);
  }, [x, y]);

  return <motion.div className="pointer-events-none fixed inset-0 z-20 hidden lg:block" style={{ background: bg }} />;
}

// ─── Animated number counter ──────────────────────────────────────────────────

function Counter({ to, suffix = '', prefix = '' }: { to: number; suffix?: string; prefix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!inView) return;
    const dur = 1400;
    const fps = 60;
    const step = to / (dur / (1000 / fps));
    let cur = 0;
    const id = setInterval(() => {
      cur = Math.min(cur + step, to);
      setCount(Math.round(cur));
      if (cur >= to) clearInterval(id);
    }, 1000 / fps);
    return () => clearInterval(id);
  }, [inView, to]);

  return <span ref={ref}>{prefix}{count.toLocaleString()}{suffix}</span>;
}

// ─── Navbar ───────────────────────────────────────────────────────────────────

const NAV_LINKS = [
  { label: 'Features', href: '#features' },
  { label: 'How it works', href: '#how-it-works' },
];

/** Smooth-scroll to a hash anchor, offsetting by the fixed navbar height (64px). */
function scrollToAnchor(href: string) {
  const id = href.replace('#', '');
  const el = document.getElementById(id);
  if (!el) return;
  const top = el.getBoundingClientRect().top + window.scrollY - 72;
  window.scrollTo({ top, behavior: 'smooth' });
}

function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', h, { passive: true });
    return () => window.removeEventListener('scroll', h);
  }, []);

  /** Desktop: just scroll with navbar offset, no menu to close. */
  const handleDesktopClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    scrollToAnchor(href);
  };

  /**
   * Mobile: close the menu first, then wait for the collapse animation
   * (250 ms) to finish before scrolling. Without the delay the height-0
   * animation causes a layout reflow that cancels the native anchor scroll.
   */
  const handleMobileClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    setOpen(false);
    setTimeout(() => scrollToAnchor(href), 280);
  };

  return (
    <motion.nav
      className={cn(
        'fixed left-0 right-0 top-0 z-50 transition-all duration-500',
        scrolled
          ? 'bg-[#070710]/90 backdrop-blur-2xl shadow-[0_1px_0_rgba(255,255,255,0.06)]'
          : 'bg-transparent',
      )}
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.7, delay: 0.1, ease: EASE }}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-5 md:px-8">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2.5 focus-visible:outline-none">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-gradient shadow-btn-brand">
            <Sparkles className="h-3.5 w-3.5 text-white" strokeWidth={2} />
          </div>
          <span className="text-[15px] font-bold tracking-tight text-white"
            style={{ fontFamily: 'Montserrat, var(--font-montserrat)' }}>
            Job<span style={{ color: '#94e022' }}>AI</span>
          </span>
        </Link>

        {/* Desktop links */}
        <div className="hidden items-center gap-0.5 md:flex">
          {NAV_LINKS.map(({ label, href }) => (
            <a key={label} href={href}
              onClick={(e) => handleDesktopClick(e, href)}
              className="rounded-md px-3 py-1.5 text-[13.5px] text-white/55 transition-all duration-150 hover:bg-white/[0.06] hover:text-white">
              {label}
            </a>
          ))}
        </div>

        {/* Right */}
        <div className="ml-auto flex items-center gap-1.5">
          <ThemeToggle />
          <Link href="/login"
            className="hidden rounded-md px-3 py-1.5 text-[13.5px] text-white/65 transition-colors hover:text-white md:flex">
            Sign in
          </Link>
          <Link href="/register"
            className="inline-flex h-8 items-center gap-1 rounded-full bg-brand-gradient px-4 text-[12.5px] font-semibold text-white shadow-btn-brand transition-all hover:brightness-110 hover:shadow-btn-brand-hover">
            Get started
            <ArrowRight className="h-3 w-3" />
          </Link>
          <button type="button" onClick={() => setOpen(v => !v)}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-white/60 hover:bg-white/[0.06] hover:text-white md:hidden"
            aria-label="Toggle menu">
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {open && (
          <motion.div
            key="mobile-menu"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: EASE_Q }}
            className="overflow-hidden border-t border-white/[0.06] bg-[#070710]/95 md:hidden"
          >
            <div className="flex flex-col px-4 py-3 gap-0.5">
              {NAV_LINKS.map(({ label, href }) => (
                <a key={label} href={href}
                  onClick={(e) => handleMobileClick(e, href)}
                  className="rounded-md px-3 py-2.5 text-[14px] text-white/65 hover:bg-white/[0.05] hover:text-white">
                  {label}
                </a>
              ))}
              <Link href="/login" onClick={() => setOpen(false)}
                className="rounded-md px-3 py-2.5 text-[14px] text-white/65 hover:text-white">
                Sign in
              </Link>
              <Link href="/register" onClick={() => setOpen(false)}
                className="mt-1 flex h-10 items-center justify-center rounded-xl bg-brand-gradient text-[14px] font-semibold text-white">
                Get started free
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.nav>
  );
}

// ─── Hero ─────────────────────────────────────────────────────────────────────

const MOCK_JOBS = [
  {
    initial: 'G', grad: 'linear-gradient(135deg,#7622d7,#460078)',
    title: 'Senior Frontend Engineer', company: 'Google · Remote',
    score: 94, label: 'Excellent', badgeCls: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20',
    skills: ['React', 'TypeScript', 'GraphQL'], salary: '$140k – $180k',
  },
  {
    initial: 'S', grad: 'linear-gradient(135deg,#0369a1,#0c4a6e)',
    title: 'Staff Software Engineer', company: 'Stripe · New York',
    score: 86, label: 'Excellent', badgeCls: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20',
    skills: ['Python', 'gRPC', 'Distributed'], salary: '$160k – $200k',
  },
  {
    initial: 'V', grad: 'linear-gradient(135deg,#15803d,#14532d)',
    title: 'Developer Experience Eng', company: 'Vercel · San Francisco',
    score: 78, label: 'Good', badgeCls: 'text-violet-400 bg-violet-400/10 border-violet-400/20',
    skills: ['Next.js', 'Node.js', 'DevRel'], salary: '$120k – $150k',
  },
];

function DashboardMockup() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 60, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 1.1, delay: 0.55, ease: EASE }}
      className="relative mx-auto mt-16 max-w-[720px] px-4 sm:px-0"
    >
      {/* Under-glow */}
      <div className="absolute -inset-8 rounded-3xl bg-brand/20 blur-[70px] opacity-70" />
      <div className="absolute -bottom-4 left-12 right-12 h-8 bg-brand/30 blur-2xl" />

      {/* Glass card */}
      <div className="relative overflow-hidden rounded-2xl border border-white/[0.09] bg-[#0b0b18] shadow-[0_32px_80px_rgba(0,0,0,0.7)]">
        {/* Chrome bar */}
        <div className="flex items-center gap-2 border-b border-white/[0.06] bg-white/[0.02] px-4 py-2.5">
          <div className="flex gap-1.5">
            <div className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
            <div className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
            <div className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
          </div>
          <div className="mx-auto flex items-center gap-2 rounded-md border border-white/[0.07] bg-white/[0.04] px-3 py-1">
            <div className="h-1.5 w-1.5 rounded-full bg-green-400 shadow-[0_0_5px_#4ade80]" />
            <span className="text-[10.5px] text-white/35 tracking-wide">jobai.app — AI Job Dashboard</span>
          </div>
          <div className="flex items-center gap-1 rounded-full border border-brand/30 bg-brand/15 px-2 py-0.5">
            <Sparkles className="h-2.5 w-2.5 text-violet-300" strokeWidth={2} />
            <span className="text-[9.5px] font-semibold text-violet-300">AI Active</span>
          </div>
        </div>

        {/* Content */}
        <div className="p-4">
          {/* Search bar */}
          <div className="mb-3 flex items-center gap-2.5 rounded-xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-2.5">
            <Briefcase className="h-3.5 w-3.5 flex-shrink-0 text-white/25" strokeWidth={1.75} />
            <span className="flex-1 text-[12px] text-white/30">Senior Engineer · Remote · United States</span>
            <div className="flex items-center gap-1.5 rounded-full border border-brand/30 bg-brand/20 px-3 py-1">
              <Sparkles className="h-2.5 w-2.5 text-violet-300" strokeWidth={2} />
              <span className="text-[10.5px] font-semibold text-violet-300">AI Match</span>
            </div>
          </div>

          {/* Job cards */}
          <div className="space-y-2">
            {MOCK_JOBS.map((job, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.55, delay: 0.75 + i * 0.13, ease: EASE }}
                className="group flex items-start gap-3 rounded-xl border border-white/[0.06] bg-white/[0.025] p-3 transition-all duration-200 hover:border-white/[0.1] hover:bg-white/[0.04] cursor-pointer"
              >
                <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg text-[12px] font-bold text-white shadow-sm"
                  style={{ background: job.grad }}>
                  {job.initial}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="truncate text-[12.5px] font-semibold text-white leading-tight">{job.title}</p>
                    <span className={cn('flex-shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold', job.badgeCls)}>
                      {job.score} · {job.label}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-white/40">{job.company} · {job.salary}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {job.skills.map(s => (
                      <span key={s} className="rounded-full bg-white/[0.07] px-2 py-0.5 text-[9.5px] font-medium text-white/45">{s}</span>
                    ))}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Footer bar */}
          <div className="mt-3 flex items-center justify-between rounded-xl border border-white/[0.05] bg-white/[0.02] px-3.5 py-2">
            <div className="flex items-center gap-1.5">
              <div className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(74,222,128,0.8)]" />
              <span className="text-[10.5px] text-white/35">3,847 AI-matched jobs found today</span>
            </div>
            <span className="text-[10.5px] font-medium text-violet-400/80">Page 1 of 193 →</span>
          </div>
        </div>
      </div>

      {/* Floating score card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.8, x: 20 }}
        animate={{ opacity: 1, scale: 1, x: 0 }}
        transition={{ duration: 0.6, delay: 1.1, ease: EASE }}
        className="absolute -right-4 top-16 hidden rounded-xl border border-white/10 bg-[#0d0d1a] p-3 shadow-xl sm:block"
      >
        <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-white/35">Your match</p>
        <div className="flex items-center gap-2">
          <div className="relative flex h-10 w-10 items-center justify-center">
            <svg className="absolute" width="40" height="40" viewBox="0 0 40 40">
              <circle cx="20" cy="20" r="16" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="3" />
              <motion.circle
                cx="20" cy="20" r="16" fill="none"
                stroke="rgb(118,34,215)"
                strokeWidth="3" strokeLinecap="round"
                strokeDasharray="100.5"
                initial={{ strokeDashoffset: 100.5 }}
                animate={{ strokeDashoffset: 5.9 }}
                transition={{ duration: 1.5, delay: 1.3, ease: EASE }}
                transform="rotate(-90 20 20)"
              />
            </svg>
            <span className="text-[11px] font-bold text-white">94</span>
          </div>
          <div>
            <p className="text-[12px] font-bold text-white">Excellent</p>
            <p className="text-[10px] text-white/40">AI match score</p>
          </div>
        </div>
      </motion.div>

      {/* Floating proposal chip */}
      <motion.div
        initial={{ opacity: 0, scale: 0.8, x: -20 }}
        animate={{ opacity: 1, scale: 1, x: 0 }}
        transition={{ duration: 0.6, delay: 1.25, ease: EASE }}
        className="absolute -left-4 bottom-16 hidden rounded-xl border border-emerald-400/20 bg-[#0d1a13] p-3 shadow-xl sm:block"
      >
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-400/20">
            <FileText className="h-3.5 w-3.5 text-emerald-400" strokeWidth={2} />
          </div>
          <div>
            <p className="text-[11.5px] font-semibold text-white/90">Cover letter ready</p>
            <p className="text-[10px] text-white/40">Generated in 1.8s</p>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

function HeroSection() {
  return (
    <section className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#070710] pt-16">
      {/* ── Background layers ── */}
      {/* Ambient glow blobs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 h-[600px] w-[600px] rounded-full bg-brand/[0.12] blur-[120px] animate-[float-orb_16s_ease-in-out_infinite]" />
        <div className="absolute top-1/3 -left-32 h-[400px] w-[400px] rounded-full bg-violet-600/[0.08] blur-[100px] animate-[float-orb-2_20s_ease-in-out_infinite]" />
        <div className="absolute top-1/2 -right-20 h-[350px] w-[350px] rounded-full bg-indigo-700/[0.07] blur-[90px] animate-[float-orb-3_13s_ease-in-out_infinite]" />
      </div>

      {/* Fine grid overlay */}
      <div className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: `linear-gradient(rgba(255,255,255,0.022) 1px, transparent 1px),
                            linear-gradient(90deg, rgba(255,255,255,0.022) 1px, transparent 1px)`,
          backgroundSize: '60px 60px',
        }}
      />

      {/* Noise grain */}
      <div className="pointer-events-none absolute inset-0 opacity-[0.025]"
        style={{
          backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />

      {/* Radial vignette */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-10%,rgba(118,34,215,0.18),transparent)]" />
      <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-[#070710] to-transparent" />

      {/* ── Content ── */}
      <div className="relative z-10 w-full px-5 text-center">
        {/* Badge */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2, ease: EASE }}
          className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/[0.12] bg-white/[0.05] px-4 py-1.5 backdrop-blur-sm"
        >
          <div className="flex items-center gap-1.5">
            <div className="h-1.5 w-1.5 rounded-full bg-green-400 shadow-[0_0_6px_#4ade80]" />
            <span className="text-[11.5px] font-medium text-white/55 tracking-wide">Powered by LLaMA 3.3 · Free to start</span>
          </div>
          <ChevronRight className="h-3 w-3 text-white/30" />
        </motion.div>

        {/* Headline */}
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3, ease: EASE }}
          className="mx-auto max-w-[760px] text-balance text-[48px] font-black leading-[1.05] tracking-[-2.5px] text-white sm:text-[60px] md:text-[72px]"
          style={{ fontFamily: 'Montserrat, var(--font-montserrat)' }}
        >
          Your AI career{' '}
          <span className="relative inline-block">
            <span className="bg-clip-text text-transparent"
              style={{ backgroundImage: 'linear-gradient(90deg, #c084fc 0%, #a78bfa 40%, #94e022 100%)' }}>
              command center.
            </span>
          </span>
        </motion.h1>

        {/* Sub */}
        <motion.p
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.42, ease: EASE }}
          className="mx-auto mt-6 max-w-[520px] text-balance text-[16px] leading-[1.65] text-white/50 sm:text-[18px]"
        >
          Match your skills to thousands of live jobs, generate AI cover letters in seconds,
          and track every application — beautifully organized.
        </motion.p>

        {/* CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.55, ease: EASE }}
          className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row"
        >
          <Link href="/register"
            className="group inline-flex h-12 items-center gap-2 rounded-full bg-brand-gradient px-8 text-[15px] font-semibold text-white shadow-btn-brand transition-all duration-200 hover:brightness-110 hover:shadow-btn-brand-hover hover:gap-3">
            Start for free
            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
          <Link href="/login"
            className="inline-flex h-12 items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-8 text-[15px] font-medium text-white/80 backdrop-blur-sm transition-all duration-200 hover:border-white/25 hover:bg-white/[0.08] hover:text-white">
            Sign in
          </Link>
        </motion.div>

        {/* Trust row */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.75, ease: EASE }}
          className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2"
        >
          {['No credit card', 'Free forever', 'Setup in 2 min'].map(t => (
            <span key={t} className="flex items-center gap-1.5 text-[12.5px] text-white/35">
              <Check className="h-3 w-3 text-green-400" strokeWidth={2.5} />
              {t}
            </span>
          ))}
        </motion.div>
      </div>

      {/* Dashboard mockup */}
      <div className="relative z-10 w-full">
        <DashboardMockup />
      </div>
    </section>
  );
}

// ─── Stats bar ────────────────────────────────────────────────────────────────

const STATS = [
  { value: 10000, suffix: '+', label: 'Jobs aggregated daily', prefix: '' },
  { value: 4, suffix: '', label: 'Job boards connected', prefix: '' },
  { value: 2, suffix: ' min', label: 'Avg proposal generation', prefix: '< ' },
  { value: 94, suffix: '%', label: 'Average match accuracy', prefix: '' },
];

function StatsBar() {
  return (
    <section className="border-y border-edge bg-canvas dark:bg-canvas">
      <div className="mx-auto max-w-6xl px-5 py-12 md:px-8">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          {STATS.map((s, i) => (
            <FadeUp key={s.label} delay={i * 0.08}>
              <div className="text-center">
                <p className="text-[36px] font-black tracking-tight text-ink"
                  style={{ fontFamily: 'Montserrat, var(--font-montserrat)' }}>
                  <Counter to={s.value} suffix={s.suffix} prefix={s.prefix} />
                </p>
                <p className="mt-1 text-[13px] text-ink-tertiary">{s.label}</p>
              </div>
            </FadeUp>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Features section ─────────────────────────────────────────────────────────

const FEATURE_BLOCKS = [
  {
    tag: 'Intelligent Matching',
    headline: 'Jobs scored\nagainst your exact\nskill profile.',
    body: 'Forget keyword soup. Our weighted relevance algorithm scores every job across skills, title, experience level, salary range, and location — giving you a precision match percentage, not a guess.',
    bullets: ['Skills overlap weighted at 40%', 'Experience-level aware scoring', 'Real-time across 4 live job boards'],
    visual: 'score',
    icon: BarChart3,
  },
  {
    tag: 'AI Proposal Engine',
    headline: 'Cover letters that\nsound like you,\nnot a template.',
    body: 'LLaMA 3.3 reads your full profile and the job posting, then crafts a proposal that actually matches. Choose your tone — professional, enthusiastic, or concise. Done in under 2 minutes.',
    bullets: ['Profile-aware personalization', '3 tones: Professional · Enthusiastic · Concise', 'Edit and regenerate until perfect'],
    visual: 'proposal',
    icon: FileText,
  },
  {
    tag: 'Application Tracker',
    headline: 'Every application.\nEvery stage.\nOne board.',
    body: 'Drag applications from Saved through Interviewing to Offered. Add notes at every stage, never lose track of a deadline, and get a clear view of your entire pipeline at a glance.',
    bullets: ['Drag-and-drop kanban board', 'Stage notes and timestamps', 'Application snapshots survive TTL expiry'],
    visual: 'kanban',
    icon: LayoutList,
  },
];

function ScoreVisual() {
  return (
    <div className="relative flex h-64 items-center justify-center">
      {/* Outer ring animation */}
      <div className="relative flex h-48 w-48 items-center justify-center rounded-full border border-brand/20">
        <svg className="absolute inset-0 -rotate-90" width="192" height="192" viewBox="0 0 192 192">
          <circle cx="96" cy="96" r="88" fill="none" stroke="rgb(var(--color-edge-rgb))" strokeWidth="2" />
          <motion.circle
            cx="96" cy="96" r="88" fill="none"
            stroke="rgb(var(--color-brand-rgb))"
            strokeWidth="2.5" strokeLinecap="round"
            strokeDasharray="552.9"
            initial={{ strokeDashoffset: 552.9 }}
            whileInView={{ strokeDashoffset: 552.9 * 0.06 }}
            viewport={{ once: true }}
            transition={{ duration: 1.8, delay: 0.2, ease: EASE }}
          />
        </svg>

        {/* Inner content */}
        <div className="text-center">
          <motion.p
            initial={{ opacity: 0, scale: 0.5 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.5, ease: EASE }}
            className="text-[52px] font-black text-ink leading-none"
            style={{ fontFamily: 'Montserrat, var(--font-montserrat)' }}
          >
            94
          </motion.p>
          <p className="mt-1 text-[13px] font-semibold text-brand">Excellent</p>
          <p className="mt-0.5 text-[11px] text-ink-tertiary">AI match score</p>
        </div>
      </div>

      {/* Floating skill chips */}
      {[
        { label: 'React', pos: '-top-2 -right-4', delay: 0.8 },
        { label: 'TypeScript', pos: 'top-8 -left-10', delay: 0.95 },
        { label: 'Node.js', pos: 'bottom-4 -right-8', delay: 1.05 },
        { label: 'GraphQL', pos: '-bottom-2 -left-4', delay: 1.15 },
      ].map(({ label, pos, delay }) => (
        <motion.span
          key={label}
          initial={{ opacity: 0, scale: 0.7 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4, delay, ease: EASE }}
          className={cn('absolute rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:border-emerald-800/50 dark:bg-emerald-950/40 dark:text-emerald-400', pos)}
        >
          {label}
        </motion.span>
      ))}
    </div>
  );
}

function ProposalVisual() {
  const lines = [
    'Dear Hiring Team,',
    '',
    "I'm excited to apply for the Senior Frontend",
    'Engineer role at Google. With 5+ years of',
    'React and TypeScript experience...',
    '',
    'My work on distributed component systems at',
    'my current role directly maps to the scale',
    "challenges Google's infrastructure team faces.",
  ];

  return (
    <div className="relative overflow-hidden rounded-2xl border border-edge bg-canvas dark:bg-surface shadow-card p-5">
      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-info-bg">
            <FileText className="h-3 w-3 text-brand" strokeWidth={2} />
          </div>
          <span className="text-[12px] font-semibold text-ink">AI Proposal — Professional</span>
        </div>
        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400">
          Generated
        </span>
      </div>

      {/* Text with typewriter feel */}
      <div className="space-y-0.5 font-mono text-[12px] leading-relaxed text-ink-secondary">
        {lines.map((line, i) => (
          <motion.p
            key={i}
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.05, delay: 0.3 + i * 0.08 }}
          >
            {line || <br />}
          </motion.p>
        ))}
        {/* Blinking cursor */}
        <motion.span
          animate={{ opacity: [1, 0, 1] }}
          transition={{ duration: 1, repeat: Infinity }}
          className="inline-block h-3.5 w-0.5 bg-brand align-middle"
        />
      </div>

      {/* Action row */}
      <div className="mt-4 flex items-center gap-2 border-t border-edge pt-3">
        <button className="flex items-center gap-1.5 rounded-lg bg-info-bg px-3 py-1.5 text-[11px] font-semibold text-brand cursor-pointer hover:bg-brand/15 transition-colors">
          <Sparkles className="h-3 w-3" strokeWidth={2} />
          Regenerate
        </button>
        <button className="flex items-center gap-1.5 rounded-lg border border-edge px-3 py-1.5 text-[11px] font-medium text-ink-secondary cursor-pointer hover:border-brand/30 hover:text-brand transition-colors">
          Copy
        </button>
        <span className="ml-auto text-[10.5px] text-ink-tertiary">287 words</span>
      </div>
    </div>
  );
}

function KanbanVisual() {
  const columns = [
    { label: 'Saved', color: 'bg-ink-tertiary/15 text-ink-tertiary', cards: ['Google · Senior FE Eng', 'Stripe · Staff SWE'] },
    { label: 'Applied', color: 'bg-brand/12 text-brand', cards: ['Vercel · DX Engineer'] },
    { label: 'Interview', color: 'bg-amber-400/12 text-amber-600 dark:text-amber-400', cards: ['Figma · Product Eng'] },
  ];

  return (
    <div className="flex gap-2.5 overflow-hidden">
      {columns.map((col, ci) => (
        <motion.div
          key={col.label}
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: ci * 0.12, ease: EASE }}
          className="flex-1 min-w-0"
        >
          <div className={cn('mb-2.5 inline-flex items-center rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold', col.color)}>
            {col.label} · {col.cards.length}
          </div>
          <div className="space-y-2">
            {col.cards.map((card, i) => (
              <motion.div
                key={card}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.35, delay: ci * 0.1 + i * 0.08 + 0.2 }}
                className="cursor-grab rounded-xl border border-edge bg-canvas p-3 shadow-card hover:border-brand/30 hover:shadow-card-hover dark:bg-surface transition-all duration-200 active:cursor-grabbing"
              >
                <p className="text-[11.5px] font-semibold text-ink leading-tight">{card.split('·')[0].trim()}</p>
                <p className="mt-0.5 text-[10.5px] text-ink-tertiary">{card.split('·')[1]?.trim()}</p>
                <div className="mt-2 h-1 rounded-full bg-edge overflow-hidden">
                  <motion.div
                    className="h-full bg-brand"
                    initial={{ width: 0 }}
                    whileInView={{ width: ci === 0 ? '20%' : ci === 1 ? '55%' : '75%' }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.8, delay: 0.4 }}
                  />
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      ))}
    </div>
  );
}

function FeaturesSection() {
  return (
    <section id="features" className="py-28 bg-canvas dark:bg-canvas">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        {/* Header */}
        <div className="mb-20 text-center">
          <FadeUp>
            <SectionLabel>Platform Features</SectionLabel>
          </FadeUp>
          <FadeUp delay={0.08}>
            <h2 className="mx-auto max-w-[540px] text-balance text-[36px] font-black leading-tight tracking-[-1.5px] text-ink md:text-[44px]"
              style={{ fontFamily: 'Montserrat, var(--font-montserrat)' }}>
              Everything you need to land the role.
            </h2>
          </FadeUp>
          <FadeUp delay={0.14}>
            <p className="mx-auto mt-4 max-w-md text-[15px] text-ink-secondary leading-relaxed">
              One AI-native workspace — from discovery to offer.
            </p>
          </FadeUp>
        </div>

        {/* Alternating feature blocks */}
        <div className="space-y-28">
          {FEATURE_BLOCKS.map((block, i) => {
            const isEven = i % 2 === 0;
            const visual =
              block.visual === 'score' ? <ScoreVisual /> :
              block.visual === 'proposal' ? <ProposalVisual /> :
              <KanbanVisual />;

            return (
              <div key={block.tag}
                className={cn(
                  'grid items-center gap-12 md:grid-cols-2 md:gap-20',
                  !isEven && 'md:[direction:rtl] [&>*]:[direction:ltr]'
                )}>
                {/* Copy */}
                <FadeUp delay={0.05}>
                  <div>
                    <SectionLabel>{block.tag}</SectionLabel>
                    <h3
                      className="mt-4 text-[30px] font-black leading-tight tracking-[-1px] text-ink whitespace-pre-line md:text-[36px]"
                      style={{ fontFamily: 'Montserrat, var(--font-montserrat)' }}>
                      {block.headline}
                    </h3>
                    <p className="mt-5 text-[15px] leading-relaxed text-ink-secondary">
                      {block.body}
                    </p>
                    <ul className="mt-6 space-y-2.5">
                      {block.bullets.map(b => (
                        <li key={b} className="flex items-start gap-2.5 text-[14px] text-ink-secondary">
                          <div className="mt-0.5 flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full bg-info-bg">
                            <Check className="h-2.5 w-2.5 text-brand" strokeWidth={2.5} />
                          </div>
                          {b}
                        </li>
                      ))}
                    </ul>
                  </div>
                </FadeUp>

                {/* Visual */}
                <FadeUp delay={0.12}>
                  <div className="rounded-2xl border border-edge bg-surface/50 p-8 dark:bg-surface/30 shadow-card">
                    {visual}
                  </div>
                </FadeUp>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// ─── How it works ─────────────────────────────────────────────────────────────

const STEPS = [
  { n: '01', icon: Shield, title: 'Build your profile', desc: 'Add skills, experience, and desired role. Upload your resume and let AI extract the rest. Takes under 2 minutes.' },
  { n: '02', icon: Sparkles, title: 'AI analyzes your background', desc: 'Our algorithm maps your profile against each job\'s requirements — skills, seniority, salary fit, and location.' },
  { n: '03', icon: BarChart3, title: 'Jobs scored just for you', desc: 'Every listing gets a 0–100 match score. Excellent, Good, Partial, or Low — instantly ranked by relevance.' },
  { n: '04', icon: FileText, title: 'Generate tailored proposals', desc: 'One click, one proposal. LLaMA 3.3 reads your profile and the job, then writes a cover letter that actually fits.' },
  { n: '05', icon: LayoutList, title: 'Track every application', desc: 'Move cards across your kanban board — Saved, Applied, Interviewing, Offered. Never lose track again.' },
];

function HowItWorksSection() {
  return (
    <section id="how-it-works" className="py-28 border-t border-edge">
      <div className="mx-auto max-w-4xl px-5 md:px-8">
        <div className="mb-20 text-center">
          <FadeUp><SectionLabel>The Process</SectionLabel></FadeUp>
          <FadeUp delay={0.08}>
            <h2 className="mt-4 text-[36px] font-black tracking-[-1.5px] text-ink md:text-[44px]"
              style={{ fontFamily: 'Montserrat, var(--font-montserrat)' }}>
              From profile to offer, guided by AI.
            </h2>
          </FadeUp>
        </div>

        <div className="relative">
          {/* Connecting line */}
          <div className="absolute left-7 top-8 hidden h-[calc(100%-64px)] w-px bg-gradient-to-b from-brand via-brand/40 to-transparent md:block" />

          <div className="space-y-10">
            {STEPS.map((step, i) => (
              <FadeUp key={step.n} delay={i * 0.1}>
                <div className="flex items-start gap-6">
                  {/* Step indicator */}
                  <div className="relative flex-shrink-0">
                    <motion.div
                      initial={{ scale: 0, opacity: 0 }}
                      whileInView={{ scale: 1, opacity: 1 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.4, delay: i * 0.1 + 0.1, ease: EASE }}
                      className="flex h-14 w-14 items-center justify-center rounded-2xl border border-brand/25 bg-info-bg shadow-[0_0_20px_rgb(var(--color-brand-rgb)/0.15)] dark:bg-info-bg"
                    >
                      <step.icon className="h-5 w-5 text-brand" strokeWidth={1.75} />
                    </motion.div>
                    <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-brand text-[9px] font-bold text-white shadow-btn-brand">
                      {i + 1}
                    </span>
                  </div>

                  {/* Content */}
                  <div className="flex-1 pt-2">
                    <h3 className="text-[18px] font-bold text-ink leading-tight"
                      style={{ fontFamily: 'Montserrat, var(--font-montserrat)' }}>
                      {step.title}
                    </h3>
                    <p className="mt-2 text-[14.5px] leading-relaxed text-ink-secondary max-w-lg">
                      {step.desc}
                    </p>
                  </div>
                </div>
              </FadeUp>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── CTA section ──────────────────────────────────────────────────────────────

function CTASection() {
  return (
    <section className="relative overflow-hidden py-32 border-t border-edge bg-canvas dark:bg-canvas">
      {/* Background glow */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[500px] w-[500px] rounded-full bg-brand/[0.08] blur-[100px] dark:bg-brand/[0.12]" />
      </div>

      <div className="relative z-10 mx-auto max-w-2xl px-5 text-center">
        <FadeUp>
          <span className="inline-flex items-center gap-2 rounded-full border border-brand/25 bg-info-bg/60 px-4 py-1.5 text-[12px] font-semibold text-brand dark:bg-info-bg/30">
            <Zap className="h-3 w-3" strokeWidth={2} />
            AI-native · Free to start
          </span>
        </FadeUp>
        <FadeUp delay={0.08}>
          <h2 className="mt-6 text-[38px] font-black tracking-[-1.5px] text-ink md:text-[52px]"
            style={{ fontFamily: 'Montserrat, var(--font-montserrat)' }}>
            Ready to accelerate<br />your job search?
          </h2>
        </FadeUp>
        <FadeUp delay={0.14}>
          <p className="mt-5 text-[16px] leading-relaxed text-ink-secondary">
            Join thousands of engineers and designers who use JobAI to find
            smarter matches, write better proposals, and stay organized.
          </p>
        </FadeUp>
        <FadeUp delay={0.2}>
          <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
            <Link href="/register"
              className="group inline-flex h-12 items-center gap-2 rounded-full bg-brand-gradient px-9 text-[15px] font-semibold text-white shadow-btn-brand transition-all hover:brightness-110 hover:shadow-btn-brand-hover hover:gap-3">
              Create free account
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
          <div className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2">
            {['No credit card', 'Free forever', 'Setup in 2 min'].map(t => (
              <span key={t} className="flex items-center gap-1.5 text-[12.5px] text-ink-tertiary">
                <Check className="h-3 w-3 text-brand" strokeWidth={2.5} />
                {t}
              </span>
            ))}
          </div>
        </FadeUp>
      </div>
    </section>
  );
}

// ─── Footer ───────────────────────────────────────────────────────────────────

function Footer() {
  return (
    <footer className="border-t border-edge bg-canvas dark:bg-canvas">
      {/* Gradient separator */}
      <div className="h-px bg-gradient-to-r from-transparent via-brand/30 to-transparent" />

      <div className="mx-auto max-w-7xl px-5 py-16 md:px-8">
        <div className="grid gap-12 sm:grid-cols-2 md:grid-cols-4">
          {/* Brand */}
          <div className="sm:col-span-2 md:col-span-1">
            <div className="flex items-center gap-2.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-gradient shadow-btn-brand">
                <Sparkles className="h-3.5 w-3.5 text-white" strokeWidth={2} />
              </div>
              <span className="text-[15px] font-bold tracking-tight text-ink"
                style={{ fontFamily: 'Montserrat, var(--font-montserrat)' }}>
                Job<span className="text-brand">AI</span>
              </span>
            </div>
            <p className="mt-4 max-w-[200px] text-[13px] leading-relaxed text-ink-tertiary">
              AI-native career platform. Match smarter. Apply faster. Land further.
            </p>
          </div>

          {/* Product */}
          <div>
            <p className="mb-4 text-[11.5px] font-semibold uppercase tracking-widest text-ink-tertiary">Product</p>
            <ul className="space-y-3">
              {[
                { label: 'Features', href: '#features' },
                { label: 'How it works', href: '#how-it-works' },
                { label: 'Sign in', href: '/login' },
                { label: 'Get started', href: '/register' },
              ].map(({ label, href }) => (
                <li key={label}>
                  <a href={href} className="text-[13.5px] text-ink-secondary transition-colors hover:text-ink">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Company */}
          <div>
            <p className="mb-4 text-[11.5px] font-semibold uppercase tracking-widest text-ink-tertiary">Legal</p>
            <ul className="space-y-3">
              {[
                { label: 'Privacy Policy', href: '/privacy' },
                { label: 'Terms of Service', href: '/terms' },
              ].map(({ label, href }) => (
                <li key={label}>
                  <Link href={href} className="text-[13.5px] text-ink-secondary transition-colors hover:text-ink">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Theme + social */}
          <div>
            <p className="mb-4 text-[11.5px] font-semibold uppercase tracking-widest text-ink-tertiary">Preferences</p>
            <div className="flex items-center gap-2">
              <span className="text-[13px] text-ink-secondary">Theme</span>
              <ThemeToggle />
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-16 flex flex-col items-center justify-between gap-3 border-t border-edge pt-8 sm:flex-row">
          <p className="text-[12.5px] text-ink-tertiary">
            © {new Date().getFullYear()} JobAI — AI Job Assistant Platform. All rights reserved.
          </p>
          <div className="flex items-center gap-1.5">
            <div className="h-1.5 w-1.5 rounded-full bg-green-400 shadow-[0_0_5px_#4ade80]" />
            <span className="text-[12px] text-ink-tertiary">All systems operational</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function LandingPage() {
  const { isAuthenticated, isLoading } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && isAuthenticated) router.replace('/jobs');
  }, [isAuthenticated, isLoading, router]);

  return (
    <div className="relative min-h-screen overflow-x-hidden">
      {/* Global cursor glow — dark surfaces only */}
      <CursorGlow />

      <Navbar />
      <main>
        <HeroSection />
        <StatsBar />
        <FeaturesSection />
        <HowItWorksSection />
        <CTASection />
      </main>
      <Footer />
    </div>
  );
}
