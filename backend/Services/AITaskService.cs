using System.Text;
using System.Text.Json;

namespace PersonalAssistantAPI.Services
{
    public interface IAITaskService
    {
        Task<AITaskGenerationResponse> GenerateTasksFromPromptAsync(string prompt, string userId);
        Task<List<AITaskSuggestion>> GetTaskSuggestionsAsync(string userId, string context);
        Task<string> OptimizeTaskDescriptionAsync(string taskDescription);
        Task<AITaskBreakdown> BreakDownTaskAsync(string taskTitle, string taskDescription);
    }

    public class AITaskService : IAITaskService
    {
        private readonly HttpClient _httpClient;
        private readonly ILogger<AITaskService> _logger;
        private readonly string _apiKey;
        private readonly string _model;

        public AITaskService(HttpClient httpClient, IConfiguration configuration, ILogger<AITaskService> logger)
        {
            _httpClient = httpClient;
            _logger = logger;
            _apiKey = configuration["OpenRouter:ApiKey"] ?? throw new InvalidOperationException("OpenRouter API key not configured");
            _model = configuration["OpenRouter:Model"] ?? "openai/gpt-3.5-turbo";

            _httpClient.BaseAddress = new Uri("https://openrouter.ai/api/v1/");
            _httpClient.DefaultRequestHeaders.Add("Authorization", $"Bearer {_apiKey}");
            _httpClient.DefaultRequestHeaders.Add("HTTP-Referer", "http://localhost:5173");
            _httpClient.DefaultRequestHeaders.Add("X-Title", "AI Personal Assistant");
        }

        public async Task<AITaskGenerationResponse> GenerateTasksFromPromptAsync(string prompt, string userId)
        {
            try
            {
                var systemMessage = @"You are a productivity expert. Break down the user's goal into actionable tasks.

IMPORTANT: Your ENTIRE response must be ONLY a valid JSON array. No prose, no markdown, no explanation — just the JSON array.

Output format (strict):
[
  {
    ""title"": ""Task title here"",
    ""description"": ""What to do"",
    ""estimatedMinutes"": 30,
    ""priority"": ""High"",
    ""category"": ""Work"",
    ""tags"": ""tag1,tag2""
  }
]

Priority must be exactly one of: Low, Medium, High, Urgent
Generate 3-6 tasks. Return ONLY the JSON array, nothing else.";

                var messages = new List<object>
                {
                    new { role = "system", content = systemMessage },
                    new { role = "user", content = prompt }
                };

                var requestBody = new
                {
                    model = _model,
                    messages = messages,
                    max_tokens = 1000,
                    temperature = 0.7
                };

                var json = JsonSerializer.Serialize(requestBody);
                var content = new StringContent(json, Encoding.UTF8, "application/json");

                var response = await _httpClient.PostAsync("chat/completions", content);
                
                if (response.IsSuccessStatusCode)
                {
                    var responseContent = await response.Content.ReadAsStringAsync();
                    var responseObject = JsonSerializer.Deserialize<OpenRouterResponse>(responseContent);
                    var aiContent = responseObject?.Choices?.FirstOrDefault()?.Message?.Content ?? "";
                    _logger.LogInformation("AITaskService raw content: {Content}", aiContent[..Math.Min(500, aiContent.Length)]);

                    // Normalize common formatting (e.g., ```json ... ```)
                    var normalized = aiContent.Trim();
                    if (normalized.StartsWith("```"))
                    {
                        var firstNewline = normalized.IndexOf('\n');
                        if (firstNewline >= 0)
                        {
                            normalized = normalized.Substring(firstNewline + 1);
                        }
                        var fenceIndex = normalized.LastIndexOf("```", StringComparison.Ordinal);
                        if (fenceIndex > 0)
                        {
                            normalized = normalized.Substring(0, fenceIndex).Trim();
                        }
                    }

                    // First, try direct, case-insensitive deserialization (array or wrapper object)
                    var options = new JsonSerializerOptions { PropertyNameCaseInsensitive = true };
                    List<AIGeneratedTask>? tasks = null;
                    try
                    {
                        tasks = JsonSerializer.Deserialize<List<AIGeneratedTask>>(normalized, options);
                    }
                    catch { /* ignore */ }
                    if (tasks == null)
                    {
                        try
                        {
                            var wrapper = JsonSerializer.Deserialize<WrapperTasks>(normalized, options);
                            if (wrapper?.Tasks != null)
                            {
                                tasks = wrapper.Tasks;
                            }
                        }
                        catch { /* ignore */ }
                    }

                    // If deserialized but missing key fields, or null result, attempt heuristic parse
                    if (tasks == null || tasks.Any(t => string.IsNullOrWhiteSpace(t.Title)))
                    {
                        tasks = AITaskParsing.ParseTasksLenient(normalized);
                    }

                    return new AITaskGenerationResponse(
                        tasks.Count > 0,
                        tasks,
                        tasks.Count > 0 ? "Tasks generated successfully" : "Failed to parse AI response. Please try again."
                    );
                }
                else
                {
                    var errorBody = await response.Content.ReadAsStringAsync();
                    _logger.LogError("AITaskService generate error {StatusCode}: {Body}", (int)response.StatusCode, errorBody);
                    return new AITaskGenerationResponse(
                        false,
                        new List<AIGeneratedTask>(),
                        $"AI service error ({(int)response.StatusCode}): {errorBody}"
                    );
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "AITaskService GenerateTasksFromPromptAsync threw");
                return new AITaskGenerationResponse(
                    false,
                    new List<AIGeneratedTask>(),
                    $"Error generating tasks: {ex.Message}"
                );
            }
        }

