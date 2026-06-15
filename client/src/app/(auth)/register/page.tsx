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

const schema = z
  .object({
    fullName:        z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
    email:           z.string().email('Enter a valid email'),
    password:        z
      .string()
      .min(8, 'At least 8 characters')
      .regex(/[A-Z]/, 'Must include an uppercase letter')
      .regex(/[0-9]/, 'Must include a number')
      .regex(/[^A-Za-z0-9]/, 'Must include a special character'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type FormValues = z.infer<typeof schema>;

export default function RegisterPage() {
  const router      = useRouter();
  const registerFn  = useAuthStore((s) => s.register);
  const isLoading   = useAuthStore((s) => s.isLoading);
  const showToast   = useUiStore((s) => s.showToast);
  const [showPassword,        setShowPassword]        = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (values: FormValues) => {
    try {
      await registerFn({ email: values.email, password: values.password, fullName: values.fullName });
      router.push('/onboarding');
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
          Create your account
        </h1>
        <p className="text-[13.5px] text-ink-secondary leading-relaxed">
          Start finding your next role today — free, forever.
        </p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-3.5">
        <div className="field">
          <label htmlFor="fullName" className="field-label">Full name</label>
          <input
            id="fullName"
            type="text"
            autoComplete="name"
            placeholder="Alex Johnson"
            {...register('fullName')}
            className="field-input"
          />
          {errors.fullName && <p className="field-error">{errors.fullName.message}</p>}
        </div>

        <div className="field">
          <label htmlFor="email" className="field-label">Email</label>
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
          <label htmlFor="password" className="field-label">Password</label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Min 8 chars, uppercase, number, symbol"
              {...register('password')}
              className="field-input pr-10"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute inset-y-0 right-0 flex items-center px-3 text-ink-tertiary transition-colors hover:text-ink-secondary"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword
                ? <EyeOff className="h-4 w-4" strokeWidth={1.75} />
                : <Eye    className="h-4 w-4" strokeWidth={1.75} />}
            </button>
          </div>
          {errors.password && <p className="field-error">{errors.password.message}</p>}
        </div>

        <div className="field">
          <label htmlFor="confirmPassword" className="field-label">Confirm password</label>
          <div className="relative">
            <input
              id="confirmPassword"
              type={showConfirmPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="••••••••"
              {...register('confirmPassword')}
              className="field-input pr-10"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((v) => !v)}
              className="absolute inset-y-0 right-0 flex items-center px-3 text-ink-tertiary transition-colors hover:text-ink-secondary"
              aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
            >
              {showConfirmPassword
                ? <EyeOff className="h-4 w-4" strokeWidth={1.75} />
                : <Eye    className="h-4 w-4" strokeWidth={1.75} />}
            </button>
          </div>
          {errors.confirmPassword && (
            <p className="field-error">{errors.confirmPassword.message}</p>
          )}
        </div>

        <Button type="submit" loading={isLoading} size="lg" className="mt-1 w-full rounded-lg">
          Create account
        </Button>
      </form>

      {/* Sign in link */}
      <p className="text-center text-[13px] text-ink-secondary">
        Already have an account?{' '}
        <Link href="/login" className="font-semibold text-brand transition-colors hover:text-brand-accent">
          Sign in
        </Link>
      </p>

      {/* Legal */}
      <p className="text-center text-[11.5px] text-ink-tertiary">
        By creating an account you agree to our{' '}
        <Link href="/terms" className="hover:text-ink-secondary transition-colors underline underline-offset-2">Terms</Link>
        {' '}and{' '}
        <Link href="/privacy" className="hover:text-ink-secondary transition-colors underline underline-offset-2">Privacy Policy</Link>
        .
      </p>
    </div>
  );
}
