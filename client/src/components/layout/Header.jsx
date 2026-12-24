import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Archive,
  BookOpen,
  FileText,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  ALL_MOCK_PAGES,
  MOCK_ARCHIVE_ITEMS,
  MOCK_NOTEBOOKS,
  MOCK_TRASH_ITEMS,
} from '@/data/mockNotes';

export function Header() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [openPopover, setOpenPopover] = useState(null); // 'trash' | 'archive' | null

  const headerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setSearchFocused(false);
        setOpenPopover(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const query = searchQuery.trim().toLowerCase();
  const matchedNotebooks = query
    ? MOCK_NOTEBOOKS.filter(
        (nb) =>
          nb.title.toLowerCase().includes(query) ||
          nb.courseCode.toLowerCase().includes(query)
      )
    : [];
  const matchedPages = query
    ? ALL_MOCK_PAGES.filter(
        (pg) =>
          pg.title.toLowerCase().includes(query) ||
          pg.excerpt.toLowerCase().includes(query)
      )
    : [];

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-[#85A6B1]/30 bg-background/95 px-4 backdrop-blur-md lg:px-6"
    >
      {/* 1. App Name: NoteFlow */}
      <Link
        to="/"
        className="flex shrink-0 items-center gap-2.5 font-semibold tracking-tight text-[#414A50] dark:text-[#CAEDDE]"
      >
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#414A50] text-[#8BD7D1] shadow-sm">
          <Sparkles className="h-4 w-4" />
        </div>
        <span className="text-base font-bold">NoteFlow</span>
      </Link>

      {/* 2. Global Search Bar */}
      <div className="relative flex-1 max-w-xl">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#85A6B1]" />
        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onFocus={() => {
            setSearchFocused(true);
            setOpenPopover(null);
          }}
          placeholder="Search notebooks, pages, or note content..."
          className="pl-9 pr-14 bg-[#CAEDDE]/30 dark:bg-[#414A50]/40 border-[#85A6B1]/30 text-[#414A50] dark:text-[#CAEDDE] placeholder:text-[#85A6B1] focus:bg-background focus:border-[#8BD7D1]"
        />
        <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-[#85A6B1]/40 bg-background px-1.5 py-0.5 font-mono text-[10px] text-[#85A6B1] sm:inline-block">
          ⌘K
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
                        key={nb.id}
                        type="button"
                        onClick={() => {
                          navigate(`/notebooks/${nb.id}`);
                          setSearchFocused(false);
                          setSearchQuery('');
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm hover:bg-[#CAEDDE]/50 dark:hover:bg-[#414A50] transition-colors"
                      >
                        <span className="flex items-center gap-2 font-medium">
                          <BookOpen className="h-4 w-4 text-[#8BD7D1]" />
                          {nb.title}
                        </span>
                        <Badge variant="secondary">{nb.courseCode}</Badge>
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
                        key={pg.id}
                        type="button"
                        onClick={() => {
                          navigate(`/editor/${pg.id}`);
                          setSearchFocused(false);
                          setSearchQuery('');
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm hover:bg-[#CAEDDE]/50 dark:hover:bg-[#414A50] transition-colors"
                      >
                        <span className="flex items-center gap-2 truncate">
                          <FileText className="h-4 w-4 text-[#85A6B1] shrink-0" />
                          <span className="truncate font-medium">{pg.title}</span>
                        </span>
                        <span className="text-xs text-[#85A6B1] shrink-0 ml-2">
                          {pg.courseCode}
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

      {/* 3. Trash, 4. Archive, 5. Circular Profile */}
      <div className="relative flex shrink-0 items-center gap-1.5">
        {/* Trash Icon */}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setOpenPopover(openPopover === 'trash' ? null : 'trash')}
          aria-label="Trash"
          title="Trash"
          className="text-[#85A6B1] hover:bg-[#CAEDDE]/50 hover:text-[#414A50] dark:hover:bg-[#414A50] dark:hover:text-[#8BD7D1]"
        >
          <Trash2 className="h-4 w-4" />
        </Button>

        {/* Archive Icon */}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setOpenPopover(openPopover === 'archive' ? null : 'archive')}
          aria-label="Archive"
          title="Archive"
          className="text-[#85A6B1] hover:bg-[#CAEDDE]/50 hover:text-[#414A50] dark:hover:bg-[#414A50] dark:hover:text-[#8BD7D1]"
        >
          <Archive className="h-4 w-4" />
        </Button>

        {/* Circular Profile Icon -> /profile */}
        <Link
          to="/profile"
          aria-label="Profile"
          title="Profile"
          className="ml-1 flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#8BD7D1] bg-[#414A50] text-[#CAEDDE] shadow-sm transition-transform duration-150 hover:scale-105 hover:bg-[#414A50]/90"
        >
          <User className="h-4 w-4" />
        </Link>

        {/* Trash Popover */}
        {openPopover === 'trash' && (
          <div className="absolute right-0 top-12 z-40 w-80 rounded-xl border border-[#85A6B1]/40 bg-popover p-3 shadow-lg animate-fade-in">
            <div className="flex items-center justify-between pb-2 border-b border-[#85A6B1]/25">
              <span className="text-sm font-semibold text-[#414A50] dark:text-[#CAEDDE]">
                Trash
              </span>
              <Badge variant="secondary">{MOCK_TRASH_ITEMS.length} items</Badge>
            </div>
            <div className="mt-2 space-y-1.5">
              {MOCK_TRASH_ITEMS.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-lg p-2 hover:bg-[#CAEDDE]/40 dark:hover:bg-[#414A50] transition-colors"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium">{item.title}</p>
                    <p className="text-[11px] text-[#85A6B1]">
                      {item.type} · {item.notebook} · {item.deletedAt}
                    </p>
                  </div>
                  <Button variant="ghost" size="sm" className="h-7 px-2 text-xs">
                    <RotateCcw className="h-3 w-3 mr-1" />
                    Restore
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Archive Popover */}
        {openPopover === 'archive' && (
          <div className="absolute right-0 top-12 z-40 w-80 rounded-xl border border-[#85A6B1]/40 bg-popover p-3 shadow-lg animate-fade-in">
            <div className="flex items-center justify-between pb-2 border-b border-[#85A6B1]/25">
              <span className="text-sm font-semibold text-[#414A50] dark:text-[#CAEDDE]">
                Archive
              </span>
              <Badge variant="secondary">{MOCK_ARCHIVE_ITEMS.length} items</Badge>
            </div>
            <div className="mt-2 space-y-1.5">
              {MOCK_ARCHIVE_ITEMS.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-lg p-2 hover:bg-[#CAEDDE]/40 dark:hover:bg-[#414A50] transition-colors"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium">{item.title}</p>
                    <p className="text-[11px] text-[#85A6B1]">
                      {item.type} · {item.notebook} · {item.archivedAt}
                    </p>
                  </div>
                  <Button variant="ghost" size="sm" className="h-7 px-2 text-xs">
                    <RotateCcw className="h-3 w-3 mr-1" />
                    Unarchive
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
