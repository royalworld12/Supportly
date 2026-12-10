# Supportly: Project and Build Guide

This guide explains how the current application is organized and gives an ordered path for building a similar support-chat application from scratch.

## Architecture at a glance

```text
Browser chat
  └─ POST /api/chat
       ├─ Verify session and conversation ownership
       └─ AI orchestration
            ├─ Input guardrail
            ├─ Gemini triage agent
            ├─ Billing / shipping / technical specialist
            ├─ Specialist tool calls
            └─ Output guardrail
       └─ NDJSON events + PostgreSQL persistence
```

### Main areas of the repository

| Area | Responsibility |
| --- | --- |
| `app/` | Next.js routes, pages, and application layout |
| `app/api/chat/route.ts` | Authenticates chat requests and checks conversation ownership |
| `modules/ai/` | Gemini client configuration, agents, tools, mock data, guardrails, and orchestration |
| `modules/messages/` | Message hooks and the NDJSON event contract/parser |
| `modules/chat/` | Chat interface |
| `modules/auth/` | Sign-in, sign-up, and authentication actions |
| `modules/conversations/` | Conversation persistence and user-facing operations |
| `modules/tickets/` | Human-escalation ticket operations |
| `app/admin/tickets/` | Admin-only ticket queue and status/priority controls |
| `lib/auth.ts` | Better Auth configuration using the Prisma adapter |
| `lib/db.ts` | Prisma client using the PostgreSQL driver adapter |
| `prisma/schema.prisma` | Database models and generated-client configuration |
| `prisma/migrations/` | Versioned database migrations |

### Chat event contract

The server emits newline-delimited JSON. The client handles three event types:

```ts
type ChatStreamEvent =
  | { type: "agent"; name: string }
  | { type: "tool"; name: string }
  | { type: "text"; delta: string };
```

The agent and tool events communicate activity; text events carry the assistant reply. The output guardrail scans the completed reply before text is sent, so reply text is buffered while the scan runs. Persisted assistant messages also record the final agent name and tools used.

## Build a similar project from scratch

### 1. Define the support workflow and data ownership

Decide which questions the assistant will handle, which requests require a specialist, what actions tools may perform, and when a human should take over. Establish ownership rules before implementing the chat: every conversation, message, ticket, and tool lookup must be scoped to the authenticated user where applicable.

### 2. Create the web application

Start a Next.js App Router application with TypeScript. Add the UI, form, database, authentication, and AI dependencies you need. Keep the browser UI separate from server-only model credentials and tool handlers.

### 3. Add authentication and persistent storage

Configure Better Auth with a PostgreSQL-backed adapter. Define the database relationships for users, sessions, conversations, messages, and escalation tickets. Keep the Prisma schema and migrations in source control, configure the generated client output, and use a local database for development.

In Supportly, Prisma CLI settings are in `prisma7.config.ts`; pass `--config prisma7.config.ts` to Prisma commands. Generate the client after schema changes and apply migrations deliberately.

### 4. Implement authorization at the API boundary

Before calling a model or accessing conversation data:

1. Resolve the current session on the server.
2. Reject unauthenticated requests.
3. Validate request fields and size limits.
4. Confirm the conversation belongs to the current user.
5. Pass the server-verified user ID into tools that access user-specific records.

Do not trust a user ID supplied by the browser or ask the model to enforce access control.

### 5. Define the streaming protocol and persistence behavior

Choose a small, typed event format before building the UI. Separate status events from assistant text, parse partial network chunks safely, and persist the user message and final assistant reply. Persist useful metadata such as the active agent and tool names, but avoid storing secrets or unnecessary sensitive tool output.

### 6. Add Gemini orchestration

Keep the Gemini client server-side and load its API key from the environment. Build the triage agent first, then add specialists with explicit responsibilities, tool declarations, and handoff names. Have the server—not the model—execute each requested function. Validate tool arguments, enforce user scope, and cap tool-call rounds to prevent unbounded loops.

Supportly's specialists are in `modules/ai/agents/`; their function declarations and server-side handlers are under `modules/ai/tools/`.

### 7. Add guardrails and human escalation

Run input checks against the current user message before model calls and inspect the completed output before sending it to the browser. Keep previously blocked user messages and their guardrail replies out of later model context so old requests do not block or influence new turns. Treat basic phrase and pattern checks as one layer, not a complete safety system. Add provider safety settings, domain policy checks, monitoring, rate limits, and human review appropriate to the application.

Create escalation tickets through trusted server-side code, keep them associated with the authenticated user and conversation, and return a clear confirmation to the customer.

In Supportly, `create_human_escalation_ticket` is available to triage and specialist agents. The server supplies the authenticated user and conversation IDs; the model cannot choose them. The ticket captures a bounded recent transcript, and the runner stops the AI response immediately after ticket creation.

### 8. Build the chat interface

Implement conversation selection, message history, loading and error states, and a streaming reader that supports the server event contract. Make agent and tool activity distinguishable from the assistant's final reply, and render message content safely.

Supportly's active-ticket notice hides the composer. The chat API independently rejects further messages until the ticket is resolved, and the ticket status is refreshed periodically so the lock clears after an admin resolves it.

### 9. Add protected ticket administration

Use the comma-separated `ADMIN_EMAILS` environment variable to allowlist admin accounts. Both the `/admin/tickets` page and its update action check the allowlist on the server. An allowlisted account must also have a verified email; this project does not send verification emails, so verify admin ownership through a trusted account-provisioning process.

The admin queue displays the ticket transcript, customer, conversation, creation time, status, and priority. Admins can update status and priority; setting the status to `RESOLVED` unlocks the customer conversation.

### 10. Verify behavior before deployment

- Run linting, type checks, and a production build.
- Test unauthorized requests and cross-user conversation access.
- Test that an explicit human request creates one ticket and prevents further AI responses until an admin resolves it.
- Test that non-admins cannot load the ticket queue or call ticket-update actions.
- Test valid and invalid tool arguments, unknown handoffs, tool failures, and tool-round limits.
- Test stream parsing when a JSON event is split across network chunks.
- Confirm that blocked input and output never expose unsafe content.
- Exercise database migrations against a disposable test database before production.

## Current prototype boundaries

The database schema includes `Ticket` records and escalation operations, but the technical `get_ticket` AI tool currently searches the in-memory knowledge base rather than the ticket table. Billing and shipping data are also sample in-memory records, and refund requests are simulated. Replace these with real, authorized service/database integrations before handling real customer requests.

The custom guardrails are lightweight application checks; they do not replace Gemini safety configuration, security review, authorization, or human escalation.

## Production-readiness checklist

- Set `DATABASE_URL`, `GEMINI_API_KEY`, `BETTER_AUTH_SECRET`, and `BETTER_AUTH_URL` in the hosting provider's secret/environment settings.
- Use a unique, high-entropy auth secret and a production PostgreSQL database.
- Apply committed migrations with `prisma migrate deploy` and the project's `prisma7.config.ts`.
- Replace mock billing, shipping, and knowledge-base handlers; implement database-backed ticket lookup if needed.
- Add rate limits, request validation, timeouts, operational logging, and alerting.
- Review data retention, privacy, and the handling of model/tool inputs and outputs.
- Verify the exact Gemini model and safety configuration supported by the deployed API account.
- Run the production build and test sign-up, sign-in, chat, tool calls, and escalation in the deployed environment.
