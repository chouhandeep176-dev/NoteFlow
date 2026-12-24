import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, FilePlus2, LayoutTemplate, Sparkles, Wand2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { MOCK_NOTEBOOKS, NOTE_TEMPLATES } from '@/data/mockNotes';
import { cn } from '@/lib/utils';

export function NewNotePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialMode = searchParams.get('mode') || 'blank';
  const [mode, setMode] = useState(initialMode);
  const [selectedNotebook, setSelectedNotebook] = useState(MOCK_NOTEBOOKS[0].id);
  const [selectedTemplate, setSelectedTemplate] = useState(NOTE_TEMPLATES[0].id);
  const [title, setTitle] = useState('');
  const [aiPrompt, setAiPrompt] = useState('');

  useEffect(() => {
    const m = searchParams.get('mode');
    if (m === 'blank' || m === 'ai' || m === 'template') {
      setMode(m);
    }
  }, [searchParams]);

  const handleModeChange = (nextMode) => {
    setMode(nextMode);
    setSearchParams({ mode: nextMode });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Create a New Note</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Choose how you want to start your next study page.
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

      {/* Creation Form */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {mode === 'blank' && 'Blank Note Details'}
            {mode === 'template' && 'Create using a template'}
            {mode === 'ai' && 'Make with AI'}
          </CardTitle>
          <CardDescription>
            Destination notebook and initial setup for your note.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* Notebook Picker */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-muted-foreground">
              Target Notebook
            </label>
            <div className="flex flex-wrap gap-2">
              {MOCK_NOTEBOOKS.map((nb) => (
                <button
                  key={nb.id}
                  type="button"
                  onClick={() => setSelectedNotebook(nb.id)}
                  className={cn(
                    'inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
                    selectedNotebook === nb.id
                      ? 'border-[#8BD7D1] bg-[#CAEDDE]/50 text-[#414A50] dark:bg-[#414A50] dark:text-[#CAEDDE]'
                      : 'bg-background text-muted-foreground hover:text-foreground'
                  )}
                >
                  <span className={`h-2 w-2 rounded-full ${nb.color}`} />
                  {nb.courseCode} — {nb.title}
                </button>
              ))}
            </div>
          </div>

          {mode === 'blank' && (
            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground">
                Note Title
              </label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Week 6 Lecture — Graph Traversals"
              />
            </div>
          )}

          {mode === 'ai' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">
                  What would you like to study or outline?
                </label>
                <Textarea
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="e.g., Create comprehensive lecture notes on Dijkstra's algorithm with time complexity, edge cases, and a step-by-step example..."
                  className="min-h-[110px]"
                />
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

          {mode === 'template' && (
            <div className="grid gap-3 sm:grid-cols-2">
              {NOTE_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setSelectedTemplate(tpl.id)}
                  className={cn(
                    'rounded-xl border p-4 text-left transition-all',
                    selectedTemplate === tpl.id
                      ? 'border-[#8BD7D1] bg-[#CAEDDE]/40 dark:bg-[#414A50] shadow-sm'
                      : 'hover:bg-secondary/50'
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">{tpl.title}</span>
                    <Badge variant="outline">{tpl.category}</Badge>
                  </div>
                  <p className="mt-1.5 text-xs text-muted-foreground">{tpl.description}</p>
                </button>
              ))}
            </div>
          )}

          <div className="flex justify-end pt-2">
            <Button
              onClick={() => navigate('/editor/pg-dijkstra')}
              className="bg-[#414A50] text-[#CAEDDE] hover:bg-[#414A50]/90"
            >
              {mode === 'ai' ? 'Generate & Open Editor' : 'Open in Editor'}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
