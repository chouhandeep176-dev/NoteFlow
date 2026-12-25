import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Check,
  CheckCircle2,
  GraduationCap,
  Loader2,
  LogOut,
  MailCheck,
  Moon,
  Palette,
  Pencil,
  ShieldCheck,
  Sparkles,
  Sun,
  User,
  X,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useAppStore } from '@/store/useAppStore';
import { useAuthStore } from '@/store/useAuthStore';
import { authService } from '@/services/authService';
import { cn } from '@/lib/utils';

const AI_TONE_OPTIONS = [
  { id: 'academic', label: 'Academic Concise' },
  { id: 'concise', label: 'Quick Bullet Summary' },
  { id: 'detailed', label: 'Step-by-Step Detailed' },
];

export function ProfilePage() {
  const navigate = useNavigate();
  const { theme, setTheme } = useAppStore();
  const { user, setUser, logout } = useAuthStore();

  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [major, setMajor] = useState(user?.major || 'Student');
  const [bio, setBio] = useState(user?.bio || '');
  const [aiTone, setAiTone] = useState(user?.aiTone || 'academic');

  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState('');
  const [verifyNotice, setVerifyNotice] = useState('');
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    if (!isEditing && user) {
      setName(user.name || '');
      setMajor(user.major || 'Student');
      setBio(user.bio || '');
      setAiTone(user.aiTone || 'academic');
    }
  }, [user, isEditing]);

  const handleStartEdit = () => {
    setSaveError('');
    setSaveSuccess('');
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setName(user?.name || '');
    setMajor(user?.major || 'Student');
    setBio(user?.bio || '');
    setAiTone(user?.aiTone || 'academic');
    setSaveError('');
    setIsEditing(false);
  };

  const handleSaveChanges = async (e) => {
    e.preventDefault();
    setSaveError('');
    setSaveSuccess('');

    if (name.trim().length < 2) {
      setSaveError('Full name must be at least 2 characters.');
      return;
    }

    setIsSaving(true);
    try {
      const res = await authService.updateProfile({
        name: name.trim(),
        major: major.trim() || 'Student',
        bio: bio.trim(),
        aiTone,
      });
      if (res.user) {
        setUser(res.user);
      }
      setIsEditing(false);
      setSaveSuccess('Profile updated successfully.');
    } catch (err) {
      setSaveError(err.response?.data?.message || 'Unable to update profile.');
    } finally {
      setIsSaving(false);
    }
  };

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

  const initials = (user?.name || 'S')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#414A50] dark:text-[#CAEDDE]">
            Profile &amp; Settings
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage your student identity, study preferences, and workspace appearance.
          </p>
        </div>

        <Button
          variant="outline"
          onClick={handleLogout}
          disabled={isLoggingOut}
          className="border-destructive/40 text-destructive hover:bg-destructive/10 self-start sm:self-auto"
        >
          <LogOut className="h-4 w-4" />
          {isLoggingOut ? 'Signing out...' : 'Sign Out'}
        </Button>
      </div>

      {/* Feedback Banners */}
      {saveSuccess && (
        <div className="rounded-xl border border-[#8BD7D1] bg-[#CAEDDE]/40 dark:bg-[#414A50]/60 px-4 py-2.5 text-xs font-medium text-[#414A50] dark:text-[#CAEDDE]">
          {saveSuccess}
        </div>
      )}
      {saveError && (
        <div className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-2.5 text-xs font-medium text-destructive">
          {saveError}
        </div>
      )}

      {/* Section 1: Student Profile Details (Read-Only by default) */}
      <Card className="border-[#85A6B1]/30">
        <CardHeader className="border-b border-border/60 pb-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-[#8BD7D1] bg-[#414A50] text-base font-bold text-[#CAEDDE] shadow-sm">
                {initials || <User className="h-6 w-6" />}
              </div>
              <div className="min-w-0">
                <CardTitle className="text-lg truncate">{user?.name || 'Student'}</CardTitle>
                <CardDescription className="flex items-center gap-1.5 mt-1">
                  <GraduationCap className="h-3.5 w-3.5 text-[#8BD7D1]" />
                  <span>{user?.major || 'Student'}</span>
                </CardDescription>
              </div>
            </div>

            {!isEditing && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleStartEdit}
                className="border-[#85A6B1]/40 hover:border-[#8BD7D1] hover:bg-[#CAEDDE]/30 self-start sm:self-auto"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit Profile
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent className="pt-5">
          <form onSubmit={handleSaveChanges} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">
                  Full Name
                </label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  readOnly={!isEditing}
                  disabled={isSaving}
                  className={cn(!isEditing && 'bg-secondary/40 cursor-default focus-visible:ring-0')}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">
                  Field of Study
                </label>
                <Input
                  value={major}
                  onChange={(e) => setMajor(e.target.value)}
                  readOnly={!isEditing}
                  disabled={isSaving}
                  placeholder="e.g., B.S. Computer Science"
                  className={cn(!isEditing && 'bg-secondary/40 cursor-default focus-visible:ring-0')}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Email Address <span className="text-[11px] opacity-75">(Read-only)</span>
              </label>
              <Input
                value={user?.email || ''}
                readOnly
                className="bg-secondary/40 text-muted-foreground cursor-not-allowed focus-visible:ring-0"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Bio</label>
              <Textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                readOnly={!isEditing}
                disabled={isSaving}
                placeholder={
                  isEditing
                    ? 'Write a short bio about your courses or study goals...'
                    : 'No bio added yet.'
                }
                className={cn(
                  'min-h-[88px] resize-none',
                  !isEditing && 'bg-secondary/40 cursor-default focus-visible:ring-0'
                )}
              />
            </div>

            {isEditing && (
              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-border/60">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCancelEdit}
                  disabled={isSaving}
                >
                  <X className="h-4 w-4" />
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSaving}
                  className="bg-[#414A50] text-[#CAEDDE] hover:bg-[#414A50]/90"
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Check className="h-4 w-4" />
                      Save Changes
                    </>
                  )}
                </Button>
              </div>
            )}
          </form>
        </CardContent>
      </Card>

      {/* Section 2: Appearance & AI Study Preferences */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="border-[#85A6B1]/30">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Palette className="h-4 w-4 text-[#8BD7D1]" />
              Appearance
            </CardTitle>
            <CardDescription>
              Switch between NoteFlow light and dark themes.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Button
              type="button"
              variant={theme === 'light' ? 'default' : 'outline'}
              onClick={() => setTheme('light')}
              className={cn(
                theme === 'light' && 'bg-[#414A50] text-[#CAEDDE] hover:bg-[#414A50]/90'
              )}
            >
              <Sun className="h-4 w-4" />
              Light Theme
            </Button>
            <Button
              type="button"
              variant={theme === 'dark' ? 'default' : 'outline'}
              onClick={() => setTheme('dark')}
              className={cn(
                theme === 'dark' && 'bg-[#414A50] text-[#CAEDDE] hover:bg-[#414A50]/90'
              )}
            >
              <Moon className="h-4 w-4" />
              Dark Theme
            </Button>
          </CardContent>
        </Card>

        <Card className="border-[#85A6B1]/30">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#8BD7D1]" />
              AI Study Preferences
            </CardTitle>
            <CardDescription>
              {isEditing
                ? 'Select your default AI response style.'
                : 'Default tone used for AI note actions.'}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {AI_TONE_OPTIONS.map((opt) => {
              const active = aiTone === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={!isEditing}
                  onClick={() => isEditing && setAiTone(opt.id)}
                  className={cn(
                    'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                    active
                      ? 'border-[#8BD7D1] bg-[#CAEDDE]/50 text-[#414A50] dark:bg-[#414A50] dark:text-[#CAEDDE]'
                      : 'bg-background text-muted-foreground',
                    !isEditing && 'cursor-default opacity-80'
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* Section 3: Account Security & Verification */}
      <Card className="border-[#85A6B1]/30">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#8BD7D1]" />
            Account &amp; Security
          </CardTitle>
          <CardDescription>
            Email verification status and session protection details.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            {user?.isEmailVerified ? (
              <Badge className="gap-1.5 bg-[#CAEDDE] text-[#414A50] border-[#8BD7D1]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Email Verified
              </Badge>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline">Email Unverified</Badge>
                <Button size="sm" variant="outline" onClick={handleResendVerification}>
                  <MailCheck className="h-3.5 w-3.5" />
                  Resend Verification
                </Button>
              </div>
            )}
            {verifyNotice && (
              <p className="text-xs font-medium text-[#414A50] dark:text-[#8BD7D1]">
                {verifyNotice}
              </p>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            Protected by HttpOnly JWT sessions, bcrypt hashing, and CSRF verification.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
