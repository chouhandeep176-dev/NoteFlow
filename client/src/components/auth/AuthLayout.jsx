import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export function AuthLayout({ title, description, children, footer }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#CAEDDE]/25 dark:bg-background px-4 py-10">
      <Link
        to="/"
        className="mb-6 flex items-center gap-2.5 font-semibold tracking-tight text-[#414A50] dark:text-[#CAEDDE]"
      >
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#414A50] text-[#8BD7D1] shadow-sm">
          <Sparkles className="h-5 w-5" />
        </div>
        <span className="text-xl font-bold">NoteFlow</span>
      </Link>

      <Card className="w-full max-w-md border-[#85A6B1]/30 shadow-md animate-fade-in">
        <CardHeader className="space-y-1 text-center">
          <CardTitle className="text-xl font-bold text-[#414A50] dark:text-[#CAEDDE]">
            {title}
          </CardTitle>
          <CardDescription className="text-sm text-[#85A6B1]">
            {description}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">{children}</CardContent>
      </Card>

      {footer && (
        <div className="mt-5 text-center text-sm text-[#85A6B1]">{footer}</div>
      )}
    </div>
  );
}
