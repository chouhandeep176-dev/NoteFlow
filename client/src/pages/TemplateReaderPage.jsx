import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useEditor, EditorContent } from '@tiptap/react';
import { ArrowLeft, ArrowRight, Loader2 } from 'lucide-react';
import { getTipTapExtensions } from '@/lib/tiptap';
import { templateService } from '@/services/templateService';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export function TemplateReaderPage() {
  const { templateId } = useParams();
  const [template, setTemplate] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const editor = useEditor({
    extensions: getTipTapExtensions(''),
    content: '',
    editable: false,
  });

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    templateService
      .getTemplateById(templateId)
      .then((tpl) => {
        if (!active) return;
        setTemplate(tpl);
        if (editor && tpl?.content) {
          editor.commands.setContent(tpl.content);
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err.response?.data?.message || 'Unable to load template.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [templateId, editor]);

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center bg-background">
        <Loader2 className="h-7 w-7 animate-spin text-[#8BD7D1]" />
      </div>
    );
  }

  if (error || !template) {
    return (
      <div className="flex h-full items-center justify-center bg-background p-6">
        <div className="rounded-xl border bg-card p-6 text-center max-w-md space-y-3">
          <p className="text-sm font-medium text-destructive">
            {error || 'Template not found.'}
          </p>
          <Link to="/templates">
            <Button size="sm">Back to Templates</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col bg-background text-foreground animate-fade-in">
      {/* Sub-header matching NotebookReaderPage */}
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-[#85A6B1]/30 bg-card/50 px-4 lg:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/templates"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#85A6B1] hover:text-[#414A50] dark:hover:text-[#CAEDDE]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Templates
          </Link>
          <span className="text-[#85A6B1]/40">/</span>
          <h1 className="truncate text-sm font-bold text-[#414A50] dark:text-[#CAEDDE]">
            {template.title}
          </h1>
          <Badge variant="outline" className="hidden sm:inline-flex">
            {template.category}
          </Badge>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-full border border-[#8BD7D1]/50 bg-[#CAEDDE]/40 dark:bg-[#414A50] px-2.5 py-0.5 text-[11px] font-medium text-[#414A50] dark:text-[#CAEDDE]">
            Reading Mode
          </span>
          <Link to={`/new?mode=template&templateId=${encodeURIComponent(template.id)}`}>
            <Button
              size="sm"
              className="h-7 px-2.5 text-xs bg-[#414A50] text-[#CAEDDE] hover:bg-[#414A50]/90"
            >
              Use Template
              <ArrowRight className="h-3 w-3" />
            </Button>
          </Link>
        </div>
      </div>

      {/* Read-Only Template Canvas */}
      <main className="flex-1 overflow-y-auto px-6 py-8 md:px-14">
        <article className="mx-auto max-w-3xl space-y-5">
          {template.description && (
            <p className="text-sm text-muted-foreground border-b border-border/60 pb-4">
              {template.description}
            </p>
          )}
          <EditorContent editor={editor} />
        </article>
      </main>
    </div>
  );
}
