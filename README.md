# Flowcheq Socials API

NestJS backend with JWT auth, MongoDB (`socials` database), and n8n workflow proxy.

## Setup

```bash
cd backend
cp .env.example .env
# Set MONGODB_URI, JWT_SECRET, N8N_BASE_URL
npm install
npm run start:dev
```

API base: `http://localhost:3001/api`

## Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/auth/register` | No | Create account (bcrypt password) |
| POST | `/auth/login` | No | JWT login |
| GET | `/auth/me` | JWT | Current user |
| GET | `/posts/latest` | JWT | Latest analytics run for user |
| GET | `/posts/runs` | JWT | Analytics run history |
| GET | `/posts/history` | JWT | `post_history` rows |
| POST | `/posts/mark-posted` | JWT | Mark a post published |
| POST | `/workflow/generate` | JWT | Trigger n8n generation |
| POST | `/workflow/chat` | JWT | Proxy chat to n8n |
| GET | `/goals` | JWT | User goals document |

## Frontend

Set `VITE_API_URL=http://localhost:3001/api` or use Vite dev proxy (`/api` → backend).

Re-import `workflow.json` into n8n after changes.
