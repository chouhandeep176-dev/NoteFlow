import { useCallback, useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import rehypeSanitize from 'rehype-sanitize';
import {
  AlertCircle,
  ArrowUp,
  Check,
  Copy,
  FilePlus2,
  History,
  Loader2,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { aiService } from '@/services/aiService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import '@/styles/ai-markdown.css';

export const MAX_PROMPT_CHARS = 1700;

function AiSkeletonLoader() {
  return (
    <div className="rounded-2xl rounded-bl-sm border bg-card p-3.5 space-y-2.5 max-w-[90%] shadow-sm">
      <div className="flex items-center gap-2 text-[11px] font-medium text-muted-foreground">
        <Sparkles className="h-3.5 w-3.5 text-[#8BD7D1] animate-pulse" />
        <span>Generating response...</span>
      </div>
      <div className="space-y-2 animate-pulse">
        <div className="h-2.5 w-5/6 rounded bg-muted" />
        <div className="h-2.5 w-full rounded bg-muted" />
        <div className="h-2.5 w-2/3 rounded bg-muted" />
      </div>
    </div>
  );
}

function formatStreamingPreview(rawText) {
  if (!rawText) return '';
  const markerIdx = rawText.indexOf('---NOTEFLOW_PAGE_REVISION_START---');
  const xmlIdx = rawText.indexOf('<noteflow_page_revision>');
  const tagIdx =
    markerIdx !== -1 && xmlIdx !== -1
      ? Math.min(markerIdx, xmlIdx)
      : Math.max(markerIdx, xmlIdx);
  if (tagIdx === -1) return rawText;
  const before = rawText.slice(0, tagIdx).trim();
  const after = rawText
    .slice(tagIdx)
    .replace(/---NOTEFLOW_PAGE_REVISION_START---/gi, '')
    .replace(/---NOTEFLOW_PAGE_REVISION_END---/gi, '')
    .replace(/<\/?noteflow_page_revision>/gi, '')
    .trim();
  return [before, after].filter(Boolean).join('\n\n');
}

const markdownComponents = {
  pre({ children }) {
    const child = Array.isArray(children) ? children[0] : children;
    const className = child?.props?.className || '';
    const langMatch = className.match(/language-([\w-]+)/);
    const language = langMatch ? langMatch[1] : 'code';

    return (
      <div className="nf-ai-code-wrap">
        <div className="nf-ai-code-header">
          <span>{language}</span>
        </div>
        <pre>{children}</pre>
      </div>
    );
  },
};

function MarkdownMessage({ content }) {
  return (
    <div className="nf-ai-markdown">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight, rehypeSanitize]}
        components={markdownComponents}
      >
        {content || ''}
      </ReactMarkdown>
    </div>
  );
}

