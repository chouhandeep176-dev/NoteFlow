import { useEffect, useState } from 'react';
import { Archive, Loader2, RotateCcw, Trash2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { notebookService } from '@/services/notebookService';
import { useNotebookStore } from '@/store/useNotebookStore';

export function ArchivePage() {
  const addNotebook = useNotebookStore((s) => s.addNotebook);
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    let active = true;
    notebookService
      .listNotebooks({ isArchived: 'true', limit: 50 })
      .then((res) => {
        if (active) setItems(res.items || []);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleUnarchive = async (id) => {
    setBusyId(id);
    try {
      const res = await notebookService.unarchiveNotebook(id);
      setItems((prev) => prev.filter((item) => item._id !== id));
      if (res.notebook) {
        addNotebook(res.notebook);
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleMoveToTrash = async (id) => {
    setBusyId(id);
    try {
      await notebookService.deleteNotebook(id);
      setItems((prev) => prev.filter((item) => item._id !== id));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2.5">
          <Archive className="h-6 w-6 text-[#85A6B1]" />
          Archive
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Archived notebooks. Unarchive to bring them back to All Notes.
        </p>
      </div>

      {isLoading ? (
        <div className="flex h-48 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#8BD7D1]" />
        </div>
      ) : items.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <Archive className="h-10 w-10 text-[#85A6B1]/60 mb-3" />
            <p className="text-sm font-semibold">No archived notebooks</p>
            <p className="text-xs text-muted-foreground mt-1">
              Archived notebooks will appear here.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <div className="divide-y">
            {items.map((item) => {
              const isBusy = busyId === item._id;
              return (
                <div
                  key={item._id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between hover:bg-secondary/40 transition-colors"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm truncate">{item.title}</span>
                      <Badge variant="secondary">Notebook</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {item.description || 'No description'}
                      {item.archivedAt
                        ? ` · Archived ${new Date(item.archivedAt).toLocaleDateString()}`
                        : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => handleUnarchive(item._id)}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Unarchive
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => handleMoveToTrash(item._id)}
                      className="text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Trash
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
