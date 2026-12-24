import { useState } from 'react';
import { RotateCcw, Trash2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { MOCK_TRASH_ITEMS } from '@/data/mockNotes';

export function TrashPage() {
  const [items, setItems] = useState(MOCK_TRASH_ITEMS);

  const handleRestore = (id) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleDeleteForever = (id) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 animate-fade-in">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2.5">
            <Trash2 className="h-6 w-6 text-[#85A6B1]" />
            Trash
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Recently deleted notes and notebooks. Restore items or delete them permanently.
          </p>
        </div>
        {items.length > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setItems([])}
            className="border-destructive/40 text-destructive hover:bg-destructive/10"
          >
            Empty Trash
          </Button>
        )}
      </div>

      {items.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <Trash2 className="h-10 w-10 text-[#85A6B1]/60 mb-3" />
            <p className="text-sm font-semibold">Trash is empty</p>
            <p className="text-xs text-muted-foreground mt-1">
              Deleted notebooks and pages will appear here.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <div className="divide-y">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between hover:bg-secondary/40 transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm truncate">{item.title}</span>
                    <Badge variant="secondary">{item.type}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {item.notebook} · Deleted {item.deletedAt}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleRestore(item.id)}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Restore
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteForever(item.id)}
                    className="text-destructive hover:bg-destructive/10"
                  >
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
