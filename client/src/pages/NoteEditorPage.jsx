import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useEditor, EditorContent } from '@tiptap/react';
import {
  AlertCircle,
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
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  Quote,
  Redo2,
  RefreshCw,
  Save,
  Sparkles,
  Strikethrough,
  Undo2,
  Wand2,
  X,
} from 'lucide-react';
import { getTipTapExtensions } from '@/lib/tiptap';
import { markdownToHtml, tiptapJsonToMarkdown } from '@/lib/markdown';
import { notebookService } from '@/services/notebookService';
import { aiService } from '@/services/aiService';
import { useAppStore } from '@/store/useAppStore';
import { AiChatWorkspace } from '@/components/ai/AiChatWorkspace';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

const AI_QUICK_ACTIONS = [
  'Expand Content',
  'Make Professional',
  'Fix Grammar',
  'Summarize',
  'Simplify Explanation',
  'Convert to Bullet Points',
  'Improve Writing',
  'Translate',
];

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

  // Resizable panel widths
  const [leftWidth, setLeftWidth] = useState(252);
  const [rightWidth, setRightWidth] = useState(340);
  const dragStateRef = useRef(null);

  // AI Panel Tabs, Streaming Quick Actions & Central Revision Preview
  const [aiTab, setAiTab] = useState('chat'); // 'chat' | 'quick'
  const [newChatSignal, setNewChatSignal] = useState(0);
  const [pendingRevision, setPendingRevision] = useState(null); // { label, markdown, html }
  const originalDocRef = useRef(null);
  const [isRunningAction, setIsRunningAction] = useState(false);
  const [actionStreamChars, setActionStreamChars] = useState(0);
  const [quickActionError, setQuickActionError] = useState(null); // { action, message, retryable }

  const editor = useEditor({
    extensions: getTipTapExtensions('Start typing your lecture notes...'),
    content: '',
  });

  // Automatically collapse the main application sidebar when the editor opens
  useEffect(() => {
    setSidebarCollapsed(true);
  }, [setSidebarCollapsed]);

  // Handle draggable panel resizing
  useEffect(() => {
    const handleMouseMove = (e) => {
      const drag = dragStateRef.current;
      if (!drag) return;
      const delta = e.clientX - drag.startX;
      if (drag.side === 'left') {
        const next = Math.min(400, Math.max(190, drag.startWidth + delta));
        setLeftWidth(next);
      } else if (drag.side === 'right') {
        const next = Math.min(520, Math.max(280, drag.startWidth - delta));
        setRightWidth(next);
      }
    };

    const handleMouseUp = () => {
      if (dragStateRef.current) {
        dragStateRef.current = null;
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  const startResize = (side, e) => {
    e.preventDefault();
    dragStateRef.current = {
      side,
      startX: e.clientX,
      startWidth: side === 'left' ? leftWidth : rightWidth,
    };
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  };

  useEffect(() => {
    let active = true;

    async function loadPage() {
      if (!pageId) {
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError('');
      setPendingRevision(null);
      originalDocRef.current = null;
      setQuickActionError(null);
      if (editor) editor.setEditable(true);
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

  const getActivePageContext = () => ({
    notebookTitle: notebookData?.title || '',
    pageTitle: currentTitle || '',
    pageContent: editor ? tiptapJsonToMarkdown(editor.getJSON()) : '',
  });

  const handleReceivePageRevision = (markdown, meta = {}) => {
    if (!editor || !markdown) return;
    if (!originalDocRef.current) {
      originalDocRef.current = editor.getJSON();
    }
    const html = markdownToHtml(markdown);
    editor.setEditable(false);
    editor.commands.setContent(html, false);
    setPendingRevision({
      label: meta.action || 'AI Revision',
      markdown,
      html,
    });
    setSaveStatus('Previewing AI revision');
  };

  const handleApplyRevision = async () => {
    if (!editor || !pendingRevision) return;
    editor.setEditable(true);
    setPendingRevision(null);
    originalDocRef.current = null;
    await handleSavePage();
  };

  const handleRejectRevision = () => {
    if (!editor) return;
    if (originalDocRef.current) {
      editor.commands.setContent(originalDocRef.current, false);
    }
    editor.setEditable(true);
    setPendingRevision(null);
    originalDocRef.current = null;
    setSaveStatus('Saved');
  };

  const runQuickAction = async (actionLabel) => {
    if (!editor || isRunningAction) return;

    const ctx = getActivePageContext();
    const targetContent = ctx.pageContent.trim() || editor.getText().trim();

    if (!targetContent) {
      setQuickActionError({
        action: actionLabel,
        message: 'Add some content to the current page first.',
        retryable: false,
      });
      return;
    }

    setIsRunningAction(true);
    setActionStreamChars(0);
    setQuickActionError(null);

    try {
      await aiService.streamQuickAction(
        {
          action: actionLabel,
          content: targetContent,
          pageTitle: ctx.pageTitle,
          notebookTitle: ctx.notebookTitle,
        },
        {
          onChunk: (evt) => {
            if (evt?.chunk) {
              setActionStreamChars((c) => c + evt.chunk.length);
            }
          },
          onDone: (evt) => {
            if (evt?.markdown) {
              handleReceivePageRevision(evt.markdown, { action: actionLabel });
            }
          },
          onError: (evt) => {
            setQuickActionError({
              action: actionLabel,
              message:
                evt?.message || 'Quick action failed. Please try again.',
              retryable: evt?.retryable !== false,
            });
          },
        }
      );
    } catch (err) {
      setQuickActionError({
        action: actionLabel,
        message: err?.message || 'Network error reaching AI server.',
        retryable: true,
      });
    } finally {
      setIsRunningAction(false);
    }
  };

  const handleInsertChatReply = (replyText) => {
    if (!editor || !replyText) return;
    const html = markdownToHtml(replyText);
    const endPos = editor.state.doc.content.size;
    editor.chain().focus().insertContentAt(endPos, html).run();
    setSaveStatus('Unsaved');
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

      {/* Three-Panel Resizable Workspace */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* LEFT PANEL: Slide-style Page Navigation */}
        <aside
          style={{ width: mobileTab === 'pages' ? '100%' : `${leftWidth}px` }}
          className={cn(
            'border-r bg-card/40 flex-col shrink-0',
            mobileTab === 'pages' ? 'flex lg:w-auto' : 'hidden',
            showLeftPanel ? 'lg:flex' : 'lg:hidden'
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

        {/* Left Draggable Resize Handle */}
        {showLeftPanel && (
          <div
            onMouseDown={(e) => startResize('left', e)}
            title="Drag to resize pages sidebar"
            className="hidden lg:block w-1 shrink-0 cursor-col-resize bg-transparent hover:bg-[#8BD7D1]/60 active:bg-[#8BD7D1] transition-colors"
          />
        )}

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

          {/* AI Revision Preview Banner */}
          {pendingRevision && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#8BD7D1] bg-[#CAEDDE]/40 dark:bg-[#414A50]/80 px-4 py-2 shrink-0 animate-fade-in">
              <div className="flex items-center gap-2 text-xs font-medium text-[#414A50] dark:text-[#CAEDDE]">
                <Sparkles className="h-3.5 w-3.5 text-[#8BD7D1]" />
                <span>
                  Previewing <strong>{pendingRevision.label}</strong> — review changes before saving
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleRejectRevision}
                  className="h-7 px-2.5 text-xs"
                >
                  <X className="h-3.5 w-3.5" />
                  Reject
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={handleApplyRevision}
                  disabled={isSaving}
                  className="h-7 px-3 text-xs bg-[#414A50] text-[#CAEDDE] hover:bg-[#414A50]/90"
                >
                  <Check className="h-3.5 w-3.5" />
                  Apply & Save
                </Button>
              </div>
            </div>
          )}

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

        {/* Right Draggable Resize Handle */}
        {showRightPanel && (
          <div
            onMouseDown={(e) => startResize('right', e)}
            title="Drag to resize AI Assistant panel"
            className="hidden lg:block w-1 shrink-0 cursor-col-resize bg-transparent hover:bg-[#8BD7D1]/60 active:bg-[#8BD7D1] transition-colors"
          />
        )}

        {/* RIGHT PANEL: Two-Tab Context-Aware AI Assistant */}
        <aside
          style={{ width: mobileTab === 'ai' ? '100%' : `${rightWidth}px` }}
          className={cn(
            'border-l bg-card/40 flex-col shrink-0 min-h-0',
            mobileTab === 'ai' ? 'flex lg:w-auto' : 'hidden',
            showRightPanel ? 'lg:flex' : 'lg:hidden'
          )}
        >
          {/* AI Header with New Chat & Quick Actions */}
          <div className="flex h-12 shrink-0 items-center justify-between gap-1.5 border-b px-3">
            <div className="flex items-center gap-1.5 min-w-0">
              <Sparkles className="h-4 w-4 text-[#8BD7D1] shrink-0" />
              <span className="truncate text-xs font-semibold">AI Assistant</span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setAiTab('chat');
                  setNewChatSignal((s) => s + 1);
                }}
                className={cn(
                  'inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors',
                  aiTab === 'chat'
                    ? 'bg-[#414A50] text-[#CAEDDE]'
                    : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                )}
                title="Start a new chat"
              >
                <Plus className="h-3 w-3 text-[#8BD7D1]" />
                New Chat
              </button>
              <button
                type="button"
                onClick={() =>
                  setAiTab((prev) => (prev === 'quick' ? 'chat' : 'quick'))
                }
                className={cn(
                  'inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors',
                  aiTab === 'quick'
                    ? 'bg-[#414A50] text-[#CAEDDE]'
                    : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                )}
                title="Quick Actions"
              >
                <Wand2 className="h-3 w-3 text-[#8BD7D1]" />
                Quick Actions
              </button>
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
          </div>

          {/* Panel Body */}
          {aiTab === 'chat' ? (
            <div className="flex-1 min-h-0">
              <AiChatWorkspace
                compact
                hideToolbarControls
                newChatSignal={newChatSignal}
                noteId={noteData?._id || null}
                notebookId={notebookData?._id || null}
                getContext={getActivePageContext}
                onInsertReply={handleInsertChatReply}
                onPageRevision={handleReceivePageRevision}
              />
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Active Page Quick Actions
                  </p>
                  <button
                    type="button"
                    onClick={() => setAiTab('chat')}
                    className="inline-flex items-center gap-1 text-[11px] text-[#85A6B1] hover:text-foreground"
                  >
                    <MessageSquare className="h-3 w-3" />
                    Back to Chat
                  </button>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Applies to <strong>{currentTitle || 'Untitled Slide'}</strong> and previews the full revision in your editor.
                </p>
                <div className="grid grid-cols-1 gap-1.5">
                  {AI_QUICK_ACTIONS.map((action) => (
                    <button
                      key={action}
                      type="button"
                      disabled={isRunningAction}
                      onClick={() => runQuickAction(action)}
                      className="flex items-center justify-between rounded-lg border bg-background px-3 py-2 text-left text-xs font-medium text-foreground/90 hover:border-[#8BD7D1] hover:bg-[#CAEDDE]/30 dark:hover:bg-[#414A50] disabled:opacity-50 transition-colors"
                    >
                      <span>{action}</span>
                      <Wand2 className="h-3.5 w-3.5 text-[#8BD7D1]" />
                    </button>
                  ))}
                </div>
              </div>

              {isRunningAction && (
                <div className="rounded-xl border bg-card p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span className="flex items-center gap-2">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#8BD7D1]" />
                      <span>Generating revision...</span>
                    </span>
                    {actionStreamChars > 0 && (
                      <span className="text-[10px]">{actionStreamChars} chars</span>
                    )}
                  </div>
                  <div className="space-y-2 animate-pulse">
                    <div className="h-2.5 w-4/5 rounded bg-muted" />
                    <div className="h-2.5 w-full rounded bg-muted" />
                    <div className="h-2.5 w-2/3 rounded bg-muted" />
                  </div>
                </div>
              )}

              {quickActionError && (
                <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 space-y-2">
                  <div className="flex items-start gap-2 text-xs text-destructive">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{quickActionError.message}</span>
                  </div>
                  {quickActionError.retryable && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => runQuickAction(quickActionError.action)}
                      className="h-7 text-xs border-destructive/40"
                    >
                      <RefreshCw className="h-3 w-3" />
                      Retry
                    </Button>
                  )}
                </div>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
