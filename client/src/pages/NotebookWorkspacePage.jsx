import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Clock, FileText, Plus, Sparkles } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { MOCK_NOTEBOOKS } from '@/data/mockNotes';

export function NotebookWorkspacePage() {
  const { notebookId } = useParams();
  const notebook =
    MOCK_NOTEBOOKS.find((nb) => nb.id === notebookId) || MOCK_NOTEBOOKS[0];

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
            <Badge variant="outline" className="gap-1.5">
              <span className={`h-2 w-2 rounded-full ${notebook.color}`} />
              {notebook.courseCode}
            </Badge>
            <span className="text-xs text-muted-foreground">
              {notebook.pages.length} pages · Updated {notebook.updatedAt}
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">{notebook.title}</h1>
          <p className="text-sm text-muted-foreground max-w-2xl">
            {notebook.description}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link to="/ai-assistance">
            <Button variant="outline" size="sm">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              Ask AI
            </Button>
          </Link>
          <Link to="/new?mode=blank">
            <Button size="sm">
              <Plus className="h-4 w-4" />
              Add Page
            </Button>
          </Link>
        </div>
      </div>

      {/* Pages Grid */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Notebook Pages
        </h2>
        <div className="grid gap-3">
          {notebook.pages.map((page) => (
            <Link key={page.id} to={`/editor/${page.id}`} className="group">
              <Card className="hover:border-primary/40 hover:shadow-md">
                <CardContent className="flex items-center justify-between gap-4 p-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate font-semibold text-sm group-hover:text-primary transition-colors">
                        {page.title}
                      </h3>
                      <p className="line-clamp-1 text-xs text-muted-foreground mt-0.5">
                        {page.excerpt}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 shrink-0 text-xs text-muted-foreground">
                    <span className="hidden sm:inline">{page.wordCount} words</span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {page.updatedAt}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
