import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';

export function OAuthCallbackPage() {
  const navigate = useNavigate();
  const initAuth = useAuthStore((s) => s.initAuth);

  useEffect(() => {
    let active = true;
    initAuth().then((user) => {
      if (!active) return;
      if (user) {
        navigate('/', { replace: true });
      } else {
        navigate(
          '/login?error=' +
            encodeURIComponent(
              'OAuth session could not be established. Check cookie/CORS settings.'
            ),
          { replace: true }
        );
      }
    });
    return () => {
      active = false;
    };
  }, [initAuth, navigate]);

  return (
    <div className="flex h-screen items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-3">
        <Loader2 className="h-7 w-7 animate-spin text-[#8BD7D1]" />
        <p className="text-sm font-medium text-[#85A6B1]">Completing sign-in...</p>
      </div>
    </div>
  );
}
