import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  FilePlus2,
  LayoutTemplate,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/store/useAuthStore';
import { useNotebookStore } from '@/store/useNotebookStore';

export function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const { notebooks, hasLoaded, fetchNotebooks } = useNotebookStore();
  const firstName = user?.name?.split(' ')[0] || 'there';

  useEffect(() => {
    if (!hasLoaded) {
      fetchNotebooks();
    }
  }, [hasLoaded, fetchNotebooks]);

  return (
    <div className="mx-auto max-w-6xl space-y-8 animate-fade-in">
      {/* Greeting & Quick Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Welcome back, {firstName}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Create a new notebook or continue studying from your saved courses.
          </p>
        </div>
        <Link to="/new?mode=ai">
          <Button size="sm" className="bg-[#414A50] text-[#CAEDDE] hover:bg-[#414A50]/90">
            <Sparkles className="h-3.5 w-3.5 text-[#8BD7D1]" />
            Make with AI
          </Button>
        </Link>
      </div>

      {/* Quick Start Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Link to="/new?mode=blank" className="group">
          <Card className="h-full hover:border-[#8BD7D1] hover:shadow-md">
            <CardHeader className="pb-3">
              <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-lg bg-secondary text-foreground group-hover:bg-[#CAEDDE]/60 group-hover:text-[#414A50] transition-colors">
                <FilePlus2 className="h-4 w-4" />
              </div>
              <CardTitle className="text-base">Blank Note</CardTitle>
              <CardDescription>
                Open a clean TipTap canvas for freeform lecture notes.
              </CardDescription>
            </CardHeader>
          </Card>
        </Link>

        <Link to="/new?mode=template" className="group">
          <Card className="h-full hover:border-[#8BD7D1] hover:shadow-md">
            <CardHeader className="pb-3">
              <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-lg bg-secondary text-foreground group-hover:bg-[#CAEDDE]/60 group-hover:text-[#414A50] transition-colors">
                <LayoutTemplate className="h-4 w-4" />
              </div>
              <CardTitle className="text-base">Create using a template</CardTitle>
              <CardDescription>
                Cornell method, lab reports, and exam prep frameworks.
              </CardDescription>
            </CardHeader>
          </Card>
        </Link>

        <Link to="/new?mode=ai" className="group">
          <Card className="h-full hover:border-[#8BD7D1] hover:shadow-md">
            <CardHeader className="pb-3">
              <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-lg bg-[#414A50] text-[#8BD7D1]">
                <Wand2 className="h-4 w-4" />
              </div>
              <CardTitle className="text-base">Make with AI</CardTitle>
              <CardDescription>
                Generate structured outlines or study guides from a topic.
              </CardDescription>
            </CardHeader>
          </Card>
        </Link>
      </div>

      {/* User Notebooks */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold tracking-tight">Your Notebooks</h2>
          <Link
            to="/notes"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#414A50] dark:text-[#8BD7D1] hover:underline"
          >
            View all <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        {notebooks.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <BookOpen className="h-9 w-9 text-[#85A6B1]/60 mb-3" />
              <p className="text-sm font-semibold">No notebooks yet</p>
              <p className="text-xs text-muted-foreground mt-1 mb-4">
                Create your first notebook to start taking notes.
              </p>
              <Link to="/new">
                <Button size="sm" className="bg-[#414A50] text-[#CAEDDE] hover:bg-[#414A50]/90">
                  Create Notebook
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {notebooks.slice(0, 6).map((nb) => (
              <Link key={nb._id} to={`/notebooks/${nb._id}`} className="group">
                <Card className="h-full hover:border-[#8BD7D1] hover:shadow-md">
                  <CardHeader className="pb-3">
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
                      <span className="text-xs text-muted-foreground">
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
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
