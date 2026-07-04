import api from './api';
import type { Conversation, ChatMessage, SendMessageRequest, CreateConversationRequest, SendMessageResponse } from '../types/chat';

export const chatApi = {
  // Get all conversations for the current user
  getConversations: async (): Promise<Conversation[]> => {
    const response = await api.get('/chat/conversations');
    return response.data;
  },

  // Get messages for a specific conversation
  getConversationMessages: async (conversationId: string): Promise<ChatMessage[]> => {
    const response = await api.get(`/chat/conversations/${conversationId}/messages`);
    return response.data;
  },

  // Create a new conversation
  createConversation: async (request: CreateConversationRequest): Promise<Conversation> => {
    const response = await api.post('/chat/conversations', request);
    return response.data;
  },

  // Send a message in a conversation
  sendMessage: async (conversationId: string, request: SendMessageRequest): Promise<SendMessageResponse> => {
    const response = await api.post(`/chat/conversations/${conversationId}/messages`, request);
    return response.data;
  },

  // Start a conversation (get AI welcome message)
  startConversation: async (conversationId: string, title: string): Promise<ChatMessage> => {
    const response = await api.post(`/chat/conversations/${conversationId}/start`, { title });
    return response.data;
  },

  // Delete a conversation
  deleteConversation: async (conversationId: string): Promise<void> => {
    await api.delete(`/chat/conversations/${conversationId}`);
  }
};
