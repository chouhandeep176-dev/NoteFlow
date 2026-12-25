import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useEditor, EditorContent } from '@tiptap/react';
import {
  Bold,
  BookOpen,
  Check,
  Code2,
  Heading1,
  Heading2,
  Italic,
  List,
  ListOrdered,
  Loader2,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  Quote,
  Redo2,
  Save,
  Send,
  Sparkles,
  Strikethrough,
  Undo2,
  X,
} from 'lucide-react';
import { getTipTapExtensions } from '@/lib/tiptap';
import { notebookService } from '@/services/notebookService';
import { useAppStore } from '@/store/useAppStore';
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
    '<h3>Summary</h3><ul><li>Key points condensed into clear, exam-ready bullets.</li></ul>',
  'Convert to Bullet Points':
    '<ul><li>Key concept 1</li><li>Key concept 2</li><li>Key concept 3</li></ul>',
  'Simplify Explanation':
    '<p>Simplified explanation tailored for quick study review.</p>',
};

function ToolbarButton({ active, onClick, icon: Icon, label }) {
  return (
    <button
      type="button"
      onMouseDown={(e) => {
        e.preventDefault();
        onClick();
      }}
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
}

export function NoteEditorPage() {
  const { pageId } = useParams();
  const navigate = useNavigate();
  const setSidebarCollapsed = useAppStore((s) => s.setSidebarCollapsed);

  const [isLoading, setIsLoading] = useState(Boolean(pageId));
  const [isSaving, setIsSaving] = useState(false);
  const [isCreatingPage, setIsCreatingPage] = useState(false);
  const [saveStatus, setSaveStatus] = useState('Saved');
  const [error, setError] = useState('');

  const [notebookData, setNotebookData] = useState(null);
  const [noteData, setNoteData] = useState(null);
  const [siblingPages, setSiblingPages] = useState([]);
  const [currentTitle, setCurrentTitle] = useState('');
  const [wordCount, setWordCount] = useState(0);

  const [showLeftPanel, setShowLeftPanel] = useState(true);
  const [showRightPanel, setShowRightPanel] = useState(true);
  const [mobileTab, setMobileTab] = useState('editor');

  const [aiPrompt, setAiPrompt] = useState('');
  const [aiPreview, setAiPreview] = useState(null);
  const [aiMessages, setAiMessages] = useState([]);

  const editor = useEditor({
    extensions: getTipTapExtensions('Start typing your lecture notes...'),
    content: '',
  });

  // Automatically collapse the main application sidebar when the editor opens
  useEffect(() => {
    setSidebarCollapsed(true);
  }, [setSidebarCollapsed]);

  useEffect(() => {
    let active = true;

    async function loadPage() {
      if (!pageId) {
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError('');
      try {
        const res = await notebookService.getPageById(pageId);
        if (!active) return;

        setNotebookData(res.notebook);
        setNoteData(res.note);
        setSiblingPages(res.pages || []);
        setCurrentTitle(res.page.pageTitle || 'Untitled Slide');
        setWordCount(res.page.wordCount || 0);
        setSaveStatus('Saved');
        if (editor && res.page.content) {
          editor.commands.setContent(res.page.content);
        }
        setAiMessages([
          {
            id: `init-${res.page._id}`,
            role: 'assistant',
            text: `Ready to assist with "${res.page.pageTitle}". Choose a quick action or type a custom prompt below.`,
          },
        ]);
      } catch (err) {
        if (!active) return;
        setError(err.response?.data?.message || 'Unable to load note page.');
      } finally {
        if (active) setIsLoading(false);
      }
    }

    loadPage();
    return () => {
      active = false;
    };
  }, [pageId, editor]);

  const handleSavePage = async () => {
    if (!editor || !pageId) return;
    setIsSaving(true);
    setSaveStatus('Saving...');
    try {
      const res = await notebookService.updatePage(pageId, {
        pageTitle: currentTitle.trim() || 'Untitled Slide',
        content: editor.getJSON(),
        createVersion: true,
      });
      setWordCount(res.page?.wordCount ?? wordCount);
      setSiblingPages((prev) =>
        prev.map((pg) =>
          pg._id === res.page._id
            ? {
                ...pg,
                pageTitle: res.page.pageTitle,
                plainText: res.page.plainText,
                wordCount: res.page.wordCount,
              }
            : pg
        )
      );
      setSaveStatus('Saved');
    } catch {
      setSaveStatus('Save failed');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreateNewPage = async () => {
    if (!noteData?._id || isCreatingPage) return;
    setIsCreatingPage(true);
    try {
      const res = await notebookService.createPage({
        noteId: noteData._id,
        pageTitle: `Slide ${siblingPages.length + 1}`,
      });
      if (res.page?._id) {
        setSiblingPages((prev) => [...prev, res.page]);
        navigate(`/editor/${res.page._id}`);
      }
    } finally {
      setIsCreatingPage(false);
    }
  };

  const triggerMockAi = (actionLabel) => {
    const html =
      MOCK_AI_RESPONSES[actionLabel] ||
      `<p><strong>[${actionLabel} Preview]</strong> Enhanced academic phrasing and clearer structure for <em>${currentTitle}</em>.</p>`;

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

  const applyInlineMark = (commandName) => {
    if (!editor) return;
    const { selection } = editor.state;
    if (!selection.empty) {
      editor.chain().focus()[commandName]().run();
      return;
    }

    const { $from } = selection;
    const start = $from.start();
    const end = $from.end();
    if (start < end) {
      const cursorPos = selection.from;
      editor
        .chain()
        .focus()
        .setTextSelection({ from: start, to: end })
        [commandName]()
        .setTextSelection(cursorPos)
        .run();
    } else {
      editor.chain().focus()[commandName]().run();
    }
  };

  const handleToggleCodeBlock = () => {
    if (!editor) return;
    if (editor.isActive('codeBlock')) {
      editor.chain().focus().toggleCodeBlock().run();
      return;
    }

    const { from, to, empty } = editor.state.selection;
    if (empty) {
      editor.chain().focus().setCodeBlock().run();
      return;
    }

    const selectedText = editor.state.doc.textBetween(from, to, '\n');
    editor
      .chain()
      .focus()
      .insertContentAt(
        { from, to },
        {
          type: 'codeBlock',
          content: selectedText ? [{ type: 'text', text: selectedText }] : [],
        }
      )
      .run();
  };

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#8BD7D1]" />
      </div>
    );
  }

  if (error || !pageId) {
    return (
      <div className="flex h-full items-center justify-center p-6">
        <div className="rounded-xl border bg-card p-6 text-center max-w-md space-y-3">
          <p className="text-sm font-medium text-destructive">
            {error || 'Select a notebook page to start editing.'}
          </p>
          <Button size="sm" onClick={() => navigate('/notes')}>
            Go to All Notes
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col overflow-hidden animate-fade-in">
      {/* Mobile / Tablet Panel Switcher */}
      <div className="flex items-center justify-between border-b bg-card px-3 py-2 lg:hidden">
        <div className="inline-flex rounded-lg bg-secondary p-0.5 text-xs font-medium">
          {[
            { id: 'pages', label: 'Slides' },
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
        <span className="truncate text-xs font-medium text-muted-foreground max-w-[120px]">
          {notebookData?.title}
        </span>
      </div>

      {/* Three-Panel Workspace */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* LEFT PANEL: Slide-style Page Navigation */}
        <aside
          className={cn(
            'border-r bg-card/40 flex-col shrink-0 transition-all duration-200',
            mobileTab === 'pages' ? 'flex w-full lg:w-64' : 'hidden',
            showLeftPanel ? 'lg:flex lg:w-64' : 'lg:hidden'
          )}
        >
          <div className="flex h-12 items-center justify-between border-b px-3.5 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <BookOpen className="h-4 w-4 text-[#8BD7D1] shrink-0" />
              <span className="truncate text-xs font-semibold">{notebookData?.title}</span>
            </div>
            <button
              type="button"
              onClick={() => setShowLeftPanel(false)}
              className="hidden lg:inline-flex h-7 w-7 items-center justify-center rounded-md text-[#85A6B1] hover:bg-secondary hover:text-foreground"
              title="Collapse pages sidebar"
              aria-label="Collapse pages sidebar"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          </div>

          <div className="p-2.5 border-b">
            <Button
              type="button"
              size="sm"
              onClick={handleCreateNewPage}
              disabled={isCreatingPage}
              className="w-full h-8 flex items-center justify-center gap-1.5 text-xs bg-[#414A50] text-[#CAEDDE] hover:bg-[#414A50]/90"
            >
              {isCreatingPage ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
              ) : (
                <Plus className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>New Page</span>
            </Button>
          </div>

          {/* PowerPoint-style Slide Cards */}
          <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5">
            {siblingPages.map((pg, idx) => {
              const isSelected = pg._id === pageId;
              return (
                <button
                  key={pg._id}
                  type="button"
                  onClick={() => {
                    navigate(`/editor/${pg._id}`);
                    setMobileTab('editor');
                  }}
                  className={cn(
                    'group w-full rounded-xl border p-2.5 text-left transition-all',
                    isSelected
                      ? 'border-[#8BD7D1] bg-[#CAEDDE]/40 dark:bg-[#414A50] shadow-sm ring-1 ring-[#8BD7D1]'
                      : 'border-[#85A6B1]/25 bg-card hover:border-[#8BD7D1]/60'
                  )}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span
                      className={cn(
                        'inline-flex h-5 min-w-[20px] items-center justify-center rounded px-1.5 text-[10px] font-bold',
                        isSelected
                          ? 'bg-[#414A50] text-[#8BD7D1]'
                          : 'bg-secondary text-muted-foreground'
                      )}
                    >
                      {idx + 1}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      {pg.wordCount || 0}w
                    </span>
                  </div>
                  <p className="truncate text-xs font-semibold text-foreground">
                    {pg.pageTitle}
                  </p>
                  <p className="mt-1 line-clamp-2 text-[10px] text-muted-foreground min-h-[26px]">
                    {pg.plainText || 'Empty slide — click to start writing...'}
                  </p>
                </button>
              );
            })}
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
          <div className="flex min-h-[48px] shrink-0 flex-wrap items-center justify-between gap-2 border-b bg-card/30 px-4 py-1.5">
            <div className="flex items-center gap-1 flex-wrap">
              {!showLeftPanel && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="hidden lg:inline-flex h-8 w-8 text-[#85A6B1]"
                  onClick={() => setShowLeftPanel(true)}
                  title="Expand pages sidebar"
                  aria-label="Expand pages sidebar"
                >
                  <PanelLeftOpen className="h-4 w-4" />
                </Button>
              )}

              {editor && (
                <>
                  <ToolbarButton
                    icon={Bold}
                    label="Bold"
                    active={editor.isActive('bold')}
                    onClick={() => applyInlineMark('toggleBold')}
                  />
                  <ToolbarButton
                    icon={Italic}
                    label="Italic"
                    active={editor.isActive('italic')}
                    onClick={() => applyInlineMark('toggleItalic')}
                  />
                  <ToolbarButton
                    icon={Strikethrough}
                    label="Strikethrough"
                    active={editor.isActive('strike')}
                    onClick={() => applyInlineMark('toggleStrike')}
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
                    onClick={handleToggleCodeBlock}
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
                {wordCount} words · {saveStatus}
              </span>
              <Button
                size="sm"
                onClick={handleSavePage}
                disabled={isSaving}
                className="h-7 px-3 text-xs bg-[#414A50] text-[#CAEDDE] hover:bg-[#414A50]/90"
              >
                <Save className="h-3.5 w-3.5" />
                {isSaving ? 'Saving...' : 'Save'}
              </Button>
              {!showRightPanel && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="hidden lg:inline-flex h-8 w-8 text-[#85A6B1]"
                  onClick={() => setShowRightPanel(true)}
                  title="Expand AI assistant panel"
                  aria-label="Expand AI assistant panel"
                >
                  <PanelRightOpen className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>

          {/* TipTap Document Canvas */}
          <div
            className="flex-1 overflow-y-auto px-6 py-8 pb-28 md:px-12 cursor-text"
            onClick={(e) => {
              if (!editor || e.target !== e.currentTarget) return;
              const lastNode = editor.state.doc.lastChild;
              if (lastNode?.type.name === 'codeBlock') {
                const endPos = editor.state.doc.content.size;
                editor
                  .chain()
                  .focus()
                  .insertContentAt(endPos, { type: 'paragraph' })
                  .setTextSelection(endPos + 1)
                  .run();
              } else {
                editor.commands.focus('end');
              }
            }}
          >
            <div className="mx-auto max-w-3xl space-y-4">
              <Input
                value={currentTitle}
                onChange={(e) => {
                  setCurrentTitle(e.target.value);
                  setSaveStatus('Unsaved');
                }}
                placeholder="Page title..."
                className="border-none bg-transparent px-0 text-2xl font-bold tracking-tight shadow-none focus-visible:ring-0"
              />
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
          <div className="flex h-12 shrink-0 items-center justify-between border-b px-3.5">
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles className="h-4 w-4 text-[#8BD7D1] shrink-0" />
              <span className="truncate text-xs font-semibold">AI Note Assistant</span>
              <Badge variant="default" className="text-[10px] shrink-0">
                Context Aware
              </Badge>
            </div>
            <button
              type="button"
              onClick={() => setShowRightPanel(false)}
              className="hidden lg:inline-flex h-7 w-7 items-center justify-center rounded-md text-[#85A6B1] hover:bg-secondary hover:text-foreground"
              title="Collapse AI assistant panel"
              aria-label="Collapse AI assistant panel"
            >
              <PanelRightClose className="h-4 w-4" />
            </button>
          </div>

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
                  className="rounded-md border bg-background px-2.5 py-1 text-[11px] font-medium text-foreground/90 hover:border-[#8BD7D1] hover:bg-[#CAEDDE]/40 transition-colors"
                >
                  {action}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-3">
            {aiMessages.map((msg) => (
              <div
                key={msg.id}
                className={cn(
                  'rounded-xl px-3 py-2 text-xs leading-relaxed',
                  msg.role === 'user'
                    ? 'ml-6 bg-[#414A50] text-[#CAEDDE]'
                    : 'mr-4 border bg-card text-card-foreground'
                )}
              >
                {msg.text}
              </div>
            ))}

            {aiPreview && (
              <div className="rounded-xl border border-[#8BD7D1] bg-[#CAEDDE]/30 dark:bg-[#414A50]/50 p-3 space-y-2.5 animate-fade-in">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[#414A50] dark:text-[#8BD7D1]">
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
                    className="h-7 flex-1 text-xs bg-[#414A50] text-[#CAEDDE]"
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

          <form onSubmit={handleCustomPrompt} className="border-t p-3 flex gap-2 bg-background/60">
            <Input
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder="Ask AI to edit or explain..."
              className="h-8 text-xs"
            />
            <Button type="submit" size="icon" className="h-8 w-8 shrink-0 bg-[#414A50] text-[#CAEDDE]" aria-label="Send AI prompt">
              <Send className="h-3.5 w-3.5" />
            </Button>
          </form>
        </aside>
      </div>
    </div>
  );
}
