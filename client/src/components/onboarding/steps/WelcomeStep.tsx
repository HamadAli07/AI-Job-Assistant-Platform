'use client';

import { FileText, PenLine, Sparkles } from 'lucide-react';

interface WelcomeStepProps {
  userName: string;
  onChoosePath: (path: 'manual' | 'resume') => void;
}

export function WelcomeStep({ userName, onChoosePath }: WelcomeStepProps) {
  const firstName = userName.split(' ')[0];

  return (
    <div className="animate-step-in space-y-7">
      {/* Greeting */}
      <div className="space-y-2 text-center">
        <div className="mb-4 flex justify-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500/30 to-fuchsia-500/20 ring-1 ring-white/10">
            <Sparkles className="h-7 w-7 text-violet-300" strokeWidth={1.5} />
          </div>
        </div>
        <h1 className="font-display text-2xl font-bold text-white">
          Welcome, {firstName}! 🎉
        </h1>
        <p className="text-body-lg text-white/55">
          Let's build your career profile so we can match you with the best jobs.
        </p>
      </div>

      {/* Path cards */}
      <div className="space-y-3">
        <p className="text-center text-caption uppercase tracking-widest text-white/30">
          How would you like to get started?
        </p>

        {/* Manual */}
        <button
          onClick={() => onChoosePath('manual')}
          className="group w-full cursor-pointer rounded-xl border border-white/10 bg-white/[0.06] p-5 text-left transition-all duration-200 hover:border-violet-400/50 hover:bg-violet-500/10 hover:shadow-[0_0_24px_rgba(139,92,246,0.15)]"
        >
          <div className="flex items-start gap-4">
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-violet-500/20 ring-1 ring-violet-400/20 transition-all duration-200 group-hover:bg-violet-500/30 group-hover:ring-violet-400/40">
              <PenLine className="h-5 w-5 text-violet-300" strokeWidth={1.75} />
            </div>
            <div>
              <p className="text-body-lg font-semibold text-white">Fill it out manually</p>
              <p className="mt-0.5 text-body text-white/45">
                Answer a few quick questions about your background and skills.
              </p>
            </div>
            <div className="ml-auto self-center text-white/20 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-violet-400">
              <svg viewBox="0 0 20 20" fill="none" className="h-5 w-5">
                <path d="M7 5l5 5-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        </button>

        {/* Resume */}
        <button
          onClick={() => onChoosePath('resume')}
          className="group w-full cursor-pointer rounded-xl border border-white/10 bg-white/[0.06] p-5 text-left transition-all duration-200 hover:border-fuchsia-400/50 hover:bg-fuchsia-500/10 hover:shadow-[0_0_24px_rgba(232,121,249,0.12)]"
        >
          <div className="flex items-start gap-4">
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-fuchsia-500/20 ring-1 ring-fuchsia-400/20 transition-all duration-200 group-hover:bg-fuchsia-500/30 group-hover:ring-fuchsia-400/40">
              <FileText className="h-5 w-5 text-fuchsia-300" strokeWidth={1.75} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="text-body-lg font-semibold text-white">Upload my resume</p>
                <span className="rounded-badge bg-fuchsia-500/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-fuchsia-300">
                  AI-powered
                </span>
              </div>
              <p className="mt-0.5 text-body text-white/45">
                Drop a PDF or DOCX and let AI extract your profile automatically.
              </p>
            </div>
            <div className="ml-auto self-center text-white/20 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-fuchsia-400">
              <svg viewBox="0 0 20 20" fill="none" className="h-5 w-5">
                <path d="M7 5l5 5-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        </button>
      </div>

      {/* Skip hint */}
      <p className="text-center text-caption text-white/25">
        Takes about 2 minutes. You can edit everything later in your profile.
      </p>
    </div>
  );
}