export function AiChatWorkspace({
  compact = false,
  context = {},
  getContext = null,
  noteId = null,
  notebookId = null,
  onInsertReply,
  onPageRevision,
  onLoadingChange,
  newChatSignal = 0,
  historyToggleSignal = 0,
  onConversationsCountChange,
  externalAssistantMessage = null,
  hideToolbarControls = false,
}) {
  const [conversations, setConversations] = useState([]);
  const [activeConvId, setActiveConvId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showHistory, setShowHistory] = useState(false);

  const [prompt, setPrompt] = useState('');
  const [validationError, setValidationError] = useState('');
  const [showNewChatPrompt, setShowNewChatPrompt] = useState(false);
  const [newChatTitle, setNewChatTitle] = useState('');
  const [pendingDeleteConv, setPendingDeleteConv] = useState(null);
  const [isDeletingConv, setIsDeletingConv] = useState(false);
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [failedState, setFailedState] = useState(null);

  const messagesEndRef = useRef(null);
  const prevNewChatSignalRef = useRef(newChatSignal);
  const prevHistorySignalRef = useRef(historyToggleSignal);
  const lastExternalIdRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isSending, streamingText]);

  useEffect(() => {
    onLoadingChange?.(isSending);
  }, [isSending, onLoadingChange]);

  useEffect(() => {
    onConversationsCountChange?.(conversations.length);
  }, [conversations.length, onConversationsCountChange]);

  const loadConversations = useCallback(async () => {
    setIsLoadingList(true);
    try {
      const list = await aiService.listConversations();
      setConversations(list);
      setActiveConvId((prev) => {
        if (prev && list.some((c) => c._id === prev)) return prev;
        return list[0]?._id || null;
      });
    } finally {
      setIsLoadingList(false);
    }
  }, []);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (!activeConvId) {
      setMessages([]);
      return;
    }

    let active = true;
    setIsLoadingMessages(true);
    setFailedState(null);
    aiService
      .getConversation(activeConvId)
      .then((res) => {
        if (active) setMessages(res.messages || []);
      })
      .catch(() => {
        if (active) setMessages([]);
      })
      .finally(() => {
        if (active) setIsLoadingMessages(false);
      });

    return () => {
      active = false;
    };
  }, [activeConvId]);

  const handleNewChat = useCallback(
    async (customTitle = '') => {
      if (isSending) return;
      setFailedState(null);
      setValidationError('');
      setStreamingText('');
      try {
        const title =
          typeof customTitle === 'string' && customTitle.trim()
            ? customTitle.trim()
            : 'New AI Chat';
        const conv = await aiService.createConversation({
          title,
          noteId: compact ? noteId : null,
          notebookId: compact ? notebookId : null,
        });
        setConversations((prev) => [conv, ...prev]);
        setActiveConvId(conv._id);
        setMessages([]);
        setShowNewChatPrompt(false);
        setNewChatTitle('');
        if (compact) setShowHistory(false);
      } catch (err) {
        setFailedState({
          message: err.response?.data?.message || 'Unable to start a new chat.',
          retryable: false,
        });
      }
    },
    [compact, isSending, noteId, notebookId]
  );

  useEffect(() => {
    if (newChatSignal !== prevNewChatSignalRef.current) {
      prevNewChatSignalRef.current = newChatSignal;
      setShowNewChatPrompt(true);
    }
  }, [newChatSignal]);

  useEffect(() => {
    if (historyToggleSignal !== prevHistorySignalRef.current) {
      prevHistorySignalRef.current = historyToggleSignal;
      setShowHistory((v) => !v);
    }
  }, [historyToggleSignal]);

  useEffect(() => {
    if (
      externalAssistantMessage &&
      externalAssistantMessage.id &&
      externalAssistantMessage.id !== lastExternalIdRef.current
    ) {
      lastExternalIdRef.current = externalAssistantMessage.id;
      setMessages((prev) => [
        ...prev,
        {
          _id: `qa-user-${externalAssistantMessage.id}`,
          role: 'user',
          content: `Quick Action: ${externalAssistantMessage.action}`,
        },
        {
          _id: `qa-ai-${externalAssistantMessage.id}`,
          role: 'assistant',
          content: externalAssistantMessage.markdown,
        },
      ]);
    }
  }, [externalAssistantMessage]);

  const requestDeleteConversation = (e, conv) => {
    e.stopPropagation();
    setPendingDeleteConv(conv);
  };

  const confirmDeleteConversation = async () => {
    if (!pendingDeleteConv || isDeletingConv) return;
    setIsDeletingConv(true);
    const id = pendingDeleteConv._id;
    try {
      await aiService.deleteConversation(id);
      setConversations((prev) => {
        const next = prev.filter((c) => c._id !== id);
        if (activeConvId === id) {
          setActiveConvId(next[0]?._id || null);
        }
        return next;
      });
      setPendingDeleteConv(null);
    } catch {
      // ignore
    } finally {
      setIsDeletingConv(false);
    }
  };

  const sendPayload = async ({
    convId,
    text,
    clientMessageId,
    retryMessageId,
  }) => {
    setIsSending(true);
    setFailedState(null);
    setStreamingText('');

    const baseContext =
      typeof getContext === 'function' ? getContext() : context;
    const resolvedContext = compact
      ? { ...baseContext, mode: 'editor' }
      : { mode: 'assistant' };

    try {
      await aiService.streamMessage(
        convId,
        {
          content: text,
          clientMessageId,
          retryMessageId,
          context: resolvedContext,
        },
        {
          onUserSaved: (evt) => {
            if (!evt?.userMessage) return;
            setMessages((prev) => {
              const withoutTemp = prev.filter(
                (m) =>
                  m._id !== `temp-${clientMessageId}` &&
                  m._id !== evt.userMessage._id
              );
              return [...withoutTemp, evt.userMessage];
            });
          },
          onChunk: (evt) => {
            if (evt?.chunk) {
              setStreamingText((prev) => prev + evt.chunk);
            }
          },
          onDone: (evt) => {
            setStreamingText('');
            const displayAssistant = evt.assistantMessage
              ? {
                  ...evt.assistantMessage,
                  content:
                    compact && evt.revisedMarkdown
                      ? `${evt.assistantMessage.content}\n\n${evt.revisedMarkdown}`
                      : evt.assistantMessage.content,
                }
              : null;

            setMessages((prev) => {
              const withoutTemp = prev.filter(
                (m) =>
                  m._id !== `temp-${clientMessageId}` &&
                  m._id !== evt.userMessage?._id &&
                  m._id !== evt.assistantMessage?._id
              );
              const next = [...withoutTemp];
              if (evt.userMessage) next.push(evt.userMessage);
              if (displayAssistant) next.push(displayAssistant);
              return next;
            });

            if (evt.conversation) {
              setConversations((prev) => {
                const others = prev.filter(
                  (c) => c._id !== evt.conversation._id
                );
                return [evt.conversation, ...others];
              });
            }

            if (
              compact &&
              evt.revisedMarkdown &&
              typeof onPageRevision === 'function'
            ) {
              onPageRevision(evt.revisedMarkdown, { action: 'AI Edit' });
            }
          },
          onError: (evt) => {
            setStreamingText('');
            if (evt?.userMessage) {
              setMessages((prev) => {
                const withoutTemp = prev.filter(
                  (m) =>
                    m._id !== `temp-${clientMessageId}` &&
                    m._id !== evt.userMessage._id
                );
                return [...withoutTemp, evt.userMessage];
              });
            }

            setFailedState({
              message:
                evt?.message || 'AI request failed. Please try again.',
              retryable: evt?.retryable !== false,
              convId,
              content: text,
              clientMessageId,
              retryMessageId:
                evt?.userMessage?._id || retryMessageId || null,
            });
          },
        }
      );
    } catch (err) {
      setStreamingText('');
      setFailedState({
        message:
          err?.message ||
          'Network error reaching AI server. Your message was preserved.',
        retryable: true,
        convId,
        content: text,
        clientMessageId,
        retryMessageId: retryMessageId || null,
      });
    } finally {
      setIsSending(false);
    }
  };

  const handleSend = async (e) => {
    e?.preventDefault?.();
    const text = prompt.trim();
    if (!text || isSending) return;

    if (text.length > MAX_PROMPT_CHARS) {
      setValidationError(
        `Prompt exceeds the ${MAX_PROMPT_CHARS.toLocaleString()} character limit (${text.length.toLocaleString()} / ${MAX_PROMPT_CHARS.toLocaleString()}).`
      );
      return;
    }

    setValidationError('');

    let targetConvId = activeConvId;
    if (!targetConvId) {
      try {
        const conv = await aiService.createConversation({
          title: text.slice(0, 60),
          noteId: compact ? noteId : null,
          notebookId: compact ? notebookId : null,
        });
        setConversations((prev) => [conv, ...prev]);
        setActiveConvId(conv._id);
        targetConvId = conv._id;
      } catch (err) {
        setFailedState({
          message: err.response?.data?.message || 'Unable to create chat.',
          retryable: false,
        });
        return;
      }
    }

    const clientMessageId = `${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}`;
    setMessages((prev) => [
      ...prev,
      {
        _id: `temp-${clientMessageId}`,
        role: 'user',
        content: text,
      },
    ]);
    setPrompt('');

    await sendPayload({
      convId: targetConvId,
      text,
      clientMessageId,
    });
  };

  const handleRetry = async () => {
    if (!failedState || isSending) return;
    await sendPayload({
      convId: failedState.convId,
      text: failedState.content,
      clientMessageId: failedState.clientMessageId,
      retryMessageId: failedState.retryMessageId,
    });
  };

  const filteredConversations = searchQuery.trim()
    ? conversations.filter((c) =>
        c.title?.toLowerCase().includes(searchQuery.trim().toLowerCase())
      )
    : conversations;

  const activeConv = conversations.find((c) => c._id === activeConvId) || null;
  const activeContext =
    typeof getContext === 'function' ? getContext() : context;
  const promptOverLimit = prompt.length > MAX_PROMPT_CHARS;

  const renderNewChatForm = () => (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        handleNewChat(newChatTitle);
      }}
      className="rounded-xl border bg-card/90 p-2.5 space-y-2 animate-fade-in"
    >
      <p className="text-[11px] font-medium text-muted-foreground">
        Name your new chat
      </p>
      <div className="flex items-center gap-1.5">
        <Input
          autoFocus
          value={newChatTitle}
          onChange={(e) => setNewChatTitle(e.target.value)}
          placeholder="e.g. Control statements in C++..."
          className="h-8 text-xs"
        />
        <Button
          type="submit"
          size="sm"
          className="h-8 px-2.5 text-xs bg-[#414A50] text-[#CAEDDE] hover:bg-[#414A50]/90"
        >
          Create
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => {
            setShowNewChatPrompt(false);
            setNewChatTitle('');
          }}
          className="h-8 px-2 text-xs"
        >
          Cancel
        </Button>
      </div>
    </form>
  );

  return (
    <div className="flex h-full min-h-0 overflow-hidden">
      {/* Left History Sidebar (Standalone AI Study Assistant) */}
      {!compact && (
        <aside className="hidden md:flex w-64 shrink-0 flex-col border-r bg-card/40 p-4 space-y-3.5">
          <h2 className="text-base font-bold tracking-tight px-0.5">Chats</h2>

          <Button
            type="button"
            size="sm"
            onClick={() => setShowNewChatPrompt((v) => !v)}
            disabled={isSending}
            className="w-full h-10 rounded-xl bg-[#8BD7D1] text-[#142326] font-semibold hover:bg-[#7bc9c3] shadow-sm"
          >
            <Plus className="h-4 w-4" />
            New chat
          </Button>

          {showNewChatPrompt && renderNewChatForm()}

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#85A6B1]" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search chats..."
              className="h-9 rounded-xl pl-8 text-xs bg-background/60"
            />
          </div>

          <div className="flex-1 overflow-y-auto space-y-1 pt-1">
            <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Recent Chats
            </p>
            {isLoadingList ? (
              <div className="flex justify-center py-6">
                <Loader2 className="h-4 w-4 animate-spin text-[#8BD7D1]" />
              </div>
            ) : filteredConversations.length === 0 ? (
              <p className="px-2 py-4 text-center text-xs text-muted-foreground">
                No conversations yet.
              </p>
            ) : (
              filteredConversations.map((conv) => (
                <div
                  key={conv._id}
                  onClick={() => setActiveConvId(conv._id)}
                  className={cn(
                    'group flex cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs transition-colors',
                    activeConvId === conv._id
                      ? 'border border-[#8BD7D1]/30 bg-[#CAEDDE]/40 text-[#414A50] dark:bg-[#1e2d33] dark:text-[#CAEDDE] font-medium'
                      : 'text-muted-foreground hover:bg-secondary/70 hover:text-foreground'
                  )}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <MessageSquare className="h-3.5 w-3.5 shrink-0 text-[#8BD7D1]" />
                    <span className="truncate">{conv.title}</span>
                  </span>
                  <button
                    type="button"
                    onClick={(e) => requestDeleteConversation(e, conv)}
                    className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive p-0.5"
                    title="Delete chat"
                    aria-label="Delete chat"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="flex items-center gap-2 border-t pt-3 px-1 text-[11px] text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 text-[#8BD7D1] shrink-0" />
            <span className="truncate">Conversational study workspace</span>
          </div>
        </aside>
      )}

      {/* Main Chat Column */}
      <div className="relative flex flex-1 flex-col min-w-0 min-h-0">
        {/* Fixed Compact Chat Title (no separate bordered header bar) */}
        {!compact && (
          <div className="shrink-0 px-4 sm:px-8 pt-3 pb-1">
            <div className="mx-auto max-w-5xl flex items-center gap-2 min-w-0">
              <Sparkles className="h-3.5 w-3.5 text-[#8BD7D1] shrink-0" />
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8BD7D1] shrink-0">
                AI Assistant
              </span>
              <span className="text-muted-foreground/50 text-xs">·</span>
              <h1 className="truncate text-sm font-semibold text-foreground">
                {activeConv?.title || 'New AI Chat'}
              </h1>
            </div>
          </div>
        )}

        {/* Fixed + Chat & History Controls (Editor compact mode & Mobile) */}
        {!hideToolbarControls && (
          <div
            className={cn(
              'shrink-0 px-3.5 pt-2.5 pb-1.5 space-y-2',
              !compact && 'md:hidden'
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowNewChatPrompt((v) => !v);
                  setShowHistory(false);
                }}
                disabled={isSending}
                className="inline-flex items-center gap-1 rounded-lg border bg-card/70 px-2.5 py-1 text-xs font-medium text-foreground hover:border-[#8BD7D1] transition-colors"
              >
                <Plus className="h-3.5 w-3.5 text-[#8BD7D1]" />
                {compact ? 'Chat' : 'New chat'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowHistory((v) => !v);
                  setShowNewChatPrompt(false);
                }}
                className={cn(
                  'inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium transition-colors shrink-0',
                  showHistory
                    ? 'bg-[#CAEDDE]/60 text-[#414A50] dark:bg-[#414A50] dark:text-[#CAEDDE]'
                    : 'text-muted-foreground hover:bg-secondary'
                )}
              >
                <History className="h-3.5 w-3.5" />
                History ({conversations.length})
              </button>
            </div>

            {showNewChatPrompt && renderNewChatForm()}

            {showHistory && (
              <div className="rounded-xl border bg-card/85 p-2.5 space-y-2 max-h-52 overflow-y-auto animate-fade-in">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-[#85A6B1]" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search previous chats..."
                    className="h-7 pl-7 text-xs"
                  />
                </div>

                {filteredConversations.length === 0 ? (
                  <p className="py-2 text-center text-[11px] text-muted-foreground">
                    No matching chats.
                  </p>
                ) : (
                  <div className="space-y-1">
                    {filteredConversations.map((conv) => (
                      <div
                        key={conv._id}
                        onClick={() => {
                          setActiveConvId(conv._id);
                          setShowHistory(false);
                        }}
                        className={cn(
                          'flex cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-1.5 text-xs',
                          activeConvId === conv._id
                            ? 'bg-[#CAEDDE]/50 text-[#414A50] dark:bg-[#414A50] dark:text-[#CAEDDE] font-medium'
                            : 'hover:bg-secondary text-muted-foreground'
                        )}
                      >
                        <span className="truncate">{conv.title}</span>
                        <button
                          type="button"
                          onClick={(e) => requestDeleteConversation(e, conv)}
                          className="text-muted-foreground hover:text-destructive"
                          aria-label="Delete chat"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Scrollable Messages Thread */}
        <div
          className={cn(
            'flex-1 overflow-y-auto min-h-0',
            compact ? 'px-3.5 pt-2 pb-4' : 'px-4 sm:px-8 pt-6 pb-6'
          )}
        >
          <div className={cn('space-y-5', !compact && 'mx-auto max-w-5xl')}>
            {isLoadingMessages ? (
              <div className="flex h-32 items-center justify-center">
                <Loader2 className="h-5 w-5 animate-spin text-[#8BD7D1]" />
              </div>
            ) : messages.length === 0 && !isSending ? (
              <div className="flex min-h-[260px] flex-col items-center justify-center text-center px-4 py-8 space-y-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#CAEDDE]/50 dark:bg-[#1e2d33] text-[#414A50] dark:text-[#8BD7D1] border border-[#8BD7D1]/25">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div className="space-y-1 max-w-sm">
                  <p className="text-sm font-semibold">Ask NoteFlow AI anything</p>
                  <p className="text-xs text-muted-foreground">
                    {compact && activeContext?.pageTitle
                      ? `Context loaded for "${activeContext.pageTitle}". Ask questions or request edits directly on your page.`
                      : 'Ask about your coursework, coding concepts, study strategies, or brainstorm ideas.'}
                  </p>
                </div>
              </div>
            ) : (
              messages.map((msg) =>
                !compact ? (
                  <div
                    key={msg._id}
                    className={cn(
                      'flex flex-col gap-1.5',
                      msg.role === 'user' ? 'items-end' : 'items-start'
                    )}
                  >
                    {msg.role === 'user' ? (
                      <>
                        <span className="text-[11px] text-muted-foreground px-1">
                          You
                        </span>
                        <div className="max-w-[82%] rounded-2xl rounded-tr-sm border border-[#8BD7D1]/20 bg-[#223239] px-4 py-2.5 text-sm leading-relaxed text-[#e6f4f1] whitespace-pre-wrap">
                          {msg.content}
                        </div>
                      </>
                    ) : (
                      <div className="flex items-start gap-3 w-full">
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#1e2d33] border border-[#8BD7D1]/25 text-[#8BD7D1] mt-0.5">
                          <Sparkles className="h-3.5 w-3.5" />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <span className="text-xs font-semibold text-foreground">
                            NoteFlow AI
                          </span>
                          <div className="text-sm leading-relaxed text-foreground/95">
                            <MarkdownMessage content={msg.content} />
                          </div>
                          <div className="flex items-center gap-2 pt-0.5">
                            <button
                              type="button"
                              onClick={() =>
                                navigator.clipboard?.writeText(msg.content)
                              }
                              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-muted-foreground hover:bg-secondary hover:text-foreground"
                            >
                              <Copy className="h-3 w-3" />
                              Copy
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div
                    key={msg._id}
                    className={cn(
                      'flex flex-col gap-1',
                      msg.role === 'user' ? 'items-end' : 'items-start'
                    )}
                  >
                    <div
                      className={cn(
                        'max-w-[92%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed',
                        msg.role === 'user'
                          ? 'bg-[#414A50] text-[#CAEDDE] rounded-br-sm whitespace-pre-wrap'
                          : 'border bg-card text-card-foreground rounded-bl-sm shadow-sm w-full'
                      )}
                    >
                      {msg.role === 'assistant' ? (
                        <MarkdownMessage content={msg.content} />
                      ) : (
                        msg.content
                      )}
                    </div>
                    {msg.role === 'assistant' && (
                      <div className="flex items-center gap-1 px-1">
                        <button
                          type="button"
                          onClick={() =>
                            navigator.clipboard?.writeText(msg.content)
                          }
                          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] text-muted-foreground hover:bg-secondary hover:text-foreground"
                        >
                          <Copy className="h-2.5 w-2.5" />
                          Copy
                        </button>
                        {onInsertReply && (
                          <button
                            type="button"
                            onClick={() => onInsertReply(msg.content)}
                            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] text-[#414A50] dark:text-[#8BD7D1] hover:bg-secondary"
                          >
                            <FilePlus2 className="h-2.5 w-2.5" />
                            Insert into Note
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )
              )
            )}

            {isSending &&
              (streamingText ? (
                <div className="flex flex-col items-start gap-1">
                  <div className="w-full max-w-[92%] rounded-2xl rounded-bl-sm border bg-card px-3.5 py-2.5 text-xs leading-relaxed text-card-foreground shadow-sm">
                    <MarkdownMessage
                      content={formatStreamingPreview(streamingText)}
                    />
                  </div>
                </div>
              ) : (
                <AiSkeletonLoader />
              ))}

            {failedState && (
              <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 space-y-2 animate-fade-in">
                <div className="flex items-start gap-2 text-xs text-destructive">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{failedState.message}</span>
                </div>
                {failedState.retryable && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleRetry}
                    disabled={isSending}
                    className="h-7 text-xs border-destructive/40"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Retry
                  </Button>
                )}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Floating Prompt Input & Character Counter */}
        <div
          className={cn(
            'shrink-0',
            compact ? 'px-3 pb-3 pt-1' : 'px-4 sm:px-8 pb-5 pt-2'
          )}
        >
          <form
            onSubmit={handleSend}
            className={cn(
              'rounded-2xl border bg-card/95 backdrop-blur-md shadow-lg space-y-1.5',
              compact ? 'p-2' : 'mx-auto max-w-5xl px-4 py-3'
            )}
          >
            {validationError && (
              <p className="px-1 text-[11px] font-medium text-destructive">
                {validationError}
              </p>
            )}
            <div className="flex items-end gap-2">
              {compact ? (
                <Input
                  value={prompt}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPrompt(val);
                    if (val.length <= MAX_PROMPT_CHARS && validationError) {
                      setValidationError('');
                    }
                  }}
                  placeholder={
                    activeContext?.pageTitle
                      ? `Ask or edit "${activeContext.pageTitle}"...`
                      : 'Ask NoteFlow AI...'
                  }
                  disabled={isSending}
                  className={cn(
                    'h-9 border-0 bg-transparent shadow-none focus-visible:ring-0 text-xs',
                    promptOverLimit && 'text-destructive'
                  )}
                />
              ) : (
                <textarea
                  rows={1}
                  value={prompt}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPrompt(val);
                    if (val.length <= MAX_PROMPT_CHARS && validationError) {
                      setValidationError('');
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSend(e);
                    }
                  }}
                  placeholder="Ask NoteFlow AI..."
                  disabled={isSending}
                  className={cn(
                    'flex-1 resize-none border-0 bg-transparent py-1.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none max-h-36',
                    promptOverLimit && 'text-destructive'
                  )}
                />
              )}
              <Button
                type="submit"
                size="icon"
                disabled={isSending || !prompt.trim() || promptOverLimit}
                className="h-8 w-8 shrink-0 rounded-xl bg-[#414A50] text-[#CAEDDE] hover:bg-[#414A50]/90"
                aria-label="Send message"
              >
                {isSending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : compact ? (
                  <Send className="h-3.5 w-3.5" />
                ) : (
                  <ArrowUp className="h-4 w-4" />
                )}
              </Button>
            </div>
            <div className="flex items-center justify-between px-1 text-[10px]">
              {!compact ? (
                <span className="text-muted-foreground">
                  <kbd className="rounded border bg-secondary/70 px-1 py-0.5 font-mono text-[9px]">
                    Shift + Enter
                  </kbd>{' '}
                  for a new line
                </span>
              ) : (
                <span />
              )}
              <span
                className={cn(
                  'tabular-nums font-medium',
                  promptOverLimit
                    ? 'text-destructive'
                    : prompt.length > MAX_PROMPT_CHARS * 0.9
                      ? 'text-amber-500'
                      : 'text-muted-foreground'
                )}
              >
                {prompt.length.toLocaleString()} / {MAX_PROMPT_CHARS.toLocaleString()}
              </span>
            </div>
          </form>
        </div>
      </div>

      {/* Delete Chat Confirmation Dialog */}
      {pendingDeleteConv && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in"
          onClick={() => !isDeletingConv && setPendingDeleteConv(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border bg-card p-5 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1.5">
              <h3 className="text-sm font-bold text-foreground">Delete chat?</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Are you sure you want to permanently delete{' '}
                <span className="font-semibold text-foreground">
                  &ldquo;{pendingDeleteConv.title}&rdquo;
                </span>
                ? All messages in this conversation will be removed.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isDeletingConv}
                onClick={() => setPendingDeleteConv(null)}
                className="h-8 text-xs"
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={isDeletingConv}
                onClick={confirmDeleteConversation}
                className="h-8 text-xs bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {isDeletingConv ? 'Deleting...' : 'Confirm Delete'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
