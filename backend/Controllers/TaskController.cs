using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using PersonalAssistantAPI.Services;
using PersonalAssistantAPI.Models;
using System.Security.Claims;

namespace PersonalAssistantAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class TaskController : ControllerBase
    {
        private readonly ITaskService _taskService;
        private readonly IAITaskService _aiTaskService;
        private readonly ILogger<TaskController> _logger;

        public TaskController(ITaskService taskService, IAITaskService aiTaskService, ILogger<TaskController> logger)
        {
            _taskService = taskService;
            _aiTaskService = aiTaskService;
            _logger = logger;
        }

        // Task CRUD operations
        [HttpPost]
        public async Task<IActionResult> CreateTask([FromBody] CreateTaskRequest request)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
            if (string.IsNullOrEmpty(userId))
            {
                return Unauthorized();
            }

            _logger.LogInformation("CreateTask called: Title={Title}, Priority={Priority}, UserId={UserId}", request.Title, request.Priority, userId);

            try
            {
                var task = await _taskService.CreateTaskAsync(userId, request);
                _logger.LogInformation("Task created: Id={Id}", task.Id);
                return CreatedAtAction(nameof(GetTask), new { taskId = task.Id }, task);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "CreateTask failed");
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpGet("{taskId}")]
        public async Task<IActionResult> GetTask(string taskId)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
            if (string.IsNullOrEmpty(userId))
            {
                return Unauthorized();
            }

            var task = await _taskService.GetTaskAsync(userId, taskId);
            if (task == null)
            {
                return NotFound();
            }

            return Ok(task);
        }

        [HttpGet]
        public async Task<IActionResult> GetTasks([FromQuery] UserTaskStatus? status, [FromQuery] string? categoryId)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
            if (string.IsNullOrEmpty(userId))
            {
                return Unauthorized();
            }

            var tasks = await _taskService.GetUserTasksAsync(userId, status, categoryId);
            return Ok(tasks);
        }

        [HttpPut("{taskId}")]
        public async Task<IActionResult> UpdateTask(string taskId, [FromBody] UpdateTaskRequest request)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
            if (string.IsNullOrEmpty(userId))
            {
                return Unauthorized();
            }

            try
            {
                var task = await _taskService.UpdateTaskAsync(userId, taskId, request);
                return Ok(task);
            }
            catch (InvalidOperationException ex)
            {
                return NotFound(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpDelete("{taskId}")]
        public async Task<IActionResult> DeleteTask(string taskId)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
            if (string.IsNullOrEmpty(userId))
            {
                return Unauthorized();
            }

            var success = await _taskService.DeleteTaskAsync(userId, taskId);
            if (!success)
            {
                return NotFound();
            }

            return Ok(new { message = "Task deleted successfully" });
        }

        [HttpGet("deleted")]
        public async Task<IActionResult> GetDeletedTasks()
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
            if (string.IsNullOrEmpty(userId)) return Unauthorized();
            var tasks = await _taskService.GetDeletedTasksAsync(userId);
            return Ok(tasks);
        }

        [HttpPost("{taskId}/restore")]
        public async Task<IActionResult> RestoreTask(string taskId)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
            if (string.IsNullOrEmpty(userId)) return Unauthorized();
            var ok = await _taskService.RestoreTaskAsync(userId, taskId);
            if (!ok) return NotFound();
            return Ok(new { message = "Task restored" });
        }

        [HttpPatch("{taskId}/status")]
        public async Task<IActionResult> UpdateTaskStatus(string taskId, [FromBody] UpdateTaskStatusRequest request)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
            if (string.IsNullOrEmpty(userId))
            {
                return Unauthorized();
            }

            try
            {
                var task = await _taskService.UpdateTaskStatusAsync(userId, taskId, request.Status);
                return Ok(task);
            }
            catch (InvalidOperationException ex)
            {
                return NotFound(new { message = ex.Message });
            }
        }

        [HttpPatch("{taskId}/time")]
        public async Task<IActionResult> UpdateTaskTime(string taskId, [FromBody] UpdateTaskTimeRequest request)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
            if (string.IsNullOrEmpty(userId))
            {
                return Unauthorized();
            }

            try
            {
                var task = await _taskService.UpdateTaskTimeAsync(userId, taskId, request.ActualMinutes);
                return Ok(task);
            }
            catch (InvalidOperationException ex)
            {
                return NotFound(new { message = ex.Message });
            }
        }

        // Category operations
        [HttpPost("categories")]
        public async Task<IActionResult> CreateCategory([FromBody] CreateCategoryRequest request)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
            if (string.IsNullOrEmpty(userId))
            {
                return Unauthorized();
            }

            try
            {
                var category = await _taskService.CreateCategoryAsync(userId, request);
                return CreatedAtAction(nameof(GetCategory), new { categoryId = category.Id }, category);
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpGet("categories/{categoryId}")]
        public async Task<IActionResult> GetCategory(string categoryId)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
            if (string.IsNullOrEmpty(userId))
            {
                return Unauthorized();
            }

            var category = await _taskService.GetCategoryAsync(userId, categoryId);
            if (category == null)
            {
                return NotFound();
            }

            return Ok(category);
        }

        [HttpGet("categories")]
        public async Task<IActionResult> GetCategories()
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
            if (string.IsNullOrEmpty(userId))
            {
                return Unauthorized();
            }

            var categories = await _taskService.GetUserCategoriesAsync(userId);
            return Ok(categories);
        }

        [HttpPut("categories/{categoryId}")]
        public async Task<IActionResult> UpdateCategory(string categoryId, [FromBody] UpdateCategoryRequest request)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
            if (string.IsNullOrEmpty(userId))
            {
                return Unauthorized();
            }

            try
            {
                var category = await _taskService.UpdateCategoryAsync(userId, categoryId, request);
                return Ok(category);
            }
            catch (InvalidOperationException ex)
            {
                return NotFound(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpDelete("categories/{categoryId}")]
        public async Task<IActionResult> DeleteCategory(string categoryId)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
            if (string.IsNullOrEmpty(userId))
            {
                return Unauthorized();
            }

            var success = await _taskService.DeleteCategoryAsync(userId, categoryId);
            if (!success)
            {
                return NotFound();
            }

            return Ok(new { message = "Category deleted successfully" });
        }

        // AI-powered features
        [HttpPost("ai/generate")]
        public async Task<IActionResult> GenerateTasksFromPrompt([FromBody] GenerateTasksRequest request)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
            if (string.IsNullOrEmpty(userId))
            {
                return Unauthorized();
            }

            var response = await _aiTaskService.GenerateTasksFromPromptAsync(request.Prompt, userId);
            return Ok(response);
        }

        [HttpPost("ai/suggestions")]
        public async Task<IActionResult> GetTaskSuggestions([FromBody] GetSuggestionsRequest request)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
            if (string.IsNullOrEmpty(userId))
            {
                return Unauthorized();
            }

            var suggestions = await _aiTaskService.GetTaskSuggestionsAsync(userId, request.Context);
            return Ok(suggestions);
        }

        [HttpPost("ai/optimize")]
        public async Task<IActionResult> OptimizeTaskDescription([FromBody] OptimizeTaskRequest request)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
            if (string.IsNullOrEmpty(userId))
            {
                return Unauthorized();
            }

            var optimizedDescription = await _aiTaskService.OptimizeTaskDescriptionAsync(request.Description);
            return Ok(new { optimizedDescription });
        }

        [HttpPost("ai/breakdown")]
        public async Task<IActionResult> BreakDownTask([FromBody] BreakDownTaskRequest request)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
            if (string.IsNullOrEmpty(userId))
            {
                return Unauthorized();
            }

            var breakdown = await _aiTaskService.BreakDownTaskAsync(request.Title, request.Description);
            return Ok(breakdown);
        }

        // Analytics
        [HttpGet("analytics")]
        public async Task<IActionResult> GetTaskAnalytics([FromQuery] DateTime? startDate, [FromQuery] DateTime? endDate)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
            if (string.IsNullOrEmpty(userId))
            {
                return Unauthorized();
            }

            var analytics = await _taskService.GetTaskAnalyticsAsync(userId, startDate, endDate);
            return Ok(analytics);
        }

        [HttpGet("analytics/status-counts")]
        public async Task<IActionResult> GetTaskStatusCounts()
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
            if (string.IsNullOrEmpty(userId))
            {
                return Unauthorized();
            }

            var statusCounts = await _taskService.GetTaskStatusCountsAsync(userId);
            return Ok(statusCounts);
        }

        [HttpGet("analytics/priority-counts")]
        public async Task<IActionResult> GetTaskPriorityCounts()
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
            if (string.IsNullOrEmpty(userId))
            {
                return Unauthorized();
            }

            var priorityCounts = await _taskService.GetTaskPriorityCountsAsync(userId);
            return Ok(priorityCounts);
        }

        [HttpGet("analytics/category-counts")]
        public async Task<IActionResult> GetCategoryTaskCounts()
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
            if (string.IsNullOrEmpty(userId))
            {
                return Unauthorized();
            }

            var categoryCounts = await _taskService.GetCategoryTaskCountsAsync(userId);
            return Ok(categoryCounts);
        }
    }

    // Request models
    public record UpdateTaskStatusRequest(UserTaskStatus Status);
    public record UpdateTaskTimeRequest(int ActualMinutes);
    public record GenerateTasksRequest(string Prompt);
    public record GetSuggestionsRequest(string Context);
    public record OptimizeTaskRequest(string Description);
    public record BreakDownTaskRequest(string Title, string Description);
}
