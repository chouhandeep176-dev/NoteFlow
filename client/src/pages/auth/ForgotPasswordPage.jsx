import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { authService } from '@/services/authService';

const schema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
});

export function ForgotPasswordPage() {
  const [submittedMessage, setSubmittedMessage] = useState('');
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: '' },
  });

  const onSubmit = async ({ email }) => {
    setServerError('');
    try {
      const res = await authService.forgotPassword(email);
      setSubmittedMessage(
        res.message || 'If an account exists, a password reset link has been sent.'
      );
    } catch (err) {
      setServerError(err.response?.data?.message || 'Unable to process request.');
    }
  };

  return (
    <AuthLayout
      title="Forgot your password?"
      description="Enter your email and we'll send you a secure reset link."
      footer={
        <Link
          to="/login"
          className="font-semibold text-[#414A50] dark:text-[#8BD7D1] hover:underline"
        >
          Back to Sign In
        </Link>
      }
    >
      {submittedMessage ? (
        <div className="flex flex-col items-center gap-3 rounded-xl bg-[#CAEDDE]/40 dark:bg-[#414A50]/50 p-5 text-center">
          <CheckCircle2 className="h-8 w-8 text-[#414A50] dark:text-[#8BD7D1]" />
          <p className="text-sm font-medium text-[#414A50] dark:text-[#CAEDDE]">
            {submittedMessage}
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {serverError && (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
              {serverError}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#414A50] dark:text-[#CAEDDE]">
              Email Address
            </label>
            <Input
              type="email"
              placeholder="alex.morgan@university.edu"
              {...register('email')}
            />
            {errors.email && (
              <p className="text-xs text-destructive">{errors.email.message}</p>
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
                Sending link...
              </>
            ) : (
              'Send Reset Link'
            )}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
