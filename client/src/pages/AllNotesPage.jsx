import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Clock, LayoutGrid, List, Loader2, Plus } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useNotebookStore } from '@/store/useNotebookStore';
import { cn } from '@/lib/utils';

export function AllNotesPage() {
  const { notebooks, isLoading, hasLoaded, fetchNotebooks } = useNotebookStore();
  const [viewMode, setViewMode] = useState('grid');
  const [courseFilter, setCourseFilter] = useState('ALL');

  useEffect(() => {
    if (!hasLoaded) {
      fetchNotebooks();
    }
  }, [hasLoaded, fetchNotebooks]);

  const courseCodes = Array.from(
    new Set(notebooks.map((nb) => nb.courseCode).filter(Boolean))
  );
  const courses = ['ALL', ...courseCodes];

  const filteredNotebooks =
    courseFilter === 'ALL'
      ? notebooks
      : notebooks.filter((nb) => nb.courseCode === courseFilter);

  return (
    <div className="mx-auto max-w-6xl space-y-6 animate-fade-in">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">All Notes &amp; Notebooks</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Organize your courses, lecture pages, and revision materials.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border bg-card p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={cn(
                'rounded-md p-1.5 transition-colors',
                viewMode === 'grid'
                  ? 'bg-secondary text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              )}
              aria-label="Grid view"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={cn(
                'rounded-md p-1.5 transition-colors',
                viewMode === 'list'
                  ? 'bg-secondary text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              )}
              aria-label="List view"
            >
              <List className="h-4 w-4" />
            </button>
          </div>

          <Link to="/new">
            <Button size="sm" className="bg-[#414A50] text-[#CAEDDE] hover:bg-[#414A50]/90">
              <Plus className="h-4 w-4" />
              New Note
            </Button>
          </Link>
        </div>
      </div>

      {courses.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {courses.map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => setCourseFilter(code)}
              className={cn(
                'rounded-full px-3 py-1 text-xs font-medium transition-colors border',
                courseFilter === code
                  ? 'bg-[#414A50] text-[#CAEDDE] border-[#414A50]'
                  : 'bg-card text-muted-foreground hover:text-foreground hover:bg-secondary'
              )}
            >
              {code === 'ALL' ? 'All Courses' : code}
            </button>
          ))}
        </div>
      )}

      {isLoading ? (
        <div className="flex h-48 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#8BD7D1]" />
        </div>
      ) : filteredNotebooks.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <BookOpen className="h-10 w-10 text-[#85A6B1]/60 mb-3" />
            <p className="text-sm font-semibold">No notebooks found</p>
            <p className="text-xs text-muted-foreground mt-1 mb-4">
              Create your first notebook to organize your notes.
            </p>
            <Link to="/new">
              <Button size="sm" className="bg-[#414A50] text-[#CAEDDE] hover:bg-[#414A50]/90">
                Create Notebook
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : viewMode === 'grid' ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredNotebooks.map((nb) => (
            <Link key={nb._id} to={`/notebooks/${nb._id}`} className="group">
              <Card className="h-full hover:border-[#8BD7D1] hover:shadow-md">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    {nb.courseCode ? (
                      <Badge variant="outline" className="gap-1.5">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: nb.color || '#8BD7D1' }}
                        />
                        {nb.courseCode}
                      </Badge>
                    ) : (
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: nb.color || '#8BD7D1' }}
                      />
                    )}
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      {new Date(nb.updatedAt).toLocaleDateString()}
                    </span>
                  </div>
                  <CardTitle className="mt-2 text-base group-hover:text-[#414A50] dark:group-hover:text-[#8BD7D1] transition-colors">
                    {nb.title}
                  </CardTitle>
                  {nb.description && (
                    <CardDescription className="line-clamp-2 text-xs">
                      {nb.description}
                    </CardDescription>
                  )}
                </CardHeader>
                <CardContent className="pt-0">
                  <span className="text-xs font-medium text-[#85A6B1] group-hover:text-[#414A50] dark:group-hover:text-[#8BD7D1] transition-colors">
                    Open notebook →
                  </span>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <Card>
          <div className="divide-y">
            {filteredNotebooks.map((nb) => (
              <Link
                key={nb._id}
                to={`/notebooks/${nb._id}`}
                className="flex items-center justify-between gap-4 p-4 hover:bg-secondary/50 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="h-3 w-3 rounded-full shrink-0"
                    style={{ backgroundColor: nb.color || '#8BD7D1' }}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm truncate">{nb.title}</span>
                      {nb.courseCode && <Badge variant="secondary">{nb.courseCode}</Badge>}
                    </div>
                    {nb.description && (
                      <p className="truncate text-xs text-muted-foreground mt-0.5">
                        {nb.description}
                      </p>
                    )}
                  </div>
                </div>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {new Date(nb.updatedAt).toLocaleDateString()}
                </span>
              </Link>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
