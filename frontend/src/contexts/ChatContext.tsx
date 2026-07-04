import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { Conversation, ChatMessage, CreatedTask } from '../types/chat';
import { chatApi } from '../lib/chatApi';
import { signalRService } from '../lib/signalR';
import { useAuth } from '../auth/AuthContext';
import { useTask } from './TaskContext';

interface ChatContextValue {
  conversations: Conversation[];
  currentConversation: Conversation | null;
  messages: ChatMessage[];
  isLoading: boolean;
  isConnected: boolean;
  lastCreatedTasks: CreatedTask[];
  tasksByMessageId: Map<string, CreatedTask[]>;
  createConversation: (title: string) => Promise<void>;
  selectConversation: (conversation: Conversation) => Promise<void>;
  sendMessage: (content: string) => Promise<void>;
  refreshConversations: () => Promise<void>;
  deleteConversation: (conversationId: string) => Promise<void>;
}

const ChatContext = createContext<ChatContextValue | undefined>(undefined);

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const { token } = useAuth();
  const { refreshTasks } = useTask();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [currentConversation, setCurrentConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [lastCreatedTasks, setLastCreatedTasks] = useState<CreatedTask[]>([]);
  const [tasksByMessageId, setTasksByMessageId] = useState<Map<string, CreatedTask[]>>(new Map());

  // Connect to SignalR when token changes
  useEffect(() => {
    if (token) {
      signalRService.connect(token)
        .then(() => {
          setIsConnected(true);
          console.log('Connected to SignalR');
        })
        .catch((error) => {
          console.error('Failed to connect to SignalR:', error);
          setIsConnected(false);
        });

      return () => {
        signalRService.disconnect();
        setIsConnected(false);
      };
    }
  }, [token]);

  // Set up message handler
  useEffect(() => {
    const handleMessage = (message: ChatMessage) => {
      if (message.conversationId === currentConversation?.id) {
        setMessages(prev => [...prev, message]);
      }
    };

    signalRService.onMessage(handleMessage);
    return () => signalRService.offMessage(handleMessage);
  }, [currentConversation?.id]);

  const refreshConversations = useCallback(async () => {
    if (!token) return;
    
    try {
      setIsLoading(true);
      const data = await chatApi.getConversations();
      setConversations(data);
    } catch (error) {
      console.error('Failed to fetch conversations:', error);
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  const createConversation = useCallback(async (title: string) => {
    if (!token) return;
    
    try {
      setIsLoading(true);
      const newConversation = await chatApi.createConversation({ title });
      setConversations(prev => [newConversation, ...prev]);
      await selectConversation(newConversation);
    } catch (error) {
      console.error('Failed to create conversation:', error);
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  const selectConversation = useCallback(async (conversation: Conversation) => {
    if (!token) return;
    
    try {
      setIsLoading(true);
      
      // Leave current conversation if any
      if (currentConversation) {
        await signalRService.leaveConversation(currentConversation.id);
      }
      
      // Join new conversation
      await signalRService.joinConversation(conversation.id);
      
      // Fetch messages
      const conversationMessages = await chatApi.getConversationMessages(conversation.id);
      setMessages(conversationMessages);
      setCurrentConversation(conversation);
      
      // Start conversation if it's new (no messages)
      if (conversationMessages.length === 0) {
        try {
          const welcomeMessage = await chatApi.startConversation(conversation.id, conversation.title);
          setMessages([welcomeMessage]);
        } catch (error) {
          console.error('Failed to start conversation:', error);
        }
      }
    } catch (error) {
      console.error('Failed to select conversation:', error);
    } finally {
      setIsLoading(false);
    }
  }, [token, currentConversation]);

  const sendMessage = useCallback(async (content: string) => {
    if (!currentConversation || !token) return;
    
    // Add user message immediately for optimistic UI
    const userMessage: ChatMessage = {
      id: `temp-${Date.now()}`,
      conversationId: currentConversation.id,
      role: 'user',
      content,
      createdUtc: new Date().toISOString()
    };
    
    try {
      setMessages(prev => [...prev, userMessage]);
      
      // Send message to API
      const response = await chatApi.sendMessage(currentConversation.id, {
        conversationId: currentConversation.id,
        message: content
      });
      
      // Update messages with actual data from API
      setMessages(prev => {
        const filtered = prev.filter(m => m.id !== userMessage.id);
        return [...filtered, response.userMessage, response.aiMessage];
      });

      // If tasks were created, map them to the AI message and refresh the task board
      if (response.createdTasks?.length > 0) {
        setLastCreatedTasks(response.createdTasks);
        setTasksByMessageId(prev => new Map(prev).set(response.aiMessage.id, response.createdTasks));
        await refreshTasks();
      }

      // Update conversation list with new last updated time
      setConversations(prev =>
        prev.map(c =>
          c.id === currentConversation.id
            ? { ...c, updatedUtc: new Date().toISOString() }
            : c
        )
      );
    } catch (error) {
      console.error('Failed to send message:', error);
      // Remove the optimistic message on error
      setMessages(prev => prev.filter(m => m.id !== userMessage.id));
    }
  }, [currentConversation, token]);

  // Load conversations on mount
  useEffect(() => {
    refreshConversations();
  }, [refreshConversations]);

  const deleteConversation = useCallback(async (conversationId: string) => {
    try {
      await chatApi.deleteConversation(conversationId);
      
      // Remove from conversations list
      setConversations(prev => prev.filter(conv => conv.id !== conversationId));
      
      // If the deleted conversation was selected, clear the selection
      if (currentConversation?.id === conversationId) {
        setCurrentConversation(null);
        setMessages([]);
      }
      
      // Refresh conversations list
      await refreshConversations();
    } catch (error) {
      console.error('Failed to delete conversation:', error);
    }
  }, [currentConversation, refreshConversations]);

  const value: ChatContextValue = {
    conversations,
    currentConversation,
    messages,
    isLoading,
    isConnected,
    lastCreatedTasks,
    tasksByMessageId,
    createConversation,
    selectConversation,
    sendMessage,
    refreshConversations,
    deleteConversation
  };

  return (
    <ChatContext.Provider value={value}>
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within ChatProvider');
  }
  return context;
}
