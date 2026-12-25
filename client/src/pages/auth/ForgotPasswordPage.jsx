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
      description="Enter your email to receive a reset link"
      footer={
        <Link to="/login" className="font-semibold text-[#2c7a75] hover:underline">
          Back to Sign In
        </Link>
      }
    >
      {submittedMessage ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-[#8BD7D1] bg-white p-5 text-center shadow-sm">
          <CheckCircle2 className="h-8 w-8 text-[#2c7a75]" />
          <p className="text-sm font-medium text-[#232c31]">{submittedMessage}</p>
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
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5c6f7a]" />
              <Input
                type="email"
                placeholder="Email address"
                className="h-11 rounded-xl pl-10 bg-white border-[#85A6B1]/35 text-[#232c31] placeholder:text-[#7c929c] shadow-sm focus-visible:ring-1 focus-visible:ring-[#2c7a75] focus-visible:border-[#2c7a75]"
                {...register('email')}
              />
            </div>
            {errors.email && (
              <p className="text-xs text-red-600">{errors.email.message}</p>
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
