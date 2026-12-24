import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Clock,
  FilePlus2,
  FileText,
  Flame,
  LayoutTemplate,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ALL_MOCK_PAGES, MOCK_NOTEBOOKS } from '@/data/mockNotes';
import { useAuthStore } from '@/store/useAuthStore';

export function DashboardPage() {
  const recentPages = ALL_MOCK_PAGES.slice(0, 4);
  const user = useAuthStore((s) => s.user);
  const firstName = user?.name?.split(' ')[0] || 'there';

  return (
    <div className="mx-auto max-w-6xl space-y-8 animate-fade-in">
      {/* Greeting & Quick Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Welcome back, {firstName}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Pick up where you left off or start a new study note with AI.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-lg border bg-card px-3 py-1.5 text-xs font-medium shadow-sm">
            <Flame className="h-3.5 w-3.5 text-amber-500" />
            <span>5-day study streak</span>
          </div>
          <Link to="/new?mode=ai">
            <Button size="sm" className="bg-[#414A50] text-[#CAEDDE] hover:bg-[#414A50]/90">
              <Sparkles className="h-3.5 w-3.5 text-[#8BD7D1]" />
              Start with AI
            </Button>
          </Link>
        </div>
      </div>

      {/* Quick Start Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Link to="/new?mode=blank" className="group">
          <Card className="h-full hover:border-primary/40 hover:shadow-md">
            <CardHeader className="pb-3">
              <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-lg bg-secondary text-foreground group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                <FilePlus2 className="h-4 w-4" />
              </div>
              <CardTitle className="text-base">Blank Note</CardTitle>
              <CardDescription>
                Open a clean TipTap canvas for freeform lecture notes.
              </CardDescription>
            </CardHeader>
          </Card>
        </Link>

        <Link to="/new?mode=ai" className="group">
          <Card className="h-full hover:border-primary/40 hover:shadow-md">
            <CardHeader className="pb-3">
              <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Wand2 className="h-4 w-4" />
              </div>
              <CardTitle className="text-base">Start with AI</CardTitle>
              <CardDescription>
                Generate structured outlines or study guides from a topic.
              </CardDescription>
            </CardHeader>
          </Card>
        </Link>

        <Link to="/new?mode=template" className="group">
          <Card className="h-full hover:border-primary/40 hover:shadow-md">
            <CardHeader className="pb-3">
              <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-lg bg-secondary text-foreground group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                <LayoutTemplate className="h-4 w-4" />
              </div>
              <CardTitle className="text-base">Use a Template</CardTitle>
              <CardDescription>
                Cornell method, lab reports, and exam prep frameworks.
              </CardDescription>
            </CardHeader>
          </Card>
        </Link>
      </div>

      {/* Recently Edited Notes */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold tracking-tight">Recently Edited Notes</h2>
          <Link
            to="/notes"
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            View all <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {recentPages.map((page) => (
            <Link key={page.id} to={`/editor/${page.id}`} className="group">
              <Card className="h-full hover:border-primary/40 hover:shadow-md">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary">{page.courseCode}</Badge>
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          {page.updatedAt}
                        </span>
                      </div>
                      <h3 className="truncate font-semibold text-sm group-hover:text-primary transition-colors">
                        {page.title}
                      </h3>
                      <p className="line-clamp-2 text-xs text-muted-foreground">
                        {page.excerpt}
                      </p>
                    </div>
                    <FileText className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-primary transition-colors" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* Active Notebooks */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold tracking-tight">Your Notebooks</h2>
          <Link
            to="/notes"
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            Manage notebooks <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {MOCK_NOTEBOOKS.map((nb) => (
            <Link key={nb.id} to={`/notebooks/${nb.id}`} className="group">
              <Card className="h-full hover:border-primary/40 hover:shadow-md">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <Badge variant="outline" className="gap-1.5">
                      <span className={`h-2 w-2 rounded-full ${nb.color}`} />
                      {nb.courseCode}
                    </Badge>
                    <span className="text-xs text-muted-foreground">{nb.updatedAt}</span>
                  </div>
                  <CardTitle className="mt-2 text-base group-hover:text-primary transition-colors">
                    {nb.title}
                  </CardTitle>
                  <CardDescription className="line-clamp-2 text-xs">
                    {nb.description}
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>{nb.pages.length} pages</span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
