# Google Calendar MCP Server - MVP: List Calendars

## Overview
A minimal MCP server that authenticates with Google Calendar API and provides a single tool to list calendars. This MVP focuses on getting the OAuth flow working correctly for `npx`/`pnpm dlx` execution.

## Project Structure
```
mcp-servers/gcal/
├── package.json
├── tsconfig.json
├── README.md
├── .env.example
├── src/
│   ├── index.ts           # Main MCP server entry point
│   └── auth/
│       ├── oauth.ts       # OAuth flow implementation
│       └── token-store.ts # Token persistence
└── dist/                  # Compiled TypeScript output
```

## OAuth Implementation

### Authentication Flow
1. **On startup:** Check for stored tokens in `~/.mcp-gcal/tokens.json`
2. **If no tokens:**
   - Check for credentials in environment or prompt user
   - Generate OAuth URL with calendar scopes
   - Open browser for authorization
   - Start local callback server (port 3000)
   - Exchange code for tokens
   - Store tokens securely
3. **If tokens exist:**
   - Load tokens
   - Check expiry and refresh if needed
   - Initialize Google Calendar client

### OAuth Scopes (Full set for future use)
```typescript
const SCOPES = [
  'https://www.googleapis.com/auth/calendar',
  'https://www.googleapis.com/auth/calendar.events'
];
```

### Token Storage
- Location: `~/.mcp-gcal/tokens.json`
- Permissions: 600 (read/write for user only)
- Format:
```json
{
  "access_token": "...",
  "refresh_token": "...",
  "expiry_date": 1234567890,
  "token_type": "Bearer"
}
```

## MCP Implementation

### Single Tool: list-calendars
```typescript
{
  name: "list-calendars",
  description: "List all calendars accessible to the authenticated user",
  inputSchema: {
    type: "object",
    properties: {
      showHidden: {
        type: "boolean",
        description: "Include hidden calendars",
        default: false
      }
    }
  }
}
```

**Response format:**
```typescript
{
  content: [{
    type: "text",
    text: JSON.stringify(calendars, null, 2)
  }]
}
```

## User Experience

### First Run
```bash
npx @your-org/mcp-gcal
```

**Setup flow:**
1. "No Google credentials found."
2. "Please create OAuth2 credentials at: https://console.cloud.google.com"
3. "Download the credentials JSON and provide the path: "
4. User provides path or sets GOOGLE_CREDENTIALS_PATH env var
5. "Opening browser for authorization..."
6. Browser opens → User authorizes
7. "Authorization successful! You can now use the MCP server."

### Subsequent Runs
- Automatically loads stored tokens
- No user interaction required
- Silent token refresh when needed

## Implementation Steps

### 1. Package Setup
```json
{
  "name": "@your-org/mcp-gcal",
  "version": "0.1.0",
  "main": "dist/index.js",
  "bin": {
    "mcp-gcal": "dist/index.js"
  },
  "scripts": {
    "build": "tsc",
    "dev": "tsx src/index.ts"
  },
  "dependencies": {
    "@modelcontextprotocol/sdk": "^0.6.0",
    "googleapis": "^144.0.0",
    "open": "^10.1.0"
  },
  "devDependencies": {
    "@types/node": "^20.0.0",
    "typescript": "^5.0.0",
    "tsx": "^4.0.0"
  }
}
```

### 2. TypeScript Configuration
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "commonjs",
    "lib": ["ES2022"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

### 3. Core Components

#### src/index.ts
- Initialize McpServer
- Set up OAuth authentication
- Register list-calendars tool
- Connect to StdioServerTransport

#### src/auth/oauth.ts
- Create OAuth2Client
- Generate auth URL
- Handle callback server
- Exchange code for tokens
- Refresh token logic

#### src/auth/token-store.ts
- Save tokens to ~/.mcp-gcal/
- Load existing tokens
- Handle token refresh events
- Ensure file permissions

## Success Criteria
1. ✅ User can authenticate via browser OAuth flow
2. ✅ Tokens persist between sessions
3. ✅ MCP server exposes list-calendars tool
4. ✅ Works with `npx`/`pnpm dlx` execution
5. ✅ Automatic token refresh
6. ✅ Clear error messages and setup instructions

## Future Enhancements
- Add more calendar tools (create/update/delete events)
- Support service account authentication
- Add calendar resources
- Implement caching for better performance
- Support multiple Google accounts