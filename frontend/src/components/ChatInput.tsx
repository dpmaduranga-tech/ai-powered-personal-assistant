import React, { useState, useRef, useEffect } from 'react';
import { useChat } from '../contexts/ChatContext';

export default function ChatInput() {
  const { sendMessage, currentConversation, isConnected } = useChat();
  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || !currentConversation || isSending) return;
    setIsSending(true);
    try {
      await sendMessage(message.trim());
      setMessage('');
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e as any);
    }
  };

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [message]);

  if (!currentConversation) {
    return (
      <div className="px-6 py-4 border-t border-slate-800 text-center text-slate-600 text-sm">
        Select or create a conversation to start chatting
      </div>
    );
  }

  const disabled = isSending || !isConnected;

  return (
    <div className="px-4 py-4 border-t border-slate-800 bg-slate-950/60 backdrop-blur-sm">
      <form onSubmit={handleSubmit} className="flex gap-3 items-end">
        <div className="flex-1 relative bg-slate-800 border border-slate-700 rounded-2xl focus-within:ring-2 focus-within:ring-violet-500 focus-within:border-transparent transition-all">
          <textarea
            ref={textareaRef}
            value={message}
            onChange={e => setMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isConnected ? 'Message Nexus AI… (Enter to send)' : 'Reconnecting…'}
            className="w-full bg-transparent text-white placeholder-slate-500 text-sm px-4 py-3 resize-none focus:outline-none min-h-[44px] max-h-36"
            rows={1}
            disabled={disabled}
          />
          {!isConnected && (
            <div className="absolute top-3 right-3">
              <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" title="Disconnected" />
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={!message.trim() || disabled}
          className="w-10 h-10 flex items-center justify-center bg-gradient-to-br from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white rounded-xl disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-lg shadow-violet-900/30 flex-shrink-0"
        >
          {isSending ? (
            <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          ) : (
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          )}
        </button>
      </form>
      <p className="text-xs text-slate-700 mt-2 text-center">Shift+Enter for new line</p>
    </div>
  );
}
