import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppLayout } from '@/layouts/AppLayout';
import { ProtectedRoute, PublicOnlyRoute } from '@/components/auth/AuthGuard';
import { DashboardPage } from '@/pages/DashboardPage';
import { AllNotesPage } from '@/pages/AllNotesPage';
import { NotebookWorkspacePage } from '@/pages/NotebookWorkspacePage';
import { NewNotePage } from '@/pages/NewNotePage';
import { AiAssistancePage } from '@/pages/AiAssistancePage';
import { ProfilePage } from '@/pages/ProfilePage';
import { NoteEditorPage } from '@/pages/NoteEditorPage';
import { NotebookReaderPage } from '@/pages/NotebookReaderPage';
import { TemplatesPage } from '@/pages/TemplatesPage';
import { TemplateReaderPage } from '@/pages/TemplateReaderPage';
import { TrashPage } from '@/pages/TrashPage';
import { ArchivePage } from '@/pages/ArchivePage';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage';
import { VerifyEmailPage } from '@/pages/auth/VerifyEmailPage';
import { useAuthStore } from '@/store/useAuthStore';

export function App() {
  const initAuth = useAuthStore((s) => s.initAuth);

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  return (
    <BrowserRouter>
      <Routes>
        {/* Public Auth Routes */}
        <Route element={<PublicOnlyRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
        </Route>

        <Route path="/verify-email" element={<VerifyEmailPage />} />

        {/* Protected Workspace Routes */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/notes" element={<AllNotesPage />} />
            <Route path="/notebooks/:notebookId" element={<NotebookWorkspacePage />} />
            <Route path="/read/:notebookId" element={<NotebookReaderPage />} />
            <Route path="/new" element={<NewNotePage />} />
            <Route path="/templates" element={<TemplatesPage />} />
            <Route path="/templates/read/:templateId" element={<TemplateReaderPage />} />
            <Route path="/ai-assistance" element={<AiAssistancePage />} />
            <Route path="/editor" element={<NoteEditorPage />} />
            <Route path="/editor/:pageId" element={<NoteEditorPage />} />
            <Route path="/trash" element={<TrashPage />} />
            <Route path="/archive" element={<ArchivePage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
