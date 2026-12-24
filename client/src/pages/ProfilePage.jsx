import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  GraduationCap,
  LogOut,
  MailCheck,
  Moon,
  Palette,
  ShieldCheck,
  Sparkles,
  Sun,
  User,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { useAppStore } from '@/store/useAppStore';
import { useAuthStore } from '@/store/useAuthStore';
import { authService } from '@/services/authService';

export function ProfilePage() {
  const navigate = useNavigate();
  const { theme, setTheme } = useAppStore();
  const { user, logout } = useAuthStore();
  const [verifyNotice, setVerifyNotice] = useState('');
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    await logout();
    navigate('/login', { replace: true });
  };

  const handleResendVerification = async () => {
    try {
      const res = await authService.resendVerification();
      setVerifyNotice(res.message || 'Verification email sent.');
    } catch (err) {
      setVerifyNotice(err.response?.data?.message || 'Could not send email.');
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-fade-in">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Profile &amp; Settings</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage your student profile, security status, and theme appearance.
          </p>
        </div>

        <Button
          variant="outline"
          onClick={handleLogout}
          disabled={isLoggingOut}
          className="border-destructive/40 text-destructive hover:bg-destructive/10"
        >
          <LogOut className="h-4 w-4" />
          {isLoggingOut ? 'Signing out...' : 'Sign Out'}
        </Button>
      </div>

      {/* Student Profile Card */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#414A50] text-[#CAEDDE]">
                <User className="h-7 w-7" />
              </div>
              <div>
                <CardTitle>{user?.name || 'Student'}</CardTitle>
                <CardDescription className="flex items-center gap-2 mt-1">
                  <GraduationCap className="h-3.5 w-3.5" />
                  {user?.major || 'Student'}
                </CardDescription>
              </div>
            </div>

            {user?.isEmailVerified ? (
              <Badge className="gap-1.5 bg-[#CAEDDE] text-[#414A50] border-[#8BD7D1]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Email Verified
              </Badge>
            ) : (
              <div className="flex items-center gap-2">
                <Badge variant="outline">Email Unverified</Badge>
                <Button size="sm" variant="outline" onClick={handleResendVerification}>
                  <MailCheck className="h-3.5 w-3.5" />
                  Resend Verification
                </Button>
              </div>
            )}
          </div>
          {verifyNotice && (
            <p className="mt-2 text-xs font-medium text-[#414A50] dark:text-[#8BD7D1]">
              {verifyNotice}
            </p>
          )}
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Full Name</label>
            <Input value={user?.name || ''} readOnly />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Email Address</label>
            <Input value={user?.email || ''} readOnly />
          </div>
        </CardContent>
      </Card>

      {/* Connected OAuth Providers */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#8BD7D1]" />
            Connected Sign-In Methods
          </CardTitle>
          <CardDescription>
            OAuth 2.0 providers linked to your NoteFlow account.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {['google', 'github', 'microsoft'].map((provider) => {
            const connected = user?.connectedProviders?.[provider];
            return (
              <Badge
                key={provider}
                variant={connected ? 'default' : 'outline'}
                className="capitalize px-3 py-1"
              >
                {provider}: {connected ? 'Connected' : 'Not linked'}
              </Badge>
            );
          })}
        </CardContent>
      </Card>

      {/* Appearance & Theme */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Palette className="h-4 w-4 text-[#8BD7D1]" />
            Appearance
          </CardTitle>
          <CardDescription>
            Switch between light and dark CSS variable themes.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button
            variant={theme === 'light' ? 'default' : 'outline'}
            onClick={() => setTheme('light')}
          >
            <Sun className="h-4 w-4" />
            Light Theme
          </Button>
          <Button
            variant={theme === 'dark' ? 'default' : 'outline'}
            onClick={() => setTheme('dark')}
          >
            <Moon className="h-4 w-4" />
            Dark Theme
          </Button>
        </CardContent>
      </Card>

      {/* AI Preferences */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#8BD7D1]" />
            AI Study Preferences
          </CardTitle>
          <CardDescription>
            Default tone and formatting style for NoteFlow AI quick actions.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Badge>Academic Concise</Badge>
            <Badge variant="secondary">Step-by-Step Explanations</Badge>
            <Badge variant="outline">Auto-Generate Summary</Badge>
          </div>
          <Separator />
          <div className="text-xs text-muted-foreground">
            Protected by HTTP-only JWT sessions, bcrypt password hashing, rate limiting, and CSRF verification.
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
