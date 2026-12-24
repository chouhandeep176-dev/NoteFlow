import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Clock, LayoutGrid, List, Plus } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { MOCK_NOTEBOOKS } from '@/data/mockNotes';
import { cn } from '@/lib/utils';

export function AllNotesPage() {
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'list'
  const [courseFilter, setCourseFilter] = useState('ALL');

  const courses = ['ALL', ...MOCK_NOTEBOOKS.map((nb) => nb.courseCode)];
  const filteredNotebooks =
    courseFilter === 'ALL'
      ? MOCK_NOTEBOOKS
      : MOCK_NOTEBOOKS.filter((nb) => nb.courseCode === courseFilter);

  return (
    <div className="mx-auto max-w-6xl space-y-6 animate-fade-in">
      {/* Page Header */}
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

          <Link to="/new?mode=blank">
            <Button size="sm">
              <Plus className="h-4 w-4" />
              New Note
            </Button>
          </Link>
        </div>
      </div>

      {/* Course Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {courses.map((code) => (
          <button
            key={code}
            type="button"
            onClick={() => setCourseFilter(code)}
            className={cn(
              'rounded-full px-3 py-1 text-xs font-medium transition-colors border',
              courseFilter === code
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-card text-muted-foreground hover:text-foreground hover:bg-secondary'
            )}
          >
            {code === 'ALL' ? 'All Courses' : code}
          </button>
        ))}
      </div>

      {/* Grid or List View */}
      {viewMode === 'grid' ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredNotebooks.map((nb) => (
            <Link key={nb.id} to={`/notebooks/${nb.id}`} className="group">
              <Card className="h-full hover:border-primary/40 hover:shadow-md">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <Badge variant="outline" className="gap-1.5">
                      <span className={`h-2 w-2 rounded-full ${nb.color}`} />
                      {nb.courseCode}
                    </Badge>
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      {nb.updatedAt}
                    </span>
                  </div>
                  <CardTitle className="mt-2 text-base group-hover:text-primary transition-colors">
                    {nb.title}
                  </CardTitle>
                  <CardDescription className="line-clamp-2 text-xs">
                    {nb.description}
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <BookOpen className="h-3.5 w-3.5" />
                      {nb.pages.length} pages
                    </span>
                    <span className="text-primary font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                      Open →
                    </span>
                  </div>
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
                key={nb.id}
                to={`/notebooks/${nb.id}`}
                className="flex items-center justify-between gap-4 p-4 hover:bg-secondary/50 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className={`h-3 w-3 rounded-full shrink-0 ${nb.color}`} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm truncate">{nb.title}</span>
                      <Badge variant="secondary">{nb.courseCode}</Badge>
                    </div>
                    <p className="truncate text-xs text-muted-foreground mt-0.5">
                      {nb.description}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4 shrink-0 text-xs text-muted-foreground">
                  <span>{nb.pages.length} pages</span>
                  <span className="hidden sm:inline">{nb.updatedAt}</span>
                </div>
              </Link>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
