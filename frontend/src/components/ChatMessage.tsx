import type { ChatMessage as ChatMessageType, CreatedTask } from '../types/chat';

const PRIORITY_LABELS: Record<number, { label: string; color: string }> = {
  0: { label: 'Low', color: 'text-slate-400' },
  1: { label: 'Medium', color: 'text-blue-400' },
  2: { label: 'High', color: 'text-amber-400' },
  3: { label: 'Urgent', color: 'text-red-400' },
};

interface ChatMessageProps {
  message: ChatMessageType;
  createdTasks?: CreatedTask[];
}

export default function ChatMessage({ message, createdTasks }: ChatMessageProps) {
  const isFromUser = message.role === 'user';
  const timestamp = new Date(message.createdUtc).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  if (isFromUser) {
    return (
      <div className="flex justify-end mb-4">
        <div className="max-w-xs lg:max-w-lg">
          <div className="bg-gradient-to-br from-violet-600 to-indigo-600 text-white px-4 py-3 rounded-2xl rounded-tr-sm shadow-lg shadow-violet-900/30">
            <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.content}</p>
          </div>
          <p className="text-xs text-slate-600 mt-1 text-right">{timestamp}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-start mb-4 gap-3">
      {/* AI avatar */}
      <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-slate-700 to-slate-800 border border-slate-700 flex items-center justify-center flex-shrink-0 mt-1">
        <svg className="w-3.5 h-3.5 text-violet-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
        </svg>
      </div>
      <div className="max-w-xs lg:max-w-lg">
        <div className="bg-slate-800 border border-slate-700/50 text-slate-100 px-4 py-3 rounded-2xl rounded-tl-sm">
          <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.content}</p>
        </div>
        {createdTasks && createdTasks.length > 0 && (
          <div className="mt-2 space-y-1.5">
            {createdTasks.map(task => {
              const priority = PRIORITY_LABELS[task.priority] ?? PRIORITY_LABELS[1];
              return (
                <div
                  key={task.id}
                  className="flex items-center gap-2 bg-violet-950/60 border border-violet-700/40 rounded-xl px-3 py-2"
                >
                  <svg className="w-3.5 h-3.5 text-violet-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                  <span className="text-xs text-violet-200 font-medium flex-1 truncate">{task.title}</span>
                  <span className={`text-xs font-medium ${priority.color}`}>{priority.label}</span>
                </div>
              );
            })}
            <p className="text-xs text-violet-400/70 pl-1">Added to your task board</p>
          </div>
        )}
        <p className="text-xs text-slate-600 mt-1">{timestamp}</p>
      </div>
    </div>
  );
}
