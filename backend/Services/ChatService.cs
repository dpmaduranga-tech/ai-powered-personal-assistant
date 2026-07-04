using Microsoft.EntityFrameworkCore;
using PersonalAssistantAPI.Data;
using PersonalAssistantAPI.Models;

namespace PersonalAssistantAPI.Services
{
    public interface IChatService
    {
        Task<Conversation> CreateConversationAsync(string userId, string title);
        Task<ChatMessage> AddMessageAsync(string userId, string conversationId, string content, bool isFromUser);
        Task<List<ChatMessage>> GetConversationMessagesAsync(string userId, string conversationId);
        Task<List<Conversation>> GetUserConversationsAsync(string userId);
        Task<string> GetConversationContextAsync(string conversationId, int maxMessages = 5);
        Task<Conversation?> GetConversationAsync(string userId, string conversationId);
        Task<bool> DeleteConversationAsync(string userId, string conversationId);
    }

    public class ChatService : IChatService
    {
        private readonly AppDbContext _context;
        private readonly IOpenRouterService _openAIService;

        public ChatService(AppDbContext context, IOpenRouterService openAIService)
        {
            _context = context;
            _openAIService = openAIService;
        }

        public async Task<Conversation> CreateConversationAsync(string userId, string title)
        {
            var conversation = new Conversation
            {
                UserId = userId,
                Title = title,
                CreatedUtc = DateTime.UtcNow,
                UpdatedUtc = DateTime.UtcNow
            };

            _context.Conversations.Add(conversation);
            await _context.SaveChangesAsync();

            return conversation;
        }

        public async Task<ChatMessage> AddMessageAsync(string userId, string conversationId, string content, bool isFromUser)
        {
            var message = new ChatMessage
            {
                ConversationId = conversationId,
                Role = isFromUser ? "user" : "assistant",
                Content = content,
                CreatedUtc = DateTime.UtcNow
            };

            _context.ChatMessages.Add(message);

            // Update conversation last updated time
            var conversation = await _context.Conversations.FindAsync(conversationId);
            if (conversation != null)
            {
                conversation.UpdatedUtc = DateTime.UtcNow;
            }

            await _context.SaveChangesAsync();

            return message;
        }

        public async Task<List<ChatMessage>> GetConversationMessagesAsync(string userId, string conversationId)
        {
            return await _context.ChatMessages
                .Where(cm => cm.ConversationId == conversationId)
                .OrderBy(cm => cm.CreatedUtc)
                .ToListAsync();
        }

        public async Task<List<Conversation>> GetUserConversationsAsync(string userId)
        {
            return await _context.Conversations
                .Where(c => c.UserId == userId)
                .OrderByDescending(c => c.UpdatedUtc)
                .ToListAsync();
        }

        public async Task<string> GetConversationContextAsync(string conversationId, int maxMessages = 5)
        {
            var recentMessages = await _context.ChatMessages
                .Where(cm => cm.ConversationId == conversationId)
                .OrderByDescending(cm => cm.CreatedUtc)
                .Take(maxMessages)
                .OrderBy(cm => cm.CreatedUtc)
                .ToListAsync();

            if (!recentMessages.Any())
                return string.Empty;

            var context = string.Join("\n", recentMessages.Select(m => 
                $"{m.Role}: {m.Content}"));

            return context;
        }

        public async Task<Conversation?> GetConversationAsync(string userId, string conversationId)
        {
            return await _context.Conversations
                .FirstOrDefaultAsync(c => c.Id == conversationId && c.UserId == userId);
        }

        public async Task<bool> DeleteConversationAsync(string userId, string conversationId)
        {
            var conversation = await _context.Conversations
                .FirstOrDefaultAsync(c => c.Id == conversationId && c.UserId == userId);
            
            if (conversation == null)
                return false;

            _context.Conversations.Remove(conversation);
            await _context.SaveChangesAsync();
            return true;
        }
    }
}
