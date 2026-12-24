import { useState } from 'react';
import { Archive, RotateCcw } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { MOCK_ARCHIVE_ITEMS } from '@/data/mockNotes';

export function ArchivePage() {
  const [items, setItems] = useState(MOCK_ARCHIVE_ITEMS);

  const handleUnarchive = (id) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2.5">
          <Archive className="h-6 w-6 text-[#85A6B1]" />
          Archive
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Completed courses, past semester syllabi, and archived study materials.
        </p>
      </div>

      {items.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <Archive className="h-10 w-10 text-[#85A6B1]/60 mb-3" />
            <p className="text-sm font-semibold">No archived items</p>
            <p className="text-xs text-muted-foreground mt-1">
              Archived notebooks and pages will be stored here for reference.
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
                    {item.notebook} · Archived {item.archivedAt}
                  </p>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleUnarchive(item.id)}
                  className="shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Unarchive
                </Button>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
