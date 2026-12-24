import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Clock, FileText, Loader2, Plus, Sparkles } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { notebookService } from '@/services/notebookService';

export function NotebookWorkspacePage() {
  const { notebookId } = useParams();
  const [notebook, setNotebook] = useState(null);
  const [notes, setNotes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError('');
    notebookService
      .getNotebookById(notebookId)
      .then((res) => {
        if (!active) return;
        setNotebook(res.notebook);
        setNotes(res.notes || []);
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

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#8BD7D1]" />
      </div>
    );
  }

  if (error || !notebook) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Link
          to="/notes"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to All Notes
        </Link>
        <Card>
          <CardContent className="p-6 text-sm text-destructive">
            {error || 'Notebook not found.'}
          </CardContent>
        </Card>
      </div>
    );
  }

  const allPages = notes.flatMap((n) =>
    (n.pages || [])
      .map((ref) => ref.pageId)
      .filter(Boolean)
      .map((pg) => ({ ...pg, noteTitle: n.noteTitle }))
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6 animate-fade-in">
      <Link
        to="/notes"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to All Notes
      </Link>

      {/* Notebook Header */}
      <div className="flex flex-col gap-4 rounded-xl border bg-card p-6 shadow-sm sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            {notebook.courseCode && (
              <Badge variant="outline" className="gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#8BD7D1]" />
                {notebook.courseCode}
              </Badge>
            )}
            <span className="text-xs text-muted-foreground">
              {allPages.length} {allPages.length === 1 ? 'page' : 'pages'}
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">{notebook.title}</h1>
          {notebook.description && (
            <p className="text-sm text-muted-foreground max-w-2xl">
              {notebook.description}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link to="/ai-assistance">
            <Button variant="outline" size="sm">
              <Sparkles className="h-3.5 w-3.5 text-[#8BD7D1]" />
              Ask AI
            </Button>
          </Link>
          <Link to="/new">
            <Button size="sm" className="bg-[#414A50] text-[#CAEDDE] hover:bg-[#414A50]/90">
              <Plus className="h-4 w-4" />
              New Notebook
            </Button>
          </Link>
        </div>
      </div>

      {/* Pages Grid */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Notebook Pages
        </h2>
        {allPages.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-center text-sm text-muted-foreground">
              No pages yet in this notebook.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-3">
            {allPages.map((page) => (
              <Link key={page._id} to={`/editor/${page._id}`} className="group">
                <Card className="hover:border-[#8BD7D1] hover:shadow-md">
                  <CardContent className="flex items-center justify-between gap-4 p-4">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-muted-foreground group-hover:bg-[#CAEDDE]/60 group-hover:text-[#414A50] transition-colors">
                        <FileText className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="truncate font-semibold text-sm group-hover:text-[#414A50] dark:group-hover:text-[#8BD7D1] transition-colors">
                          {page.pageTitle}
                        </h3>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {page.noteTitle}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 shrink-0 text-xs text-muted-foreground">
                      <span className="hidden sm:inline">{page.wordCount || 0} words</span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {new Date(page.updatedAt).toLocaleDateString()}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
