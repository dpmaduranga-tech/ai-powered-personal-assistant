using Microsoft.EntityFrameworkCore;
using PersonalAssistantAPI.Data;
using PersonalAssistantAPI.Models;

namespace PersonalAssistantAPI.Services
{
    public interface ITaskService
    {
        // Task operations
        Task<UserTask> CreateTaskAsync(string userId, CreateTaskRequest request);
        Task<UserTask?> GetTaskAsync(string userId, string taskId);
        Task<List<UserTask>> GetUserTasksAsync(string userId, UserTaskStatus? status = null, string? categoryId = null);
        Task<UserTask> UpdateTaskAsync(string userId, string taskId, UpdateTaskRequest request);
        Task<bool> DeleteTaskAsync(string userId, string taskId);
        Task<UserTask> UpdateTaskStatusAsync(string userId, string taskId, UserTaskStatus newStatus);
        Task<UserTask> UpdateTaskTimeAsync(string userId, string taskId, int actualMinutes);
        
        // Category operations
        Task<TaskCategory> CreateCategoryAsync(string userId, CreateCategoryRequest request);
        Task<TaskCategory?> GetCategoryAsync(string userId, string categoryId);
        Task<List<TaskCategory>> GetUserCategoriesAsync(string userId);
        Task<TaskCategory> UpdateCategoryAsync(string userId, string categoryId, UpdateCategoryRequest request);
        Task<bool> DeleteCategoryAsync(string userId, string categoryId);
        
        // Analytics
        Task<TaskAnalytics> GetTaskAnalyticsAsync(string userId, DateTime? startDate = null, DateTime? endDate = null);
        Task<List<TaskStatusCount>> GetTaskStatusCountsAsync(string userId);
        Task<List<TaskPriorityCount>> GetTaskPriorityCountsAsync(string userId);
        Task<List<CategoryTaskCount>> GetCategoryTaskCountsAsync(string userId);

        // Recycle bin
        Task<List<UserTask>> GetDeletedTasksAsync(string userId);
        Task<bool> RestoreTaskAsync(string userId, string taskId);
    }

    public class TaskService : ITaskService
    {
        private readonly AppDbContext _context;
        private readonly IOpenRouterService _openAIService;

        public TaskService(AppDbContext context, IOpenRouterService openAIService)
        {
            _context = context;
            _openAIService = openAIService;
        }

        // Task operations
        public async Task<UserTask> CreateTaskAsync(string userId, CreateTaskRequest request)
        {
            var task = new UserTask
            {
                UserId = userId,
                Title = request.Title,
                Description = request.Description,
                Status = request.Status ?? UserTaskStatus.Todo,
                Priority = request.Priority ?? TaskPriority.Medium,
                DueDate = request.DueDate,
                EstimatedMinutes = request.EstimatedMinutes ?? 0,
                CategoryId = request.CategoryId,
                Tags = request.Tags,
                IsAIGenerated = request.IsAIGenerated ?? false,
                AIGenerationPrompt = request.AIGenerationPrompt
            };

            _context.UserTasks.Add(task);
            await _context.SaveChangesAsync();

            return task;
        }

        public async Task<UserTask?> GetTaskAsync(string userId, string taskId)
        {
            return await _context.UserTasks
                .Include(ut => ut.Category)
                .FirstOrDefaultAsync(ut => ut.Id == taskId && ut.UserId == userId);
        }

        public async Task<List<UserTask>> GetUserTasksAsync(string userId, UserTaskStatus? status = null, string? categoryId = null)
        {
            var query = _context.UserTasks
                .Include(ut => ut.Category)
                .Where(ut => ut.UserId == userId && !ut.IsDeleted);

            if (status.HasValue)
                query = query.Where(ut => ut.Status == status.Value);

            if (!string.IsNullOrEmpty(categoryId))
                query = query.Where(ut => ut.CategoryId == categoryId);

            return await query
                .OrderBy(ut => ut.Priority)
                .ThenBy(ut => ut.DueDate)
                .ThenBy(ut => ut.CreatedUtc)
                .ToListAsync();
        }

