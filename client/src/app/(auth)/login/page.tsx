'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { getErrorMessage } from '@/lib/errorMessages';
import { Button } from '@/components/ui/Button';

const schema = z.object({
  email:    z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type FormValues = z.infer<typeof schema>;

export default function LoginPage() {
  const router    = useRouter();
  const login     = useAuthStore((s) => s.login);
  const isLoading = useAuthStore((s) => s.isLoading);
  const showToast = useUiStore((s) => s.showToast);
  const [showPassword, setShowPassword] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (values: FormValues) => {
    try {
      await login(values);
      const loggedInUser = useAuthStore.getState().user;
      router.push(loggedInUser?.isOnboarded ? '/jobs' : '/onboarding');
    } catch (err: unknown) {
      const code = (err as { response?: { data?: { code?: string } } })?.response?.data?.code ?? 'UNKNOWN';
      showToast(getErrorMessage(code), 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-1.5">
        <h1
          className="text-[26px] font-black tracking-tight text-ink leading-tight"
          style={{ fontFamily: 'Montserrat, var(--font-montserrat)' }}
        >
          Welcome back
        </h1>
        <p className="text-[13.5px] text-ink-secondary leading-relaxed">
          Sign in to your JobAI account to continue
        </p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-3.5">
        <div className="field">
          <label htmlFor="email" className="field-label">Email address</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            {...register('email')}
            className="field-input"
          />
          {errors.email && <p className="field-error">{errors.email.message}</p>}
        </div>

        <div className="field">
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="password" className="field-label">Password</label>
          </div>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="••••••••"
              {...register('password')}
              className="field-input pr-10"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute inset-y-0 right-0 flex items-center px-3 text-ink-tertiary transition-colors hover:text-ink-secondary cursor-pointer"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword
                ? <EyeOff className="h-[15px] w-[15px]" strokeWidth={1.75} />
                : <Eye    className="h-[15px] w-[15px]" strokeWidth={1.75} />}
            </button>
          </div>
          {errors.password && <p className="field-error">{errors.password.message}</p>}
        </div>

        <Button type="submit" loading={isLoading} size="lg" className="mt-1 w-full rounded-lg">
          Sign in
        </Button>
      </form>

      {/* Divider */}
      <div className="flex items-center gap-3">
        <div className="h-px flex-1 bg-edge" />
        <span className="text-[11.5px] text-ink-tertiary">Don&rsquo;t have an account?</span>
        <div className="h-px flex-1 bg-edge" />
      </div>

      {/* Create account */}
      <Link
        href="/register"
        className="flex h-10 w-full items-center justify-center rounded-lg border border-edge text-[13.5px] font-semibold text-ink-secondary transition-all duration-200 hover:border-brand/40 hover:bg-info-bg hover:text-brand"
      >
        Create an account
      </Link>

      {/* Legal */}
      <p className="text-center text-[11.5px] text-ink-tertiary">
        <Link href="/privacy" className="hover:text-ink-secondary transition-colors underline underline-offset-2">
          Privacy Policy
        </Link>
        {' · '}
        <Link href="/terms" className="hover:text-ink-secondary transition-colors underline underline-offset-2">
          Terms of Service
        </Link>
      </p>
    </div>
  );
}
