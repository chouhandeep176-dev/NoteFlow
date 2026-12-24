import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { Button } from '@/components/ui/button';
import { authService } from '@/services/authService';
import { useAuthStore } from '@/store/useAuthStore';

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const setUser = useAuthStore((s) => s.setUser);

  const [status, setStatus] = useState(token ? 'loading' : 'error');
  const [message, setMessage] = useState(
    token ? 'Verifying your email address...' : 'Missing verification token.'
  );

  useEffect(() => {
    if (!token) return;
    let active = true;
    authService
      .verifyEmail(token)
      .then((res) => {
        if (!active) return;
        setStatus('success');
        setMessage(res.message || 'Your email has been verified!');
        if (res.user) setUser(res.user);
      })
      .catch((err) => {
        if (!active) return;
        setStatus('error');
        setMessage(
          err.response?.data?.message || 'Verification link is invalid or expired.'
        );
      });
    return () => {
      active = false;
    };
  }, [token, setUser]);

  return (
    <AuthLayout
      title="Email Verification"
      description="Confirming your NoteFlow account email."
    >
      <div className="flex flex-col items-center gap-4 py-4 text-center">
        {status === 'loading' && (
          <Loader2 className="h-9 w-9 animate-spin text-[#8BD7D1]" />
        )}
        {status === 'success' && (
          <CheckCircle2 className="h-9 w-9 text-[#414A50] dark:text-[#8BD7D1]" />
        )}
        {status === 'error' && <XCircle className="h-9 w-9 text-destructive" />}

        <p className="text-sm font-medium text-[#414A50] dark:text-[#CAEDDE]">
          {message}
        </p>

        <Link to="/" className="w-full">
          <Button className="w-full bg-[#414A50] text-[#CAEDDE] hover:bg-[#414A50]/90">
            Continue to NoteFlow
          </Button>
        </Link>
      </div>
    </AuthLayout>
  );
}
