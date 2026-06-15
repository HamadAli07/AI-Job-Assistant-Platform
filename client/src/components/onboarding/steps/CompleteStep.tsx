'use client';

import { useRouter } from 'next/navigation';

interface CompleteStepProps {
  userName: string;
  desiredRole?: string;
}

const CONFETTI_PIECES = [
  { color: '#a78bfa', animation: 'animate-confetti-1', delay: '' },
  { color: '#f0abfc', animation: 'animate-confetti-2', delay: '' },
  { color: '#60a5fa', animation: 'animate-confetti-3', delay: '' },
  { color: '#34d399', animation: 'animate-confetti-4', delay: '' },
  { color: '#fb923c', animation: 'animate-confetti-5', delay: '' },
  { color: '#f472b6', animation: 'animate-confetti-6', delay: '' },
];

export function CompleteStep({ userName, desiredRole }: CompleteStepProps) {
  const router = useRouter();
  const firstName = userName.split(' ')[0];

  return (
    <div className="animate-scale-in space-y-8 text-center">
      {/* Animated checkmark */}
      <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
        {/* Confetti burst */}
        {CONFETTI_PIECES.map((p, i) => (
          <div
            key={i}
            className={`${p.animation} absolute h-2.5 w-2.5 rounded-sm`}
            style={{ backgroundColor: p.color, top: '50%', left: '50%', marginTop: '-5px', marginLeft: '-5px' }}
            aria-hidden="true"
          />
        ))}

        {/* Outer glow ring */}
        <div className="absolute inset-0 rounded-full bg-gradient-to-br from-violet-500/20 to-fuchsia-500/20 animate-[pulse_2s_ease-in-out_infinite]" />

        {/* Circle + checkmark */}
        <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 shadow-[0_0_40px_rgba(139,92,246,0.4)]">
          <svg
            viewBox="0 0 40 40"
            fill="none"
            className="h-10 w-10"
            aria-hidden="true"
          >
            <path
              d="M10 20 L17 27 L30 13"
              stroke="white"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="70"
              className="animate-draw-check"
            />
          </svg>
        </div>
      </div>

      {/* Copy */}
      <div className="space-y-2">
        <h2 className="font-display text-2xl font-bold text-white">
          You're all set, {firstName}!
        </h2>
        <p className="text-body-lg text-white/55">
          {desiredRole
            ? <>Your profile is ready. We'll find the best <span className="text-violet-300">{desiredRole}</span> roles for you.</>
            : "Your profile is ready. Let's find you the perfect job."}
        </p>
      </div>

      {/* Feature highlights */}
      <div className="grid grid-cols-3 gap-3 text-center">
        {[
          { icon: '🎯', label: 'AI match scores' },
          { icon: '✍️', label: 'Cover letter AI' },
          { icon: '📋', label: 'Kanban tracker' },
        ].map(({ icon, label }) => (
          <div key={label} className="rounded-xl border border-white/10 bg-white/[0.05] p-3">
            <p className="text-lg">{icon}</p>
            <p className="mt-1 text-caption text-white/50">{label}</p>
          </div>
        ))}
      </div>

      {/* CTA */}
      <button
        type="button"
        onClick={() => router.push('/jobs')}
        className="w-full cursor-pointer rounded-btn bg-gradient-to-r from-violet-600 to-fuchsia-600 py-3.5 text-body-lg font-semibold text-white shadow-[0_4px_24px_rgba(139,92,246,0.4)] transition-all duration-200 hover:shadow-[0_4px_32px_rgba(139,92,246,0.6)] hover:brightness-110 active:scale-[0.98]"
      >
        Find my jobs →
      </button>
    </div>
  );
}