        public async Task<List<AITaskSuggestion>> GetTaskSuggestionsAsync(string userId, string context)
        {
            try
            {
                var systemMessage = @"You are a productivity expert. Based on the user's context and current situation, 
                suggest 3-5 relevant tasks that would be helpful to work on. Consider:
                - Time of day and typical productivity patterns
                - Common productivity blockers
                - Quick wins that can boost motivation
                - Important but often overlooked tasks
                
                Return suggestions as JSON with fields:
                - title: string
                - description: string
                - reason: string (why this task is suggested)
                - estimatedMinutes: number
                - priority: string";

                var messages = new List<object>
                {
                    new { role = "system", content = systemMessage },
                    new { role = "user", content = $"Context: {context}. Suggest some helpful tasks." }
                };

                var requestBody = new
                {
                    model = _model,
                    messages = messages,
                    max_tokens = 800,
                    temperature = 0.8
                };

                var json = JsonSerializer.Serialize(requestBody);
                var content = new StringContent(json, Encoding.UTF8, "application/json");

                var response = await _httpClient.PostAsync("chat/completions", content);
                
                if (response.IsSuccessStatusCode)
                {
                    var responseContent = await response.Content.ReadAsStringAsync();
                    var responseObject = JsonSerializer.Deserialize<OpenRouterResponse>(responseContent);
                    var aiContent = responseObject?.Choices?.FirstOrDefault()?.Message?.Content ?? "";
                    
                    try
                    {
                        var suggestions = JsonSerializer.Deserialize<List<AITaskSuggestion>>(aiContent);
                        return suggestions ?? new List<AITaskSuggestion>();
                    }
                    catch (JsonException)
                    {
                        return new List<AITaskSuggestion>();
                    }
                }
                
                return new List<AITaskSuggestion>();
            }
            catch (Exception)
            {
                return new List<AITaskSuggestion>();
            }
        }

        public async Task<string> OptimizeTaskDescriptionAsync(string taskDescription)
        {
            try
            {
                var systemMessage = @"You are a task optimization expert. Take the given task description and make it:
                - More specific and actionable
                - Clear about what success looks like
                - Easier to track progress
                - More motivating to complete
                
                Return only the optimized description, no additional text.";

                var messages = new List<object>
                {
                    new { role = "system", content = systemMessage },
                    new { role = "user", content = taskDescription }
                };

                var requestBody = new
                {
                    model = _model,
                    messages = messages,
                    max_tokens = 300,
                    temperature = 0.7
                };

                var json = JsonSerializer.Serialize(requestBody);
                var content = new StringContent(json, Encoding.UTF8, "application/json");

                var response = await _httpClient.PostAsync("chat/completions", content);
                
                if (response.IsSuccessStatusCode)
                {
                    var responseContent = await response.Content.ReadAsStringAsync();
                    var responseObject = JsonSerializer.Deserialize<OpenRouterResponse>(responseContent);
                    return responseObject?.Choices?.FirstOrDefault()?.Message?.Content ?? taskDescription;
                }
                
                return taskDescription;
            }
            catch (Exception)
            {
                return taskDescription;
            }
        }

