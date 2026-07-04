# Backend Architecture

## Table of Contents
1. [System Overview](#1-system-overview)
2. [Layered Architecture](#2-layered-architecture)
3. [Middleware Pipeline](#3-middleware-pipeline)
4. [Component & Dependency Map](#4-component--dependency-map)
5. [Database Schema](#5-database-schema)
6. [Authentication Flow](#6-authentication-flow)
7. [Chat & AI Task-Creation Flow](#7-chat--ai-task-creation-flow)
8. [AI Services](#8-ai-services)
9. [SignalR Real-Time Layer](#9-signalr-real-time-layer)
10. [API Reference](#10-api-reference)

---

## 1. System Overview

The backend is a single .NET 10 Web API process. It communicates with three external things: a React frontend, a PostgreSQL database, and the OpenRouter AI gateway.

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT SIDE                              │
│                                                                 │
│   ┌───────────────────────────────────────────────────────┐    │
│   │          React 19 Frontend  (localhost:5173)          │    │
│   │   Axios (REST) ─────────────────────────────────────► │    │
│   │   @microsoft/signalr (WebSocket) ───────────────────► │    │
│   └───────────────────────────────────────────────────────┘    │
└────────────────────────────┬────────────────────────────────────┘
                             │  HTTP / WebSocket
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│               .NET 10 Web API  (localhost:5083)                 │
│                                                                 │
│   ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐ │
│   │  Controllers │  │   Services   │  │   SignalR Hub        │ │
│   │  (REST API)  │  │ (Business)   │  │   /chathub           │ │
│   └──────────────┘  └──────────────┘  └──────────────────────┘ │
│   ┌──────────────────────────────────────────────────────────┐  │
│   │             EF Core  (AppDbContext)                      │  │
│   └──────────────────────────────────────────────────────────┘  │
└──────────────┬─────────────────────────┬────────────────────────┘
               │  SQL (Npgsql)           │  HTTPS (HttpClient)
               ▼                         ▼
  ┌────────────────────┐    ┌─────────────────────────────────┐
  │  PostgreSQL 16     │    │  OpenRouter API                 │
  │  (Docker :5432)    │    │  openrouter.ai/api/v1/          │
  │  personal_assistant│    │  (any LLM model)                │
  └────────────────────┘    └─────────────────────────────────┘
```

---

## 2. Layered Architecture

The codebase has four clear layers. Data flows strictly downward; no layer skips another.

```
┌──────────────────────────────────────────────────────────────────┐
│  PRESENTATION LAYER  (Controllers + SignalR Hub)                 │
│                                                                  │
│   AuthController    ChatController    TaskController             │
│   ProfileController                  /api/task/...              │
│   /api/auth/...     /api/chat/...                               │
│                              ChatHub  (/chathub)                │
└──────────────────────────────┬───────────────────────────────────┘
                               │  Calls service interfaces
┌──────────────────────────────▼───────────────────────────────────┐
│  SERVICE LAYER  (Business Logic)                                 │
│                                                                  │
│   JwtTokenService    ChatService       TaskService               │
│   AdminSeeder        OpenRouterService AITaskService             │
└──────────────────────────────┬───────────────────────────────────┘
                               │  Queries / mutations via DbContext
┌──────────────────────────────▼───────────────────────────────────┐
│  DATA LAYER  (EF Core)                                           │
│                                                                  │
│   AppDbContext  ─── DbSets: Users, Conversations,               │
│                             ChatMessages, UserTasks,             │
│                             TaskCategories                       │
└──────────────────────────────┬───────────────────────────────────┘
                               │  Npgsql
┌──────────────────────────────▼───────────────────────────────────┐
│  PERSISTENCE  (PostgreSQL 16 / In-Memory for tests)              │
└──────────────────────────────────────────────────────────────────┘
```

---

## 3. Middleware Pipeline

Every HTTP request passes through this ordered pipeline before reaching a controller action.

```
Incoming Request
      │
      ▼
┌─────────────┐
│  HTTPS      │  Redirect http → https
│  Redirect   │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│    CORS     │  Allow origin: http://localhost:5173
│             │  AllowAnyHeader, AllowAnyMethod, AllowCredentials
└──────┬──────┘
       │
       ▼
┌─────────────┐
│   Auth-     │  Validate JWT from Authorization header
│  entication │  — OR — from ?access_token query param (SignalR)
└──────┬──────┘
       │
       ▼
┌─────────────┐
│ Authori-    │  Enforce [Authorize] attribute on controllers
│  zation     │  (Auth endpoints are [AllowAnonymous])
└──────┬──────┘
       │
       ▼
┌─────────────┐
│   Route     │  MapControllers() — REST endpoints
│  Dispatch   │  MapHub<ChatHub>("/chathub") — WebSocket
└──────┬──────┘
       │
       ▼
  Controller / Hub Action
```

---

## 4. Component & Dependency Map

Shows every component and which other components it depends on.

```
┌──────────────────────────────────────────────────────────────────┐
│  CONTROLLERS                                                     │
│                                                                  │
│  ┌────────────────┐    ┌──────────────────────────────────────┐  │
│  │ AuthController │    │         ChatController               │  │
│  │                │    │                                      │  │
│  │ UserManager ◄──┘    │  IChatService ◄────────────────────┐ │  │
│  │ SignInManager        │  IOpenRouterService ◄────────────┐ │ │  │
│  │ IJwtTokenService◄──┐ │  ITaskService ◄──────────────┐  │ │ │  │
│  └────────────────┘  │ │                              │  │ │ │  │
│                       │ └──────────────────────────────│──│─┘ │  │
│  ┌────────────────┐  │                               │  │     │  │
│  │ TaskController │  │  ┌────────────────────────────▼──▼──┐  │  │
│  │                │  │  │         TaskController            │  │  │
│  │ ITaskService◄──┼──┘  │                                  │  │  │
│  │ IAITaskService◄┘      │  ITaskService                    │  │  │
│  └────────────────┘      │  IAITaskService                  │  │  │
│                           └──────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────┐
│  SERVICES                                                        │
│                                                                  │
│  ┌─────────────────────┐    ┌───────────────────────────────┐   │
│  │  JwtTokenService    │    │       ChatService             │   │
│  │  UserManager        │    │  AppDbContext                 │   │
│  │  JwtSettings        │    │  IOpenRouterService           │   │
│  └─────────────────────┘    └───────────────────────────────┘   │
│                                                                  │
│  ┌─────────────────────┐    ┌───────────────────────────────┐   │
│  │  OpenRouterService  │    │       TaskService             │   │
│  │  HttpClient         │    │  AppDbContext                 │   │
│  │  IConfiguration     │    │  IOpenRouterService           │   │
│  │  (OpenRouter:*)     │    └───────────────────────────────┘   │
│  └─────────────────────┘                                        │
│                             ┌───────────────────────────────┐   │
│  ┌─────────────────────┐    │       AITaskService           │   │
│  │  AdminSeeder        │    │  HttpClient                   │   │
│  │  UserManager        │    │  IConfiguration               │   │
│  │  RoleManager        │    │  (OpenRouter:*)               │   │
│  └─────────────────────┘    └───────────────────────────────┘   │
└──────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────┐
│  DATA LAYER                                                      │
│                                                                  │
│  AppDbContext  extends  IdentityDbContext<ApplicationUser>       │
│                                                                  │
│  DbSet<Conversation>    DbSet<ChatMessage>                       │
│  DbSet<UserTask>        DbSet<TaskCategory>                      │
│  + ASP.NET Identity tables (AspNetUsers, AspNetRoles, ...)       │
└──────────────────────────────────────────────────────────────────┘
```

---

## 5. Database Schema

Entity-relationship diagram for all custom tables (Identity tables omitted for clarity).

```
┌──────────────────────────────────────────────────────────────────┐
│  AspNetUsers  (ApplicationUser)                                  │
│  ─────────────────────────────                                   │
│  Id            string  PK                                        │
│  Email         string  UNIQUE                                    │
│  FullName      string                                            │
│  (+ standard Identity columns)                                   │
└──────────┬───────────────────────────┬───────────────────────────┘
           │ 1                         │ 1
           │ Cascade delete            │ Cascade delete
           │ N                         │ N
┌──────────▼──────────┐    ┌───────────▼──────────────────────────┐
│  Conversations      │    │  UserTasks                           │
│  ───────────────    │    │  ──────────                          │
│  Id          PK     │    │  Id               PK                 │
│  UserId      FK     │    │  UserId           FK → AspNetUsers   │
│  Title              │    │  Title                               │
│  CreatedUtc         │    │  Description                         │
│  UpdatedUtc         │    │  Status   (0=Todo 1=InProgress       │
└──────────┬──────────┘    │             2=Review 3=Done)         │
           │ 1             │  Priority (0=Low 1=Medium            │
           │ Cascade       │             2=High 3=Urgent)         │
           │ N             │  DueDate                             │
┌──────────▼──────────┐    │  EstimatedMinutes                    │
│  ChatMessages       │    │  ActualMinutes                       │
│  ────────────       │    │  Tags  (comma-separated)             │
│  Id          PK     │    │  IsAIGenerated                       │
│  Conversation       │    │  AIGenerationPrompt                  │
│    Id    FK         │    │  IsDeleted  (soft delete)            │
│  Role (user/        │    │  DeletedUtc                          │
│    assistant)       │    │  CategoryId   FK → TaskCategories    │
│  Content            │    │                    (SetNull)         │
│  CreatedUtc         │    │  CompletedUtc                        │
└─────────────────────┘    │  CreatedUtc / UpdatedUtc            │
                           └──────────────────────────────────────┘
                                        │ N
                                        │ SetNull on category delete
                                        │ 1
                           ┌────────────▼─────────────────────────┐
                           │  TaskCategories                      │
                           │  ──────────────                      │
                           │  Id          PK                      │
                           │  UserId      FK → AspNetUsers        │
                           │  Name                                │
                           │  Color  (hex, default #3B82F6)       │
                           │  Description                         │
                           └──────────────────────────────────────┘
```

**Key cascade rules:**
- Deleting a `User` hard-deletes all their `Conversations`, `ChatMessages`, `UserTasks`, and `TaskCategories`.
- Deleting a `TaskCategory` sets `CategoryId = NULL` on its tasks (they are not deleted).
- Deleting a `UserTask` is always a **soft delete** (`IsDeleted = true`) — tasks go to the recycle bin and can be restored.

---

## 6. Authentication Flow

### 6a. Register / Login

```
Client                        AuthController            UserManager / JwtTokenService
  │                                  │                            │
  │─── POST /api/auth/register ─────►│                            │
  │    { email, password, fullName } │                            │
  │                                  │── FindByEmailAsync ───────►│
  │                                  │◄─ null (not taken) ────────│
  │                                  │── CreateAsync(user, pwd) ──►│
  │                                  │◄─ IdentityResult ──────────│
  │◄── 200 "Registration successful" │                            │
  │                                  │                            │
  │─── POST /api/auth/login ────────►│                            │
  │    { email, password }           │                            │
  │                                  │── FindByEmailAsync ───────►│
  │                                  │── CheckPasswordAsync ──────►│
  │                                  │── GenerateTokenAsync ──────►│
  │                                  │   (adds sub, email, roles)  │
  │◄── 200 { token: "eyJ..." } ──────│◄─ signed JWT ──────────────│
  │                                  │                            │
```

### 6b. JWT Token Contents & Validation

```
Token Claims:
  sub   → ApplicationUser.Id  (used by controllers via ClaimTypes.NameIdentifier)
  email → user email
  name  → username
  role  → [] user roles (e.g. "Admin")

Validation (Program.cs):
  - ValidateIssuer   ✓
  - ValidateAudience ✓
  - ValidateLifetime ✓   (expiry set by JwtSettings.ExpiryMinutes)
  - ValidateIssuerSigningKey ✓  (HMAC-SHA256)

SignalR special case:
  JWT is read from ?access_token query param (not the Authorization header)
  because WebSocket connections cannot set custom headers in browsers.
```

---

## 7. Chat & AI Task-Creation Flow

This is the most complex flow in the backend. A single `POST /api/chat/conversations/{id}/messages` call fans out into up to four operations.

```
Client                ChatController            ChatService      OpenRouterService     TaskService
  │                        │                        │                  │                   │
  │── POST /messages ──────►│                        │                  │                   │
  │  { conversationId,      │                        │                  │                   │
  │    message }            │                        │                  │                   │
  │                         │── GetConversationAsync►│                  │                   │
  │                         │◄─ Conversation ────────│                  │                   │
  │                         │                        │                  │                   │
  │                         │── AddMessageAsync ────►│                  │                   │
  │                         │   (role="user")         │                  │                   │
  │                         │◄─ userMessage ──────────│                  │                   │
  │                         │                        │                  │                   │
  │                         │── GetConversationContext►│                 │                   │
  │                         │◄─ last 5 msgs as string─│                  │                   │
  │                         │                        │                  │                   │
  │                         │── GetChatResponseAsync ─────────────────►│                   │
  │                         │   (userMsg + context)   │                  │                   │
  │                         │                         │  POST openrouter │                   │
  │                         │                         │  /chat/completions                  │
  │                         │◄────────────────────────────── rawAiResponse ─────────────────│
  │                         │                        │                  │                   │
  │                         │  ParseAndCreateTasks()  │                  │                   │
  │                         │  ┌──────────────────┐  │                  │                   │
  │                         │  │ regex scan for   │  │                  │                   │
  │                         │  │ [TASK_CREATE:{…}]│  │                  │                   │
  │                         │  │ per match:       │  │                  │                   │
  │                         │  │  deserialize JSON│  │                  │                   │
  │                         │  │  CreateTaskAsync ────────────────────────────────────────►│
  │                         │  │  strip marker    │  │                  │                   │
  │                         │  └──────────────────┘  │                  │                   │
  │                         │                        │                  │                   │
  │                         │── AddMessageAsync ────►│                  │                   │
  │                         │   (role="assistant",   │                  │                   │
  │                         │    cleanResponse)      │                  │                   │
  │                         │◄─ aiMessage ───────────│                  │                   │
  │                         │                        │                  │                   │
  │◄── 200 { userMessage,   │                        │                  │                   │
  │         aiMessage,      │                        │                  │                   │
  │         createdTasks[] }│                        │                  │                   │
```

**The `[TASK_CREATE:...]` protocol:**

The AI is instructed via its system prompt to embed structured markers when it creates tasks:

```
[TASK_CREATE:{"title":"Buy groceries","description":"Weekly shop","priority":"Medium"}]
```

`ChatController.ParseAndCreateTasksAsync()` scans the raw AI response with a compiled regex, deserializes each JSON blob, calls `TaskService.CreateTaskAsync()`, then strips all markers from the text before storing the clean message. The final API response returns both the clean chat message *and* any tasks that were created, so the frontend can update both the chat window and the Kanban board in one round-trip.

---

## 8. AI Services

There are two independent OpenRouter clients. They serve different purposes and are never called by each other.

```
┌──────────────────────────────────────────────────────────────────────┐
│  OpenRouterService   (registered as IOpenRouterService)             │
│                                                                      │
│  Used by: ChatController, ChatService                                │
│  Purpose: Conversational AI with task-aware system prompt           │
│                                                                      │
│  Method:                                                             │
│    GetChatResponseAsync(userMessage, conversationContext?)           │
│      │                                                               │
│      ├─ system prompt: explains [TASK_CREATE:...] protocol          │
│      ├─ context: last 5 messages as assistant turn                   │
│      ├─ user message                                                 │
│      └─ max_tokens=500, temperature=0.7                              │
└──────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────┐
│  AITaskService   (registered as IAITaskService)                     │
│                                                                      │
│  Used by: TaskController only                                        │
│  Purpose: Task-management AI operations                              │
│                                                                      │
│  Methods:                                                            │
│    GenerateTasksFromPromptAsync(prompt, userId)                      │
│      └─ Returns JSON array of 3-6 tasks with title, description,    │
│         priority, category, estimatedMinutes, tags                   │
│         Includes lenient parsing (strips markdown fences,           │
│         handles {tasks:[...]} wrappers, heuristic fallback)         │
│                                                                      │
│    GetTaskSuggestionsAsync(userId, context)                          │
│      └─ Returns 3-5 suggested tasks with a "reason" field           │
│                                                                      │
│    OptimizeTaskDescriptionAsync(description)                         │
│      └─ Returns a rewritten, more actionable description            │
│                                                                      │
│    BreakDownTaskAsync(title, description)                            │
│      └─ Returns subtasks[] + totalEstimatedMinutes + suggestedOrder  │
└──────────────────────────────────────────────────────────────────────┘

Both services share the same config:
  OpenRouter:ApiKey   — from appsettings.json or backend/.env
  OpenRouter:Model    — any OpenRouter model ID (default: openai/gpt-3.5-turbo)
```

---

## 9. SignalR Real-Time Layer

SignalR provides a persistent WebSocket connection for real-time events. The current hub is authorised — clients must supply the JWT as `?access_token=<token>` in the connection URL.

```
Client A                      ChatHub                     Client B
  │                              │                             │
  │─── connect /chathub?         │                             │
  │    access_token=eyJ... ─────►│                             │
  │                              │  OnConnectedAsync           │
  │                              │  Groups.Add("User_{id}")    │
  │                              │                             │
  │─── JoinConversation(convId)─►│                             │
  │                              │  Groups.Add(               │
  │                              │    "Conversation_{convId}") │
  │                              │                             │
  │─── SendMessage(convId,       │                             │
  │      msg, isFromUser) ──────►│                             │
  │                              │── Clients.Group(            │
  │                              │   "Conversation_{convId}")  │
  │                              │   .SendAsync("ReceiveMessage│
  │                              │    convId, msg, isUser, uid)│
  │                              │                             │─► ReceiveMessage event
  │                              │                             │
  │─── LeaveConversation(convId)►│                             │
  │                              │  Groups.Remove(             │
  │                              │    "Conversation_{convId}") │
  │                              │                             │
  │─── disconnect ──────────────►│                             │
  │                              │  OnDisconnectedAsync        │
  │                              │  Groups.Remove("User_{id}") │
```

**Group naming convention:**
- `User_{userId}` — one group per user; currently reserved for future user-scoped broadcasts.
- `Conversation_{conversationId}` — all clients in the same conversation receive messages.

> Note: The SignalR hub handles the real-time delivery of chat messages. The HTTP REST endpoint (`POST /api/chat/conversations/{id}/messages`) still handles persistence and the AI call — SignalR supplements it for live delivery, it does not replace the REST layer.

---

## 10. API Reference

All endpoints (except auth) require `Authorization: Bearer <token>`.

### Auth  `/api/auth`

| Method | Path | Body | Response |
|--------|------|------|----------|
| POST | `/register` | `{email, password, fullName}` | 200 |
| POST | `/login` | `{email, password}` | `{token}` |

### Chat  `/api/chat`

| Method | Path | Body / Query | Response |
|--------|------|------|----------|
| POST | `/conversations` | `{title}` | Conversation |
| GET | `/conversations` | — | Conversation[] |
| GET | `/conversations/{id}/messages` | — | ChatMessage[] |
| POST | `/conversations/{id}/messages` | `{conversationId, message}` | `{userMessage, aiMessage, createdTasks[]}` |
| POST | `/conversations/{id}/start` | `{title}` | ChatMessage (AI welcome) |
| DELETE | `/conversations/{id}` | — | 200 |

### Tasks  `/api/task`

| Method | Path | Body / Query | Response |
|--------|------|------|----------|
| POST | `/` | `{title, description?, priority?, ...}` | UserTask |
| GET | `/` | `?status=&categoryId=` | UserTask[] |
| GET | `/{id}` | — | UserTask |
| PUT | `/{id}` | `{title?, description?, status?, ...}` | UserTask |
| DELETE | `/{id}` | — | soft delete → 200 |
| GET | `/deleted` | — | UserTask[] (recycle bin) |
| POST | `/{id}/restore` | — | 200 |
| PATCH | `/{id}/status` | `{status: 0-3}` | UserTask |
| PATCH | `/{id}/time` | `{actualMinutes}` | UserTask |
| POST | `/categories` | `{name, color?, description?}` | TaskCategory |
| GET | `/categories` | — | TaskCategory[] |
| PUT | `/categories/{id}` | `{name?, color?, description?}` | TaskCategory |
| DELETE | `/categories/{id}` | — | 200 |
| POST | `/ai/generate` | `{prompt}` | `{success, tasks[], message}` |
| POST | `/ai/suggestions` | `{context}` | AITaskSuggestion[] |
| POST | `/ai/optimize` | `{description}` | `{optimizedDescription}` |
| POST | `/ai/breakdown` | `{title, description}` | `{subtasks[], totalEstimatedMinutes, suggestedOrder[]}` |
| GET | `/analytics` | `?startDate=&endDate=` | TaskAnalytics |
| GET | `/analytics/status-counts` | — | TaskStatusCount[] |
| GET | `/analytics/priority-counts` | — | TaskPriorityCount[] |
| GET | `/analytics/category-counts` | — | CategoryTaskCount[] |

### Task Status & Priority Enums

```
UserTaskStatus:  Todo=0  InProgress=1  Review=2  Done=3
TaskPriority:    Low=0   Medium=1      High=2    Urgent=3
```
