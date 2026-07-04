using Microsoft.AspNetCore.Identity;

namespace PersonalAssistantAPI.Models
{
    public class ApplicationUser : IdentityUser
    {
        public string FullName { get; set; } = string.Empty;
        
        // Navigation properties
        public ICollection<Conversation> Conversations { get; set; } = new List<Conversation>();
        public ICollection<TaskCategory> TaskCategories { get; set; } = new List<TaskCategory>();
        public ICollection<UserTask> Tasks { get; set; } = new List<UserTask>();
    }
}


