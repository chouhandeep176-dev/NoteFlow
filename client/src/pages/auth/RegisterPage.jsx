import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail, User } from 'lucide-react';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import apiClient from '@/lib/axios';
import { authService } from '@/services/authService';
import { useAuthStore } from '@/store/useAuthStore';

const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Full name must be at least 2 characters'),
    email: z.string().trim().email('Please enter a valid email address'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Include at least one uppercase letter')
      .regex(/[a-z]/, 'Include at least one lowercase letter')
      .regex(/[0-9]/, 'Include at least one number'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export function RegisterPage() {
  const navigate = useNavigate();
  const setUser = useAuthStore((s) => s.setUser);

  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const data = await authService.register({
        name: values.name,
        email: values.email,
        password: values.password,
      });
      setUser(data.user);
      navigate('/', { replace: true });
    } catch (err) {
      if (!err.response) {
        const apiUrl = apiClient.defaults.baseURL;
        setServerError(
          apiUrl === '/api' && import.meta.env.PROD
            ? 'API URL is not configured for production. Set VITE_API_BASE_URL on Vercel and redeploy.'
            : `Cannot reach the authentication server (${apiUrl}). Please ensure the backend is live.`
        );
      } else {
        setServerError(
          err.response?.data?.message || 'Unable to create account. Please try again.'
        );
      }
    }
  };

  return (
    <AuthLayout
      badgeLabel="GET STARTED"
      title="Create account."
      description="Organize your lectures, templates, and study notes in one place."
      footer={
        <>
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-[#8BD7D1] hover:underline"
          >
            Sign in
          </Link>
        </>
      }
    >
      {serverError && (
        <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-300">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-[#CAEDDE]">
            Full Name
          </label>
          <div className="relative">
            <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#85A6B1]" />
            <Input
              placeholder="Alex Morgan"
              className="h-10 pl-9 bg-[#192025] border-[#85A6B1]/30 text-white placeholder:text-[#85A6B1] focus-visible:ring-1 focus-visible:ring-[#8BD7D1] focus-visible:border-[#8BD7D1]"
              {...register('name')}
            />
          </div>
          {errors.name && (
            <p className="text-xs text-red-400">{errors.name.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-[#CAEDDE]">
            Email Address
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#85A6B1]" />
            <Input
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              className="h-10 pl-9 bg-[#192025] border-[#85A6B1]/30 text-white placeholder:text-[#85A6B1] focus-visible:ring-1 focus-visible:ring-[#8BD7D1] focus-visible:border-[#8BD7D1]"
              {...register('email')}
            />
          </div>
          {errors.email && (
            <p className="text-xs text-red-400">{errors.email.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-[#CAEDDE]">
            Password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#85A6B1]" />
            <Input
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Min 8 chars, upper, lower & number"
              className="h-10 pl-9 pr-10 bg-[#192025] border-[#85A6B1]/30 text-white placeholder:text-[#85A6B1] focus-visible:ring-1 focus-visible:ring-[#8BD7D1] focus-visible:border-[#8BD7D1]"
              {...register('password')}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#85A6B1] hover:text-white"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password && (
            <p className="text-xs text-red-400">{errors.password.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-[#CAEDDE]">
            Confirm Password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#85A6B1]" />
            <Input
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Re-enter your password"
              className="h-10 pl-9 bg-[#192025] border-[#85A6B1]/30 text-white placeholder:text-[#85A6B1] focus-visible:ring-1 focus-visible:ring-[#8BD7D1] focus-visible:border-[#8BD7D1]"
              {...register('confirmPassword')}
            />
          </div>
          {errors.confirmPassword && (
            <p className="text-xs text-red-400">{errors.confirmPassword.message}</p>
          )}
        </div>

        <Button
          type="submit"
          disabled={isSubmitting}
          className="w-full h-10 bg-[#8BD7D1] text-[#1b2328] font-semibold hover:bg-[#8BD7D1]/90 shadow-sm mt-1"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Creating account...
            </>
          ) : (
            <>
              Create Account
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </Button>
      </form>
    </AuthLayout>
  );
}