        public async Task<AITaskBreakdown> BreakDownTaskAsync(string taskTitle, string taskDescription)
        {
            try
            {
                var systemMessage = @"You are a project management expert. Break down the given task into smaller, manageable subtasks.
                Each subtask should be:
                - Specific and actionable
                - Take 15-60 minutes to complete
                - Have a clear completion criteria
                
                Return as JSON with fields:
                - subtasks: array of objects with title, description, estimatedMinutes
                - totalEstimatedMinutes: sum of all subtask times
                - suggestedOrder: array of subtask indices in recommended order";

                var messages = new List<object>
                {
                    new { role = "system", content = systemMessage },
                    new { role = "user", content = $"Task: {taskTitle}\nDescription: {taskDescription}" }
                };

                var requestBody = new
                {
                    model = _model,
                    messages = messages,
                    max_tokens = 600,
                    temperature = 0.7
                };

                var json = JsonSerializer.Serialize(requestBody);
                var content = new StringContent(json, Encoding.UTF8, "application/json");

                var response = await _httpClient.PostAsync("chat/completions", content);
                
                if (response.IsSuccessStatusCode)
                {
                    var responseContent = await response.Content.ReadAsStringAsync();
                    var responseObject = JsonSerializer.Deserialize<OpenRouterResponse>(responseContent);
                    var aiContent = responseObject?.Choices?.FirstOrDefault()?.Message?.Content ?? "";
                    
                    try
                    {
                        var breakdown = JsonSerializer.Deserialize<AITaskBreakdown>(aiContent);
                        return breakdown ?? new AITaskBreakdown(
                            new List<AISubtask>(),
                            0,
                            new List<int>()
                        );
                    }
                    catch (JsonException)
                    {
                        return new AITaskBreakdown(
                            new List<AISubtask>(),
                            0,
                            new List<int>()
                        );
                    }
                }
                
                return new AITaskBreakdown(
                    new List<AISubtask>(),
                    0,
                    new List<int>()
                );
            }
            catch (Exception)
            {
                return new AITaskBreakdown(
                    new List<AISubtask>(),
                    0,
                    new List<int>()
                );
            }
        }

        private class OpenRouterResponse
        {
            [System.Text.Json.Serialization.JsonPropertyName("choices")]
            public List<Choice> Choices { get; set; } = new();
        }

    // Some providers return { tasks: [...] }
    private class WrapperTasks
    {
        [System.Text.Json.Serialization.JsonPropertyName("tasks")]
        public List<AIGeneratedTask>? Tasks { get; set; }
    }

        private class Choice
        {
            [System.Text.Json.Serialization.JsonPropertyName("message")]
            public Message Message { get; set; } = new();
        }

        private class Message
        {
            [System.Text.Json.Serialization.JsonPropertyName("content")]
            public string Content { get; set; } = string.Empty;
        }
    }

    internal static class AITaskParsing
    {
        public static List<AIGeneratedTask> ParseTasksLenient(string content)
        {
            var results = new List<AIGeneratedTask>();
            try
            {
                // Try to find a JSON array in the text
                var start = content.IndexOf('[');
                var end = content.LastIndexOf(']');
                if (start >= 0 && end > start)
                {
                    var jsonArray = content.Substring(start, end - start + 1);
                    var options = new JsonSerializerOptions { PropertyNameCaseInsensitive = true };
                    var tasks = JsonSerializer.Deserialize<List<AIGeneratedTask>>(jsonArray, options);
                    if (tasks != null)
                    {
                        foreach (var t in tasks)
                        {
                            results.Add(Normalize(t));
                        }
                        return results;
                    }
                }
            }
            catch
            {
                // fall through
            }

            // Fallback: return empty list
            return results;
        }

        private static AIGeneratedTask Normalize(AIGeneratedTask t)
        {
            var title = string.IsNullOrWhiteSpace(t.Title) ? "AI Task" : t.Title.Trim();
            var description = t.Description ?? string.Empty;
            var estimated = t.EstimatedMinutes < 0 ? 0 : t.EstimatedMinutes;
            var priority = string.IsNullOrWhiteSpace(t.Priority) ? "Medium" : t.Priority;
            var category = string.IsNullOrWhiteSpace(t.Category) ? "General" : t.Category;
            var tags = t.Tags ?? string.Empty;
            return new AIGeneratedTask(title, description, estimated, priority, category, tags);
        }
    }

    // (removed shim)

    // Response models
    public record AITaskGenerationResponse(
        bool Success,
        List<AIGeneratedTask> Tasks,
        string Message
    );

    public record AIGeneratedTask(
        string Title,
        string Description,
        int EstimatedMinutes,
        string Priority,
        string Category,
        string Tags
    );

    public record AITaskSuggestion(
        string Title,
        string Description,
        string Reason,
        int EstimatedMinutes,
        string Priority
    );

    public record AITaskBreakdown(
        List<AISubtask> Subtasks,
        int TotalEstimatedMinutes,
        List<int> SuggestedOrder
    );

    public record AISubtask(
        string Title,
        string Description,
        int EstimatedMinutes
    );
}
