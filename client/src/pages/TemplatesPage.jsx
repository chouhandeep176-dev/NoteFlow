import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useEditor, EditorContent } from '@tiptap/react';
import {
  ArrowRight,
  BookOpen,
  Eye,
  LayoutTemplate,
  Loader2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { getTipTapExtensions } from '@/lib/tiptap';
import { templateService } from '@/services/templateService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { cn } from '@/lib/utils';

function TemplatePreviewModal({ template, onClose, onUse }) {
  const editor = useEditor({
    extensions: getTipTapExtensions(''),
    content: template?.content || '',
    editable: false,
  });

  useEffect(() => {
    if (editor && template?.content) {
      editor.commands.setContent(template.content);
    }
  }, [editor, template]);

  if (!template) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-background/80 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
      />
      <div className="relative z-10 flex max-h-[85vh] w-full max-w-2xl flex-col rounded-2xl border border-[#85A6B1]/40 bg-card shadow-xl animate-fade-in">
        <div className="flex items-center justify-between border-b px-5 py-4">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold">{template.title}</h3>
              <Badge variant="outline">{template.category}</Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">{template.description}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary"
            aria-label="Close preview"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          <EditorContent editor={editor} />
        </div>

        <div className="flex items-center justify-end gap-2 border-t px-5 py-3">
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
          <Button
            size="sm"
            onClick={() => onUse(template)}
            className="bg-[#414A50] text-[#CAEDDE] hover:bg-[#414A50]/90"
          >
            Use Template
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}

export function TemplatesPage() {
  const navigate = useNavigate();
  const [templates, setTemplates] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [previewTemplate, setPreviewTemplate] = useState(null);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('Custom');
  const [newDescription, setNewDescription] = useState('');
  const [newContentText, setNewContentText] = useState('');
  const [createError, setCreateError] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    templateService
      .listTemplates()
      .then((list) => {
        if (active) setTemplates(list);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const categories = ['ALL', ...Array.from(new Set(templates.map((t) => t.category)))];
  const filtered =
    categoryFilter === 'ALL'
      ? templates
      : templates.filter((t) => t.category === categoryFilter);

  const handleUseTemplate = (tpl) => {
    navigate(`/new?mode=template&templateId=${encodeURIComponent(tpl.id)}`);
  };

  const handleCreateTemplate = async (e) => {
    e.preventDefault();
    setCreateError('');
    if (newTitle.trim().length < 2 || newDescription.trim().length < 2) {
      setCreateError('Title and description must each be at least 2 characters.');
      return;
    }
    setIsCreating(true);
    try {
      const created = await templateService.createTemplate({
        title: newTitle.trim(),
        category: newCategory.trim() || 'Custom',
        description: newDescription.trim(),
        contentText: newContentText,
      });
      setTemplates((prev) => [created, ...prev]);
      setShowCreateModal(false);
      setNewTitle('');
      setNewCategory('Custom');
      setNewDescription('');
      setNewContentText('');
    } catch (err) {
      setCreateError(err.response?.data?.message || 'Unable to create template.');
    } finally {
      setIsCreating(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await templateService.deleteTemplate(deleteTarget._id);
      setTemplates((prev) => prev.filter((t) => t._id !== deleteTarget._id));
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 animate-fade-in">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2.5">
            <LayoutTemplate className="h-6 w-6 text-[#8BD7D1]" />
            Templates
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Browse ready-made study templates or create your own reusable structures.
          </p>
        </div>

        <Button
          size="sm"
          onClick={() => setShowCreateModal(true)}
          className="bg-[#414A50] text-[#CAEDDE] hover:bg-[#414A50]/90"
        >
          <Plus className="h-4 w-4" />
          Create Template
        </Button>
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={cn(
              'rounded-full px-3 py-1 text-xs font-medium transition-colors border',
              categoryFilter === cat
                ? 'bg-[#414A50] text-[#CAEDDE] border-[#414A50]'
                : 'bg-card text-muted-foreground hover:text-foreground hover:bg-secondary'
            )}
          >
            {cat === 'ALL' ? 'All Templates' : cat}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex h-48 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#8BD7D1]" />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((tpl) => (
            <Card key={tpl.id} className="flex flex-col justify-between hover:border-[#8BD7D1] hover:shadow-md">
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="outline">{tpl.category}</Badge>
                  {!tpl.isBuiltIn && (
                    <Badge variant="secondary" className="text-[10px]">
                      Custom
                    </Badge>
                  )}
                </div>
                <CardTitle className="mt-2 text-base">{tpl.title}</CardTitle>
                <CardDescription className="line-clamp-2 text-xs">
                  {tpl.description}
                </CardDescription>
              </CardHeader>

              <CardContent className="pt-0 flex items-center justify-between gap-2 border-t border-border/50 mt-2 pt-3">
                <div className="flex items-center gap-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
                    onClick={() => setPreviewTemplate(tpl)}
                    title="View template"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    View
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
                    onClick={() => setPreviewTemplate(tpl)}
                    title="Open template preview"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    Open
                  </Button>
                  {!tpl.isBuiltIn && (
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7 text-muted-foreground hover:text-destructive"
                      onClick={() => setDeleteTarget(tpl)}
                      title="Delete custom template"
                      aria-label="Delete custom template"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>

                <Button
                  size="sm"
                  onClick={() => handleUseTemplate(tpl)}
                  className="h-7 px-2.5 text-xs bg-[#414A50] text-[#CAEDDE] hover:bg-[#414A50]/90"
                >
                  Use Template
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* View / Open Template Modal */}
      <TemplatePreviewModal
        template={previewTemplate}
        onClose={() => setPreviewTemplate(null)}
        onUse={handleUseTemplate}
      />

      {/* Create Custom Template Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-background/80 backdrop-blur-sm animate-fade-in"
            onClick={() => !isCreating && setShowCreateModal(false)}
          />
          <div className="relative z-10 w-full max-w-lg rounded-2xl border border-[#85A6B1]/40 bg-card p-6 shadow-xl animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b">
              <h3 className="text-base font-bold">Create Custom Template</h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg p-1 text-muted-foreground hover:bg-secondary"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateTemplate} className="mt-4 space-y-4">
              {createError && (
                <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                  {createError}
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground">
                    Title <span className="text-destructive">*</span>
                  </label>
                  <Input
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="e.g., Weekly Case Study"
                    disabled={isCreating}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground">
                    Category
                  </label>
                  <Input
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    placeholder="Custom"
                    disabled={isCreating}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">
                  Description <span className="text-destructive">*</span>
                </label>
                <Input
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Short summary of what this template includes"
                  disabled={isCreating}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">
                  Template Sections (one section per line)
                </label>
                <Textarea
                  value={newContentText}
                  onChange={(e) => setNewContentText(e.target.value)}
                  placeholder="Background&#10;Problem Statement&#10;Key Takeaways"
                  className="min-h-[100px]"
                  disabled={isCreating}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowCreateModal(false)}
                  disabled={isCreating}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isCreating}
                  className="bg-[#414A50] text-[#CAEDDE]"
                >
                  {isCreating && <Loader2 className="h-4 w-4 animate-spin" />}
                  Save Template
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Custom Template?"
        description={`"${deleteTarget?.title}" will be moved to Trash. Existing notebooks created from this template will not be affected.`}
        isLoading={isDeleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
