import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, CheckCircle2, Loader2, Mail } from 'lucide-react';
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
      badgeLabel="ACCOUNT RECOVERY"
      title="Forgot password?"
      description="Enter your email address and we'll send you a secure reset link."
      footer={
        <Link to="/login" className="font-semibold text-[#8BD7D1] hover:underline">
          Back to Sign In
        </Link>
      }
    >
      {submittedMessage ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-[#8BD7D1]/40 bg-[#192025] p-5 text-center">
          <CheckCircle2 className="h-8 w-8 text-[#8BD7D1]" />
          <p className="text-sm font-medium text-[#CAEDDE]">{submittedMessage}</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {serverError && (
            <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-300">
              {serverError}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#CAEDDE]">
              Email Address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#85A6B1]" />
              <Input
                type="email"
                placeholder="you@example.com"
                className="h-10 pl-9 bg-[#192025] border-[#85A6B1]/30 text-white placeholder:text-[#85A6B1] focus-visible:ring-[#8BD7D1]"
                {...register('email')}
              />
            </div>
            {errors.email && (
              <p className="text-xs text-red-400">{errors.email.message}</p>
            )}
          </div>

          <Button
            type="submit"
            disabled={isSubmitting}
            className="w-full h-10 bg-[#8BD7D1] text-[#1b2328] font-semibold hover:bg-[#8BD7D1]/90"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Sending link...
              </>
            ) : (
              <>
                Send Reset Link
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