        public async Task<UserTask> UpdateTaskAsync(string userId, string taskId, UpdateTaskRequest request)
        {
            var task = await GetTaskAsync(userId, taskId);
            if (task == null)
                throw new InvalidOperationException("Task not found");

            if (request.Title != null) task.Title = request.Title;
            if (request.Description != null) task.Description = request.Description;
            if (request.Status.HasValue) task.Status = request.Status.Value;
            if (request.Priority.HasValue) task.Priority = request.Priority.Value;
            if (request.DueDate.HasValue) task.DueDate = request.DueDate.Value;
            if (request.EstimatedMinutes.HasValue) task.EstimatedMinutes = request.EstimatedMinutes.Value;
            if (request.CategoryId != null) task.CategoryId = request.CategoryId;
            if (request.Tags != null) task.Tags = request.Tags;

            task.UpdatedUtc = DateTime.UtcNow;

            if (request.Status == UserTaskStatus.Done && task.CompletedUtc == null)
                task.CompletedUtc = DateTime.UtcNow;
            else if (request.Status != UserTaskStatus.Done)
                task.CompletedUtc = null;

            await _context.SaveChangesAsync();
            return task;
        }

        public async Task<bool> DeleteTaskAsync(string userId, string taskId)
        {
            var task = await GetTaskAsync(userId, taskId);
            if (task == null)
                return false;

            task.IsDeleted = true;
            task.DeletedUtc = DateTime.UtcNow;
            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<List<UserTask>> GetDeletedTasksAsync(string userId)
        {
            return await _context.UserTasks
                .Where(ut => ut.UserId == userId && ut.IsDeleted)
                .OrderByDescending(ut => ut.DeletedUtc)
                .ToListAsync();
        }

        public async Task<bool> RestoreTaskAsync(string userId, string taskId)
        {
            var task = await _context.UserTasks.FirstOrDefaultAsync(ut => ut.Id == taskId && ut.UserId == userId && ut.IsDeleted);
            if (task == null) return false;
            task.IsDeleted = false;
            task.DeletedUtc = null;
            task.UpdatedUtc = DateTime.UtcNow;
            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<UserTask> UpdateTaskStatusAsync(string userId, string taskId, UserTaskStatus newStatus)
        {
            var task = await GetTaskAsync(userId, taskId);
            if (task == null)
                throw new InvalidOperationException("Task not found");

            task.Status = newStatus;
            task.UpdatedUtc = DateTime.UtcNow;

            if (newStatus == UserTaskStatus.Done && task.CompletedUtc == null)
                task.CompletedUtc = DateTime.UtcNow;
            else if (newStatus != UserTaskStatus.Done)
                task.CompletedUtc = null;

            await _context.SaveChangesAsync();
            return task;
        }

        public async Task<UserTask> UpdateTaskTimeAsync(string userId, string taskId, int actualMinutes)
        {
            var task = await GetTaskAsync(userId, taskId);
            if (task == null)
                throw new InvalidOperationException("Task not found");

            task.ActualMinutes = actualMinutes;
            task.UpdatedUtc = DateTime.UtcNow;

            await _context.SaveChangesAsync();
            return task;
        }

        // Category operations
        public async Task<TaskCategory> CreateCategoryAsync(string userId, CreateCategoryRequest request)
        {
            var category = new TaskCategory
            {
                UserId = userId,
                Name = request.Name,
                Color = request.Color ?? "#3B82F6",
                Description = request.Description
            };

            _context.TaskCategories.Add(category);
            await _context.SaveChangesAsync();

            return category;
        }

        public async Task<TaskCategory?> GetCategoryAsync(string userId, string categoryId)
        {
            return await _context.TaskCategories
                .FirstOrDefaultAsync(tc => tc.Id == categoryId && tc.UserId == userId);
        }

        public async Task<List<TaskCategory>> GetUserCategoriesAsync(string userId)
        {
            return await _context.TaskCategories
                .Where(tc => tc.UserId == userId)
                .OrderBy(tc => tc.Name)
                .ToListAsync();
        }

        public async Task<TaskCategory> UpdateCategoryAsync(string userId, string categoryId, UpdateCategoryRequest request)
        {
            var category = await GetCategoryAsync(userId, categoryId);
            if (category == null)
                throw new InvalidOperationException("Category not found");

            if (request.Name != null) category.Name = request.Name;
            if (request.Color != null) category.Color = request.Color;
            if (request.Description != null) category.Description = request.Description;

            await _context.SaveChangesAsync();
            return category;
        }

        public async Task<bool> DeleteCategoryAsync(string userId, string categoryId)
        {
            var category = await GetCategoryAsync(userId, categoryId);
            if (category == null)
                return false;

            // Set all tasks in this category to have no category
            var tasksInCategory = await _context.UserTasks
                .Where(ut => ut.CategoryId == categoryId && ut.UserId == userId)
                .ToListAsync();

            foreach (var task in tasksInCategory)
            {
                task.CategoryId = null;
            }

            _context.TaskCategories.Remove(category);
            await _context.SaveChangesAsync();
            return true;
        }

        // Analytics
        public async Task<TaskAnalytics> GetTaskAnalyticsAsync(string userId, DateTime? startDate = null, DateTime? endDate = null)
        {
            var query = _context.UserTasks.Where(ut => ut.UserId == userId);

            if (startDate.HasValue)
                query = query.Where(ut => ut.CreatedUtc >= startDate.Value);

            if (endDate.HasValue)
                query = query.Where(ut => ut.CreatedUtc <= endDate.Value);

            var tasks = await query.ToListAsync();

            var totalTasks = tasks.Count;
            var completedTasks = tasks.Count(t => t.Status == UserTaskStatus.Done);
            var inProgressTasks = tasks.Count(t => t.Status == UserTaskStatus.InProgress);
            var overdueTasks = tasks.Count(t => t.DueDate.HasValue && t.DueDate.Value < DateTime.UtcNow && t.Status != UserTaskStatus.Done);

            var totalEstimatedMinutes = tasks.Sum(t => t.EstimatedMinutes);
            var totalActualMinutes = tasks.Sum(t => t.ActualMinutes);

            var completionRate = totalTasks > 0 ? (double)completedTasks / totalTasks * 100 : 0;
            var timeAccuracy = totalEstimatedMinutes > 0 ? (double)totalActualMinutes / totalEstimatedMinutes * 100 : 0;

            return new TaskAnalytics(
                totalTasks,
                completedTasks,
                inProgressTasks,
                overdueTasks,
                Math.Round(completionRate, 2),
                totalEstimatedMinutes,
                totalActualMinutes,
                Math.Round(timeAccuracy, 2)
            );
        }

        public async Task<List<TaskStatusCount>> GetTaskStatusCountsAsync(string userId)
        {
            return await _context.UserTasks
                .Where(ut => ut.UserId == userId)
                .GroupBy(ut => ut.Status)
                .Select(g => new TaskStatusCount(g.Key, g.Count()))
                .ToListAsync();
        }

        public async Task<List<TaskPriorityCount>> GetTaskPriorityCountsAsync(string userId)
        {
            return await _context.UserTasks
                .Where(ut => ut.UserId == userId)
                .GroupBy(ut => ut.Priority)
                .Select(g => new TaskPriorityCount(g.Key, g.Count()))
                .ToListAsync();
        }

        public async Task<List<CategoryTaskCount>> GetCategoryTaskCountsAsync(string userId)
        {
            return await _context.UserTasks
                .Where(ut => ut.UserId == userId && ut.CategoryId != null)
                .GroupBy(ut => ut.CategoryId)
                .Select(g => new CategoryTaskCount(g.Key!, g.Count()))
                .ToListAsync();
        }
    }

    // Request/Response models
    public record CreateTaskRequest(
        string Title,
        string? Description = null,
        UserTaskStatus? Status = null,
        TaskPriority? Priority = null,
        DateTime? DueDate = null,
        int? EstimatedMinutes = null,
        string? CategoryId = null,
        string? Tags = null,
        bool? IsAIGenerated = null,
        string? AIGenerationPrompt = null
    );

    public record UpdateTaskRequest(
        string? Title = null,
        string? Description = null,
        UserTaskStatus? Status = null,
        TaskPriority? Priority = null,
        DateTime? DueDate = null,
        int? EstimatedMinutes = null,
        string? CategoryId = null,
        string? Tags = null
    );

    public record CreateCategoryRequest(
        string Name,
        string? Color = null,
        string? Description = null
    );

    public record UpdateCategoryRequest(
        string? Name = null,
        string? Color = null,
        string? Description = null
    );

    // Analytics models
    public record TaskAnalytics(
        int TotalTasks,
        int CompletedTasks,
        int InProgressTasks,
        int OverdueTasks,
        double CompletionRate,
        int TotalEstimatedMinutes,
        int TotalActualMinutes,
        double TimeAccuracy
    );

    public record TaskStatusCount(
        UserTaskStatus Status,
        int Count
    );

    public record TaskPriorityCount(
        TaskPriority Priority,
        int Count
    );

    public record CategoryTaskCount(
        string CategoryId,
        int Count
    );
}
