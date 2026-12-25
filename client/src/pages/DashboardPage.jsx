import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Clock,
  FilePlus2,
  FileText,
  History,
  LayoutTemplate,
  PenLine,
  Pin,
  Plus,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/store/useAuthStore';
import { notebookService } from '@/services/notebookService';

function getDynamicGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function formatRelativeDate(dateValue) {
  if (!dateValue) return '';
  const diffMs = Date.now() - new Date(dateValue).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateValue).toLocaleDateString();
}

const fadeUp = {
  hidden: { opacity: 0, y: 10 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.3, delay: i * 0.04, ease: 'easeOut' },
  }),
};

export function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const firstName = user?.name?.split(' ')[0] || 'Scholar';

  const [dashboard, setDashboard] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await notebookService.getDashboardSummary();
      setDashboard(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load dashboard data.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const stats = dashboard?.stats || {
    totalNotebooks: 0,
    totalPages: 0,
    pinnedNotebooks: 0,
    recentlyUpdated: 0,
  };

  const continueWriting = dashboard?.continueWriting || [];
  const pinnedNotebooks = dashboard?.pinnedNotebooks || [];
  const recentNotes = dashboard?.recentNotes || [];
  const recentActivity = dashboard?.recentActivity || [];

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 animate-pulse">
        <div className="h-48 rounded-2xl border border-[#85A6B1]/25 bg-card/70" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-24 rounded-xl border bg-card/70" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="h-72 rounded-xl border bg-card/70 lg:col-span-8" />
          <div className="h-72 rounded-xl border bg-card/70 lg:col-span-4" />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-8 min-w-0">
      {/* Row 1: Editorial + Atmospheric Hero Section */}
      <motion.section
        initial="hidden"
        animate="visible"
        variants={fadeUp}
        className="relative overflow-hidden rounded-2xl border border-[#85A6B1]/35 bg-card p-6 sm:p-8 shadow-sm"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-25 dark:opacity-15"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(133, 166, 177, 0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(133, 166, 177, 0.18) 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#8BD7D1]/20 blur-3xl"
        />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-3 max-w-2xl min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#85A6B1]">
              <span>{todayFormatted}</span>
              <span>·</span>
              <span>{user?.major || 'Study Workspace'}</span>
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl lg:text-[42px] font-semibold tracking-tight text-[#414A50] dark:text-[#CAEDDE] leading-[1.15]">
              {getDynamicGreeting()},{' '}
              <span className="italic rounded-md bg-[#8BD7D1]/20 px-2 py-0.5 text-[#414A50] dark:text-[#8BD7D1]">
                {firstName}
              </span>
              .
            </h1>

            <p className="font-sans text-sm sm:text-[15px] text-muted-foreground leading-relaxed max-w-xl">
              A quiet place for structured thinking. Capture lectures, organize multi-page notebooks, and refine ideas with AI.
            </p>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:items-center shrink-0">
            <Link to="/new">
              <Button className="w-full sm:w-auto bg-[#414A50] text-[#CAEDDE] hover:bg-[#414A50]/90 shadow-sm">
                <Plus className="h-4 w-4 text-[#8BD7D1]" />
                New Notebook
              </Button>
            </Link>
            <Link to="/new?mode=blank">
              <Button
                variant="outline"
                className="w-full sm:w-auto border-[#85A6B1]/40 hover:border-[#8BD7D1]"
              >
                <FilePlus2 className="h-4 w-4 text-[#85A6B1]" />
                Blank Note
              </Button>
            </Link>
            <Link to="/new?mode=template">
              <Button
                variant="outline"
                className="w-full sm:w-auto border-[#85A6B1]/40 hover:border-[#8BD7D1]"
              >
                <LayoutTemplate className="h-4 w-4 text-[#85A6B1]" />
                Template
              </Button>
            </Link>
            <Link to="/ai-assistance">
              <Button
                variant="outline"
                className="w-full sm:w-auto border-[#85A6B1]/40 hover:border-[#8BD7D1]"
              >
                <Sparkles className="h-4 w-4 text-[#8BD7D1]" />
                AI Assistance
              </Button>
            </Link>
          </div>
        </div>
      </motion.section>

      {error && (
        <div className="flex items-center justify-between gap-4 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-xs font-medium text-destructive">
          <span>{error}</span>
          <Button size="sm" variant="outline" onClick={loadDashboard} className="h-7 shrink-0 text-xs">
            <RefreshCw className="h-3 w-3" />
            Retry
          </Button>
        </div>
      )}

      {/* Row 2: Equal-Height Statistics Row */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total Notebooks', value: stats.totalNotebooks, icon: BookOpen },
          { label: 'Total Pages', value: stats.totalPages, icon: FileText },
          { label: 'Pinned Notebooks', value: stats.pinnedNotebooks, icon: Pin },
          { label: 'Updated This Week', value: stats.recentlyUpdated, icon: Clock },
        ].map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <motion.div
              key={stat.label}
              initial="hidden"
              animate="visible"
              custom={idx + 1}
              variants={fadeUp}
              className="h-full"
            >
              <Card className="h-full border-[#85A6B1]/30 hover:border-[#8BD7D1] transition-colors">
                <CardContent className="flex h-full items-center justify-between p-5">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-[#85A6B1]">{stat.label}</p>
                    <p className="mt-1.5 text-2xl font-bold tracking-tight text-[#414A50] dark:text-[#CAEDDE]">
                      {stat.value}
                    </p>
                  </div>
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#CAEDDE]/50 dark:bg-[#414A50] text-[#414A50] dark:text-[#8BD7D1]">
                    <Icon className="h-4 w-4" />
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </section>

      {/* Row 3: Balanced Two-Column Workspace Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left Column (8 cols): Continue Writing + Recently Updated Notes */}
        <div className="space-y-6 lg:col-span-8 min-w-0">
          {/* Continue Writing */}
          <motion.section
            initial="hidden"
            animate="visible"
            custom={5}
            variants={fadeUp}
            className="space-y-3"
          >
            <div className="flex h-6 items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-semibold tracking-tight uppercase text-[#85A6B1]">
                <PenLine className="h-4 w-4 text-[#8BD7D1]" />
                Continue Writing
              </h2>
              <Link
                to="/notes"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#85A6B1] hover:text-[#414A50] dark:hover:text-[#8BD7D1]"
              >
                All notebooks <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            {continueWriting.length === 0 ? (
              <Card className="border-dashed border-[#85A6B1]/40">
                <CardContent className="flex flex-col items-center justify-center py-10 text-center">
                  <BookOpen className="h-9 w-9 text-[#85A6B1]/60 mb-3" />
                  <p className="text-sm font-semibold">Your workspace is ready</p>
                  <p className="text-xs text-muted-foreground mt-1 mb-4">
                    Create your first notebook to start writing.
                  </p>
                  <Link to="/new">
                    <Button size="sm" className="bg-[#414A50] text-[#CAEDDE]">
                      Create Notebook
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {continueWriting.map((nb) => (
                  <Link
                    key={nb._id}
                    to={nb.firstPageId ? `/editor/${nb.firstPageId}` : `/notebooks/${nb._id}`}
                    className="group block h-full min-w-0"
                  >
                    <Card className="h-full border-[#85A6B1]/30 hover:border-[#8BD7D1] hover:shadow-md transition-all">
                      <CardContent className="flex h-full flex-col justify-between p-5 space-y-3">
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: nb.color || '#8BD7D1' }}
                            />
                            <span className="text-[11px] font-mono text-[#85A6B1]">
                              {formatRelativeDate(nb.updatedAt)}
                            </span>
                          </div>
                          <h3 className="truncate font-semibold text-base group-hover:text-[#414A50] dark:group-hover:text-[#8BD7D1] transition-colors">
                            {nb.title}
                          </h3>
                          <p className="line-clamp-2 text-xs text-muted-foreground min-h-[32px]">
                            {nb.description || 'No description'}
                          </p>
                        </div>

                        <div className="flex items-center justify-between border-t border-border/50 pt-3 text-xs text-[#85A6B1]">
                          <span>
                            {nb.pagesCount} {nb.pagesCount === 1 ? 'page' : 'pages'}
                          </span>
                          <span className="font-medium text-[#414A50] dark:text-[#8BD7D1] group-hover:translate-x-0.5 transition-transform">
                            Open editor →
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            )}
          </motion.section>

          {/* Recently Updated Notes */}
          {recentNotes.length > 0 && (
            <motion.section
              initial="hidden"
              animate="visible"
              custom={6}
              variants={fadeUp}
              className="space-y-3"
            >
              <div className="flex h-6 items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-semibold tracking-tight uppercase text-[#85A6B1]">
                  <FileText className="h-4 w-4 text-[#8BD7D1]" />
                  Recently Updated Notes
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {recentNotes.map((pg) => (
                  <Link key={pg._id} to={`/editor/${pg._id}`} className="group block h-full min-w-0">
                    <Card className="h-full border-[#85A6B1]/30 hover:border-[#8BD7D1] hover:shadow-md transition-all">
                      <CardContent className="flex h-full flex-col justify-between p-5 space-y-2">
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex items-center justify-between gap-2 text-[11px] text-[#85A6B1]">
                            <span className="truncate font-medium">{pg.notebookTitle}</span>
                            <span className="shrink-0 font-mono">
                              {formatRelativeDate(pg.updatedAt)}
                            </span>
                          </div>
                          <h3 className="truncate text-sm font-semibold group-hover:text-[#414A50] dark:group-hover:text-[#8BD7D1]">
                            {pg.pageTitle}
                          </h3>
                          <p className="line-clamp-2 text-xs text-muted-foreground min-h-[32px]">
                            {pg.excerpt || 'Empty page'}
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </motion.section>
          )}
        </div>

        {/* Right Column (4 cols): Pinned Notebooks + Recent Activity */}
        <div className="space-y-6 lg:col-span-4 min-w-0">
          {pinnedNotebooks.length > 0 && (
            <motion.section
              initial="hidden"
              animate="visible"
              custom={5}
              variants={fadeUp}
              className="space-y-3"
            >
              <div className="flex h-6 items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-semibold tracking-tight uppercase text-[#85A6B1]">
                  <Pin className="h-4 w-4 text-[#8BD7D1]" />
                  Pinned Notebooks
                </h2>
              </div>

              <div className="space-y-3">
                {pinnedNotebooks.map((nb) => (
                  <Link
                    key={nb._id}
                    to={nb.firstPageId ? `/editor/${nb.firstPageId}` : `/notebooks/${nb._id}`}
                    className="group block"
                  >
                    <Card className="border-[#8BD7D1]/50 bg-[#CAEDDE]/20 dark:bg-[#414A50]/35 hover:border-[#8BD7D1] hover:shadow-md transition-all">
                      <CardContent className="p-4 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-sm">{nb.title}</p>
                          <p className="truncate text-xs text-muted-foreground mt-0.5">
                            {nb.description || 'Pinned notebook'}
                          </p>
                        </div>
                        <ArrowRight className="h-4 w-4 shrink-0 text-[#8BD7D1] group-hover:translate-x-0.5 transition-transform" />
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </motion.section>
          )}

          {/* Recent Activity Timeline */}
          <motion.section
            initial="hidden"
            animate="visible"
            custom={6}
            variants={fadeUp}
            className="space-y-3"
          >
            <div className="flex h-6 items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-semibold tracking-tight uppercase text-[#85A6B1]">
                <History className="h-4 w-4 text-[#8BD7D1]" />
                Recent Activity
              </h2>
            </div>

            <Card className="border-[#85A6B1]/30">
              <CardContent className="p-5">
                {recentActivity.length === 0 ? (
                  <p className="py-8 text-center text-xs text-muted-foreground">
                    Activity will appear as you create and edit notes.
                  </p>
                ) : (
                  <div className="relative space-y-4 pl-4 before:absolute before:left-[5px] before:top-1.5 before:bottom-1.5 before:w-[1px] before:bg-[#85A6B1]/30">
                    {recentActivity.map((act) => (
                      <Link
                        key={act.id}
                        to={
                          act.targetType === 'page'
                            ? `/editor/${act.targetId}`
                            : `/notebooks/${act.targetId}`
                        }
                        className="group relative block"
                      >
                        <span className="absolute -left-4 top-1.5 h-2.5 w-2.5 rounded-full border-2 border-card bg-[#8BD7D1]" />
                        <p className="text-xs font-medium text-foreground group-hover:text-[#414A50] dark:group-hover:text-[#8BD7D1] line-clamp-2">
                          {act.title}
                        </p>
                        <span className="text-[10px] font-mono text-[#85A6B1]">
                          {formatRelativeDate(act.timestamp)}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.section>
        </div>
      </div>
    </div>
  );
}
