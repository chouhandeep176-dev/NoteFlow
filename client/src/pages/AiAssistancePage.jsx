import { useState } from 'react';
import { BookOpen, Copy, FilePlus2, MessageSquare, Send, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const MOCK_THREADS = [
  { id: 't-1', title: 'CS 301 Midterm Review', course: 'CS 301', updated: 'Just now' },
  { id: 't-2', title: 'CRISPR Repair Pathways', course: 'BIO 204', updated: 'Yesterday' },
  { id: 't-3', title: 'IS-LM Policy Multipliers', course: 'ECON 102', updated: '3 days ago' },
];

const INITIAL_MESSAGES = [
  {
    id: 'm-1',
    role: 'assistant',
    content:
      "Hi Alex! I'm your NoteFlow study assistant. Select a notebook context or ask me to summarize concepts, quiz you for exams, or draft structured study notes.",
  },
  {
    id: 'm-2',
    role: 'user',
    content: "Can you quiz me on the difference between Dijkstra's and Bellman-Ford?",
  },
  {
    id: 'm-3',
    role: 'assistant',
    content:
      "Great question for CS 301:\n\n1. **Edge Weights:** Dijkstra's requires non-negative edge weights, whereas Bellman-Ford handles negative weights and detects negative-weight cycles.\n2. **Time Complexity:** Dijkstra's runs in O((V + E) log V) with a binary heap; Bellman-Ford runs in O(VE).\n\nWant me to generate 3 practice problems or save this comparison into your CS 301 notebook?",
  },
];

export function AiAssistancePage() {
  const [activeThread, setActiveThread] = useState('t-1');
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [prompt, setPrompt] = useState('');

  const handleSend = (e) => {
    e.preventDefault();
    if (!prompt.trim()) return;

    const userMsg = { id: `u-${Date.now()}`, role: 'user', content: prompt.trim() };
    const aiMsg = {
      id: `a-${Date.now() + 1}`,
      role: 'assistant',
      content:
        'Design Reference Preview: In the full application, NoteFlow will respond here using your selected notebook context and OpenAI.',
    };
    setMessages((prev) => [...prev, userMsg, aiMsg]);
    setPrompt('');
  };

  return (
    <div className="flex h-full overflow-hidden animate-fade-in">
      {/* Left Thread History (Desktop) */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r bg-card/50 p-3">
        <div className="flex items-center justify-between px-2 pb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Study Chats
          </span>
          <Badge variant="secondary">3</Badge>
        </div>
        <div className="space-y-1">
          {MOCK_THREADS.map((thread) => (
            <button
              key={thread.id}
              type="button"
              onClick={() => setActiveThread(thread.id)}
              className={cn(
                'flex w-full flex-col rounded-lg px-3 py-2 text-left transition-colors',
                activeThread === thread.id
                  ? 'bg-accent text-accent-foreground'
                  : 'hover:bg-secondary/70 text-foreground'
              )}
            >
              <span className="flex items-center gap-2 text-xs font-medium truncate">
                <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{thread.title}</span>
              </span>
              <span className="mt-1 text-[11px] text-muted-foreground">
                {thread.course} · {thread.updated}
              </span>
            </button>
          ))}
        </div>
      </aside>

      {/* Main Chat Area */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Context Bar */}
        <div className="flex items-center justify-between border-b px-4 py-2.5 bg-card/30">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            <span className="text-sm font-semibold">AI Study Assistant</span>
          </div>
          <Badge variant="outline" className="gap-1.5">
            <BookOpen className="h-3 w-3 text-primary" />
            Context: CS 301 — Algorithms
          </Badge>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6">
          <div className="mx-auto max-w-3xl space-y-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={cn(
                  'flex flex-col gap-1.5',
                  msg.role === 'user' ? 'items-end' : 'items-start'
                )}
              >
                <div
                  className={cn(
                    'max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line',
                    msg.role === 'user'
                      ? 'bg-primary text-primary-foreground rounded-br-sm'
                      : 'bg-card border shadow-sm rounded-bl-sm'
                  )}
                >
                  {msg.content}
                </div>
                {msg.role === 'assistant' && (
                  <div className="flex items-center gap-1 px-1">
                    <Button variant="ghost" size="sm" className="h-7 px-2 text-xs text-muted-foreground">
                      <Copy className="h-3 w-3 mr-1" />
                      Copy
                    </Button>
                    <Button variant="ghost" size="sm" className="h-7 px-2 text-xs text-muted-foreground">
                      <FilePlus2 className="h-3 w-3 mr-1" />
                      Save to Note
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Suggested Prompts + Input */}
        <div className="border-t bg-card/40 p-4">
          <div className="mx-auto max-w-3xl space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {[
                'Summarize my last lecture',
                'Create 5 quiz questions',
                'Explain in simpler terms',
              ].map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => setPrompt(suggestion)}
                  className="rounded-full border bg-background px-3 py-1 text-xs text-muted-foreground hover:border-primary/40 hover:text-foreground transition-colors"
                >
                  {suggestion}
                </button>
              ))}
            </div>

            <form onSubmit={handleSend} className="flex gap-2">
              <Input
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Ask anything about your notebooks, lectures, or upcoming exams..."
                className="flex-1 bg-background"
              />
              <Button type="submit" size="icon" aria-label="Send message">
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
