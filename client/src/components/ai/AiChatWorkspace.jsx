import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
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

export function AiChatWorkspace({
  compact = false,
  context = {},
  noteId = null,
  notebookId = null,
  onInsertReply,
}) {
  const [conversations, setConversations] = useState([]);
  const [activeConvId, setActiveConvId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showHistory, setShowHistory] = useState(!compact);

  const [prompt, setPrompt] = useState('');
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [failedState, setFailedState] = useState(null); // { message, retryable, retryMessageId, content, clientMessageId }

  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isSending]);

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

  const handleNewChat = async () => {
    setFailedState(null);
    try {
      const conv = await aiService.createConversation({
        title: 'New AI Chat',
        noteId,
        notebookId,
      });
      setConversations((prev) => [conv, ...prev]);
      setActiveConvId(conv._id);
      setMessages([]);
      if (compact) setShowHistory(false);
    } catch (err) {
      setFailedState({
        message: err.response?.data?.message || 'Unable to start a new chat.',
        retryable: false,
      });
    }
  };

  const handleDeleteConversation = async (e, id) => {
    e.stopPropagation();
    try {
      await aiService.deleteConversation(id);
      setConversations((prev) => {
        const next = prev.filter((c) => c._id !== id);
        if (activeConvId === id) {
          setActiveConvId(next[0]?._id || null);
        }
        return next;
      });
    } catch {
      // ignore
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

    try {
      const res = await aiService.sendMessage(convId, {
        content: text,
        clientMessageId,
        retryMessageId,
        context,
      });

      setMessages((prev) => {
        const withoutTemp = prev.filter(
          (m) =>
            m._id !== `temp-${clientMessageId}` &&
            m._id !== res.userMessage._id
        );
        return [...withoutTemp, res.userMessage, res.assistantMessage];
      });

      if (res.conversation) {
        setConversations((prev) => {
          const others = prev.filter((c) => c._id !== res.conversation._id);
          return [res.conversation, ...others];
        });
      }
    } catch (err) {
      const data = err.response?.data;
      const savedUserMsg = data?.userMessage;
      if (savedUserMsg) {
        setMessages((prev) => {
          const withoutTemp = prev.filter(
            (m) =>
              m._id !== `temp-${clientMessageId}` && m._id !== savedUserMsg._id
          );
          return [...withoutTemp, savedUserMsg];
        });
      }

      setFailedState({
        message:
          data?.message ||
          (!err.response
            ? 'Network error reaching AI server. Your message was preserved.'
            : 'AI request failed. Please try again.'),
        retryable: data?.retryable !== false,
        convId,
        content: text,
        clientMessageId,
        retryMessageId: savedUserMsg?._id || retryMessageId || null,
      });
    } finally {
      setIsSending(false);
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    const text = prompt.trim();
    if (!text || isSending) return;

    let targetConvId = activeConvId;
    if (!targetConvId) {
      try {
        const conv = await aiService.createConversation({
          title: 'New AI Chat',
          noteId,
          notebookId,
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

    const clientMessageId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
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

  return (
    <div className="flex h-full min-h-0 overflow-hidden">
      {/* Left History Sidebar (Standalone mode) */}
      {!compact && (
        <aside className="hidden md:flex w-64 shrink-0 flex-col border-r bg-card/50 p-3 space-y-3">
          <Button
            size="sm"
            onClick={handleNewChat}
            className="w-full bg-[#414A50] text-[#CAEDDE] hover:bg-[#414A50]/90"
          >
            <Plus className="h-4 w-4 text-[#8BD7D1]" />
            New Chat
          </Button>

          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#85A6B1]" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search chats..."
              className="h-8 pl-8 text-xs"
            />
          </div>

          <div className="flex-1 overflow-y-auto space-y-1">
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
                    'group flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs transition-colors',
                    activeConvId === conv._id
                      ? 'bg-[#CAEDDE]/50 text-[#414A50] dark:bg-[#414A50] dark:text-[#CAEDDE] font-medium'
                      : 'text-muted-foreground hover:bg-secondary/70 hover:text-foreground'
                  )}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <MessageSquare className="h-3.5 w-3.5 shrink-0 text-[#8BD7D1]" />
                    <span className="truncate">{conv.title}</span>
                  </span>
                  <button
                    type="button"
                    onClick={(e) => handleDeleteConversation(e, conv._id)}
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
        </aside>
      )}

      {/* Main Chat Column */}
      <div className="flex flex-1 flex-col min-w-0 min-h-0">
        {/* Compact Controls Bar (Editor Panel & Mobile) */}
        {(compact || true) && (
          <div
            className={cn(
              'flex items-center justify-between gap-2 border-b px-3 py-2 bg-card/30',
              !compact && 'md:hidden'
            )}
          >
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleNewChat}
              className="h-7 px-2.5 text-xs"
            >
              <Plus className="h-3.5 w-3.5 text-[#8BD7D1]" />
              New Chat
            </Button>

            <button
              type="button"
              onClick={() => setShowHistory((v) => !v)}
              className={cn(
                'inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors',
                showHistory
                  ? 'bg-[#CAEDDE]/60 text-[#414A50] dark:bg-[#414A50] dark:text-[#CAEDDE]'
                  : 'text-muted-foreground hover:bg-secondary'
              )}
            >
              <History className="h-3.5 w-3.5" />
              History ({conversations.length})
            </button>
          </div>
        )}

        {/* Collapsible History Drawer for Compact / Mobile */}
        {showHistory && (compact || true) && (
          <div
            className={cn(
              'border-b bg-card/60 p-2.5 space-y-2 max-h-52 overflow-y-auto animate-fade-in',
              !compact && 'md:hidden'
            )}
          >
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
                      onClick={(e) => handleDeleteConversation(e, conv._id)}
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

        {/* Messages Thread */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-3 min-h-0">
          {isLoadingMessages ? (
            <div className="flex h-32 items-center justify-center">
              <Loader2 className="h-5 w-5 animate-spin text-[#8BD7D1]" />
            </div>
          ) : messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center px-4 py-8 space-y-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#CAEDDE]/50 dark:bg-[#414A50] text-[#414A50] dark:text-[#8BD7D1]">
                <Sparkles className="h-5 w-5" />
              </div>
              <div className="space-y-1 max-w-xs">
                <p className="text-xs font-semibold">Ask NoteFlow AI anything</p>
                <p className="text-[11px] text-muted-foreground">
                  {context?.pageTitle
                    ? `Context loaded for "${context.pageTitle}". Ask questions, generate study quizzes, or brainstorm.`
                    : 'Ask about your coursework, study strategies, or draft structured notes.'}
                </p>
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg._id}
                className={cn(
                  'flex flex-col gap-1',
                  msg.role === 'user' ? 'items-end' : 'items-start'
                )}
              >
                <div
                  className={cn(
                    'max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap',
                    msg.role === 'user'
                      ? 'bg-[#414A50] text-[#CAEDDE] rounded-br-sm'
                      : 'border bg-card text-card-foreground rounded-bl-sm shadow-sm'
                  )}
                >
                  {msg.content}
                </div>
                {msg.role === 'assistant' && (
                  <div className="flex items-center gap-1 px-1">
                    <button
                      type="button"
                      onClick={() => navigator.clipboard?.writeText(msg.content)}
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
            ))
          )}

          {isSending && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground px-1">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#8BD7D1]" />
              <span>NoteFlow AI is thinking...</span>
            </div>
          )}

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

        {/* Prompt Input */}
        <form
          onSubmit={handleSend}
          className="border-t p-3 flex gap-2 bg-background/60 shrink-0"
        >
          <Input
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask NoteFlow AI..."
            disabled={isSending}
            className="h-9 text-xs"
          />
          <Button
            type="submit"
            size="icon"
            disabled={isSending || !prompt.trim()}
            className="h-9 w-9 shrink-0 bg-[#414A50] text-[#CAEDDE] hover:bg-[#414A50]/90"
            aria-label="Send message"
          >
            <Send className="h-3.5 w-3.5" />
          </Button>
        </form>
      </div>
    </div>
  );
}
