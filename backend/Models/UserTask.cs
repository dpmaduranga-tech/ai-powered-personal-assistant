using System.ComponentModel.DataAnnotations;

namespace PersonalAssistantAPI.Models
{
    public enum UserTaskStatus
    {
        Todo = 0,
        InProgress = 1,
        Review = 2,
        Done = 3
    }

    public enum TaskPriority
    {
        Low = 0,
        Medium = 1,
        High = 2,
        Urgent = 3
    }

    public class UserTask
    {
        public string Id { get; set; } = Guid.NewGuid().ToString();
        
        [Required]
        public string UserId { get; set; } = string.Empty;
        
        [Required]
        public string Title { get; set; } = string.Empty;
        
        public string? Description { get; set; }
        
        public UserTaskStatus Status { get; set; } = UserTaskStatus.Todo;
        
        public TaskPriority Priority { get; set; } = TaskPriority.Medium;
        
        public DateTime? DueDate { get; set; }
        
        public DateTime CreatedUtc { get; set; } = DateTime.UtcNow;
        
        public DateTime UpdatedUtc { get; set; } = DateTime.UtcNow;
        
        public DateTime? CompletedUtc { get; set; }
        
        public int EstimatedMinutes { get; set; } = 0;
        
        public int ActualMinutes { get; set; } = 0;
        
        public string? CategoryId { get; set; }
        
        public string? Tags { get; set; } // Comma-separated tags
        
        public bool IsAIGenerated { get; set; } = false;
        
        public string? AIGenerationPrompt { get; set; }
        
        public bool IsDeleted { get; set; } = false;
        public DateTime? DeletedUtc { get; set; }
        
        // Navigation properties
        [System.Text.Json.Serialization.JsonIgnore]
        public ApplicationUser User { get; set; } = null!;
        
        [System.Text.Json.Serialization.JsonIgnore]
        public TaskCategory? Category { get; set; }
    }
}
