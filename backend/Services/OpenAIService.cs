using System.Text;
using System.Text.Json;

namespace PersonalAssistantAPI.Services
{
    public interface IOpenRouterService
    {
        Task<string> GetChatResponseAsync(string userMessage, string? conversationContext = null);
    }

    public class OpenRouterService : IOpenRouterService
    {
        private readonly HttpClient _httpClient;
        private readonly IConfiguration _configuration;
        private readonly ILogger<OpenRouterService> _logger;
        private readonly string _apiKey;
        private readonly string _model;

        public OpenRouterService(HttpClient httpClient, IConfiguration configuration, ILogger<OpenRouterService> logger)
        {
            _logger = logger;
            _httpClient = httpClient;
            _configuration = configuration;
            _apiKey = _configuration["OpenRouter:ApiKey"] ?? throw new InvalidOperationException("OpenRouter API key not configured");
            _model = _configuration["OpenRouter:Model"] ?? "openai/gpt-3.5-turbo";

            _httpClient.BaseAddress = new Uri("https://openrouter.ai/api/v1/");
            _httpClient.DefaultRequestHeaders.Add("Authorization", $"Bearer {_apiKey}");
            _httpClient.DefaultRequestHeaders.Add("HTTP-Referer", "http://localhost:5173");
            _httpClient.DefaultRequestHeaders.Add("X-Title", "AI Personal Assistant");
        }

        public async Task<string> GetChatResponseAsync(string userMessage, string? conversationContext = null)
        {
            try
            {
                var messages = new List<object>();
                
                // Add system message
                messages.Add(new
                {
                    role = "system",
                    content = """
                        You are a helpful personal assistant integrated with a task management system (Kanban board with To Do, In Progress, Review, and Done columns).
                        You CAN create tasks directly in the user's task board — do not say you cannot.

                        When the user asks you to create a task, or when creating one would be helpful, embed a task block in your response using this exact format (no spaces inside the brackets):
                        [TASK_CREATE:{"title":"Task Title","description":"Optional description","priority":"Medium"}]

                        Priority must be exactly one of: "Low", "Medium", "High", "Urgent"
                        You may include multiple [TASK_CREATE:...] blocks in one response.
                        After the block, confirm to the user what was created in plain language.

                        Be concise, friendly, and helpful. Focus on productivity, task management, and general assistance.
                        """
                });

                // Add conversation context if available
                if (!string.IsNullOrEmpty(conversationContext))
                {
                    messages.Add(new
                    {
                        role = "assistant",
                        content = conversationContext
                    });
                }

                // Add user message
                messages.Add(new
                {
                    role = "user",
                    content = userMessage
                });

                var requestBody = new
                {
                    model = _model,
                    messages = messages,
                    max_tokens = 500,
                    temperature = 0.7
                };

                var json = JsonSerializer.Serialize(requestBody);
                var content = new StringContent(json, Encoding.UTF8, "application/json");

                var response = await _httpClient.PostAsync("chat/completions", content);
                
                if (response.IsSuccessStatusCode)
                {
                    var responseContent = await response.Content.ReadAsStringAsync();
                    var responseObject = JsonSerializer.Deserialize<OpenRouterResponse>(responseContent);
                    return responseObject?.Choices?.FirstOrDefault()?.Message?.Content ?? "I'm sorry, I couldn't generate a response.";
                }
                else
                {
                    var errorBody = await response.Content.ReadAsStringAsync();
                    _logger.LogError("OpenRouter error {StatusCode}: {Body}", (int)response.StatusCode, errorBody);
                    return "I'm having trouble connecting right now. Please try again in a moment.";
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "OpenRouter request threw an exception");
                return "I'm experiencing some technical difficulties. Please try again later.";
            }
        }

        private class OpenRouterResponse
        {
            [System.Text.Json.Serialization.JsonPropertyName("choices")]
            public List<Choice> Choices { get; set; } = new();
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
}
