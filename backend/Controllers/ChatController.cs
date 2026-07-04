using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using PersonalAssistantAPI.Models;
using PersonalAssistantAPI.Services;
using System.Security.Claims;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace PersonalAssistantAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class ChatController : ControllerBase
    {
        private readonly IChatService _chatService;
        private readonly IOpenRouterService _openAIService;
        private readonly ITaskService _taskService;

        private static readonly Regex TaskCreateRegex = new(
            @"\[TASK_CREATE:\s*(\{[\s\S]*?\})\s*\]",
            RegexOptions.Compiled);

        private readonly ILogger<ChatController> _logger;

        public ChatController(IChatService chatService, IOpenRouterService openAIService, ITaskService taskService, ILogger<ChatController> logger)
        {
            _chatService = chatService;
            _openAIService = openAIService;
            _taskService = taskService;
            _logger = logger;
        }

        private async Task<(string cleanText, List<UserTask> createdTasks)> ParseAndCreateTasksAsync(
            string userId, string aiResponse, string originalUserMessage)
        {
            var createdTasks = new List<UserTask>();
            var matches = TaskCreateRegex.Matches(aiResponse);

            _logger.LogInformation("ParseAndCreateTasks: response length={Len}, matches={Count}, preview={Preview}",
                aiResponse.Length, matches.Count, aiResponse[..Math.Min(200, aiResponse.Length)]);

            foreach (Match match in matches)
            {
                try
                {
                    var json = match.Groups[1].Value;
                    _logger.LogInformation("Parsing task JSON: {Json}", json);

                    var data = JsonSerializer.Deserialize<TaskCreateData>(json,
                        new JsonSerializerOptions { PropertyNameCaseInsensitive = true });

                    if (data?.Title is null) continue;

                    var priority = data.Priority?.ToLowerInvariant() switch
                    {
                        "low" => TaskPriority.Low,
                        "high" => TaskPriority.High,
                        "urgent" => TaskPriority.Urgent,
                        _ => TaskPriority.Medium
                    };

                    var task = await _taskService.CreateTaskAsync(userId, new CreateTaskRequest(
                        Title: data.Title,
                        Description: data.Description,
                        Priority: priority,
                        IsAIGenerated: true,
                        AIGenerationPrompt: originalUserMessage
                    ));

                    _logger.LogInformation("Task created from chat: {Id} '{Title}'", task.Id, task.Title);
                    createdTasks.Add(task);
                }
                catch (Exception ex) { _logger.LogError(ex, "Failed to create task from marker"); }
            }

            var cleanText = TaskCreateRegex.Replace(aiResponse, "").Trim();
            return (cleanText, createdTasks);
        }

        private record TaskCreateData(string? Title, string? Description, string? Priority);


        public record StartConversationRequest(string Title);
        public record SendMessageRequest(string ConversationId, string Message);
        public record CreateConversationRequest(string Title);

        [HttpPost("conversations")]
        public async Task<IActionResult> CreateConversation([FromBody] CreateConversationRequest request)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
            if (string.IsNullOrEmpty(userId))
            {
                return Unauthorized();
            }

            var conversation = await _chatService.CreateConversationAsync(userId, request.Title);
            return Ok(conversation);
        }

        [HttpGet("conversations")]
        public async Task<IActionResult> GetConversations()
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
            if (string.IsNullOrEmpty(userId))
            {
                return Unauthorized();
            }

            var conversations = await _chatService.GetUserConversationsAsync(userId);
            return Ok(conversations);
        }

        [HttpGet("conversations/{conversationId}/messages")]
        public async Task<IActionResult> GetConversationMessages(string conversationId)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
            if (string.IsNullOrEmpty(userId))
            {
                return Unauthorized();
            }

            var conversation = await _chatService.GetConversationAsync(userId, conversationId);
            if (conversation == null)
            {
                return NotFound();
            }

            var messages = await _chatService.GetConversationMessagesAsync(userId, conversationId);
            return Ok(messages);
        }

        [HttpPost("conversations/{conversationId}/messages")]
        public async Task<IActionResult> SendMessage(string conversationId, [FromBody] SendMessageRequest request)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
            if (string.IsNullOrEmpty(userId))
            {
                return Unauthorized();
            }

            var conversation = await _chatService.GetConversationAsync(userId, conversationId);
            if (conversation == null)
            {
                return NotFound();
            }

            // Add user message
            var userMessage = await _chatService.AddMessageAsync(userId, conversationId, request.Message, true);

            // Get conversation context for AI
            var context = await _chatService.GetConversationContextAsync(conversationId);

            // Get AI response
            var rawAiResponse = await _openAIService.GetChatResponseAsync(request.Message, context);

            // Parse task creation blocks and create real tasks
            var (cleanResponse, createdTasks) = await ParseAndCreateTasksAsync(userId, rawAiResponse, request.Message);

            // Add AI response (without the task markers)
            var aiMessage = await _chatService.AddMessageAsync(userId, conversationId, cleanResponse, false);

            return Ok(new
            {
                userMessage,
                aiMessage,
                createdTasks
            });
        }

        [HttpPost("conversations/{conversationId}/start")]
        public async Task<IActionResult> StartConversation(string conversationId, [FromBody] StartConversationRequest request)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
            if (string.IsNullOrEmpty(userId))
            {
                return Unauthorized();
            }

            var conversation = await _chatService.GetConversationAsync(userId, conversationId);
            if (conversation == null)
            {
                return NotFound();
            }

            // Get AI response for the conversation start
            var aiResponse = await _openAIService.GetChatResponseAsync(request.Title);

            // Add AI welcome message
            var aiMessage = await _chatService.AddMessageAsync(userId, conversationId, aiResponse, false);

            return Ok(aiMessage);
        }

        [HttpDelete("conversations/{conversationId}")]
        public async Task<IActionResult> DeleteConversation(string conversationId)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
            if (string.IsNullOrEmpty(userId))
            {
                return Unauthorized();
            }

            var success = await _chatService.DeleteConversationAsync(userId, conversationId);
            if (!success)
            {
                return NotFound();
            }

            return Ok(new { message = "Conversation deleted successfully" });
        }
    }
}
