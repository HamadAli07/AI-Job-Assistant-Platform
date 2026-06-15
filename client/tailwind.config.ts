import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Semantic tokens — resolved via CSS variables, dark mode aware
        // Variables are defined as space-separated RGB channels in globals.css
        canvas:  'rgb(var(--color-canvas-rgb)  / <alpha-value>)',
        surface: 'rgb(var(--color-surface-rgb) / <alpha-value>)',
        ink: {
          DEFAULT:   'rgb(var(--color-ink-rgb)           / <alpha-value>)',
          secondary: 'rgb(var(--color-ink-secondary-rgb) / <alpha-value>)',
          tertiary:  'rgb(var(--color-ink-tertiary-rgb)  / <alpha-value>)',
        },
        edge:    'rgb(var(--color-edge-rgb)    / <alpha-value>)',
        brand: {
          DEFAULT: 'rgb(var(--color-brand-rgb)        / <alpha-value>)',
          accent:  'rgb(var(--color-brand-accent-rgb) / <alpha-value>)',
        },
        'info-bg': 'rgb(var(--color-info-bg-rgb) / <alpha-value>)',

        // Employment Hero named colors (static)
        'violet-empress':   '#7622d7',
        'deep-violet':      '#460078',
        'cybernetic-green': '#94e022',
        'lavender-mist':    '#e6d5fe',
        'whisper-lilac':    '#f9f5ff',
        'near-black':       '#121214',

        // Kept for existing hover:bg-black/[0.04] patterns
        black: '#000000',
        white: '#ffffff',
      },

      fontFamily: {
        sans:    ['var(--font-dm-sans)',    'DM Sans',    'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['var(--font-montserrat)', 'Montserrat', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono:    ['var(--font-mono)',  'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },

      fontSize: {
        // Employment Hero type scale
        caption:      ['12px', { lineHeight: '1.5',  letterSpacing: '-0.24px' }],
        body:         ['14px', { lineHeight: '1.5',  letterSpacing: '-0.28px' }],
        'body-lg':    ['16px', { lineHeight: '1.55', letterSpacing: '-0.32px' }],
        subheading:   ['20px', { lineHeight: '1.25', letterSpacing: '-0.4px'  }],
        heading:      ['28px', { lineHeight: '1.14', letterSpacing: '-0.84px' }],
        'heading-lg': ['36px', { lineHeight: '1.1',  letterSpacing: '-1.08px' }],
        display:      ['56px', { lineHeight: '1.06', letterSpacing: '-2.24px' }],
      },

      borderRadius: {
        // Employment Hero radii
        card:  '12px',   // cards, containers, panels
        badge: '9999px', // pills, status badges
        btn:   '32px',   // primary / danger buttons (32px per spec)
        input: '6px',    // form inputs
        // Keep Tailwind defaults available via rounded-{sm/md/lg/xl}
      },

      spacing: {
        '4.5': '18px',
        '13':  '52px',
      },

      boxShadow: {
        subtle:       '0 0 0 1px rgb(var(--color-edge-rgb))',
        focus:        '0 0 0 3px rgb(var(--color-brand-rgb) / 0.15)',
        card:         '0 1px 3px rgb(0 0 0 / 0.04), 0 0 0 1px rgb(var(--color-edge-rgb))',
        'card-hover': '0 4px 16px rgb(0 0 0 / 0.08), 0 0 0 1px rgb(var(--color-brand-rgb) / 0.2), 0 0 0 4px rgb(var(--color-brand-rgb) / 0.04)',
        glass:        '0 4px 24px rgb(0 0 0 / 0.12), inset 0 1px 0 rgb(255 255 255 / 0.08)',
        topbar:       '0 1px 0 rgb(var(--color-edge-rgb)), 0 2px 8px rgb(0 0 0 / 0.04)',
        // Glow effects
        'glow-sm':    '0 0 0 1px rgb(var(--color-brand-rgb) / 0.2), 0 0 16px rgb(var(--color-brand-rgb) / 0.25)',
        'glow-md':    '0 0 0 1px rgb(var(--color-brand-rgb) / 0.25), 0 0 32px rgb(var(--color-brand-rgb) / 0.2)',
        'brand-ring': '0 0 0 3px rgb(var(--color-brand-rgb) / 0.18)',
        // Dark-mode elevation
        'dark-card':  '0 1px 4px rgb(0 0 0 / 0.4), 0 0 0 1px rgb(var(--color-edge-rgb))',
        'dark-card-hover': '0 8px 32px rgb(0 0 0 / 0.5), 0 0 0 1px rgb(var(--color-brand-rgb) / 0.35), 0 0 24px rgb(var(--color-brand-rgb) / 0.12)',
        // Button glow
        'btn-brand':  '0 1px 2px rgb(var(--color-brand-rgb) / 0.4), 0 4px 12px rgb(var(--color-brand-rgb) / 0.25)',
        'btn-brand-hover': '0 2px 4px rgb(var(--color-brand-rgb) / 0.5), 0 8px 20px rgb(var(--color-brand-rgb) / 0.35)',
      },

      transitionDuration: {
        '175': '175ms',
        '200': '200ms',
        '250': '250ms',
      },

      backgroundImage: {
        'violet-gradient':  'linear-gradient(145deg, #460078 0%, #7622d7 60%, #2a0061 100%)',
        'ai-gradient':      'linear-gradient(90deg, rgb(154 88 252), rgb(112 221 255), rgb(230 213 254), rgb(186 252 88), rgb(154 88 252))',
        // Brand gradient — uses CSS vars so it auto-adapts to dark mode
        'brand-gradient':   'linear-gradient(135deg, rgb(var(--color-brand-rgb)) 0%, rgb(var(--color-brand-accent-rgb)) 100%)',
        'brand-gradient-45':'linear-gradient(45deg,  rgb(var(--color-brand-rgb)) 0%, rgb(var(--color-brand-accent-rgb)) 100%)',
        // Surface depth gradients
        'surface-gradient': 'linear-gradient(160deg, rgb(var(--color-surface-rgb)) 0%, rgb(var(--color-canvas-rgb)) 100%)',
        // Sidebar/nav active highlight
        'nav-active':       'linear-gradient(90deg, rgb(var(--color-brand-rgb) / 0.12) 0%, rgb(var(--color-brand-rgb) / 0.04) 100%)',
        // Noise texture (SVG data URL for subtle grain)
        'noise':            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.04'/%3E%3C/svg%3E\")",
      },

      keyframes: {
        'gradient-shift': {
          to: { backgroundPosition: '200% center' },
        },
        'fade-in': {
          from: { opacity: '0', transform: 'translateY(6px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
        'shimmer': {
          from: { backgroundPosition: '-200% 0' },
          to:   { backgroundPosition: '200% 0' },
        },
        // ─── Onboarding animations ───────────────────────────────
        'step-in': {
          from: { opacity: '0', transform: 'translateX(20px)' },
          to:   { opacity: '1', transform: 'translateX(0)' },
        },
        'step-in-back': {
          from: { opacity: '0', transform: 'translateX(-20px)' },
          to:   { opacity: '1', transform: 'translateX(0)' },
        },
        'float-orb': {
          '0%, 100%': { transform: 'translate(0px, 0px)' },
          '33%':      { transform: 'translate(20px, -18px)' },
          '66%':      { transform: 'translate(-12px, 12px)' },
        },
        'float-orb-2': {
          '0%, 100%': { transform: 'translate(0px, 0px)' },
          '33%':      { transform: 'translate(-18px, 16px)' },
          '66%':      { transform: 'translate(14px, -12px)' },
        },
        'float-orb-3': {
          '0%, 100%': { transform: 'translate(0px, 0px)' },
          '50%':      { transform: 'translate(10px, 20px)' },
        },
        'draw-check': {
          from: { strokeDashoffset: '70' },
          to:   { strokeDashoffset: '0' },
        },
        'pop-in': {
          '0%':   { transform: 'scale(0)', opacity: '0' },
          '70%':  { transform: 'scale(1.12)', opacity: '1' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        'scale-in': {
          from: { transform: 'scale(0.85)', opacity: '0' },
          to:   { transform: 'scale(1)', opacity: '1' },
        },
        'confetti-1': {
          '0%':   { transform: 'translate(0,0) rotate(0deg)', opacity: '1' },
          '100%': { transform: 'translate(-40px, 90px) rotate(400deg)', opacity: '0' },
        },
        'confetti-2': {
          '0%':   { transform: 'translate(0,0) rotate(0deg)', opacity: '1' },
          '100%': { transform: 'translate(40px, 80px) rotate(-350deg)', opacity: '0' },
        },
        'confetti-3': {
          '0%':   { transform: 'translate(0,0) rotate(0deg)', opacity: '1' },
          '100%': { transform: 'translate(-20px, 100px) rotate(500deg)', opacity: '0' },
        },
        'confetti-4': {
          '0%':   { transform: 'translate(0,0) rotate(0deg)', opacity: '1' },
          '100%': { transform: 'translate(30px, 95px) rotate(-280deg)', opacity: '0' },
        },
        'confetti-5': {
          '0%':   { transform: 'translate(0,0) rotate(0deg)', opacity: '1' },
          '100%': { transform: 'translate(-60px, 70px) rotate(600deg)', opacity: '0' },
        },
        'confetti-6': {
          '0%':   { transform: 'translate(0,0) rotate(0deg)', opacity: '1' },
          '100%': { transform: 'translate(55px, 85px) rotate(-450deg)', opacity: '0' },
        },
        'number-step': {
          '0%':   { transform: 'translateY(-100%)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
      },
      animation: {
        'gradient-shift':  'gradient-shift 4s linear infinite',
        'fade-in':         'fade-in 0.2s ease-out both',
        'shimmer':         'shimmer 1.6s linear infinite',
        // ─── Onboarding ──────────────────────────────────────────
        'step-in':         'step-in 0.22s ease-out both',
        'step-in-back':    'step-in-back 0.22s ease-out both',
        'float-orb':       'float-orb 14s ease-in-out infinite',
        'float-orb-2':     'float-orb-2 18s ease-in-out infinite',
        'float-orb-3':     'float-orb-3 11s ease-in-out infinite',
        'draw-check':      'draw-check 0.5s 0.4s cubic-bezier(0.22,1,0.36,1) both',
        'pop-in':          'pop-in 0.22s cubic-bezier(0.34,1.56,0.64,1) both',
        'scale-in':        'scale-in 0.3s ease-out both',
        'confetti-1':      'confetti-1 0.9s 0.1s ease-out forwards',
        'confetti-2':      'confetti-2 0.8s 0.2s ease-out forwards',
        'confetti-3':      'confetti-3 1.0s 0.0s ease-out forwards',
        'confetti-4':      'confetti-4 0.85s 0.15s ease-out forwards',
        'confetti-5':      'confetti-5 0.95s 0.05s ease-out forwards',
        'confetti-6':      'confetti-6 0.75s 0.25s ease-out forwards',
      },
    },
  },
  plugins: [],
};

export default config;
