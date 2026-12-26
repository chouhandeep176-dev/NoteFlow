import { AiChatWorkspace } from '@/components/ai/AiChatWorkspace';

export function AiAssistancePage() {
  return (
    <div className="h-full overflow-hidden animate-fade-in">
      <AiChatWorkspace compact={false} />
    </div>
  );
}
