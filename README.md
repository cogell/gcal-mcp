# Google Calendar MCP Server

An MCP (Model Context Protocol) server that provides Google Calendar integration. This server allows AI assistants to interact with Google Calendar through a secure OAuth flow.

## Features

- 🔐 Secure OAuth 2.0 authentication flow
- 📅 List all accessible Google Calendars
- 🔄 Automatic token refresh
- 💾 Persistent token storage
- 🚀 Works with `npx`/`pnpm dlx` for easy execution

## Prerequisites

- Node.js 18 or higher
- A Google Cloud Project with Calendar API enabled
- OAuth 2.0 credentials

## Setup

### 1. Google Cloud Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a new project or select an existing one
3. Enable the Google Calendar API:
   - Go to "APIs & Services" > "Library"
   - Search for "Google Calendar API"
   - Click "Enable"
4. Create OAuth 2.0 credentials:
   - Go to "APIs & Services" > "Credentials"
   - Click "Create Credentials" > "OAuth client ID"
   - Choose "Desktop app" as the application type
   - Name it (e.g., "MCP Calendar Server")
   - Download the JSON file

### 2. Installation & First Run

You can run this MCP server directly with `npx`:

```bash
npx @mcp-servers/gcal
```

Or with `pnpm dlx`:

```bash
pnpm dlx @mcp-servers/gcal
```

On first run, you'll be prompted to:
1. Provide the path to your OAuth credentials JSON file
2. Authenticate via your browser
3. Grant calendar permissions

The server will save your tokens securely in `~/.mcp-gcal/tokens.json` for future use.

## Usage with Claude Desktop

Add this to your Claude Desktop configuration (`~/Library/Application Support/Claude/claude_desktop_config.json` on macOS):

```json
{
  "mcpServers": {
    "google-calendar": {
      "command": "npx",
      "args": ["@mcp-servers/gcal"]
    }
  }
}
```

Or if you prefer to install it globally:

```bash
npm install -g @mcp-servers/gcal
```

Then use in config:

```json
{
  "mcpServers": {
    "google-calendar": {
      "command": "mcp-gcal"
    }
  }
}
```

## Available Tools

### list-calendars
Lists all calendars accessible to the authenticated user.

**Parameters:**
- `showHidden` (boolean, optional): Include hidden calendars. Default: false

**Example Response:**
```json
[
  {
    "id": "primary",
    "summary": "john.doe@gmail.com",
    "primary": true,
    "accessRole": "owner",
    "timeZone": "America/New_York"
  },
  {
    "id": "work-calendar@group.calendar.google.com",
    "summary": "Work Calendar",
    "description": "Shared work calendar",
    "primary": false,
    "accessRole": "writer",
    "timeZone": "America/New_York"
  }
]
```

## Development

### Building from Source

```bash
# Clone the repository
git clone https://github.com/your-org/mcp-servers.git
cd mcp-servers/gcal

# Install dependencies
pnpm install

# Build
pnpm build

# Run in development
pnpm dev
```

### Project Structure

```
mcp-servers/gcal/
├── src/
│   ├── index.ts           # Main MCP server
│   └── auth/
│       ├── oauth.ts       # OAuth flow implementation
│       └── token-store.ts # Token persistence
├── dist/                  # Compiled JavaScript
├── package.json
├── tsconfig.json
└── README.md
```

## Security

- Tokens are stored in `~/.mcp-gcal/` with restricted permissions (600)
- Credentials are never logged or exposed
- Automatic token refresh prevents unnecessary re-authentication
- OAuth 2.0 flow ensures secure authorization

## Troubleshooting

### Authentication Issues

If you encounter authentication problems:

1. **Clear stored tokens:**
   ```bash
   rm -rf ~/.mcp-gcal/tokens.json
   ```

2. **Re-run the server** to trigger new authentication

3. **Check credentials:** Ensure your OAuth client ID is for a "Desktop application"

### Token Refresh Issues

The server automatically refreshes expired tokens. If refresh fails:
- You'll be prompted to re-authenticate
- Old tokens are automatically cleared

### Port 3000 Already in Use

The OAuth callback uses port 3000. If it's occupied:
1. Stop the application using port 3000, or
2. Wait for the authentication to timeout and retry

## Environment Variables

You can provide OAuth credentials via environment variables to avoid prompts:

### Option 1: Direct Credentials (Recommended)
```bash
GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com \
GOOGLE_CLIENT_SECRET=your-client-secret \
npx @cogell/gcal-mcp
```

### Option 2: Credentials File Path
```bash
GOOGLE_CREDENTIALS_PATH=~/credentials.json npx @cogell/gcal-mcp
```

### Using .env File
Create a `.env` file (see `.env.example`):
```env
GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-client-secret
GOOGLE_REDIRECT_URI=http://localhost:3000/oauth2callback
GOOGLE_PROJECT_ID=your-project-id
```

## Future Enhancements

- [ ] Create calendar events
- [ ] Update calendar events
- [ ] Delete calendar events
- [ ] Search events
- [ ] Get free/busy information
- [ ] Support for calendar resources
- [ ] Multiple account support

## License

MIT

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.