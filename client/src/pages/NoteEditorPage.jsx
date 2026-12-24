import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useEditor, EditorContent } from '@tiptap/react';
import {
  Bold,
  BookOpen,
  Check,
  Code2,
  FileText,
  Heading1,
  Heading2,
  Italic,
  List,
  ListOrdered,
  PanelLeft,
  PanelRight,
  Plus,
  Quote,
  Redo2,
  Send,
  Sparkles,
  Strikethrough,
  Undo2,
  X,
} from 'lucide-react';
import { getTipTapExtensions } from '@/lib/tiptap';
import { ALL_MOCK_PAGES, MOCK_NOTEBOOKS } from '@/data/mockNotes';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const AI_QUICK_ACTIONS = [
  'Improve Writing',
  'Summarize',
  'Expand Content',
  'Make Professional',
  'Simplify Explanation',
  'Fix Grammar',
  'Translate',
  'Convert to Bullet Points',
];

const MOCK_AI_RESPONSES = {
  Summarize:
    '<h3>Summary</h3><ul><li>Dijkstra finds shortest paths from a single source in graphs with non-negative weights.</li><li>Uses a min-priority queue to greedily finalize the closest unvisited vertex.</li><li>Runs in <code>O((V + E) log V)</code> with a binary heap.</li></ul>',
  'Convert to Bullet Points':
    '<ul><li>Single-source shortest path algorithm</li><li>Requires non-negative edge weights</li><li>Maintains visited set &amp; min-priority queue</li><li>Relaxes outgoing edges on vertex extraction</li></ul>',
  'Simplify Explanation':
    '<p>Think of Dijkstra\'s algorithm like exploring a city map: you always visit the closest unvisited intersection next, updating the shortest known route to its neighbors as you go.</p>',
};

