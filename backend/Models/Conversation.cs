using System.ComponentModel.DataAnnotations;

namespace PersonalAssistantAPI.Models
{
    public class Conversation
    {
        public string Id { get; set; } = Guid.NewGuid().ToString();
        
        [Required]
        public string UserId { get; set; } = string.Empty;
        
        public string Title { get; set; } = string.Empty;
        
        public DateTime CreatedUtc { get; set; } = DateTime.UtcNow;
        
        public DateTime UpdatedUtc { get; set; } = DateTime.UtcNow;
        
        // Navigation properties
        [System.Text.Json.Serialization.JsonIgnore]
        public ApplicationUser User { get; set; } = null!;
        [System.Text.Json.Serialization.JsonIgnore]
        public ICollection<ChatMessage> Messages { get; set; } = new List<ChatMessage>();
    }
}
