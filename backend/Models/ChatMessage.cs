using System.ComponentModel.DataAnnotations;

namespace PersonalAssistantAPI.Models
{
    public class ChatMessage
    {
        public string Id { get; set; } = Guid.NewGuid().ToString();
        
        [Required]
        public string ConversationId { get; set; } = string.Empty;
        
        [Required]
        public string Role { get; set; } = string.Empty; // "user" or "assistant"
        
        [Required]
        public string Content { get; set; } = string.Empty;
        
        public DateTime CreatedUtc { get; set; } = DateTime.UtcNow;
        
        // Navigation properties
        [System.Text.Json.Serialization.JsonIgnore]
        public Conversation Conversation { get; set; } = null!;
    }
}
