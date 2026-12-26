import { Sparkles } from 'lucide-react';
import { AiChatWorkspace } from '@/components/ai/AiChatWorkspace';

export function AiAssistancePage() {
  return (
    <div className="flex h-full flex-col overflow-hidden animate-fade-in">
      <div className="flex h-12 shrink-0 items-center justify-between border-b px-4 bg-card/40">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#8BD7D1]" />
          <span className="text-sm font-semibold">AI Study Assistant</span>
        </div>
        <span className="text-xs text-muted-foreground hidden sm:inline">
          Conversational study workspace · Saved to MongoDB
        </span>
      </div>

      <div className="flex-1 min-h-0">
        <AiChatWorkspace compact={false} />
      </div>
    </div>
  );
}