export function NoteEditorPage() {
  const { pageId } = useParams();
  const navigate = useNavigate();

  const activePage =
    ALL_MOCK_PAGES.find((p) => p.id === pageId) || ALL_MOCK_PAGES[0];
  const activeNotebook =
    MOCK_NOTEBOOKS.find((nb) => nb.id === activePage.notebookId) || MOCK_NOTEBOOKS[0];

  const [showLeftPanel, setShowLeftPanel] = useState(true);
  const [showRightPanel, setShowRightPanel] = useState(true);
  const [mobileTab, setMobileTab] = useState('editor'); // 'pages' | 'editor' | 'ai'

  const [aiPrompt, setAiPrompt] = useState('');
  const [aiPreview, setAiPreview] = useState(null); // { action: string, html: string }
  const [aiMessages, setAiMessages] = useState([
    {
      id: 'init',
      role: 'assistant',
      text: `Ready to assist with "${activePage.title}". Choose a quick action or type a custom prompt below.`,
    },
  ]);

  const editor = useEditor({
    extensions: getTipTapExtensions('Start typing your lecture notes...'),
    content: activePage.content,
  });

  useEffect(() => {
    if (editor && activePage) {
      editor.commands.setContent(activePage.content);
      setAiPreview(null);
      setAiMessages([
        {
          id: `init-${activePage.id}`,
          role: 'assistant',
          text: `Ready to assist with "${activePage.title}". Choose a quick action or type a custom prompt below.`,
        },
      ]);
    }
  }, [activePage, editor]);

  const triggerMockAi = (actionLabel) => {
    const html =
      MOCK_AI_RESPONSES[actionLabel] ||
      `<p><strong>[${actionLabel} Preview]</strong> Enhanced academic phrasing and clearer structure for <em>${activePage.title}</em>.</p>`;

    setAiMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', text: actionLabel },
      {
        id: `a-${Date.now() + 1}`,
        role: 'assistant',
        text: `Generated "${actionLabel}" preview. Review and apply the changes below.`,
      },
    ]);
    setAiPreview({ action: actionLabel, html });
  };

  const handleCustomPrompt = (e) => {
    e.preventDefault();
    if (!aiPrompt.trim()) return;
    triggerMockAi(aiPrompt.trim());
    setAiPrompt('');
  };

  const applyPreview = (mode) => {
    if (!editor || !aiPreview) return;
    if (mode === 'replace') {
      editor.commands.setContent(aiPreview.html);
    } else {
      editor.commands.insertContent(aiPreview.html);
    }
    setAiPreview(null);
  };

  const ToolbarButton = ({ active, onClick, icon: Icon, label }) => (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className={cn(
        'rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground',
        active && 'bg-accent text-accent-foreground'
      )}
    >
      <Icon className="h-4 w-4" />
    </button>
  );

  return (
    <div className="flex h-full flex-col overflow-hidden animate-fade-in">
      {/* Mobile / Tablet Panel Switcher */}
      <div className="flex items-center justify-between border-b bg-card px-3 py-2 lg:hidden">
        <div className="inline-flex rounded-lg bg-secondary p-0.5 text-xs font-medium">
          {[
            { id: 'pages', label: 'Pages' },
            { id: 'editor', label: 'Editor' },
            { id: 'ai', label: 'AI Assistant' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMobileTab(tab.id)}
              className={cn(
                'rounded-md px-3 py-1 transition-colors',
                mobileTab === tab.id ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <Badge variant="outline">{activeNotebook.courseCode}</Badge>
      </div>

      {/* Three-Panel Workspace */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* LEFT PANEL: Notebook & Page Navigation */}
        <aside
          className={cn(
            'border-r bg-card/40 flex-col shrink-0 transition-all duration-200',
            mobileTab === 'pages' ? 'flex w-full lg:w-60' : 'hidden',
            showLeftPanel ? 'lg:flex lg:w-60' : 'lg:hidden'
          )}
        >
          <div className="flex items-center justify-between border-b px-3.5 py-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <BookOpen className="h-4 w-4 text-primary shrink-0" />
              <span className="truncate text-xs font-semibold">{activeNotebook.title}</span>
            </div>
            <Button variant="ghost" size="icon" className="h-7 w-7" title="New Page">
              <Plus className="h-3.5 w-3.5" />
            </Button>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {activeNotebook.pages.map((pg) => (
              <button
                key={pg.id}
                type="button"
                onClick={() => {
                  navigate(`/editor/${pg.id}`);
                  setMobileTab('editor');
                }}
                className={cn(
                  'flex w-full items-start gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors',
                  pg.id === activePage.id
                    ? 'bg-accent text-accent-foreground font-medium'
                    : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                )}
              >
                <FileText className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <p className="truncate">{pg.title}</p>
                  <p className="text-[10px] opacity-75 mt-0.5">{pg.updatedAt}</p>
                </div>
              </button>
            ))}
          </div>
        </aside>

        {/* CENTER PANEL: Rich-Text Note Editor */}
        <section
          className={cn(
            'flex-1 flex-col min-w-0 bg-background',
            mobileTab === 'editor' ? 'flex' : 'hidden lg:flex'
          )}
        >
          {/* Editor Top Bar & Formatting Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-card/30 px-3 py-2">
            <div className="flex items-center gap-1 flex-wrap">
              <Button
                variant="ghost"
                size="icon"
                className="hidden lg:inline-flex h-8 w-8 text-muted-foreground"
                onClick={() => setShowLeftPanel((v) => !v)}
                title="Toggle notebook pages panel"
              >
                <PanelLeft className="h-4 w-4" />
              </Button>

              <div className="mx-1 hidden h-4 w-[1px] bg-border lg:block" />

              {editor && (
                <>
                  <ToolbarButton
                    icon={Bold}
                    label="Bold"
                    active={editor.isActive('bold')}
                    onClick={() => editor.chain().focus().toggleBold().run()}
                  />
                  <ToolbarButton
                    icon={Italic}
                    label="Italic"
                    active={editor.isActive('italic')}
                    onClick={() => editor.chain().focus().toggleItalic().run()}
                  />
                  <ToolbarButton
                    icon={Strikethrough}
                    label="Strikethrough"
                    active={editor.isActive('strike')}
                    onClick={() => editor.chain().focus().toggleStrike().run()}
                  />
                  <div className="mx-1 h-4 w-[1px] bg-border" />
                  <ToolbarButton
                    icon={Heading1}
                    label="Heading 1"
                    active={editor.isActive('heading', { level: 1 })}
                    onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
                  />
                  <ToolbarButton
                    icon={Heading2}
                    label="Heading 2"
                    active={editor.isActive('heading', { level: 2 })}
                    onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
                  />
                  <ToolbarButton
                    icon={List}
                    label="Bullet List"
                    active={editor.isActive('bulletList')}
                    onClick={() => editor.chain().focus().toggleBulletList().run()}
                  />
                  <ToolbarButton
                    icon={ListOrdered}
                    label="Ordered List"
                    active={editor.isActive('orderedList')}
                    onClick={() => editor.chain().focus().toggleOrderedList().run()}
                  />
                  <ToolbarButton
                    icon={Quote}
                    label="Blockquote"
                    active={editor.isActive('blockquote')}
                    onClick={() => editor.chain().focus().toggleBlockquote().run()}
                  />
                  <ToolbarButton
                    icon={Code2}
                    label="Code Block"
                    active={editor.isActive('codeBlock')}
                    onClick={() => editor.chain().focus().toggleCodeBlock().run()}
                  />
                  <div className="mx-1 h-4 w-[1px] bg-border" />
                  <ToolbarButton
                    icon={Undo2}
                    label="Undo"
                    onClick={() => editor.chain().focus().undo().run()}
                  />
                  <ToolbarButton
                    icon={Redo2}
                    label="Redo"
                    onClick={() => editor.chain().focus().redo().run()}
                  />
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="hidden sm:inline text-[11px] text-muted-foreground">
                {activePage.wordCount} words · Saved
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="hidden lg:inline-flex h-8 w-8 text-muted-foreground"
                onClick={() => setShowRightPanel((v) => !v)}
                title="Toggle AI assistant panel"
              >
                <PanelRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* TipTap Document Canvas */}
          <div className="flex-1 overflow-y-auto px-6 py-8 md:px-12">
            <div className="mx-auto max-w-3xl">
              <div className="mb-4 flex items-center gap-2 text-xs text-muted-foreground">
                <Badge variant="secondary">{activeNotebook.courseCode}</Badge>
                <span>/</span>
                <span>{activeNotebook.title}</span>
              </div>
              <EditorContent editor={editor} />
            </div>
          </div>
        </section>

        {/* RIGHT PANEL: Context-Aware AI Assistant */}
        <aside
          className={cn(
            'border-l bg-card/40 flex-col shrink-0 transition-all duration-200',
            mobileTab === 'ai' ? 'flex w-full lg:w-80' : 'hidden',
            showRightPanel ? 'lg:flex lg:w-80' : 'lg:hidden'
          )}
        >
          <div className="flex items-center justify-between border-b px-4 py-2.5">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              <span className="text-xs font-semibold">AI Note Assistant</span>
            </div>
            <Badge variant="default" className="text-[10px]">
              Context Aware
            </Badge>
          </div>

          {/* AI Quick Actions */}
          <div className="border-b p-3 space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Quick Actions
            </p>
            <div className="flex flex-wrap gap-1.5">
              {AI_QUICK_ACTIONS.map((action) => (
                <button
                  key={action}
                  type="button"
                  onClick={() => triggerMockAi(action)}
                  className="rounded-md border bg-background px-2.5 py-1 text-[11px] font-medium text-foreground/90 hover:border-primary/50 hover:bg-accent hover:text-accent-foreground transition-colors"
                >
                  {action}
                </button>
              ))}
            </div>
          </div>

          {/* Chat Thread & Preview/Apply Card */}
          <div className="flex-1 overflow-y-auto p-3 space-y-3">
            {aiMessages.map((msg) => (
              <div
                key={msg.id}
                className={cn(
                  'rounded-xl px-3 py-2 text-xs leading-relaxed',
                  msg.role === 'user'
                    ? 'ml-6 bg-primary text-primary-foreground'
                    : 'mr-4 border bg-card text-card-foreground'
                )}
              >
                {msg.text}
              </div>
            ))}

            {aiPreview && (
              <div className="rounded-xl border border-primary/40 bg-accent/40 p-3 space-y-2.5 animate-fade-in">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-primary">
                    Preview: {aiPreview.action}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAiPreview(null)}
                    className="text-muted-foreground hover:text-foreground"
                    aria-label="Discard preview"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div
                  className="rounded-lg border bg-background p-2.5 text-xs prose-sm max-h-40 overflow-y-auto"
                  dangerouslySetInnerHTML={{ __html: aiPreview.html }}
                />
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    className="h-7 flex-1 text-xs"
                    onClick={() => applyPreview('replace')}
                  >
                    <Check className="h-3 w-3" />
                    Apply
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 flex-1 text-xs"
                    onClick={() => applyPreview('insert')}
                  >
                    Insert Below
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Custom AI Prompt Input */}
          <form onSubmit={handleCustomPrompt} className="border-t p-3 flex gap-2 bg-background/60">
            <Input
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder="Ask AI to edit or explain..."
              className="h-8 text-xs"
            />
            <Button type="submit" size="icon" className="h-8 w-8 shrink-0" aria-label="Send AI prompt">
              <Send className="h-3.5 w-3.5" />
            </Button>
          </form>
        </aside>
      </div>
    </div>
  );
}
