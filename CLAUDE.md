# Google Calendar MCP Server

Google Calendar integration via Model Context Protocol with OAuth 2.0 authentication.

## 🔴 CRITICAL Commands

**ALWAYS execute in parallel when possible:**

```bash
# Setup & validation
pnpm install && pnpm build && pnpm test:server

# Development cycle
pnpm build && pnpm test && pnpm dev
```

**Individual commands:**
- `pnpm install` - Dependencies (REQUIRED: pnpm only)
- `pnpm build` - TypeScript → JavaScript compilation
- `pnpm dev` - Live development (tsx)
- `pnpm test:server` - Test MCP server (uses dist/index.js)
- `pnpm test` - Run test client

## 🟡 Testing Suite (`tests/`)

| File | Purpose |
|------|--------|
| `test-client.ts` | MCP server client testing |
| `test-mcp-protocol.ts` | Protocol validation |
| `test-oauth-mock.ts` | OAuth flow testing |
| `validate-setup.sh` | Setup validation script |

## 🟢 Architecture (3 Core Components)

### 1. MCP Server (`src/index.ts`)
- **Entry**: MCP protocol via `@modelcontextprotocol/sdk`
- **Tools**: `list-calendars` (MVP), future: event CRUD
- **Transport**: stdio communication

### 2. OAuth Auth (`src/auth/oauth.ts`)
- **Flow**: Google OAuth 2.0 + auto token refresh
- **Sources**: env vars, file path, interactive prompt
- **Callback**: Local server :3000
- **Scopes**: Full calendar + events access

### 3. Token Store (`src/auth/token-store.ts`)
- **Location**: `~/.mcp-gcal/` directory
- **Security**: File permissions 600
- **Features**: Auto-refresh, expiry checking

## ⚪ Technical Stack

| Component | Details |
|-----------|--------|
| **Modules** | ESM (ES2022) with `.js` imports |
| **TypeScript** | Strict mode, ES2022 target |
| **Dependencies** | googleapis, zod, @modelcontextprotocol/sdk |
| **Transport** | stdio |

## 🔧 Environment Variables

```bash
GOOGLE_CLIENT_ID=your_client_id
GOOGLE_CLIENT_SECRET=your_client_secret
GOOGLE_REDIRECT_URI=http://localhost:3000/oauth2callback  # default
GOOGLE_PROJECT_ID=your_project_id
GOOGLE_CREDENTIALS_PATH=/path/to/credentials.json
```

## 🚀 Planned Tools

- ✅ `list-calendars` (MVP)
- ⏳ Create/update/delete events
- ⏳ Search events across calendars  
- ⏳ Free/busy information
- ⏳ Calendar resources & multi-account support