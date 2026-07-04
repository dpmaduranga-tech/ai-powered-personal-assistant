using System.ComponentModel.DataAnnotations;

namespace PersonalAssistantAPI.Models
{
    public class TaskCategory
    {
        public string Id { get; set; } = Guid.NewGuid().ToString();
        
        [Required]
        public string UserId { get; set; } = string.Empty;
        
        [Required]
        public string Name { get; set; } = string.Empty;
        
        public string Color { get; set; } = "#3B82F6"; // Default blue color
        
        public string? Description { get; set; }
        
        public DateTime CreatedUtc { get; set; } = DateTime.UtcNow;
        
        // Navigation properties
        [System.Text.Json.Serialization.JsonIgnore]
        public ApplicationUser User { get; set; } = null!;
        
        [System.Text.Json.Serialization.JsonIgnore]
        public ICollection<UserTask> Tasks { get; set; } = new List<UserTask>();
    }
}
