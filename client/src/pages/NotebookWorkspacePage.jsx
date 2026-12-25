import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Archive,
  ArrowLeft,
  Check,
  Clock,
  Eye,
  FileText,
  Loader2,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { notebookService } from '@/services/notebookService';
import { useNotebookStore } from '@/store/useNotebookStore';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

export function NotebookWorkspacePage() {
  const { notebookId } = useParams();
  const navigate = useNavigate();
  const { updateNotebookInStore, removeNotebookFromStore } = useNotebookStore();

  const [notebook, setNotebook] = useState(null);
  const [notes, setNotes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError('');
    notebookService
      .getNotebookById(notebookId)
      .then((res) => {
        if (!active) return;
        setNotebook(res.notebook);
        setEditTitle(res.notebook?.title || '');
        setEditDescription(res.notebook?.description || '');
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

  const handleSaveEdit = async () => {
    if (editTitle.trim().length < 2 || editDescription.trim().length < 2) {
      setError('Title and description must each be at least 2 characters.');
      return;
    }
    setIsBusy(true);
    setError('');
    try {
      const res = await notebookService.updateNotebook(notebookId, {
        title: editTitle.trim(),
        description: editDescription.trim(),
      });
      if (res.notebook) {
        setNotebook(res.notebook);
        updateNotebookInStore(res.notebook);
      }
      setIsEditing(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update notebook.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleArchive = async () => {
    setIsBusy(true);
    try {
      await notebookService.archiveNotebook(notebookId);
      removeNotebookFromStore(notebookId);
      navigate('/notes');
    } finally {
      setIsBusy(false);
    }
  };

  const handleDelete = async () => {
    setIsBusy(true);
    try {
      await notebookService.deleteNotebook(notebookId);
      removeNotebookFromStore(notebookId);
      navigate('/notes');
    } finally {
      setIsBusy(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#8BD7D1]" />
      </div>
    );
  }

  if (!notebook) {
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
      {/* Top Bar: Back + Notebook Actions (View, Edit, Archive, Delete) */}
      <div className="flex items-center justify-between gap-4">
        <Link
          to="/notes"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to All Notes
        </Link>

        <div className="flex items-center gap-1.5">
          <Link
            to={`/read/${notebook._id}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border bg-card text-[#85A6B1] hover:border-[#8BD7D1] hover:text-[#414A50] dark:hover:text-[#CAEDDE] transition-colors"
            title="View in reading mode"
            aria-label="View in reading mode"
          >
            <Eye className="h-4 w-4" />
          </Link>

          <Button
            size="icon"
            variant="outline"
            className="h-8 w-8 text-[#85A6B1] hover:border-[#8BD7D1] hover:text-[#414A50] dark:hover:text-[#CAEDDE]"
            onClick={() => setIsEditing((v) => !v)}
            disabled={isBusy}
            title="Edit notebook"
            aria-label="Edit notebook"
          >
            <Pencil className="h-4 w-4" />
          </Button>

          <Button
            size="icon"
            variant="outline"
            className="h-8 w-8 text-[#85A6B1] hover:border-[#8BD7D1] hover:text-[#414A50] dark:hover:text-[#CAEDDE]"
            onClick={handleArchive}
            disabled={isBusy}
            title="Archive notebook"
            aria-label="Archive notebook"
          >
            <Archive className="h-4 w-4" />
          </Button>

          <Button
            size="icon"
            variant="outline"
            className="h-8 w-8 text-[#85A6B1] hover:border-destructive/50 hover:text-destructive"
            onClick={() => setShowDeleteConfirm(true)}
            disabled={isBusy}
            title="Move to Trash"
            aria-label="Move to Trash"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
          {error}
        </div>
      )}

      {/* Notebook Header */}
      <div className="flex flex-col gap-4 rounded-xl border bg-card p-6 shadow-sm sm:flex-row sm:items-start sm:justify-between">
        {isEditing ? (
          <div className="w-full space-y-3">
            <Input
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              placeholder="Notebook title"
              disabled={isBusy}
            />
            <Textarea
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              placeholder="Description"
              className="min-h-[72px]"
              disabled={isBusy}
            />
            <div className="flex justify-end gap-2">
              <Button size="sm" variant="ghost" onClick={() => setIsEditing(false)} disabled={isBusy}>
                <X className="h-3.5 w-3.5" />
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleSaveEdit}
                disabled={isBusy}
                className="bg-[#414A50] text-[#CAEDDE]"
              >
                <Check className="h-3.5 w-3.5" />
                Save
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="space-y-2">
              <span className="text-xs text-muted-foreground">
                {allPages.length} {allPages.length === 1 ? 'page' : 'pages'}
              </span>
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
          </>
        )}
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

      <ConfirmDialog
        open={showDeleteConfirm}
        title="Move Notebook to Trash?"
        description={`"${notebook.title}" and its pages will be moved to Trash. You can restore it anytime from Trash.`}
        isLoading={isBusy}
        onCancel={() => setShowDeleteConfirm(false)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
