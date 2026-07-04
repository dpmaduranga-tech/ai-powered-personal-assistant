namespace PersonalAssistantAPI.Services
{
    public class JwtSettings
    {
        public string? Secret { get; set; }
        public string Issuer { get; set; } = "PersonalAssistantAPI";
        public string Audience { get; set; } = "PersonalAssistantClient";
        public int ExpiryMinutes { get; set; } = 60;
    }
}


