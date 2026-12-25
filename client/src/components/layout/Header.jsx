import { useState, useRef, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Archive,
  BookOpen,
  FileText,
  Menu,
  Moon,
  Search,
  Sun,
  Trash2,
  User,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store/useAppStore';
import { useNotebookStore } from '@/store/useNotebookStore';

export function Header() {
  const navigate = useNavigate();
  const { theme, toggleTheme, setMobileSidebarOpen } = useAppStore();
  const { notebooks, hasLoaded, fetchNotebooks } = useNotebookStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  const headerRef = useRef(null);
  const searchInputRef = useRef(null);

  useEffect(() => {
    if (!hasLoaded) {
      fetchNotebooks();
    }
  }, [hasLoaded, fetchNotebooks]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Ctrl + K / Cmd + K global search shortcut
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchFocused(true);
      } else if (e.key === 'Escape') {
        setSearchFocused(false);
        searchInputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const query = searchQuery.trim().toLowerCase();
  const matchedNotebooks = query
    ? notebooks.filter(
        (nb) =>
          nb.title?.toLowerCase().includes(query) ||
          nb.description?.toLowerCase().includes(query)
      )
    : [];

  const allPages = notebooks.flatMap((nb) =>
    (nb.pages || []).map((pg) => ({
      ...pg,
      notebookTitle: nb.title,
    }))
  );

  const matchedPages = query
    ? allPages.filter(
        (pg) =>
          pg.pageTitle?.toLowerCase().includes(query) ||
          pg.notebookTitle?.toLowerCase().includes(query)
      )
    : [];

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-[#85A6B1]/30 bg-background/95 px-4 backdrop-blur-md lg:px-6"
    >
      {/* Mobile Sidebar Trigger */}
      <Button
        variant="ghost"
        size="icon"
        className="md:hidden shrink-0 text-[#85A6B1]"
        onClick={() => setMobileSidebarOpen(true)}
        aria-label="Open navigation"
      >
        <Menu className="h-5 w-5" />
      </Button>

      {/* Global Search Bar */}
      <div className="relative flex-1 max-w-xl">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#85A6B1]" />
        <Input
          ref={searchInputRef}
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setSearchFocused(true);
          }}
          onFocus={() => setSearchFocused(true)}
          placeholder="Search notebooks and pages..."
          className="pl-9 pr-16 bg-[#CAEDDE]/30 dark:bg-[#414A50]/40 border-[#85A6B1]/30 text-[#414A50] dark:text-[#CAEDDE] placeholder:text-[#85A6B1] focus:bg-background focus:border-[#8BD7D1]"
        />
        <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-[#85A6B1]/40 bg-background px-1.5 py-0.5 font-mono text-[10px] text-[#85A6B1] sm:inline-block">
          Ctrl+K
        </kbd>

        {/* Live Search Results Dropdown */}
        {searchFocused && query.length > 0 && (
          <div className="absolute left-0 right-0 top-11 z-40 rounded-xl border border-[#85A6B1]/40 bg-popover p-2 shadow-lg animate-fade-in">
            {matchedNotebooks.length === 0 && matchedPages.length === 0 ? (
              <p className="px-3 py-4 text-center text-xs text-[#85A6B1]">
                No matching notebooks or pages found.
              </p>
            ) : (
              <div className="max-h-72 overflow-y-auto space-y-2">
                {matchedNotebooks.length > 0 && (
                  <div>
                    <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#85A6B1]">
                      Notebooks
                    </p>
                    {matchedNotebooks.map((nb) => (
                      <button
                        key={nb._id}
                        type="button"
                        onClick={() => {
                          navigate(
                            nb.firstPageId
                              ? `/editor/${nb.firstPageId}`
                              : `/notebooks/${nb._id}`
                          );
                          setSearchFocused(false);
                          setSearchQuery('');
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm hover:bg-[#CAEDDE]/50 dark:hover:bg-[#414A50] transition-colors"
                      >
                        <span className="flex items-center gap-2 font-medium truncate">
                          <BookOpen className="h-4 w-4 text-[#8BD7D1] shrink-0" />
                          <span className="truncate">{nb.title}</span>
                        </span>
                        <span className="text-xs text-[#85A6B1] shrink-0 ml-2">
                          {(nb.pages || []).length} pages
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {matchedPages.length > 0 && (
                  <div>
                    <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#85A6B1]">
                      Pages
                    </p>
                    {matchedPages.map((pg) => (
                      <button
                        key={pg._id}
                        type="button"
                        onClick={() => {
                          navigate(`/editor/${pg._id}`);
                          setSearchFocused(false);
                          setSearchQuery('');
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm hover:bg-[#CAEDDE]/50 dark:hover:bg-[#414A50] transition-colors"
                      >
                        <span className="flex items-center gap-2 truncate">
                          <FileText className="h-4 w-4 text-[#85A6B1] shrink-0" />
                          <span className="truncate font-medium">{pg.pageTitle}</span>
                        </span>
                        <span className="text-xs text-[#85A6B1] shrink-0 ml-2 truncate max-w-[140px]">
                          {pg.notebookTitle}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right Actions: Trash, Archive, Theme Toggle, Profile */}
      <div className="flex shrink-0 items-center gap-1.5">
        <NavLink
          to="/trash"
          aria-label="Trash"
          title="Trash"
          className={({ isActive }) =>
            cn(
              'inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors',
              isActive
                ? 'bg-[#8BD7D1]/30 text-[#414A50] dark:text-[#8BD7D1]'
                : 'text-[#85A6B1] hover:bg-[#CAEDDE]/50 hover:text-[#414A50] dark:hover:bg-[#414A50] dark:hover:text-[#8BD7D1]'
            )
          }
        >
          <Trash2 className="h-4 w-4" />
        </NavLink>

        <NavLink
          to="/archive"
          aria-label="Archive"
          title="Archive"
          className={({ isActive }) =>
            cn(
              'inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors',
              isActive
                ? 'bg-[#8BD7D1]/30 text-[#414A50] dark:text-[#8BD7D1]'
                : 'text-[#85A6B1] hover:bg-[#CAEDDE]/50 hover:text-[#414A50] dark:hover:bg-[#414A50] dark:hover:text-[#8BD7D1]'
            )
          }
        >
          <Archive className="h-4 w-4" />
        </NavLink>

        <Button
          variant="ghost"
          size="icon"
          onClick={toggleTheme}
          aria-label="Toggle theme"
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          className="text-[#85A6B1] hover:bg-[#CAEDDE]/50 hover:text-[#414A50] dark:hover:bg-[#414A50] dark:hover:text-[#8BD7D1]"
        >
          {theme === 'dark' ? (
            <Sun className="h-4 w-4 text-[#8BD7D1]" />
          ) : (
            <Moon className="h-4 w-4" />
          )}
        </Button>

        <Link
          to="/profile"
          aria-label="Profile"
          title="Profile"
          className="ml-1 flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#8BD7D1] bg-[#414A50] text-[#CAEDDE] shadow-sm transition-transform duration-150 hover:scale-105 hover:bg-[#414A50]/90"
        >
          <User className="h-4 w-4" />
        </Link>
      </div>
    </header>
  );
}
