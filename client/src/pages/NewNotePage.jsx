import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useEditor, EditorContent } from '@tiptap/react';
import {
  ArrowRight,
  Eye,
  FilePlus2,
  LayoutTemplate,
  Loader2,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { getTipTapExtensions } from '@/lib/tiptap';
import { notebookService } from '@/services/notebookService';
import { templateService } from '@/services/templateService';
import { useNotebookStore } from '@/store/useNotebookStore';
import { cn } from '@/lib/utils';

export function NewNotePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const addNotebook = useNotebookStore((s) => s.addNotebook);

  const initialMode = searchParams.get('mode');
  const initialTemplateId = searchParams.get('templateId');

  const [mode, setMode] = useState(
    initialMode === 'template' || initialMode === 'ai' ? initialMode : 'blank'
  );
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const [templates, setTemplates] = useState([]);
  const [selectedTemplate, setSelectedTemplate] = useState(initialTemplateId || 'tpl-lecture');
  const [showPreview, setShowPreview] = useState(false);

  const [aiPrompt, setAiPrompt] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const previewEditor = useEditor({
    extensions: getTipTapExtensions(''),
    content: '',
    editable: false,
  });

  useEffect(() => {
    const m = searchParams.get('mode');
    if (m === 'blank' || m === 'ai' || m === 'template') {
      setMode(m);
    }
    const tplId = searchParams.get('templateId');
    if (tplId) {
      setSelectedTemplate(tplId);
    }
  }, [searchParams]);

  useEffect(() => {
    if (mode !== 'template' || templates.length > 0) return;
    templateService
      .listTemplates()
      .then((list) => {
        setTemplates(list);
        if (list.length > 0 && !list.some((t) => t.id === selectedTemplate)) {
          setSelectedTemplate(list[0].id);
        }
      })
      .catch(() => {});
  }, [mode, templates.length, selectedTemplate]);

  const activeTemplateObj = templates.find((t) => t.id === selectedTemplate);

  useEffect(() => {
    if (previewEditor && activeTemplateObj?.content && showPreview) {
      previewEditor.commands.setContent(activeTemplateObj.content);
    }
  }, [previewEditor, activeTemplateObj, showPreview]);

  const handleModeChange = (nextMode) => {
    setMode(nextMode);
    setErrors({});
    setServerError('');
    setSearchParams({ mode: nextMode });
  };

  const validate = () => {
    const nextErrors = {};
    if (title.trim().length < 2) {
      nextErrors.title = 'Title is required (at least 2 characters).';
    }
    if (description.trim().length < 2) {
      nextErrors.description = 'Description is required (at least 2 characters).';
    }
    if (mode === 'ai' && aiPrompt.trim().length < 3) {
      nextErrors.aiPrompt = 'Please enter a topic or prompt for AI note creation.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleCreateNotebook = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    setIsCreating(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        mode,
        ...(mode === 'template' ? { templateId: selectedTemplate } : {}),
        ...(mode === 'ai' ? { aiPrompt: aiPrompt.trim() } : {}),
      };

      const res = await notebookService.createNotebook(payload);
      if (res.notebook) {
        addNotebook(res.notebook);
      }

      if (res.page?._id) {
        navigate(`/editor/${res.page._id}`);
      } else if (res.notebook?._id) {
        navigate(`/notebooks/${res.notebook._id}`);
      }
    } catch (err) {
      setServerError(
        err.response?.data?.message || 'Unable to create notebook. Please try again.'
      );
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Create a New Note</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Create a notebook and initialize its first note page.
        </p>
      </div>

      {/* Outer Box containing the three creation option boxes */}
      <div className="rounded-2xl border border-[#85A6B1]/35 bg-card p-4 shadow-sm">
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            {
              id: 'blank',
              label: 'Blank Note',
              desc: 'Clean rich-text canvas',
              icon: FilePlus2,
            },
            {
              id: 'template',
              label: 'Create using a template',
              desc: 'Structured study frameworks',
              icon: LayoutTemplate,
            },
            {
              id: 'ai',
              label: 'Make with AI',
              desc: 'Generate from topic or syllabus',
              icon: Wand2,
            },
          ].map((item) => {
            const Icon = item.icon;
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={isCreating}
                onClick={() => handleModeChange(item.id)}
                className={cn(
                  'flex items-start gap-3 rounded-xl border p-4 text-left transition-all',
                  active
                    ? 'border-[#8BD7D1] bg-[#CAEDDE]/40 dark:bg-[#414A50] shadow-sm'
                    : 'border-[#85A6B1]/25 bg-background/60 hover:bg-[#CAEDDE]/20 dark:hover:bg-[#414A50]/50'
                )}
              >
                <div
                  className={cn(
                    'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
                    active
                      ? 'bg-[#414A50] text-[#8BD7D1]'
                      : 'bg-secondary text-muted-foreground'
                  )}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold">{item.label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{item.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Notebook Creation Form (Title* & Description*) */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {mode === 'blank' && 'New Notebook — Blank Note'}
            {mode === 'template' && 'New Notebook — Create using a template'}
            {mode === 'ai' && 'New Notebook — Make with AI'}
          </CardTitle>
          <CardDescription>
            Enter a title and description for your new notebook.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreateNotebook} className="space-y-4">
            {serverError && (
              <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
                {serverError}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Title <span className="text-destructive">*</span>
              </label>
              <Input
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (errors.title) setErrors((p) => ({ ...p, title: undefined }));
                }}
                placeholder="e.g., Algorithms & Data Structures"
                disabled={isCreating}
              />
              {errors.title && (
                <p className="text-xs text-destructive">{errors.title}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Description <span className="text-destructive">*</span>
              </label>
              <Textarea
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  if (errors.description) {
                    setErrors((p) => ({ ...p, description: undefined }));
                  }
                }}
                placeholder="e.g., Lecture notes, problem sets, and midterm review."
                className="min-h-[84px]"
                disabled={isCreating}
              />
              {errors.description && (
                <p className="text-xs text-destructive">{errors.description}</p>
              )}
            </div>

            {mode === 'template' && (
              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-muted-foreground">
                    Select a Template
                  </label>
                  <div className="flex items-center gap-3">
                    {activeTemplateObj && (
                      <button
                        type="button"
                        onClick={() => setShowPreview((v) => !v)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#414A50] dark:text-[#8BD7D1] hover:underline"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        {showPreview ? 'Hide Preview' : 'Preview Selected'}
                      </button>
                    )}
                    <Link
                      to="/templates"
                      className="text-xs font-medium text-[#85A6B1] hover:text-[#414A50] dark:hover:text-[#CAEDDE]"
                    >
                      View All Templates →
                    </Link>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {templates.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      disabled={isCreating}
                      onClick={() => setSelectedTemplate(tpl.id)}
                      className={cn(
                        'rounded-xl border p-4 text-left transition-all',
                        selectedTemplate === tpl.id
                          ? 'border-[#8BD7D1] bg-[#CAEDDE]/40 dark:bg-[#414A50] shadow-sm'
                          : 'hover:bg-secondary/50'
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold truncate">{tpl.title}</span>
                        <Badge variant="outline">{tpl.category}</Badge>
                      </div>
                      <p className="mt-1.5 text-xs text-muted-foreground line-clamp-2">
                        {tpl.description}
                      </p>
                    </button>
                  ))}
                </div>

                {showPreview && activeTemplateObj && (
                  <div className="rounded-xl border border-[#8BD7D1]/60 bg-background/80 p-4 animate-fade-in">
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#85A6B1]">
                      Template Preview — {activeTemplateObj.title}
                    </p>
                    <div className="max-h-56 overflow-y-auto pr-2">
                      <EditorContent editor={previewEditor} />
                    </div>
                  </div>
                )}
              </div>
            )}

            {mode === 'ai' && (
              <div className="space-y-4 pt-1">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">
                    Topic or AI Prompt <span className="text-destructive">*</span>
                  </label>
                  <Textarea
                    value={aiPrompt}
                    onChange={(e) => {
                      setAiPrompt(e.target.value);
                      if (errors.aiPrompt) {
                        setErrors((p) => ({ ...p, aiPrompt: undefined }));
                      }
                    }}
                    placeholder="e.g., Create comprehensive lecture notes on Dijkstra's algorithm with time complexity, edge cases, and a step-by-step example..."
                    className="min-h-[110px]"
                    disabled={isCreating}
                  />
                  {errors.aiPrompt && (
                    <p className="text-xs text-destructive">{errors.aiPrompt}</p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {['Lecture Outline', 'Exam Cheat Sheet', 'Flashcard Q&A', 'Concept Breakdown'].map(
                    (preset) => (
                      <Badge
                        key={preset}
                        variant="secondary"
                        className="cursor-pointer hover:bg-[#8BD7D1]/30"
                        onClick={() => setAiPrompt(`Create a ${preset.toLowerCase()} for: `)}
                      >
                        <Sparkles className="h-3 w-3 mr-1" />
                        {preset}
                      </Badge>
                    )
                  )}
                </div>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <Button
                type="submit"
                disabled={isCreating}
                className="bg-[#414A50] text-[#CAEDDE] hover:bg-[#414A50]/90"
              >
                {isCreating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {mode === 'ai' ? 'Generating & Creating Notebook...' : 'Creating Notebook...'}
                  </>
                ) : (
                  <>
                    Create Notebook
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
