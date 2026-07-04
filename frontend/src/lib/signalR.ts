import { HubConnection, HubConnectionBuilder, LogLevel } from '@microsoft/signalr';
import type { ChatMessage } from '../types/chat';

export class SignalRService {
  private connection: HubConnection | null = null;
  private messageHandlers: ((message: ChatMessage) => void)[] = [];

  async connect(token: string): Promise<void> {
    try {
      this.connection = new HubConnectionBuilder()
        .withUrl(`http://localhost:5083/chathub?access_token=${token}`)
        .withAutomaticReconnect()
        .configureLogging(LogLevel.Information)
        .build();

      // Set up message handler
      this.connection.on('ReceiveMessage', (conversationId: string, content: string, role: string) => {
        const message: ChatMessage = {
          id: `temp-${Date.now()}`, // Temporary ID for real-time messages
          conversationId,
          role,
          content,
          createdUtc: new Date().toISOString()
        };

        // Notify all message handlers
        this.messageHandlers.forEach(handler => handler(message));
      });

      await this.connection.start();
      console.log('SignalR Connected');
    } catch (error) {
      console.error('SignalR Connection Error:', error);
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    if (this.connection) {
      await this.connection.stop();
      this.connection = null;
    }
  }

  async joinConversation(conversationId: string): Promise<void> {
    if (this.connection && this.connection.state === 'Connected') {
      await this.connection.invoke('JoinConversation', conversationId);
    }
  }

  async leaveConversation(conversationId: string): Promise<void> {
    if (this.connection && this.connection.state === 'Connected') {
      await this.connection.invoke('LeaveConversation', conversationId);
    }
  }

  async sendMessage(conversationId: string, message: string, role: string): Promise<void> {
    if (this.connection && this.connection.state === 'Connected') {
      await this.connection.invoke('SendMessage', conversationId, message, role);
    }
  }

  onMessage(handler: (message: ChatMessage) => void): void {
    this.messageHandlers.push(handler);
  }

  offMessage(handler: (message: ChatMessage) => void): void {
    const index = this.messageHandlers.indexOf(handler);
    if (index > -1) {
      this.messageHandlers.splice(index, 1);
    }
  }

  isConnected(): boolean {
    return this.connection?.state === 'Connected';
  }
}

export const signalRService = new SignalRService();
