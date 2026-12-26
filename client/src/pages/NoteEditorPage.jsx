import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useEditor, EditorContent, generateJSON } from '@tiptap/react';
import { DOMParser as ProseMirrorDOMParser } from '@tiptap/pm/model';
import {
  AlertCircle,
  ArrowRight,
  Bold,
  BookOpen,
  Check,
  Code2,
  FileText,
  Heading1,
  Heading2,
  History,
  Italic,
  Languages,
  List,
  ListOrdered,
  Loader2,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  PenLine,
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
import {
  markdownToHtml,
  splitMarkdownByCharLimit,
  tiptapJsonToMarkdown,
} from '@/lib/markdown';
import { notebookService } from '@/services/notebookService';
import { aiService } from '@/services/aiService';
import { useAppStore } from '@/store/useAppStore';
import { AiChatWorkspace } from '@/components/ai/AiChatWorkspace';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

const MAX_PAGE_CHARS = 10000;

const QUICK_ACTION_GROUPS = [
  {
    heading: 'Refine writing',
    items: [
      {
        action: 'Make Professional',
        subtitle: 'Use a more formal tone',
        icon: PenLine,
      },
      {
        action: 'Fix Grammar',
        subtitle: 'Correct spelling and grammar',
        icon: Check,
      },
      {
        action: 'Improve Writing',
        subtitle: 'Improve clarity and flow',
        icon: Sparkles,
      },
      {
        action: 'Translate',
        subtitle: 'Translate or adapt language',
        icon: Languages,
      },
    ],
  },
  {
    heading: 'Restructure content',
    items: [
      {
        action: 'Expand Content',
        subtitle: 'Add context and an example',
        icon: Plus,
      },
      {
        action: 'Summarize',
        subtitle: 'Keep only the key points',
        icon: FileText,
      },
      {
        action: 'Simplify Explanation',
        subtitle: 'Use plain language',
        icon: MessageSquare,
      },
      {
        action: 'Convert to Bullet Points',
        subtitle: 'Turn paragraphs into a list',
        icon: List,
      },
    ],
  },
];

function ToolbarButton({ active, onClick, icon: Icon, label, disabled = false }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onMouseDown={(e) => {
        if (disabled) return;
        e.preventDefault();
        onClick();
      }}
      title={label}
      aria-label={label}
      className={cn(
        'rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground disabled:opacity-40 disabled:pointer-events-none',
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
  const [charCount, setCharCount] = useState(0);
  const [aiNotice, setAiNotice] = useState('');

  const [showLeftPanel, setShowLeftPanel] = useState(true);
  const [showRightPanel, setShowRightPanel] = useState(true);
  const [mobileTab, setMobileTab] = useState('editor');

  // Resizable panel widths
  const [leftWidth, setLeftWidth] = useState(252);
  const [rightWidth, setRightWidth] = useState(340);
  const dragStateRef = useRef(null);

  // AI Panel Tabs, Streaming Quick Actions & Auto-Apply State
  const [aiTab, setAiTab] = useState('chat'); // 'chat' | 'quick'
  const [newChatSignal, setNewChatSignal] = useState(0);
  const [historyToggleSignal, setHistoryToggleSignal] = useState(0);
  const [chatHistoryCount, setChatHistoryCount] = useState(0);
  const [isChatAiLoading, setIsChatAiLoading] = useState(false);
  const [isRunningAction, setIsRunningAction] = useState(false);
  const [actionStreamChars, setActionStreamChars] = useState(0);
  const [quickActionError, setQuickActionError] = useState(null);
  const [externalAssistantMessage, setExternalAssistantMessage] = useState(null);

  const autosaveTimerRef = useRef(null);
  const isAiBusy = isRunningAction || isChatAiLoading;

  const editor = useEditor({
    extensions: getTipTapExtensions('Start typing your lecture notes...'),
    content: '',
    onUpdate: ({ editor: ed }) => {
      const txt = ed.getText() || '';
      setCharCount(txt.length);
      setWordCount(txt.trim() ? txt.trim().split(/\s+/).length : 0);
      setSaveStatus('Unsaved');
    },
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
      setAiNotice('');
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
        setCharCount((res.page.plainText || '').length);
        setSaveStatus('Saved');
        if (editor && res.page.content) {
          editor.commands.setContent(res.page.content);
          setCharCount((editor.getText() || '').length);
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

  // Keep editor editable state synced with AI loading state
  useEffect(() => {
    if (!editor) return;
    editor.setEditable(!isAiBusy);
  }, [editor, isAiBusy]);

  const handleSavePage = useCallback(async () => {
    if (!editor || !pageId) return;
    const plainLength = (editor.getText() || '').length;
    if (plainLength > MAX_PAGE_CHARS) {
      setSaveStatus(`Exceeds ${MAX_PAGE_CHARS.toLocaleString()} char limit`);
      return;
    }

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
    } catch (err) {
      setSaveStatus(err.response?.data?.message || 'Save failed');
    } finally {
      setIsSaving(false);
    }
  }, [currentTitle, editor, pageId, wordCount]);

  // Debounced autosave whenever page has unsaved changes within limit
  useEffect(() => {
    if (saveStatus !== 'Unsaved' || isAiBusy || isLoading || charCount > MAX_PAGE_CHARS) {
      return undefined;
    }
    clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = setTimeout(() => {
      handleSavePage();
    }, 1500);
    return () => clearTimeout(autosaveTimerRef.current);
  }, [saveStatus, isAiBusy, isLoading, charCount, handleSavePage]);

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

  const handleReceivePageRevision = async (markdown) => {
    if (!editor || !markdown) return;

    const chunks = splitMarkdownByCharLimit(markdown, 9200);
    const firstHtml = markdownToHtml(chunks[0]);

    // Overwrite entire document as a single undoable ProseMirror transaction
    editor.setEditable(true);
    const wrapper = document.createElement('div');
    wrapper.innerHTML = firstHtml;
    const parsedDoc = ProseMirrorDOMParser.fromSchema(editor.schema).parse(wrapper);
    const { state, view } = editor;
    const tr = state.tr.replaceWith(0, state.doc.content.size, parsedDoc.content);
    view.dispatch(tr);
    editor.commands.focus('start');

    const updatedTxt = editor.getText() || '';
    setCharCount(updatedTxt.length);
    setWordCount(updatedTxt.trim() ? updatedTxt.trim().split(/\s+/).length : 0);

    await handleSavePage();

    // Automatically create additional pages in the same notebook if response exceeds 10,000 chars
    if (chunks.length > 1 && noteData?._id) {
      const createdPages = [];
      const extensions = getTipTapExtensions('');
      for (let i = 1; i < chunks.length; i++) {
        const partTitle = `${currentTitle || 'Untitled Slide'} (Part ${i + 1})`;
        const createRes = await notebookService.createPage({
          noteId: noteData._id,
          pageTitle: partTitle,
        });
        if (createRes.page?._id) {
          const partHtml = markdownToHtml(chunks[i]);
          const partJson = generateJSON(partHtml, extensions);
          const saveRes = await notebookService.updatePage(createRes.page._id, {
            pageTitle: partTitle,
            content: partJson,
            createVersion: true,
          });
          createdPages.push(saveRes.page || createRes.page);
        }
      }
      if (createdPages.length > 0) {
        setSiblingPages((prev) => [...prev, ...createdPages]);
        setAiNotice(
          `Created ${createdPages.length} additional page${createdPages.length > 1 ? 's' : ''} in "${notebookData?.title || 'this notebook'}" to fit the full AI response within the 10,000-character page limit.`
        );
      }
    }
  };

  const runQuickAction = async (actionLabel) => {
    if (!editor || isAiBusy) return;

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
    setAiNotice('');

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
          onDone: async (evt) => {
            if (evt?.markdown) {
              await handleReceivePageRevision(evt.markdown, { action: actionLabel });
              setExternalAssistantMessage({
                id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                action: actionLabel,
                markdown: evt.markdown,
              });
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

  const handleInsertChatReply = async (replyText) => {
    if (!editor || !replyText || isAiBusy) return;
    const currentLen = (editor.getText() || '').length;
    const html = markdownToHtml(replyText);

    // Check if inserting exceeds current page's 10,000-character capacity
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = html;
    const replyPlainLen = (tempDiv.textContent || '').length;

    if (currentLen + replyPlainLen + 2 <= MAX_PAGE_CHARS) {
      const endPos = editor.state.doc.content.size;
      editor.chain().focus().insertContentAt(endPos, html).run();
      await handleSavePage();
      return;
    }

    // Spill over into new page(s) in the same notebook
    const remaining = Math.max(0, MAX_PAGE_CHARS - currentLen - 100);
    const chunks = splitMarkdownByCharLimit(replyText, 9200);
    const extensions = getTipTapExtensions('');
    const createdPages = [];

    if (remaining > 300 && chunks.length > 0) {
      const firstFit = splitMarkdownByCharLimit(chunks[0], remaining);
      if (firstFit.length > 0) {
        const endPos = editor.state.doc.content.size;
        editor.chain().focus().insertContentAt(endPos, markdownToHtml(firstFit[0])).run();
        await handleSavePage();
        chunks.splice(0, 1, ...firstFit.slice(1));
      }
    }

    if (noteData?._id && chunks.length > 0) {
      for (let i = 0; i < chunks.length; i++) {
        const partTitle = `${currentTitle || 'Untitled Slide'} (Continued ${i + 1})`;
        const createRes = await notebookService.createPage({
          noteId: noteData._id,
          pageTitle: partTitle,
        });
        if (createRes.page?._id) {
          const partJson = generateJSON(markdownToHtml(chunks[i]), extensions);
          const saveRes = await notebookService.updatePage(createRes.page._id, {
            pageTitle: partTitle,
            content: partJson,
            createVersion: true,
          });
          createdPages.push(saveRes.page || createRes.page);
        }
      }
      if (createdPages.length > 0) {
        setSiblingPages((prev) => [...prev, ...createdPages]);
        setAiNotice(
          `Created ${createdPages.length} new page${createdPages.length > 1 ? 's' : ''} in "${notebookData?.title || 'this notebook'}" for the remaining AI content.`
        );
      }
    }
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
                    disabled={isAiBusy}
                    active={editor.isActive('bold')}
                    onClick={() => applyInlineMark('toggleBold')}
                  />
                  <ToolbarButton
                    icon={Italic}
                    label="Italic"
                    disabled={isAiBusy}
                    active={editor.isActive('italic')}
                    onClick={() => applyInlineMark('toggleItalic')}
                  />
                  <ToolbarButton
                    icon={Strikethrough}
                    label="Strikethrough"
                    disabled={isAiBusy}
                    active={editor.isActive('strike')}
                    onClick={() => applyInlineMark('toggleStrike')}
                  />
                  <div className="mx-1 h-4 w-[1px] bg-border" />
                  <ToolbarButton
                    icon={Heading1}
                    label="Heading 1"
                    disabled={isAiBusy}
                    active={editor.isActive('heading', { level: 1 })}
                    onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
                  />
                  <ToolbarButton
                    icon={Heading2}
                    label="Heading 2"
                    disabled={isAiBusy}
                    active={editor.isActive('heading', { level: 2 })}
                    onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
                  />
                  <ToolbarButton
                    icon={List}
                    label="Bullet List"
                    disabled={isAiBusy}
                    active={editor.isActive('bulletList')}
                    onClick={() => editor.chain().focus().toggleBulletList().run()}
                  />
                  <ToolbarButton
                    icon={ListOrdered}
                    label="Ordered List"
                    disabled={isAiBusy}
                    active={editor.isActive('orderedList')}
                    onClick={() => editor.chain().focus().toggleOrderedList().run()}
                  />
                  <ToolbarButton
                    icon={Quote}
                    label="Blockquote"
                    disabled={isAiBusy}
                    active={editor.isActive('blockquote')}
                    onClick={() => editor.chain().focus().toggleBlockquote().run()}
                  />
                  <ToolbarButton
                    icon={Code2}
                    label="Code Block"
                    disabled={isAiBusy}
                    active={editor.isActive('codeBlock')}
                    onClick={handleToggleCodeBlock}
                  />
                  <div className="mx-1 h-4 w-[1px] bg-border" />
                  <ToolbarButton
                    icon={Undo2}
                    label="Undo"
                    disabled={isAiBusy}
                    onClick={() => editor.chain().focus().undo().run()}
                  />
                  <ToolbarButton
                    icon={Redo2}
                    label="Redo"
                    disabled={isAiBusy}
                    onClick={() => editor.chain().focus().redo().run()}
                  />
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
              {isAiBusy ? (
                <div className="hidden sm:block h-3 w-28 rounded-full bg-muted animate-pulse" />
              ) : (
                <span
                  className={cn(
                    'hidden sm:inline text-[11px] tabular-nums',
                    charCount > MAX_PAGE_CHARS
                      ? 'text-destructive font-semibold'
                      : charCount > MAX_PAGE_CHARS * 0.9
                        ? 'text-amber-500 font-medium'
                        : 'text-muted-foreground'
                  )}
                >
                  {wordCount} words · {charCount.toLocaleString()} / {MAX_PAGE_CHARS.toLocaleString()} chars · {saveStatus}
                </span>
              )}
              <Button
                size="sm"
                onClick={handleSavePage}
                disabled={isSaving || isAiBusy || charCount > MAX_PAGE_CHARS}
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

          {/* Page Limit Warning / Multi-page AI Notice */}
          {charCount > MAX_PAGE_CHARS && (
            <div className="flex items-center justify-between gap-2 border-b border-destructive/40 bg-destructive/10 px-4 py-2 text-xs text-destructive shrink-0">
              <span>
                This page exceeds the {MAX_PAGE_CHARS.toLocaleString()}-character limit ({charCount.toLocaleString()} chars). Split content across pages to save.
              </span>
            </div>
          )}

          {aiNotice && (
            <div className="flex items-center justify-between gap-2 border-b border-[#8BD7D1] bg-[#CAEDDE]/40 dark:bg-[#414A50]/80 px-4 py-2 text-xs text-[#414A50] dark:text-[#CAEDDE] shrink-0 animate-fade-in">
              <div className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-[#8BD7D1] shrink-0" />
                <span>{aiNotice}</span>
              </div>
              <button
                type="button"
                onClick={() => setAiNotice('')}
                className="text-muted-foreground hover:text-foreground"
                aria-label="Dismiss notice"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* TipTap Document Canvas with Editor Skeleton Overlay */}
          <div
            className="relative flex-1 overflow-y-auto px-6 py-8 pb-28 md:px-12 cursor-text"
            onClick={(e) => {
              if (!editor || isAiBusy || e.target !== e.currentTarget) return;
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
            {isAiBusy && (
              <div className="absolute inset-0 z-20 overflow-hidden bg-background/85 backdrop-blur-[2px] px-6 py-10 md:px-12 animate-fade-in">
                <div className="mx-auto max-w-3xl space-y-5 animate-pulse">
                  <div className="h-3.5 w-3/4 rounded-full bg-muted" />
                  <div className="h-3.5 w-2/5 rounded-full bg-muted" />
                  <div className="h-3.5 w-1/3 rounded-full bg-muted" />
                  <div className="pt-2">
                    <div className="h-8 w-3/5 rounded-lg bg-muted" />
                  </div>
                  <div className="h-3.5 w-1/4 rounded-full bg-muted" />
                  <div className="space-y-2.5 pt-1">
                    <div className="h-3.5 w-4/5 rounded-full bg-muted" />
                    <div className="h-3.5 w-3/5 rounded-full bg-muted" />
                  </div>
                  <div className="rounded-xl border border-border/70 bg-card/60 p-4 space-y-2.5">
                    <div className="h-3 w-1/2 rounded-full bg-muted" />
                    <div className="h-3 w-3/4 rounded-full bg-muted" />
                    <div className="h-3 w-2/5 rounded-full bg-muted" />
                  </div>
                  <div className="h-3.5 w-1/3 rounded-full bg-muted" />
                  <div className="space-y-2.5">
                    <div className="h-3.5 w-5/6 rounded-full bg-muted" />
                    <div className="h-3.5 w-2/3 rounded-full bg-muted" />
                  </div>
                </div>
              </div>
            )}

            <div
              className={cn(
                'mx-auto max-w-3xl space-y-4 transition-opacity duration-200',
                isAiBusy && 'opacity-35 pointer-events-none select-none'
              )}
            >
              <Input
                value={currentTitle}
                disabled={isAiBusy}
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
          {/* AI Header with Chat, Quick Actions & History */}
          <div className="flex h-12 shrink-0 items-center justify-between gap-1 border-b px-2.5">
            <div className="flex items-center gap-1 min-w-0">
              <Sparkles className="h-4 w-4 text-[#8BD7D1] shrink-0" />
              <span className="truncate text-xs font-semibold">AI</span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (aiTab === 'chat') {
                    setNewChatSignal((s) => s + 1);
                  } else {
                    setAiTab('chat');
                  }
                }}
                className={cn(
                  'inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors',
                  aiTab === 'chat'
                    ? 'bg-[#414A50] text-[#CAEDDE]'
                    : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                )}
                title="Chat (click again for new conversation)"
              >
                <Plus className="h-3 w-3 text-[#8BD7D1]" />
                Chat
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
                onClick={() => {
                  setAiTab('chat');
                  setHistoryToggleSignal((s) => s + 1);
                }}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
                title="Chat History"
              >
                <History className="h-3 w-3 text-[#85A6B1]" />
                <span className="tabular-nums">{chatHistoryCount}</span>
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
          <div className={cn('flex-1 min-h-0', aiTab !== 'chat' && 'hidden')}>
            <AiChatWorkspace
              compact
              hideToolbarControls
              newChatSignal={newChatSignal}
              historyToggleSignal={historyToggleSignal}
              onConversationsCountChange={setChatHistoryCount}
              onLoadingChange={setIsChatAiLoading}
              externalAssistantMessage={externalAssistantMessage}
              noteId={noteData?._id || null}
              notebookId={notebookData?._id || null}
              getContext={getActivePageContext}
              onInsertReply={handleInsertChatReply}
              onPageRevision={handleReceivePageRevision}
            />
          </div>
          {aiTab === 'quick' && (
            <div className="flex-1 overflow-y-auto p-4 space-y-5">
              <div className="space-y-1">
                <h3 className="text-base font-bold tracking-tight">Quick Actions</h3>
                <p className="text-xs text-muted-foreground">
                  Choose an action to rewrite and update the active page.
                </p>
              </div>

              <div className="flex items-center gap-3 rounded-xl border bg-card/70 px-3.5 py-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-muted-foreground">
                  <FileText className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] text-muted-foreground">Active page</p>
                  <p className="truncate text-xs font-semibold">
                    {currentTitle || 'Untitled Slide'}
                  </p>
                </div>
              </div>

              {QUICK_ACTION_GROUPS.map((group) => (
                <div key={group.heading} className="space-y-2.5">
                  <p className="text-xs font-semibold text-muted-foreground">
                    {group.heading}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.action}
                          type="button"
                          disabled={isAiBusy}
                          onClick={() => runQuickAction(item.action)}
                          className="group flex items-center justify-between gap-2 rounded-xl border bg-card/60 px-3 py-2.5 text-left transition-colors hover:border-[#8BD7D1] hover:bg-[#CAEDDE]/25 dark:hover:bg-[#414A50]/60 disabled:opacity-50"
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <Icon className="h-4 w-4 shrink-0 mt-0.5 text-[#85A6B1] group-hover:text-[#8BD7D1]" />
                            <div className="min-w-0">
                              <p className="text-xs font-semibold leading-tight text-foreground">
                                {item.action}
                              </p>
                              <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                                {item.subtitle}
                              </p>
                            </div>
                          </div>
                          <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/70 group-hover:text-foreground group-hover:translate-x-0.5 transition-transform" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              {isRunningAction && (
                <div className="flex items-center justify-between rounded-xl border bg-card px-3.5 py-2.5 text-xs text-muted-foreground">
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#8BD7D1]" />
                    <span>Applying AI action...</span>
                  </span>
                  {actionStreamChars > 0 && (
                    <span className="text-[11px] tabular-nums">{actionStreamChars} chars</span>
                  )}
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
