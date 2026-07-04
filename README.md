# AI-Powered Personal Assistant

A full-stack personal productivity web application with AI chat, task management, and real-time updates. Built with .NET 9 and React 19.

---

## Prerequisites

- [.NET 9 SDK](https://dotnet.microsoft.com/download)
- [Node.js 18+](https://nodejs.org/) and npm
- [Docker Desktop](https://www.docker.com/products/docker-desktop/)
- An [OpenRouter API key](https://openrouter.ai/keys)

---

## Setup

### 1. Start the database

```bash
docker-compose up -d
```

This starts a PostgreSQL 16 container on port `5432` with:
- **Database**: `personal_assistant`
- **Username**: `postgres`
- **Password**: `postgres`

Data is persisted in the `db_data` Docker volume.

---

### 2. Configure the backend

Open `backend/appsettings.json` and replace the OpenRouter API key:

```json
{
  "OpenRouter": {
    "ApiKey": "sk-or-your-key-here",
    "Model": "openai/gpt-3.5-turbo"
  }
}
```

The `Model` field accepts any model ID available on OpenRouter (e.g. `anthropic/claude-3-haiku`, `meta-llama/llama-3.1-8b-instruct:free`). Browse the full list at [openrouter.ai/models](https://openrouter.ai/models).

> **Recommended for local development** — create a `backend/.env` file instead of editing `appsettings.json`:
> ```env
> ConnectionStrings__DefaultConnection=Host=localhost;Port=5432;Database=personal_assistant;Username=postgres;Password=postgres
> Jwt__Secret=your-secret-key-here
> OpenRouter__ApiKey=sk-or-your-key-here
> OpenRouter__Model=openai/gpt-3.5-turbo
> ```

---

### 3. Run the backend

```bash
cd backend
dotnet run
```

On first run, the API automatically:
1. Applies all pending EF Core database migrations
2. Seeds a default admin account

The API is available at **`http://localhost:5083`**.

**Default admin credentials** (seeded automatically):
- Email: `admin@assistant.local`
- Password: `Admin@12345`

---

### 4. Run the frontend

In a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

The app is available at **`http://localhost:5173`**.
