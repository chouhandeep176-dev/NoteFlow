import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { OAuthButtons } from '@/components/auth/OAuthButtons';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
  const [searchParams] = useSearchParams();
  const setUser = useAuthStore((s) => s.setUser);

  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');

  const from = location.state?.from?.pathname || '/';

  useEffect(() => {
    const oauthErr = searchParams.get('error');
    if (oauthErr) {
      setServerError(oauthErr);
    }
  }, [searchParams]);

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
      setServerError(
        err.response?.data?.message || 'Unable to sign in. Please try again.'
      );
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      description="Sign in to access your NoteFlow notebooks and AI study tools."
      footer={
        <>
          Don&apos;t have an account?{' '}
          <Link
            to="/register"
            className="font-semibold text-[#414A50] dark:text-[#8BD7D1] hover:underline"
          >
            Create one
          </Link>
        </>
      }
    >
      <OAuthButtons disabled={isSubmitting} />

      <div className="relative flex items-center py-1">
        <div className="flex-grow border-t border-[#85A6B1]/30" />
        <span className="mx-3 shrink-0 text-xs uppercase text-[#85A6B1]">
          or continue with email
        </span>
        <div className="flex-grow border-t border-[#85A6B1]/30" />
      </div>

      {serverError && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-[#414A50] dark:text-[#CAEDDE]">
            Email Address
          </label>
          <Input
            type="email"
            autoComplete="email"
            placeholder="alex.morgan@university.edu"
            {...register('email')}
          />
          {errors.email && (
            <p className="text-xs text-destructive">{errors.email.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-[#414A50] dark:text-[#CAEDDE]">
              Password
            </label>
            <Link
              to="/forgot-password"
              className="text-xs font-medium text-[#85A6B1] hover:text-[#414A50] dark:hover:text-[#8BD7D1]"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Input
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter your password"
              className="pr-10"
              {...register('password')}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#85A6B1] hover:text-[#414A50] dark:hover:text-[#CAEDDE]"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password && (
            <p className="text-xs text-destructive">{errors.password.message}</p>
          )}
        </div>

        <label className="flex items-center gap-2 text-xs text-[#414A50] dark:text-[#CAEDDE] cursor-pointer select-none">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-[#85A6B1] accent-[#414A50]"
            {...register('rememberMe')}
          />
          <span>Remember me for 30 days</span>
        </label>

        <Button
          type="submit"
          disabled={isSubmitting}
          className="w-full bg-[#414A50] text-[#CAEDDE] hover:bg-[#414A50]/90"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Signing in...
            </>
          ) : (
            'Sign In'
          )}
        </Button>
      </form>
    </AuthLayout>
  );
}
