import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from '@/components/layout/Sidebar';
import { Header } from '@/components/layout/Header';
import { cn } from '@/lib/utils';

export function AppLayout() {
  const location = useLocation();
  const isFullBleedWorkspace =
    location.pathname.startsWith('/editor') ||
    location.pathname.startsWith('/read') ||
    location.pathname.startsWith('/templates/read') ||
    location.pathname === '/ai-assistance';

  return (
    <div className="flex h-screen overflow-hidden bg-background text-foreground">
      <Sidebar />
      <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
        <Header />
        <main
          className={cn(
            'flex-1 overflow-y-auto',
            isFullBleedWorkspace ? 'p-0' : 'p-4 md:p-6 lg:p-8'
          )}
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}
