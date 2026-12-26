import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useEditor, EditorContent } from '@tiptap/react';
import {
  ArrowLeft,
  BookOpen,
  Loader2,
  Maximize2,
  Minimize2,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Sun,
} from 'lucide-react';
import { getTipTapExtensions } from '@/lib/tiptap';
import { notebookService } from '@/services/notebookService';
import { useAppStore } from '@/store/useAppStore';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function NotebookReaderPage() {
  const { notebookId } = useParams();
  const theme = useAppStore((s) => s.theme);
  const toggleTheme = useAppStore((s) => s.toggleTheme);

  const [notebook, setNotebook] = useState(null);
  const [pages, setPages] = useState([]);
  const [activePageId, setActivePageId] = useState(null);
  const [activePage, setActivePage] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isPageLoading, setIsPageLoading] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showPagesSidebar, setShowPagesSidebar] = useState(true);
  const [error, setError] = useState('');

  const editor = useEditor({
    extensions: getTipTapExtensions(''),
    content: '',
    editable: false,
  });

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    notebookService
      .getNotebookById(notebookId)
      .then((res) => {
        if (!active) return;
        setNotebook(res.notebook);
        const extracted = (res.notes || []).flatMap((n) =>
          (n.pages || []).map((ref) => ref.pageId).filter(Boolean)
        );
        setPages(extracted);
        if (extracted.length > 0) {
          setActivePageId(extracted[0]._id);
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err.response?.data?.message || 'Unable to load notebook.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [notebookId]);

  useEffect(() => {
    if (!activePageId) return;
    let active = true;
    setIsPageLoading(true);
    notebookService
      .getPageById(activePageId)
      .then((res) => {
        if (!active) return;
        setActivePage(res.page);
        if (editor && res.page?.content) {
          editor.commands.setContent(res.page.content);
        }
      })
      .finally(() => {
        if (active) setIsPageLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activePageId, editor]);

  useEffect(() => {
    if (!isFullscreen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullscreen]);

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center bg-background">
        <Loader2 className="h-7 w-7 animate-spin text-[#8BD7D1]" />
      </div>
    );
  }

  if (error || !notebook) {
    return (
      <div className="flex h-full items-center justify-center bg-background p-6">
        <div className="rounded-xl border bg-card p-6 text-center max-w-md space-y-3">
          <p className="text-sm font-medium text-destructive">
            {error || 'Notebook not found.'}
          </p>
          <Link to="/notes">
            <Button size="sm">Back to All Notes</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'flex flex-col bg-background text-foreground animate-fade-in',
        isFullscreen ? 'fixed inset-0 z-50 h-screen w-screen' : 'h-full'
      )}
    >
      {/* Sub-header for Reading Mode */}
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-[#85A6B1]/30 bg-card/50 px-4 lg:px-6">
        <div className="flex items-center gap-2.5 min-w-0">
          {!showPagesSidebar && (
            <Button
              type="button"
              size="icon"
              variant="ghost"
              onClick={() => setShowPagesSidebar(true)}
              className="hidden sm:inline-flex h-7 w-7 text-[#85A6B1] hover:text-[#414A50] dark:hover:text-[#CAEDDE]"
              title="Expand pages sidebar"
              aria-label="Expand pages sidebar"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </Button>
          )}
          <Link
            to="/notes"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#85A6B1] hover:text-[#414A50] dark:hover:text-[#CAEDDE]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Notes
          </Link>
          <span className="text-[#85A6B1]/40">/</span>
          <h1 className="truncate text-sm font-bold text-[#414A50] dark:text-[#CAEDDE]">
            {notebook.title}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden sm:inline-flex rounded-full border border-[#8BD7D1]/50 bg-[#CAEDDE]/40 dark:bg-[#414A50] px-2.5 py-0.5 text-[11px] font-medium text-[#414A50] dark:text-[#CAEDDE]">
            Reading Mode
          </span>
          {activePageId && (
            <Link to={`/editor/${activePageId}`}>
              <Button size="sm" variant="outline" className="h-7 px-2.5 text-xs">
                <Pencil className="h-3 w-3" />
                Edit
              </Button>
            </Link>
          )}
          {isFullscreen && (
            <Button
              type="button"
              size="icon"
              variant="ghost"
              onClick={toggleTheme}
              className="h-7 w-7 text-[#85A6B1] hover:text-[#414A50] dark:hover:text-[#CAEDDE]"
              title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-[#8BD7D1]" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </Button>
          )}
          <Button
            type="button"
            size="icon"
            variant="outline"
            onClick={() => setIsFullscreen((v) => !v)}
            className="h-7 w-7"
            title={isFullscreen ? 'Return to normal size' : 'Fullscreen'}
            aria-label={isFullscreen ? 'Return to normal size' : 'Fullscreen'}
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </Button>
        </div>
      </div>

      {/* Main Content: Page Navigation + Read-Only Canvas */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Left Slide Navigation (Collapsible) */}
        {showPagesSidebar && (
          <aside className="w-60 shrink-0 border-r bg-card/40 overflow-y-auto p-3 space-y-2 hidden sm:block">
            <div className="flex items-center justify-between px-1 pb-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#85A6B1]">
                <BookOpen className="h-3.5 w-3.5" />
                <span>Pages ({pages.length})</span>
              </div>
              <button
                type="button"
                onClick={() => setShowPagesSidebar(false)}
                className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[#85A6B1] hover:bg-secondary hover:text-foreground"
                title="Collapse pages sidebar"
                aria-label="Collapse pages sidebar"
              >
                <PanelLeftClose className="h-3.5 w-3.5" />
              </button>
            </div>

          {pages.map((pg, idx) => {
            const isSelected = pg._id === activePageId;
            return (
              <button
                key={pg._id}
                type="button"
                onClick={() => setActivePageId(pg._id)}
                className={cn(
                  'w-full rounded-xl border p-2.5 text-left transition-all',
                  isSelected
                    ? 'border-[#8BD7D1] bg-[#CAEDDE]/40 dark:bg-[#414A50] shadow-sm'
                    : 'border-[#85A6B1]/25 bg-card hover:border-[#8BD7D1]/60'
                )}
              >
                <div className="flex items-center justify-between mb-1">
                  <span
                    className={cn(
                      'inline-flex h-5 min-w-[20px] items-center justify-center rounded px-1.5 text-[10px] font-bold',
                      isSelected
                        ? 'bg-[#414A50] text-[#8BD7D1]'
                        : 'bg-secondary text-muted-foreground'
                    )}
                  >
                    {idx + 1}
                  </span>
                  <span className="text-[10px] text-muted-foreground">
                    {pg.wordCount || 0}w
                  </span>
                </div>
                <p className="truncate text-xs font-semibold">{pg.pageTitle}</p>
              </button>
            );
          })}
          </aside>
        )}

        {/* Read-Only Document Area */}
        <main className="flex-1 overflow-y-auto px-6 py-8 md:px-14">
          {pages.length > 1 && (
            <div className="mb-5 flex gap-2 overflow-x-auto pb-2 sm:hidden">
              {pages.map((pg, idx) => (
                <button
                  key={pg._id}
                  type="button"
                  onClick={() => setActivePageId(pg._id)}
                  className={cn(
                    'shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium',
                    pg._id === activePageId
                      ? 'border-[#8BD7D1] bg-[#CAEDDE]/40 text-[#414A50]'
                      : 'bg-card text-muted-foreground'
                  )}
                >
                  {idx + 1}. {pg.pageTitle}
                </button>
              ))}
            </div>
          )}

          {isPageLoading ? (
            <div className="flex h-48 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-[#8BD7D1]" />
            </div>
          ) : (
            <article className="mx-auto max-w-3xl space-y-5">
              <h2 className="text-3xl font-bold tracking-tight text-[#414A50] dark:text-[#CAEDDE]">
                {activePage?.pageTitle}
              </h2>
              <EditorContent editor={editor} />
            </article>
          )}
        </main>
      </div>
    </div>
  );
}
