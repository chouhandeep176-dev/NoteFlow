import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, CheckCircle2, Eye, EyeOff, Loader2, Lock } from 'lucide-react';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { authService } from '@/services/authService';

const schema = z
  .object({
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Include at least one uppercase letter')
      .regex(/[a-z]/, 'Include at least one lowercase letter')
      .regex(/[0-9]/, 'Include at least one number'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token') || '';

  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');
  const [done, setDone] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const onSubmit = async ({ password }) => {
    setServerError('');
    if (!token) {
      setServerError('Missing password reset token.');
      return;
    }
    try {
      await authService.resetPassword(token, password);
      setDone(true);
      setTimeout(() => navigate('/login', { replace: true }), 1800);
    } catch (err) {
      setServerError(
        err.response?.data?.message || 'Reset link is invalid or expired.'
      );
    }
  };

  return (
    <AuthLayout
      badgeLabel="ACCOUNT RECOVERY"
      title="Set new password"
      description="Choose a strong password for your account"
      footer={
        <Link to="/login" className="font-semibold text-[#2c7a75] hover:underline">
          Back to Sign In
        </Link>
      }
    >
      {done ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-[#8BD7D1] bg-white p-5 text-center shadow-sm">
          <CheckCircle2 className="h-8 w-8 text-[#2c7a75]" />
          <p className="text-sm font-medium text-[#232c31]">
            Password updated! Redirecting to Sign In...
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {serverError && (
            <div className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {serverError}
            </div>
          )}

          <div className="space-y-1">
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5c6f7a]" />
              <Input
                type={showPassword ? 'text' : 'password'}
                placeholder="New password"
                className="h-11 rounded-xl pl-10 pr-10 bg-white border-[#85A6B1]/35 text-[#232c31] placeholder:text-[#7c929c] shadow-sm focus-visible:ring-1 focus-visible:ring-[#2c7a75] focus-visible:border-[#2c7a75]"
                {...register('password')}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#5c6f7a] hover:text-[#232c31]"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && (
              <p className="text-xs text-red-600">{errors.password.message}</p>
            )}
          </div>

          <div className="space-y-1">
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5c6f7a]" />
              <Input
                type={showPassword ? 'text' : 'password'}
                placeholder="Confirm new password"
                className="h-11 rounded-xl pl-10 bg-white border-[#85A6B1]/35 text-[#232c31] placeholder:text-[#7c929c] shadow-sm focus-visible:ring-1 focus-visible:ring-[#2c7a75] focus-visible:border-[#2c7a75]"
                {...register('confirmPassword')}
              />
            </div>
            {errors.confirmPassword && (
              <p className="text-xs text-red-600">{errors.confirmPassword.message}</p>
            )}
          </div>

          <Button
            type="submit"
            disabled={isSubmitting}
            className="w-full h-11 rounded-xl bg-gradient-to-r from-[#2e7d77] to-[#74d1c9] text-[#142326] font-semibold shadow-sm hover:opacity-95 transition-opacity"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Updating password...
              </>
            ) : (
              <>
                Reset Password
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
