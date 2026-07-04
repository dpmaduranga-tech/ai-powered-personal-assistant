# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Stack

- **Backend**: .NET 10 (ASP.NET Core), EF Core + PostgreSQL, ASP.NET Core Identity, SignalR, JWT auth
- **Frontend**: React 19, Vite, TypeScript, Tailwind CSS, React Router v7, Axios, `@microsoft/signalr`
- **AI**: OpenRouter API (configurable model, defaults to `openai/gpt-3.5-turbo`)
- **Database**: PostgreSQL 16 via Docker

## Running the project

```bash
# 1. Start PostgreSQL
docker-compose up -d

# 2. Backend (auto-applies migrations and seeds admin on first run)
cd backend && dotnet run   # http://localhost:5083

# 3. Frontend (separate terminal)
cd frontend && npm install && npm run dev   # http://localhost:5173
```

Default seeded admin: `admin@assistant.local` / `Admin@12345`

## Environment / secrets

The backend loads `backend/.env` via `DotNetEnv`. Prefer this over editing `appsettings.json`:

```env
ConnectionStrings__DefaultConnection=Host=localhost;Port=5432;Database=personal_assistant;Username=postgres;Password=postgres
Jwt__Secret=your-secret-key-here
OpenRouter__ApiKey=sk-or-your-key-here
OpenRouter__Model=openai/gpt-3.5-turbo
```

## Testing

```bash
# E2E (Playwright) — auto-starts both Vite and dotnet for you
cd frontend && npm run test:e2e

# Run a single test file
cd frontend && npx playwright test tests/tasks.spec.ts

# Headed mode (see the browser)
cd frontend && npm run test:e2e:headed
```

Backend uses `ASPNETCORE_ENVIRONMENT=Testing` with an in-memory EF Core database (no Docker needed for backend unit/integration tests).

## Database migrations

```bash
# Create a new migration
cd backend && dotnet ef migrations add <MigrationName>

# Apply manually (normally automatic on startup)
cd backend && dotnet ef database update
```

## Architecture

### Backend (`backend/`)

**Request flow**: `Controllers/` → `Services/` → `Data/AppDbContext.cs`

- `Program.cs` — DI registration, JWT configuration (including SignalR token from query string), CORS (`http://localhost:5173`), migration + seed on startup
- `Controllers/` — `AuthController` (register/login/JWT), `ChatController` (conversation CRUD + AI message send), `TaskController` (CRUD, status, time, categories, AI generation, recycle bin, analytics), `ProfileController`
- `Services/OpenAIService.cs` — wraps OpenRouter for conversational chat; embeds task creation instructions in system prompt so the AI can emit `[TASK_CREATE:{...}]` blocks
- `Services/AITaskService.cs` — separate OpenRouter client for task-specific AI ops: generate tasks from a prompt (returns JSON array), suggest tasks, optimize descriptions, break down tasks into subtasks
- `Services/ChatService.cs` — persists conversations and messages, builds conversation context for the AI
- `Services/TaskService.cs` — task CRUD with soft delete (`IsDeleted` flag), category management, analytics aggregation
- `Hubs/ChatHub.cs` — SignalR hub at `/chathub`; users join groups keyed by `User_{userId}` and `Conversation_{conversationId}`
- `Models/UserTask.cs` — task status enum (Todo=0, InProgress=1, Review=2, Done=3), priority enum (Low/Medium/High/Urgent); tags stored as comma-separated string; soft-delete via `IsDeleted`/`DeletedUtc`

### Frontend (`frontend/src/`)

**Data flow**: `AuthContext` / `TaskContext` / `ChatContext` → pages → components → `lib/` API clients

- `auth/AuthContext.tsx` — JWT token stored in localStorage; exposes `token`, `user`, `isLoading`; sets axios `Authorization` header via `setAuthToken()`
- `contexts/TaskContext.tsx` — single source of truth for tasks, categories, analytics; wraps all `taskApi` calls and keeps local state in sync
- `contexts/ChatContext.tsx` — manages conversations and SignalR connection
- `lib/api.ts` — base axios instance (`http://localhost:5083/api`); all other API files import this
- `lib/signalR.ts` — SignalR connection factory; passes JWT as `access_token` query param (required by the hub)
- `components/task/` — `TaskBoard` (Kanban columns), `TaskCard`, `TaskForm`, `AITaskGenerator` (calls AI generate endpoint), `TaskAnalytics`, `RecycleBin`, `TaskSidebar`
- `components/` — `ChatInterface`, `ChatInput`, `ChatMessage`, `ConversationList`

### AI task creation from chat

When the AI chat response contains `[TASK_CREATE:{"title":"...","priority":"..."}]`, the frontend parses these blocks and calls the task creation API automatically. This is wired in `ChatController` / the chat message send flow.
