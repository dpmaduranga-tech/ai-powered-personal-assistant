import { useState } from 'react';
import { useChat } from '../contexts/ChatContext';

interface ConversationListProps {
  isOpen: boolean;
  onToggle: () => void;
}

export default function ConversationList({ isOpen, onToggle }: ConversationListProps) {
  const { conversations, currentConversation, createConversation, selectConversation, deleteConversation, isLoading } = useChat();
  const [newConversationTitle, setNewConversationTitle] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const handleCreateConversation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newConversationTitle.trim()) return;
    setIsCreating(true);
    try {
      await createConversation(newConversationTitle.trim());
      setNewConversationTitle('');
    } finally {
      setIsCreating(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);
    if (diffInHours < 24) return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (diffInHours < 168) return date.toLocaleDateString([], { weekday: 'short' });
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  if (!isOpen) return null;

  return (
    <div className="bg-slate-950 border-r border-slate-800 w-72 flex-shrink-0 flex flex-col">
      {/* Header */}
      <div className="px-4 pt-4 pb-3 border-b border-slate-800">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest">Conversations</span>
          <button
            onClick={onToggle}
            className="lg:hidden p-1.5 text-slate-500 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* New conversation form */}
        <form onSubmit={handleCreateConversation} className="flex gap-2">
          <input
            type="text"
            value={newConversationTitle}
            onChange={e => setNewConversationTitle(e.target.value)}
            placeholder="New conversation…"
            disabled={isCreating}
            className="flex-1 bg-slate-800 border border-slate-700 text-white placeholder-slate-500 text-sm rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent transition-all"
          />
          <button
            type="submit"
            disabled={!newConversationTitle.trim() || isCreating}
            className="w-9 h-9 flex items-center justify-center bg-gradient-to-br from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white rounded-xl disabled:opacity-40 disabled:cursor-not-allowed transition-all flex-shrink-0"
          >
            {isCreating ? (
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            ) : (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            )}
          </button>
        </form>
      </div>

      {/* Conversations */}
      <div className="flex-1 overflow-y-auto py-2">
        {isLoading ? (
          <div className="flex flex-col gap-2 p-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-12 bg-slate-800/50 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : conversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-40 text-center px-4">
            <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center mb-3">
              <svg className="w-5 h-5 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </div>
            <p className="text-slate-500 text-sm">No conversations yet</p>
            <p className="text-slate-600 text-xs mt-1">Start a new one above</p>
          </div>
        ) : (
          <div className="px-2 space-y-0.5">
            {conversations.map(conversation => {
              const isActive = currentConversation?.id === conversation.id;
              return (
                <div
                  key={conversation.id}
                  className={`group flex items-center justify-between rounded-xl px-3 py-2.5 cursor-pointer transition-all duration-150 ${
                    isActive
                      ? 'bg-violet-600/15 border border-violet-500/20'
                      : 'hover:bg-slate-800/70 border border-transparent'
                  }`}
                >
                  <button
                    onClick={() => selectConversation(conversation)}
                    className="flex-1 text-left min-w-0"
                  >
                    <div className={`text-sm font-medium truncate ${isActive ? 'text-violet-300' : 'text-slate-200'}`}>
                      {conversation.title || 'Untitled'}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {formatDate(conversation.updatedUtc)}
                    </div>
                  </button>
                  <button
                    onClick={e => {
                      e.stopPropagation();
                      if (confirm('Delete this conversation?')) deleteConversation(conversation.id);
                    }}
                    className="ml-2 p-1 text-slate-600 hover:text-red-400 rounded-lg opacity-0 group-hover:opacity-100 transition-all hover:bg-red-400/10"
                    title="Delete"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
