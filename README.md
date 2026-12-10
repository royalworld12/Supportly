# Supportly

Supportly is a customer-support chat application built with Next.js and Google Gemini. It stores conversations in PostgreSQL and routes support questions from a triage agent to billing, shipping, or technical specialists.

![Next.js](https://img.shields.io/badge/Next.js-16.5.1-black?logo=next.js)
![React](https://img.shields.io/badge/React-19-149eca?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript)
![Gemini](https://img.shields.io/badge/AI-Google%20Gemini-8e75b2)

## What it does

- Email and password sign-up/sign-in with Better Auth.
- Persistent conversations and messages, with agent and tool activity saved alongside assistant replies.
- Gemini triage with specialist agents for billing, shipping, and technical support.
- Specialist tools for invoice lookups and refund requests, order tracking, and technical knowledge-base search.
- NDJSON chat events for agent changes, tool activity, and reply text.
- Application-level input checks and output secret scanning.
- Human-escalation tickets stored in PostgreSQL, with an admin queue for status and priority management.

> **Prototype data:** Invoice, order, and knowledge-base tools currently use sample in-memory data. Refund requests are simulated. The technical `get_ticket` tool searches the sample knowledge base; it does not yet look up records in the PostgreSQL `Ticket` table. Replace these implementations with verified production integrations before using real customer data.

## Technology

- Next.js App Router, React, and TypeScript
- Google Gemini through `@google/genai`
- Better Auth for email/password authentication
- Prisma ORM 7 with the PostgreSQL driver adapter
- PostgreSQL for users, sessions, conversations, messages, and escalation tickets
- Tailwind CSS and Streamdown for the interface and rendered assistant messages

## Run locally

### Prerequisites

- Node.js and npm
- A PostgreSQL database
- A Gemini API key

### Setup

1. Install dependencies:

   ```bash
   npm ci
   ```

2. Create your local environment file:

   ```powershell
   Copy-Item .env.example .env
   ```

   On macOS or Linux, use `cp .env.example .env` instead.

3. Set the values in `.env`:

   | Variable | Required | Purpose |
   | --- | --- | --- |
   | `DATABASE_URL` | Yes | PostgreSQL connection string |
   | `GEMINI_API_KEY` | Yes | API key used by the Gemini client |
   | `GEMINI_MODEL` | No | Model override; defaults to `gemini-3.8-flash` |
   | `BETTER_AUTH_SECRET` | Yes for production | Random secret used by Better Auth; use at least 32 characters |
   | `BETTER_AUTH_URL` | Recommended | App origin, such as `http://localhost:3000` |
   | `ADMIN_EMAILS` | No | Comma-separated admin emails; listed accounts must have verified email |

   Use your own credentials and a URL-encoded password in `DATABASE_URL` if it contains reserved URL characters. Never put real credentials in `.env.example`.

   To enable admin access, add the intended account email to `ADMIN_EMAILS`. The account must have `emailVerified` set to `true`; this project does not currently send verification emails, so verify admin ownership through your trusted account-provisioning process.

4. Apply the existing Prisma migrations and generate the client:

   ```bash
   npx prisma migrate dev --config prisma7.config.ts
   npx prisma generate --config prisma7.config.ts
   ```

5. Start the development server:

   ```bash
   npm run dev
   ```

6. Open [http://localhost:3000](http://localhost:3000) and create an account.

The Prisma CLI configuration is named `prisma7.config.ts`, so include `--config prisma7.config.ts` when running Prisma CLI commands.

## Useful commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm run lint` | Run ESLint |
| `npm run build` | Create a production build |
| `npm run start` | Serve a completed production build |
| `npx prisma migrate deploy --config prisma7.config.ts` | Apply committed migrations in a deployment |
| `npx prisma generate --config prisma7.config.ts` | Generate the Prisma client |

## How a chat request works

1. The browser sends a message to `POST /api/chat`.
2. The route checks the signed-in user and verifies ownership of the conversation.
3. The AI runner saves the user message, checks input guardrails, and asks the Gemini triage agent to handle or route the request.
4. If routed, the selected specialist runs its tools with the authenticated user's ID and a bounded tool-call loop.
5. The runner checks the completed assistant response before emitting reply text, then saves the reply with the active agent and tools used.
6. The browser consumes newline-delimited JSON events and refreshes the persisted message list.

The output guardrail buffers reply text until its scan completes. Agent and tool status events can arrive before the text.

When a customer requests a human, the AI creates a ticket from the recent conversation transcript and stops responding. Open or in-progress tickets lock that conversation; resolving the ticket restores AI chat. Allowlisted admins can manage tickets at `/admin/tickets`.

## Project guide

For the application structure, request flow, implementation sequence, and production-readiness checklist, see the [Supportly project and build guide](./docs/PROJECT_GUIDE.md).

## Environment-file safety

`.env*` files are ignored by Git. `.env.example` is explicitly allowed so the placeholder template can be shared; keep actual API keys, auth secrets, and database credentials in your local `.env` or deployment secret manager only.
