import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import apiClient from '@/lib/axios';
import { authService } from '@/services/authService';
import { useAuthStore } from '@/store/useAuthStore';

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().optional(),
});

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const setUser = useAuthStore((s) => s.setUser);

  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');

  const from = location.state?.from?.pathname || '/';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', rememberMe: false },
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const data = await authService.login(values);
      setUser(data.user);
      navigate(from, { replace: true });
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
          err.response?.data?.message || 'Unable to sign in. Please try again.'
        );
      }
    }
  };

  return (
    <AuthLayout
      badgeLabel="WELCOME BACK"
      title="Sign in to NoteFlow"
      description="Continue your workspace"
      footer={
        <>
          Don&apos;t have an account?{' '}
          <Link
            to="/register"
            className="font-semibold text-[#2c7a75] hover:underline"
          >
            Create one
          </Link>
        </>
      }
    >
      {serverError && (
        <div className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1">
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5c6f7a]" />
            <Input
              type="email"
              autoComplete="email"
              placeholder="Email address"
              className="h-11 rounded-xl pl-10 bg-white border-[#85A6B1]/35 text-[#232c31] placeholder:text-[#7c929c] shadow-sm focus-visible:ring-1 focus-visible:ring-[#2c7a75] focus-visible:border-[#2c7a75]"
              {...register('email')}
            />
          </div>
          {errors.email && (
            <p className="text-xs text-red-600">{errors.email.message}</p>
          )}
        </div>

        <div className="space-y-1">
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5c6f7a]" />
            <Input
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Password"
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

        <div className="flex items-center justify-between text-xs">
          <label className="flex items-center gap-2 text-[#414A50] cursor-pointer select-none">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-[#85A6B1] accent-[#2c7a75]"
              {...register('rememberMe')}
            />
            <span>Remember me for 30 days</span>
          </label>
          <Link
            to="/forgot-password"
            className="font-medium text-[#2c7a75] hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <Button
          type="submit"
          disabled={isSubmitting}
          className="w-full h-11 rounded-xl bg-gradient-to-r from-[#2e7d77] to-[#74d1c9] text-[#142326] font-semibold shadow-sm hover:opacity-95 transition-opacity"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Signing in...
            </>
          ) : (
            <>
              Sign in
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </Button>
      </form>
    </AuthLayout>
  );
}
