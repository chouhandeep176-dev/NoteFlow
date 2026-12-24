import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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

const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters'),
    email: z.string().trim().email('Please enter a valid email address'),
    major: z.string().trim().max(100).optional(),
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
    defaultValues: { name: '', email: '', major: '', password: '', confirmPassword: '' },
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const data = await authService.register({
        name: values.name,
        email: values.email,
        major: values.major || undefined,
        password: values.password,
      });
      setUser(data.user);
      navigate('/', { replace: true });
    } catch (err) {
      setServerError(
        err.response?.data?.message || 'Unable to create account. Please try again.'
      );
    }
  };

  return (
    <AuthLayout
      title="Create your NoteFlow account"
      description="Organize your lectures and study smarter with AI."
      footer={
        <>
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-[#414A50] dark:text-[#8BD7D1] hover:underline"
          >
            Sign in
          </Link>
        </>
      }
    >
      <OAuthButtons disabled={isSubmitting} />

      <div className="relative flex items-center py-1">
        <div className="flex-grow border-t border-[#85A6B1]/30" />
        <span className="mx-3 shrink-0 text-xs uppercase text-[#85A6B1]">
          or register with email
        </span>
        <div className="flex-grow border-t border-[#85A6B1]/30" />
      </div>

      {serverError && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-[#414A50] dark:text-[#CAEDDE]">
            Full Name
          </label>
          <Input placeholder="Alex Morgan" {...register('name')} />
          {errors.name && (
            <p className="text-xs text-destructive">{errors.name.message}</p>
          )}
        </div>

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
          <label className="text-xs font-medium text-[#414A50] dark:text-[#CAEDDE]">
            Major / Field of Study <span className="text-[#85A6B1]">(optional)</span>
          </label>
          <Input placeholder="B.S. Computer Science" {...register('major')} />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-[#414A50] dark:text-[#CAEDDE]">
            Password
          </label>
          <div className="relative">
            <Input
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Min 8 chars, upper, lower & number"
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

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-[#414A50] dark:text-[#CAEDDE]">
            Confirm Password
          </label>
          <Input
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Re-enter your password"
            {...register('confirmPassword')}
          />
          {errors.confirmPassword && (
            <p className="text-xs text-destructive">{errors.confirmPassword.message}</p>
          )}
        </div>

        <Button
          type="submit"
          disabled={isSubmitting}
          className="w-full bg-[#414A50] text-[#CAEDDE] hover:bg-[#414A50]/90"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Creating account...
            </>
          ) : (
            'Create Account'
          )}
        </Button>
      </form>
    </AuthLayout>
  );
}
