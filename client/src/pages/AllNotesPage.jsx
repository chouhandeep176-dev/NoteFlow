import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Archive,
  BookOpen,
  Check,
  Clock,
  Eye,
  LayoutGrid,
  List,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { notebookService } from '@/services/notebookService';
import { useNotebookStore } from '@/store/useNotebookStore';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { cn } from '@/lib/utils';

export function AllNotesPage() {
  const {
    notebooks,
    isLoading,
    hasLoaded,
    fetchNotebooks,
    updateNotebookInStore,
    removeNotebookFromStore,
  } = useNotebookStore();

  const [viewMode, setViewMode] = useState('grid');
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    if (!hasLoaded) {
      fetchNotebooks();
    }
  }, [hasLoaded, fetchNotebooks]);

  const startEdit = (e, nb) => {
    e.preventDefault();
    e.stopPropagation();
    setEditingId(nb._id);
    setEditTitle(nb.title);
    setEditDescription(nb.description || '');
    setActionError('');
  };

  const cancelEdit = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setEditingId(null);
  };

  const handleSaveEdit = async (e, id) => {
    e.preventDefault();
    e.stopPropagation();
    if (editTitle.trim().length < 2 || editDescription.trim().length < 2) {
      setActionError('Title and description must each be at least 2 characters.');
      return;
    }
    setBusyId(id);
    setActionError('');
    try {
      const res = await notebookService.updateNotebook(id, {
        title: editTitle.trim(),
        description: editDescription.trim(),
      });
      if (res.notebook) {
        updateNotebookInStore(res.notebook);
      }
      setEditingId(null);
    } catch (err) {
      setActionError(err.response?.data?.message || 'Failed to update notebook.');
    } finally {
      setBusyId(null);
    }
  };

  const handleArchive = async (e, id) => {
    e.preventDefault();
    e.stopPropagation();
    setBusyId(id);
    setActionError('');
    try {
      await notebookService.archiveNotebook(id);
      removeNotebookFromStore(id);
    } catch (err) {
      setActionError(err.response?.data?.message || 'Failed to archive notebook.');
    } finally {
      setBusyId(null);
    }
  };

  const requestDelete = (e, nb) => {
    e.preventDefault();
    e.stopPropagation();
    setDeleteTarget(nb);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget._id);
    setActionError('');
    try {
      await notebookService.deleteNotebook(deleteTarget._id);
      removeNotebookFromStore(deleteTarget._id);
      setDeleteTarget(null);
    } catch (err) {
      setActionError(err.response?.data?.message || 'Failed to move notebook to Trash.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 animate-fade-in">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">All Notes &amp; Notebooks</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Organize your notebooks, edit details, archive completed work, or move items to Trash.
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

      {actionError && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
          {actionError}
        </div>
      )}

      {isLoading ? (
        <div className="flex h-48 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#8BD7D1]" />
        </div>
      ) : notebooks.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <BookOpen className="h-10 w-10 text-[#85A6B1]/60 mb-3" />
            <p className="text-sm font-semibold">No notebooks found</p>
            <p className="text-xs text-muted-foreground mt-1 mb-4">
              Create your first notebook to start organizing your notes.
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
          {notebooks.map((nb) => {
            const isEditing = editingId === nb._id;
            const isBusy = busyId === nb._id;

            return (
              <Card key={nb._id} className="flex flex-col justify-between hover:border-[#8BD7D1] hover:shadow-md">
                {isEditing ? (
                  <CardContent className="p-5 space-y-3">
                    <Input
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      placeholder="Notebook title"
                      disabled={isBusy}
                    />
                    <Textarea
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      placeholder="Short description"
                      className="min-h-[72px]"
                      disabled={isBusy}
                    />
                    <div className="flex justify-end gap-2">
                      <Button size="sm" variant="ghost" onClick={cancelEdit} disabled={isBusy}>
                        <X className="h-3.5 w-3.5" />
                        Cancel
                      </Button>
                      <Button
                        size="sm"
                        onClick={(e) => handleSaveEdit(e, nb._id)}
                        disabled={isBusy}
                        className="bg-[#414A50] text-[#CAEDDE]"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Save
                      </Button>
                    </div>
                  </CardContent>
                ) : (
                  <>
                    <Link
                      to={nb.firstPageId ? `/editor/${nb.firstPageId}` : `/notebooks/${nb._id}`}
                      className="group flex-1"
                    >
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: nb.color || '#8BD7D1' }}
                          />
                          <span className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Clock className="h-3 w-3" />
                            {new Date(nb.updatedAt).toLocaleDateString()}
                          </span>
                        </div>
                        <CardTitle className="mt-2 text-base group-hover:text-[#414A50] dark:group-hover:text-[#8BD7D1] transition-colors">
                          {nb.title}
                        </CardTitle>
                        <CardDescription className="line-clamp-2 text-xs">
                          {nb.description || 'No description'}
                        </CardDescription>
                      </CardHeader>
                    </Link>

                    <CardContent className="pt-0 flex items-center justify-between border-t border-border/50 mt-2 pt-3">
                      <Link
                        to={nb.firstPageId ? `/editor/${nb.firstPageId}` : `/notebooks/${nb._id}`}
                        className="text-xs font-semibold text-[#414A50] dark:text-[#8BD7D1] hover:underline"
                      >
                        Open →
                      </Link>
                      <div className="flex items-center gap-1">
                        <Link
                          to={`/read/${nb._id}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
                          title="View notebook in reading mode"
                          aria-label="View notebook in reading mode"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </Link>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 text-muted-foreground hover:text-foreground"
                          onClick={(e) => startEdit(e, nb)}
                          disabled={isBusy}
                          title="Edit notebook"
                          aria-label="Edit notebook"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 text-muted-foreground hover:text-foreground"
                          onClick={(e) => handleArchive(e, nb._id)}
                          disabled={isBusy}
                          title="Archive notebook"
                          aria-label="Archive notebook"
                        >
                          <Archive className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 text-muted-foreground hover:text-destructive"
                          onClick={(e) => requestDelete(e, nb)}
                          disabled={isBusy}
                          title="Move to Trash"
                          aria-label="Move to Trash"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </CardContent>
                  </>
                )}
              </Card>
            );
          })}
        </div>
      ) : (
        <Card>
          <div className="divide-y">
            {notebooks.map((nb) => {
              const isBusy = busyId === nb._id;
              return (
                <div
                  key={nb._id}
                  className="flex items-center justify-between gap-4 p-4 hover:bg-secondary/40 transition-colors"
                >
                  <Link
                    to={nb.firstPageId ? `/editor/${nb.firstPageId}` : `/notebooks/${nb._id}`}
                    className="flex items-center gap-3 min-w-0 flex-1"
                  >
                    <span
                      className="h-3 w-3 rounded-full shrink-0"
                      style={{ backgroundColor: nb.color || '#8BD7D1' }}
                    />
                    <div className="min-w-0">
                      <p className="font-semibold text-sm truncate">{nb.title}</p>
                      <p className="truncate text-xs text-muted-foreground mt-0.5">
                        {nb.description || 'No description'}
                      </p>
                    </div>
                  </Link>
                  <div className="flex items-center gap-1 shrink-0">
                    <Link
                      to={`/read/${nb._id}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground"
                      title="View notebook in reading mode"
                      aria-label="View notebook"
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </Link>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-muted-foreground"
                      onClick={(e) => startEdit(e, nb)}
                      disabled={isBusy}
                      title="Edit"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-muted-foreground"
                      onClick={(e) => handleArchive(e, nb._id)}
                      disabled={isBusy}
                      title="Archive"
                    >
                      <Archive className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      onClick={(e) => requestDelete(e, nb)}
                      disabled={isBusy}
                      title="Move to Trash"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Move Notebook to Trash?"
        description={`"${deleteTarget?.title}" and its pages will be moved to Trash. You can restore it anytime from Trash.`}
        isLoading={busyId === deleteTarget?._id}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
