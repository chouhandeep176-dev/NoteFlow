import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  ChevronDown,
  ChevronRight,
  FileText,
  FolderOpen,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store/useAppStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useNotebookStore } from '@/store/useNotebookStore';

export function Sidebar() {
  const {
    isSidebarCollapsed,
    toggleSidebarCollapse,
    isMobileSidebarOpen,
    setMobileSidebarOpen,
  } = useAppStore();
  const user = useAuthStore((s) => s.user);
  const { notebooks, hasLoaded, fetchNotebooks } = useNotebookStore();

  const [allNotesOpen, setAllNotesOpen] = useState(true);
  const [expandedNotebooks, setExpandedNotebooks] = useState({});

  const toggleNotebookTree = (id) => {
    setExpandedNotebooks((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  useEffect(() => {
    if (!hasLoaded) {
      fetchNotebooks();
    }
  }, [hasLoaded, fetchNotebooks]);

  const closeMobile = () => setMobileSidebarOpen(false);

  const navLinkClass = ({ isActive }) =>
    cn(
      'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-all duration-150',
      isActive
        ? 'bg-[#8BD7D1]/35 text-[#414A50] dark:bg-[#8BD7D1]/20 dark:text-[#CAEDDE] border-l-2 border-[#8BD7D1]'
        : 'text-[#85A6B1] hover:bg-[#CAEDDE]/40 hover:text-[#414A50] dark:hover:bg-[#414A50] dark:hover:text-[#CAEDDE]'
    );

  const sidebarContent = (isMobile = false) => {
    const collapsed = !isMobile && isSidebarCollapsed;

    return (
      <div className="flex h-full flex-col bg-card border-r border-border/80">
        {/* Brand Header (only place NoteFlow appears) + Collapse/Expand Icon */}
        <div
          className={cn(
            'flex h-14 items-center border-b px-3',
            collapsed ? 'justify-center' : 'justify-between'
          )}
        >
          {!collapsed && (
            <Link
              to="/"
              onClick={closeMobile}
              className="flex items-center gap-2.5 font-semibold tracking-tight"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#414A50] text-[#8BD7D1] shadow-sm">
                <Sparkles className="h-4 w-4" />
              </div>
              <span className="text-base text-[#414A50] dark:text-[#CAEDDE]">
                NoteFlow
              </span>
            </Link>
          )}

          {!isMobile && (
            <button
              type="button"
              onClick={toggleSidebarCollapse}
              className="hidden md:inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#85A6B1] hover:bg-[#CAEDDE]/50 hover:text-[#414A50] dark:hover:bg-[#414A50] dark:hover:text-[#8BD7D1] transition-colors"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
          )}

          {isMobile && (
            <button
              onClick={closeMobile}
              className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary"
              aria-label="Close navigation"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Scrollable Navigation */}
        <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-2.5">
          {/* Dashboard */}
          <NavLink to="/" end onClick={closeMobile} className={navLinkClass}>
            <LayoutDashboard className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Dashboard</span>}
          </NavLink>

          {/* New Note (direct link to /new modal/box view) */}
          <NavLink
            to="/new"
            onClick={closeMobile}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-[#414A50] text-[#CAEDDE] shadow-sm'
                  : 'bg-[#CAEDDE]/60 text-[#414A50] hover:bg-[#CAEDDE] dark:bg-[#414A50] dark:text-[#CAEDDE] dark:hover:bg-[#414A50]/80'
              )
            }
          >
            <Plus className="h-4 w-4 shrink-0" />
            {!collapsed && <span>New Note</span>}
          </NavLink>

          {/* AI Assistance */}
          <NavLink to="/ai-assistance" onClick={closeMobile} className={navLinkClass}>
            <Sparkles className="h-4 w-4 shrink-0 text-[#8BD7D1]" />
            {!collapsed && <span>AI Assistance</span>}
          </NavLink>

          {/* All Notes (Expandable Notebooks & Pages) */}
          <div className="space-y-1 pt-1">
            <div className="flex items-center justify-between">
              <NavLink
                to="/notes"
                onClick={closeMobile}
                className={({ isActive }) =>
                  cn(
                    'flex flex-1 items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-[#8BD7D1]/35 text-[#414A50] dark:bg-[#8BD7D1]/20 dark:text-[#CAEDDE]'
                      : 'text-[#85A6B1] hover:bg-[#CAEDDE]/40 hover:text-[#414A50] dark:hover:bg-[#414A50] dark:hover:text-[#CAEDDE]'
                  )
                }
              >
                <FolderOpen className="h-4 w-4 shrink-0" />
                {!collapsed && <span>All Notes</span>}
              </NavLink>
              {!collapsed && (
                <button
                  type="button"
                  onClick={() => setAllNotesOpen((prev) => !prev)}
                  className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary"
                  aria-label="Toggle All Notes"
                >
                  {allNotesOpen ? (
                    <ChevronDown className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5" />
                  )}
                </button>
              )}
            </div>

            {!collapsed && allNotesOpen && (
              <div className="space-y-1 pl-1.5 pt-0.5 animate-fade-in">
                {notebooks.length === 0 ? (
                  <p className="px-2.5 py-1.5 text-xs text-muted-foreground">
                    No notebooks yet.
                  </p>
                ) : (
                  notebooks.map((notebook) => {
                    const isExpanded = !!expandedNotebooks[notebook._id];
                    const pages = notebook.pages || [];
                    return (
                      <div key={notebook._id} className="space-y-0.5">
                        <div className="flex items-center gap-1 rounded-md px-1.5 py-1 hover:bg-secondary/70 transition-colors">
                          <button
                            type="button"
                            onClick={() => toggleNotebookTree(notebook._id)}
                            className="p-0.5 text-muted-foreground hover:text-foreground"
                            aria-label={`Toggle ${notebook.title} pages`}
                            title="Show/hide pages"
                          >
                            {isExpanded ? (
                              <ChevronDown className="h-3.5 w-3.5" />
                            ) : (
                              <ChevronRight className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <Link
                            to={`/notebooks/${notebook._id}`}
                            onClick={closeMobile}
                            className="flex flex-1 items-center gap-2 truncate text-xs font-medium text-foreground/90"
                          >
                            <span
                              className="h-2 w-2 rounded-full shrink-0"
                              style={{ backgroundColor: notebook.color || '#8BD7D1' }}
                            />
                            <span className="truncate">{notebook.title}</span>
                          </Link>
                        </div>

                        {isExpanded && (
                          <div className="ml-4 space-y-0.5 border-l border-border/80 pl-2 animate-fade-in">
                            {pages.length === 0 ? (
                              <p className="px-2 py-1 text-[11px] text-muted-foreground">
                                No pages
                              </p>
                            ) : (
                              pages.map((pg) => (
                                <NavLink
                                  key={pg._id}
                                  to={`/editor/${pg._id}`}
                                  onClick={closeMobile}
                                  className={({ isActive }) =>
                                    cn(
                                      'flex items-center gap-1.5 rounded-md px-2 py-1 text-xs transition-colors truncate',
                                      isActive
                                        ? 'bg-accent text-accent-foreground font-medium'
                                        : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                                    )
                                  }
                                >
                                  <FileText className="h-3 w-3 shrink-0" />
                                  <span className="truncate">{pg.pageTitle}</span>
                                </NavLink>
                              ))
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </div>

        {/* Profile pinned at bottom */}
        <div className="border-t p-2.5">
          <NavLink
            to="/profile"
            onClick={closeMobile}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-2.5 rounded-lg px-2.5 py-2 transition-colors',
                isActive
                  ? 'bg-accent text-accent-foreground'
                  : 'hover:bg-secondary text-foreground',
                collapsed && 'justify-center px-0'
              )
            }
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary text-xs font-semibold">
              <User className="h-4 w-4" />
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium leading-none">
                  {user?.name || 'Student'}
                </p>
                <p className="truncate text-xs text-muted-foreground mt-1">
                  {user?.major || 'NoteFlow Member'}
                </p>
              </div>
            )}
          </NavLink>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden md:block shrink-0 transition-all duration-200 ease-in-out',
          isSidebarCollapsed ? 'w-16' : 'w-64'
        )}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile Drawer Overlay */}
      {isMobileSidebarOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-background/80 backdrop-blur-sm animate-fade-in"
            onClick={closeMobile}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full shadow-xl">
            {sidebarContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
