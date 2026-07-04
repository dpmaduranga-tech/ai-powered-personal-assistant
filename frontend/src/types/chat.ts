export interface ChatMessage {
  id: string;
  conversationId: string;
  role: string; // "user" or "assistant"
  content: string;
  createdUtc: string;
}

export interface Conversation {
  id: string;
  userId: string;
  title: string;
  createdUtc: string;
  updatedUtc: string;
  messages?: ChatMessage[];
}

export interface SendMessageRequest {
  conversationId: string;
  message: string;
}

export interface CreateConversationRequest {
  title: string;
}

export interface CreatedTask {
  id: string;
  title: string;
  description?: string;
  priority: number;
  status: number;
}

export interface SendMessageResponse {
  userMessage: ChatMessage;
  aiMessage: ChatMessage;
  createdTasks: CreatedTask[];
}
