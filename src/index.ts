#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { 
  CallToolRequestSchema,
  ListToolsRequestSchema
} from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';
import { google, calendar_v3 } from 'googleapis';
import { GoogleAuth } from './auth/oauth.js';

// Type for calendar list items
type CalendarListItem = {
  id?: string | null;
  summary?: string | null;
  description?: string | null;
  primary?: boolean | null;
  backgroundColor?: string | null;
  foregroundColor?: string | null;
  accessRole?: string | null;
  timeZone?: string | null;
};

class GoogleCalendarMCPServer {
  private server: Server;
  private auth: GoogleAuth;
  private calendar: calendar_v3.Calendar | null = null;

  constructor() {
    this.server = new Server(
      {
        name: 'google-calendar-mcp',
        version: '0.1.0'
      },
      {
        capabilities: {
          tools: {}
        }
      }
    );
    
    this.auth = new GoogleAuth();
    this.setupTools();
  }

  private setupTools() {
    // Handle list tools request
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      return {
        tools: [
          {
            name: 'list-calendars',
            description: 'List all calendars accessible to the authenticated user',
            inputSchema: {
              type: 'object',
              properties: {
                showHidden: {
                  type: 'boolean',
                  description: 'Include hidden calendars',
                  default: false
                }
              }
            }
          }
        ]
      };
    });

    // Handle tool execution
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      if (request.params.name === 'list-calendars') {
        const args = request.params.arguments as { showHidden?: boolean } || {};
        const showHidden = args.showHidden || false;
        
        try {
          if (!this.calendar) {
            throw new Error('Calendar service not initialized. Please check authentication.');
          }

          // List calendars from Google Calendar API
          const response = await this.calendar.calendarList.list({
            showHidden: showHidden,
            showDeleted: false
          });

          const calendars = response.data.items || [];
          
          // Format calendar information
          const formattedCalendars = calendars.map((cal: calendar_v3.Schema$CalendarListEntry) => ({
            id: cal.id,
            summary: cal.summary,
            description: cal.description,
            primary: cal.primary || false,
            backgroundColor: cal.backgroundColor,
            foregroundColor: cal.foregroundColor,
            accessRole: cal.accessRole,
            timeZone: cal.timeZone
          }));

          return {
            content: [{
              type: 'text',
              text: JSON.stringify(formattedCalendars, null, 2)
            }]
          };
        } catch (error: any) {
          console.error('Error listing calendars:', error);
          return {
            content: [{
              type: 'text',
              text: `Error: ${error.message || 'Failed to list calendars'}`
            }],
            isError: true
          };
        }
      }
      
      // If tool not found
      return {
        content: [{
          type: 'text',
          text: `Unknown tool: ${request.params.name}`
        }],
        isError: true
      };
    });
  }

  async initialize() {
    try {
      console.log('🚀 Starting Google Calendar MCP Server...');
      
      // Initialize OAuth and authenticate
      const oauth2Client = await this.auth.initialize();
      
      // Create calendar service
      this.calendar = google.calendar({ version: 'v3', auth: oauth2Client });
      
      console.log('✅ Authentication successful!');
      console.log('📅 Google Calendar MCP Server is ready!\n');
      
      // Connect to stdio transport for MCP communication
      const transport = new StdioServerTransport();
      await this.server.connect(transport);
      
    } catch (error) {
      console.error('Failed to initialize server:', error);
      process.exit(1);
    }
  }
}

// Main execution
async function main() {
  const server = new GoogleCalendarMCPServer();
  await server.initialize();
}

// Handle process signals
process.on('SIGINT', () => {
  console.log('\nShutting down gracefully...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\nShutting down gracefully...');
  process.exit(0);
});

// Run the server
main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});