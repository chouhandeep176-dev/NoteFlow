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
      title="Welcome back."
      description="Sign in to return to your notebooks and pick up where you left off."
      footer={
        <>
          Don&apos;t have an account?{' '}
          <Link
            to="/register"
            className="font-semibold text-[#8BD7D1] hover:underline"
          >
            Create one
          </Link>
        </>
      }
    >
      {serverError && (
        <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-300">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-[#CAEDDE]">
            Email address
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#85A6B1]" />
            <Input
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              className="h-10 pl-9 bg-[#192025] border-[#85A6B1]/30 text-white placeholder:text-[#85A6B1] focus-visible:ring-[#8BD7D1]"
              {...register('email')}
            />
          </div>
          {errors.email && (
            <p className="text-xs text-red-400">{errors.email.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-[#CAEDDE]">
              Password
            </label>
            <Link
              to="/forgot-password"
              className="text-xs font-medium text-[#8BD7D1] hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#85A6B1]" />
            <Input
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter your password"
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

        <label className="flex items-center gap-2 text-xs text-[#85A6B1] cursor-pointer select-none">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-[#85A6B1]/50 bg-[#192025] accent-[#8BD7D1]"
            {...register('rememberMe')}
          />
          <span>Remember me for 30 days</span>
        </label>

        <Button
          type="submit"
          disabled={isSubmitting}
          className="w-full h-10 bg-[#8BD7D1] text-[#1b2328] font-semibold hover:bg-[#8BD7D1]/90"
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
