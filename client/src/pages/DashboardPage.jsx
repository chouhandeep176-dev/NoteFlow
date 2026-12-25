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
import heroWorkspaceImg from '@/assets/hero-workspace.jpg';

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

  const primaryContinueNotebook = continueWriting[0] || null;
  const visibleRecentNotes = recentNotes.slice(0, 2);
  const visibleActivity = recentActivity.slice(0, 4);

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-5 animate-pulse">
        <div className="h-44 rounded-2xl border border-[#85A6B1]/25 bg-card/70" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-24 rounded-xl border bg-card/70" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="h-56 rounded-xl border bg-card/70 lg:col-span-7" />
          <div className="h-56 rounded-xl border bg-card/70 lg:col-span-5" />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-6 min-w-0 overflow-x-hidden">
      {/* Row 1: Theme-Aware Atmospheric Sunlit Window Hero Banner */}
      <motion.section
        initial="hidden"
        animate="visible"
        variants={fadeUp}
        className="relative overflow-hidden rounded-2xl border border-[#85A6B1]/35 bg-[#f4faf7] dark:bg-[#1b2328] text-[#414A50] dark:text-[#CAEDDE] p-5 sm:p-7 shadow-sm"
      >
        {/* Background Artwork + Smooth Theme-Matched Fade */}
        <img
          src={heroWorkspaceImg}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right opacity-25 dark:opacity-55"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#f6fbf9] via-[#f4faf7]/90 to-[#e3f4ed]/30 dark:from-[#1b2328] dark:via-[#1b2328]/90 dark:to-[#1b2328]/25"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-30 dark:opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(133, 166, 177, 0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(133, 166, 177, 0.16) 1px, transparent 1px)',
            backgroundSize: '32px 32px',
          }}
        />

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2.5 max-w-xl min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-[#627d8a] dark:text-[#85A6B1]">
              <span>{todayFormatted}</span>
              <span>·</span>
              <span>{user?.major || 'Study Workspace'}</span>
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl lg:text-[42px] font-semibold tracking-tight text-[#2b343a] dark:text-white leading-[1.12]">
              {getDynamicGreeting()},{' '}
              <span className="italic underline decoration-[#2c8c85] dark:decoration-[#8BD7D1] decoration-2 underline-offset-4 text-[#237a73] dark:text-[#8BD7D1]">
                {firstName}
              </span>
              .
            </h1>

            <p className="font-sans text-xs sm:text-sm text-[#576974] dark:text-[#CAEDDE]/80 leading-relaxed max-w-lg">
              A quiet place for structured thinking. Capture lectures, organize multi-page notebooks, and refine ideas with AI.
            </p>
          </div>

          {/* Quick Actions Pills */}
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center shrink-0">
            <Link to="/new">
              <Button
                size="sm"
                className="w-full sm:w-auto h-9 bg-white/90 text-[#414A50] border border-[#85A6B1]/35 hover:border-[#8BD7D1] hover:bg-white dark:bg-[#27333a]/90 dark:text-[#CAEDDE] dark:border-[#85A6B1]/40 dark:hover:bg-[#314048] shadow-sm backdrop-blur-sm"
              >
                <Plus className="h-3.5 w-3.5 text-[#237a73] dark:text-[#8BD7D1]" />
                New Notebook
              </Button>
            </Link>
            <Link to="/new?mode=blank">
              <Button
                size="sm"
                variant="outline"
                className="w-full sm:w-auto h-9 bg-white/85 text-[#414A50] border-[#85A6B1]/35 hover:border-[#8BD7D1] hover:bg-white dark:bg-[#27333a]/75 dark:text-[#CAEDDE] dark:hover:bg-[#314048] dark:hover:text-white shadow-sm backdrop-blur-sm"
              >
                <FilePlus2 className="h-3.5 w-3.5 text-[#627d8a] dark:text-[#85A6B1]" />
                Blank Note
              </Button>
            </Link>
            <Link to="/new?mode=template">
              <Button
                size="sm"
                variant="outline"
                className="w-full sm:w-auto h-9 bg-white/85 text-[#414A50] border-[#85A6B1]/35 hover:border-[#8BD7D1] hover:bg-white dark:bg-[#27333a]/75 dark:text-[#CAEDDE] dark:hover:bg-[#314048] dark:hover:text-white shadow-sm backdrop-blur-sm"
              >
                <LayoutTemplate className="h-3.5 w-3.5 text-[#627d8a] dark:text-[#85A6B1]" />
                Template
              </Button>
            </Link>
            <Link to="/ai-assistance">
              <Button
                size="sm"
                variant="outline"
                className="w-full sm:w-auto h-9 bg-white/85 text-[#414A50] border-[#85A6B1]/35 hover:border-[#8BD7D1] hover:bg-white dark:bg-[#27333a]/75 dark:text-[#CAEDDE] dark:hover:bg-[#314048] dark:hover:text-white shadow-sm backdrop-blur-sm"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#237a73] dark:text-[#8BD7D1]" />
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

      {/* Row 2: 4 Equal-Height Statistic Cards (Icon on Left, Label + Value on Right) */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {[
          {
            label: 'Total Notebooks',
            value: stats.totalNotebooks,
            icon: BookOpen,
            iconBg: 'bg-[#8BD7D1]/15 text-[#8BD7D1]',
            glow: 'from-[#8BD7D1]/15',
          },
          {
            label: 'Total Pages',
            value: stats.totalPages,
            icon: FileText,
            iconBg: 'bg-sky-400/15 text-sky-400',
            glow: 'from-sky-400/15',
          },
          {
            label: 'Pinned Notebooks',
            value: stats.pinnedNotebooks,
            icon: Pin,
            iconBg: 'bg-indigo-400/15 text-indigo-400',
            glow: 'from-indigo-400/15',
          },
          {
            label: 'Updated This Week',
            value: stats.recentlyUpdated,
            icon: Clock,
            iconBg: 'bg-emerald-400/15 text-emerald-400',
            glow: 'from-emerald-400/15',
          },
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
              <Card className="relative h-full overflow-hidden border-[#85A6B1]/30 hover:border-[#8BD7D1] transition-colors">
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-0 bg-gradient-to-tl ${stat.glow} via-transparent to-transparent opacity-60`}
                />
                <CardContent className="relative flex h-full items-center gap-3.5 p-4 sm:p-5">
                  <div
                    className={`flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl ${stat.iconBg}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[11px] sm:text-xs font-medium text-[#85A6B1]">
                      {stat.label}
                    </p>
                    <p className="mt-0.5 text-xl sm:text-2xl font-bold tracking-tight text-[#414A50] dark:text-white">
                      {stat.value}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </section>

      {/* Row 3: Continue Writing (Left 7 cols) + Recent Activity (Right 5 cols) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-stretch">
        {/* Continue Writing Container */}
        <motion.section
          initial="hidden"
          animate="visible"
          custom={5}
          variants={fadeUp}
          className="lg:col-span-7 flex"
        >
          <Card className="w-full border-[#85A6B1]/30 flex flex-col justify-between">
            <CardContent className="p-5 flex flex-col justify-between h-full space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#414A50] dark:text-[#CAEDDE]">
                  <PenLine className="h-4 w-4 text-[#8BD7D1]" />
                  Continue Writing
                </h2>
                <Link
                  to="/notes"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#8BD7D1] hover:underline"
                >
                  View All <ArrowRight className="h-3 w-3" />
                </Link>
              </div>

              {!primaryContinueNotebook ? (
                <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-[#85A6B1]/35 p-6 text-center">
                  <p className="text-sm font-semibold">No notebooks yet</p>
                  <p className="text-xs text-muted-foreground mt-1 mb-3">
                    Create your first notebook to start writing.
                  </p>
                  <Link to="/new">
                    <Button size="sm" className="bg-[#414A50] text-[#CAEDDE]">
                      Create Notebook
                    </Button>
                  </Link>
                </div>
              ) : (
                <Link
                  to={
                    primaryContinueNotebook.firstPageId
                      ? `/editor/${primaryContinueNotebook.firstPageId}`
                      : `/notebooks/${primaryContinueNotebook._id}`
                  }
                  className="group relative flex flex-1 flex-col justify-between overflow-hidden rounded-xl border border-[#85A6B1]/30 bg-secondary/35 p-4 sm:p-5 hover:border-[#8BD7D1] transition-all"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-br from-transparent via-transparent to-[#8BD7D1]/10"
                  />
                  <div className="relative space-y-1.5 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{
                          backgroundColor: primaryContinueNotebook.color || '#8BD7D1',
                        }}
                      />
                      <span className="text-[11px] font-mono text-[#85A6B1]">
                        {formatRelativeDate(primaryContinueNotebook.updatedAt)}
                      </span>
                    </div>
                    <h3 className="truncate text-base sm:text-lg font-bold text-[#414A50] dark:text-white group-hover:text-[#8BD7D1] transition-colors">
                      {primaryContinueNotebook.title}
                    </h3>
                    <p className="line-clamp-2 text-xs text-muted-foreground">
                      {primaryContinueNotebook.description || 'No description'}
                    </p>
                  </div>

                  <div className="relative mt-4 flex items-center justify-between border-t border-border/50 pt-3">
                    <span className="text-xs text-[#85A6B1]">
                      {primaryContinueNotebook.pagesCount}{' '}
                      {primaryContinueNotebook.pagesCount === 1 ? 'page' : 'pages'}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#8BD7D1]/40 bg-[#414A50] px-3 py-1 text-xs font-medium text-[#CAEDDE] group-hover:border-[#8BD7D1]">
                      Open editor →
                    </span>
                  </div>
                </Link>
              )}
            </CardContent>
          </Card>
        </motion.section>

        {/* Recent Activity Container */}
        <motion.section
          initial="hidden"
          animate="visible"
          custom={6}
          variants={fadeUp}
          className="lg:col-span-5 flex"
        >
          <Card className="w-full border-[#85A6B1]/30">
            <CardContent className="p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#414A50] dark:text-[#CAEDDE]">
                  <History className="h-4 w-4 text-[#8BD7D1]" />
                  Recent Activity
                </h2>
              </div>

              {visibleActivity.length === 0 ? (
                <p className="py-8 text-center text-xs text-muted-foreground">
                  Activity will appear as you create and edit notes.
                </p>
              ) : (
                <div className="relative space-y-3.5 pl-4 before:absolute before:left-[5px] before:top-1.5 before:bottom-1.5 before:w-[1px] before:bg-[#85A6B1]/30">
                  {visibleActivity.map((act) => (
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
                      <p className="text-xs font-medium text-foreground group-hover:text-[#8BD7D1] line-clamp-1">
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

      {/* Row 4: Recently Updated Notes (Left 7 cols) + Pinned Notebooks (Right 5 cols) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-stretch">
        {/* Recently Updated Notes */}
        <motion.section
          initial="hidden"
          animate="visible"
          custom={7}
          variants={fadeUp}
          className="lg:col-span-7 flex"
        >
          <Card className="w-full border-[#85A6B1]/30">
            <CardContent className="p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#414A50] dark:text-[#CAEDDE]">
                  <FileText className="h-4 w-4 text-[#8BD7D1]" />
                  Recently Updated Notes
                </h2>
                <Link
                  to="/notes"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#8BD7D1] hover:underline"
                >
                  View All <ArrowRight className="h-3 w-3" />
                </Link>
              </div>

              {visibleRecentNotes.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  Recently edited pages will appear here.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {visibleRecentNotes.map((pg, idx) => (
                    <Link
                      key={pg._id}
                      to={`/editor/${pg._id}`}
                      className="group flex items-start gap-3 rounded-xl border border-[#85A6B1]/30 bg-secondary/30 p-3.5 hover:border-[#8BD7D1] transition-all min-w-0"
                    >
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                          idx % 2 === 0
                            ? 'bg-indigo-500/20 text-indigo-400'
                            : 'bg-[#8BD7D1]/20 text-[#8BD7D1]'
                        }`}
                      >
                        <FileText className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-sm font-semibold text-[#414A50] dark:text-white group-hover:text-[#8BD7D1]">
                          {pg.pageTitle}
                        </h3>
                        <p className="truncate text-xs text-muted-foreground mt-0.5">
                          {pg.notebookTitle}
                        </p>
                        <p className="mt-1.5 flex items-center gap-1 text-[11px] font-mono text-[#85A6B1]">
                          <Clock className="h-3 w-3" />
                          {formatRelativeDate(pg.updatedAt)}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.section>

        {/* Pinned Notebooks */}
        <motion.section
          initial="hidden"
          animate="visible"
          custom={8}
          variants={fadeUp}
          className="lg:col-span-5 flex"
        >
          <Card className="w-full border-[#85A6B1]/30">
            <CardContent className="p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#414A50] dark:text-[#CAEDDE]">
                  <Pin className="h-4 w-4 text-[#8BD7D1]" />
                  Pinned Notebooks
                </h2>
              </div>

              {pinnedNotebooks.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  Pin a notebook from the sidebar for quick access.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {pinnedNotebooks.slice(0, 2).map((nb) => (
                    <Link
                      key={nb._id}
                      to={nb.firstPageId ? `/editor/${nb.firstPageId}` : `/notebooks/${nb._id}`}
                      className="group flex items-center justify-between gap-3 rounded-xl border border-[#8BD7D1]/40 bg-secondary/35 p-3.5 hover:border-[#8BD7D1] transition-all"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#8BD7D1]/20 text-[#8BD7D1]">
                          <BookOpen className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#414A50] dark:text-white group-hover:text-[#8BD7D1]">
                            {nb.title}
                          </p>
                          <p className="truncate text-xs text-muted-foreground mt-0.5">
                            {nb.description || 'Pinned notebook'}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-[#8BD7D1] group-hover:translate-x-0.5 transition-transform" />
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.section>
      </div>
    </div>
  );
}
